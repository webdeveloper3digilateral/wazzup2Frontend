import multiprocessing
import os
import cv2
import uuid
import numpy as np
import subprocess  # For ffmpeg compression
from PIL import Image, ImageDraw, ImageFont
from retinaface import RetinaFace

# === CONFIG ===
PADDING_COLOR = (128, 128, 128)  # gray background
ASPECT_W, ASPECT_H = 6, 5

# Base paths - adjust these to your server structure
BASE_PATH = os.path.dirname(os.path.abspath(__file__))
FRAMES_FOLDER = os.path.join(BASE_PATH, 'doctor_frames')
AUDIO_PATH = os.path.join(BASE_PATH, 'doctor.mp3')
FONT_PATH = '/var/www/Wazzup/Server/fonts/Poppins/Poppins-Bold.ttf'
WATERMARK_PATH = os.path.join(BASE_PATH, 'FOR_DEMO_PURPOSE_ONLY.png')


def detect_main_face(image_path, similarity_threshold=0.31):
    """
    Detects the main face using RetinaFace.
    - If multiple similar-size faces → raises ValueError.
    - Returns (x1, y1, x2, y2) for the biggest face only.
    """
    image = cv2.imread(image_path)
    if image is None:
        raise ValueError(f"Could not read image: {image_path}")

    detections = RetinaFace.detect_faces(image)
    print(f"Detections: {detections}")
    
    if not isinstance(detections, dict) or len(detections) == 0:
        raise ValueError("No face detected!")

    # Collect bounding boxes
    boxes = []
    for face in detections.values():
        x1, y1, x2, y2 = face["facial_area"]
        boxes.append((x1, y1, x2, y2))

    # Sort by box area (largest first)
    boxes.sort(key=lambda b: (b[2] - b[0]) * (b[3] - b[1]), reverse=True)

    if len(boxes) > 1:
        (x1a, y1a, x2a, y2a) = boxes[0]
        (x1b, y1b, x2b, y2b) = boxes[1]
        area_a = (x2a - x1a) * (y2a - y1a)
        area_b = (x2b - x1b) * (y2b - y1b)
        diff_ratio = abs(area_a - area_b) / area_a

        if diff_ratio < similarity_threshold:
            raise ValueError(f"Multiple similar faces detected (ratio diff={diff_ratio:.2f})")

    # Return biggest face
    return boxes[0]


