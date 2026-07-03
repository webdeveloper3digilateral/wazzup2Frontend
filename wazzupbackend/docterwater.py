import multiprocessing  # Import the multiprocessing module for parallel processing
import os  # Import os for file and directory operations
import cv2  # Import OpenCV for image and video processing
import uuid  # Import uuid for generating unique identifiers
import numpy as np  # Import NumPy for numerical operations
import subprocess  # For ffmpeg
from PIL import Image, ImageDraw, ImageFont, ImageOps  # Import PIL for image manipulation


def add_diagonal_watermark(frame, text="DUMMY", font_path="./Poppins-Bold.ttf", font_size=80):
    # Convert frame (OpenCV BGR) to PIL RGBA image
    pil_image = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)).convert("RGBA")
    width, height = pil_image.size

    # Create transparent text layer
    txt_layer = Image.new("RGBA", (width, height), (255, 255, 255, 0))
    draw = ImageDraw.Draw(txt_layer)
    font = ImageFont.truetype(font_path, font_size)

    # Use textbbox for text dimensions
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]

    # Settings
    step = 300      # Spacing between repeated watermarks
    opacity = 80    # Transparency (0–255)

    # Draw repeating watermark text
    for y in range(-height, height * 2, step):
        for x in range(-width, width * 2, step):
            draw.text((x, y), text, font=font, fill=(255, 255, 255, opacity))

    # Rotate the watermark layer diagonally
    rotated = txt_layer.rotate(45, expand=True)

    # Center-crop rotated layer back to original image size
    rw, rh = rotated.size
    left = (rw - width) // 2
    top = (rh - height) // 2
    right = left + width
    bottom = top + height
    rotated_cropped = rotated.crop((left, top, right, bottom))

    # Composite the watermark with the original image
    watermarked = Image.alpha_composite(pil_image, rotated_cropped)

    # Convert back to OpenCV BGR format
    frame = cv2.cvtColor(np.array(watermarked.convert("RGB")), cv2.COLOR_RGB2BGR)
    return frame


def process_frame(frame_index, image_path, frames_folder, processed_frames_folder, text):
    # Generate the text to overlay on the frame
    text = f"{text}"
    font_path = "/var/www/Wazzup/Server/fonts/Poppins/Poppins-Bold.ttf"
    frame_path = os.path.join(frames_folder, f"frame_{frame_index}.jpg")
    frame = cv2.imread(frame_path)
    
    if frame is None:
        print(f"Frame {frame_index} could not be loaded.")
        return
    
    frame = add_diagonal_watermark(frame, text="DUMMY")

    # Convert the frame from BGR to HSV color space for better red color detection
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
        # Get the largest contour from the list of contours
        largest_contour = max(contours, key=cv2.contourArea)
        x, y, w, h = cv2.boundingRect(largest_contour)
        
        # Load and resize the overlay image to fit the bounding rectangle
        overlay_image = cv2.imread(image_path)
        if overlay_image is not None:
            resized_image = cv2.resize(overlay_image, (w, h))
            frame[y:y+h, x:x+w] = resized_image
        
        # Add text below the image using Pillow
        font_size = 50
        margin = 30
        font = ImageFont.truetype(font_path, font_size)

        # Convert the frame from OpenCV to PIL format for text drawing
        pil_image = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
        draw = ImageDraw.Draw(pil_image)
        
        # Get the bounding box of the text
        text_bbox = draw.textbbox((0, 0), text, font=font)
        left, top, right, bottom = text_bbox
        text_width = right - left
        text_height = bottom - top

        # Calculate the position for the text to be centered below the image
        text_x = x + (w - text_width) // 2
        text_y = y + h + margin

        text_position = (text_x, text_y)
        
        # Draw the text on the image
        draw.text(text_position, text, font=font, fill='black')

        # Convert the PIL image back to OpenCV format
        frame = cv2.cvtColor(np.array(pil_image), cv2.COLOR_RGB2BGR)

    # Save the processed frame to the output folder
    processed_frame_path = os.path.join(processed_frames_folder, f"processed_frame_{frame_index}.jpg")
    cv2.imwrite(processed_frame_path, frame)

    # Return the path of the processed frame
    return processed_frame_path


def process(image_path, output_path, text):
    frames_folder = 'doctor_frames'
    uuid_dir = str(uuid.uuid4())
    processed_frames_folder = os.path.join(f"processed_frames_{uuid_dir}")
    os.makedirs(processed_frames_folder, exist_ok=True)
    audio_path = 'doctor.mp3'

    try:
        frame_count = len(os.listdir(frames_folder))
        processed_frames = []
        with multiprocessing.Pool() as pool:
            processed_frames = pool.starmap(process_frame, [(i, image_path, frames_folder, processed_frames_folder, text) for i in range(frame_count)])

        # Rebuild the video from the processed frames
        fps = 30.0
        frame_size = 1920, 1080
        processed_video_path = os.path.join(processed_frames_folder, 'processed_video.mp4')
        out = cv2.VideoWriter(processed_video_path, cv2.VideoWriter_fourcc(*'mp4v'), fps, frame_size)

        for frame_path in processed_frames:
            frame = cv2.imread(frame_path)
            out.write(frame)

        out.release()

        # Add audio back using ffmpeg
        print("Adding audio and compressing video...")
        cmd = [
            "ffmpeg", "-y",
            "-i", processed_video_path,
            "-i", audio_path,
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
            print(f"Video created successfully: {output_path}")
            print(f"Final video size: {size_mb:.2f} MB")
        else:
            print(f"FFmpeg error: {result.stderr}")

        # Clean up temp video
        if os.path.exists(processed_video_path):
            os.remove(processed_video_path)

    except Exception as e:
        print(f"An error occurred: {e}")
    finally:
        # Clean up temporary files
        try:
            for file in os.listdir(processed_frames_folder):
                os.remove(os.path.join(processed_frames_folder, file))
            os.rmdir(processed_frames_folder)
        except Exception as cleanup_error:
            print(f"Error during cleanup: {cleanup_error}")


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("image_path", help="Path to the input image file")
    parser.add_argument("output_path", help="Path to the output video file")
    parser.add_argument("text", help="Text to overlay on the video")
    args = parser.parse_args()
    process(args.image_path, args.output_path, args.text)