def crop_face_keep_aspect(image_path, face_np, width_scale=2.8, height_scale=1.8, tolerance=0.01):
    image = cv2.imread(image_path)
    h, w, _ = image.shape
    x1, y1, x2, y2 = map(int, face_np)

    # Face dimensions
    face_w = x2 - x1
    face_h = y2 - y1
    cx, cy = x1 + face_w // 2, y1 + face_h // 2

    # Expanded crop box
    crop_w = int(face_w * width_scale)
    crop_h = int(face_h * height_scale)
    print(f'crop_w={crop_w}, crop_h={crop_h}')
    
    new_x1 = max(0, cx - crop_w // 2)
    new_y1 = max(0, cy - crop_h // 2)
    new_x2 = min(w, new_x1 + crop_w)
    new_y2 = min(h, new_y1 + crop_h)

    # Crop the region
    face_roi = image[new_y1:new_y2, new_x1:new_x2]
    h2, w2, _ = face_roi.shape
    current_ratio = w2 / h2
    target_ratio = ASPECT_W / ASPECT_H

    print(f"Initial crop: width={w2}, height={h2}, ratio={current_ratio:.3f}")

    # Check if ratio already ~6:5
    if abs(current_ratio - target_ratio) <= tolerance:
        print("✅ Ratio already matches 6:5")
        return face_roi

    # Add symmetric padding if needed
    pad_top = pad_bottom = pad_left = pad_right = 0

    if current_ratio > target_ratio:
        # Too wide → add vertical padding
        new_h = int(w2 / target_ratio)
        total_pad = new_h - h2
        pad_top = pad_bottom = total_pad // 2
    else:
        # Too tall → add horizontal padding
        new_w = int(h2 * target_ratio)
        total_pad = new_w - w2
        pad_left = pad_right = total_pad // 2

    face_roi_padded = cv2.copyMakeBorder(
        face_roi,
        pad_top, pad_bottom, pad_left, pad_right,
        cv2.BORDER_CONSTANT,
        value=PADDING_COLOR
    )

    ph, pw, _ = face_roi_padded.shape
    print(f"📏 Final padded crop: width={pw}, height={ph}, ratio={pw/ph:.3f}")

    return face_roi_padded


def process_frame(frame_index, frames_folder, processed_frames_folder, text, image):
    """Process a single frame"""
    text = f"{text}"
    frame_path = os.path.join(frames_folder, f"frame_{frame_index}.jpg")
    frame = cv2.imread(frame_path)

    if frame is None:
        print(f"Frame {frame_index} could not be loaded.")
        return None

    # Convert to HSV for red color detection
    hsv_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    lower_red = np.array([0, 70, 50])
    upper_red = np.array([10, 255, 255])
    mask1 = cv2.inRange(hsv_frame, lower_red, upper_red)
    lower_red2 = np.array([170, 70, 50])
    upper_red2 = np.array([180, 255, 255])
    mask2 = cv2.inRange(hsv_frame, lower_red2, upper_red2)
    mask = mask1 + mask2
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    if contours:
        largest_contour = max(contours, key=cv2.contourArea)
        x, y, w, h = cv2.boundingRect(largest_contour)

        # Overlay the cropped face image
        if image is not None:
            resized_image = cv2.resize(image, (w, h))
            frame[y:y+h, x:x+w] = resized_image

        # Add text below image
        font_size = 50
        margin = 30
        font = ImageFont.truetype(FONT_PATH, font_size)

        pil_image = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
        draw = ImageDraw.Draw(pil_image)

        text_bbox = draw.textbbox((0, 0), text, font=font)
        left, top, right, bottom = text_bbox
        text_width = right - left

        text_x = x + (w - text_width) // 2
        text_y = y + h + margin
        text_position = (text_x, text_y)

        draw.text(text_position, text, font=font, fill='black')
        frame = cv2.cvtColor(np.array(pil_image), cv2.COLOR_RGB2BGR)

    # Save processed frame
    processed_frame_path = os.path.join(processed_frames_folder, f"processed_frame_{frame_index}.jpg")
    cv2.imwrite(processed_frame_path, frame)

    return processed_frame_path


def process(image_path, output_path, text, image):
    uuid_dir = str(uuid.uuid4())
    processed_frames_folder = os.path.join(BASE_PATH, f"processed_frames_{uuid_dir}")
    os.makedirs(processed_frames_folder, exist_ok=True)

    try:
        frame_count = len(os.listdir(FRAMES_FOLDER))
        print(f"Processing {frame_count} frames...")
        
        # Process frames using multiprocessing
        processed_frames = []
        with multiprocessing.Pool() as pool:
            processed_frames = pool.starmap(
                process_frame, 
                [(i, FRAMES_FOLDER, processed_frames_folder, text, image) for i in range(frame_count)]
            )

        # Filter out None values
        processed_frames = [f for f in processed_frames if f is not None]

        # Rebuild video from processed frames
        fps = 30.0
        frame_size = (1920, 1080)
        processed_video_path = os.path.join(processed_frames_folder, 'processed_video.mp4')
        out = cv2.VideoWriter(processed_video_path, cv2.VideoWriter_fourcc(*'mp4v'), fps, frame_size)

        for frame_path in processed_frames:
            frame = cv2.imread(frame_path)
            if frame is not None:
                out.write(frame)

        out.release()
        print(f"✅ Video created: {processed_video_path}")

        # Add audio and watermark using ffmpeg
        print("Adding audio, watermark and compressing...")
        
        cmd = [
            "ffmpeg", "-y",
            "-i", processed_video_path,
            "-i", AUDIO_PATH,
            "-i", WATERMARK_PATH,
            "-filter_complex", "[0:v][2:v]overlay=0:0[v]",
            "-map", "[v]",
            "-map", "1:a",
            "-c:v", "libx264",
            "-preset", "medium",
            "-crf", "28",
            "-maxrate", "2M",
            "-bufsize", "4M",
            "-c:a", "aac",
            "-b:a", "96k",
            "-movflags", "+faststart",
            output_path
        ]

        result = subprocess.run(cmd, capture_output=True, text=True)

        if result.returncode == 0:
            size_mb = os.path.getsize(output_path) / (1024 * 1024)
            print(f"✅ Video created successfully: {output_path}")
            print(f"📊 Final video size: {size_mb:.2f} MB")
        else:
            print(f"❌ FFmpeg error: {result.stderr}")
            raise Exception(f"FFmpeg failed: {result.stderr}")

        # Clean up temp video
        if os.path.exists(processed_video_path):
            os.remove(processed_video_path)

    except Exception as e:
        print(f"❌ An error occurred: {e}")
        raise
    finally:
        # Clean up temporary files
        try:
            if os.path.exists(processed_frames_folder):
                for file in os.listdir(processed_frames_folder):
                    os.remove(os.path.join(processed_frames_folder, file))
                os.rmdir(processed_frames_folder)
                print("✅ Cleanup completed")
        except Exception as cleanup_error:
            print(f"⚠️ Error during cleanup: {cleanup_error}")


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("image_path", help="Path to the input image file")
    parser.add_argument("output_path", help="Path to the output video file")
    parser.add_argument("text", help="Text to overlay on the video")
    args = parser.parse_args()

    # Detect face and crop
    print("🔍 Detecting face...")
    face_np = detect_main_face(args.image_path)
    print(f"✅ Face detected at: {face_np}")
    
    print("✂️ Cropping face with aspect ratio...")
    image = crop_face_keep_aspect(args.image_path, face_np)
    print(f"✅ Face cropped, shape: {image.shape}")
    
    print("🎬 Processing video...")
    process(args.image_path, args.output_path, args.text, image)

