import multiprocessing  # Import the multiprocessing module for parallel processing
import os  # Import os for file and directory operations
import cv2  # Import OpenCV for image and video processing
import uuid  # Import uuid for generating unique identifiers
import numpy as np  # Import NumPy for numerical operations
import subprocess  # For ffmpeg
from PIL import Image, ImageDraw, ImageFont  # Import PIL for image manipulation

def process_frame(frame_index, image_path, frames_folder, processed_frames_folder, text):
    # Generate the text to overlay on the frame
    text = f"{text}"  # Prefix the text with "Dr. "
    font_path = "/var/www/Wazzup/Server/fonts/Poppins/Poppins-Bold.ttf"
    frame_path = os.path.join(frames_folder, f"frame_{frame_index}.jpg")  # Path to the current frame
    frame = cv2.imread(frame_path)  # Load the frame using OpenCV

    if frame is None:
        print(f"Frame {frame_index} could not be loaded.")  # Print an error if the frame is not loaded
        return

    # Convert the frame from BGR to HSV color space for better red color detection
    hsv_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    lower_red = np.array([0, 70, 50])  # Lower bound for the red color in HSV
    upper_red = np.array([10, 255, 255])  # Upper bound for the red color in HSV
    mask1 = cv2.inRange(hsv_frame, lower_red, upper_red)  # Create a mask for the first range of red
    lower_red2 = np.array([170, 70, 50])  # Lower bound for the second range of red
    upper_red2 = np.array([180, 255, 255])  # Upper bound for the second range of red
    mask2 = cv2.inRange(hsv_frame, lower_red2, upper_red2)  # Create a mask for the second range of red
    mask = mask1 + mask2  # Combine both masks
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)  # Find contours in the mask

    if contours:
        # Get the largest contour from the list of contours
        largest_contour = max(contours, key=cv2.contourArea)
        x, y, w, h = cv2.boundingRect(largest_contour)  # Get the bounding rectangle of the largest contour

        # Load and resize the overlay image to fit the bounding rectangle
        overlay_image = cv2.imread(image_path)
        if overlay_image is not None:
            resized_image = cv2.resize(overlay_image, (w, h))  # Resize the image to match the bounding rectangle size
            frame[y:y+h, x:x+w] = resized_image  # Overlay the resized image onto the frame

        # Add text below the image using Pillow
        font_size = 50  # Size of the font
        margin = 30  # Margin between the image and the text
        font = ImageFont.truetype(font_path, font_size)  # Load the font using Pillow

        # Convert the frame from OpenCV to PIL format for text drawing
        pil_image = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
        draw = ImageDraw.Draw(pil_image)  # Create a drawing object

        # Get the bounding box of the text
        text_bbox = draw.textbbox((0, 0), text, font=font)
        left, top, right, bottom = text_bbox
        text_width = right - left  # Width of the text
        text_height = bottom - top  # Height of the text

        # Calculate the position for the text to be centered below the image
        text_x = x + (w - text_width) // 2
        text_y = y + h + margin  # Position text below the image

        text_position = (text_x, text_y)  # Position of the text

        # Draw the text on the image
        draw.text(text_position, text, font=font, fill='black')

        # Convert the PIL image back to OpenCV format
        frame = cv2.cvtColor(np.array(pil_image), cv2.COLOR_RGB2BGR)

    # Save the processed frame to the output folder
    processed_frame_path = os.path.join(processed_frames_folder, f"processed_frame_{frame_index}.jpg")
    cv2.imwrite(processed_frame_path, frame)  # Save the processed frame

    # Return the path of the processed frame
    return processed_frame_path

def process(image_path, output_path, text):
    frames_folder = 'doctor_frames'
    # Create a directory named "processed_frames" followed by a UUID
    uuid_dir = str(uuid.uuid4())
    processed_frames_folder = os.path.join(f"processed_frames_{uuid_dir}")  # Folder to store processed frames
    os.makedirs(processed_frames_folder, exist_ok=True)  # Create the processed frames folder
    audio_path = 'doctor.mp3'   # audio path

    try:
        frame_count = len(os.listdir(frames_folder))  # Count the existing frames
        # Process frames using multiprocessing
        processed_frames = []
        with multiprocessing.Pool() as pool:
            # Use multiprocessing to process frames in parallel
            processed_frames = pool.starmap(process_frame, [(i, image_path, frames_folder, processed_frames_folder, text) for i in range(frame_count)])

        # Rebuild the video from the processed frames
        fps = 30.0  # Get the frames per second of the original video
        frame_size = 1920, 1080  # Get the size of the frames
        processed_video_path = os.path.join(processed_frames_folder,'processed_video.mp4')  # Path to save the processed video
        out = cv2.VideoWriter(processed_video_path, cv2.VideoWriter_fourcc(*'mp4v'), fps, frame_size)  # Create a VideoWriter object

        for frame_path in processed_frames:
            frame = cv2.imread(frame_path)  # Load each processed frame
            out.write(frame)  # Write the frame to the output video

        out.release()  # Release the VideoWriter object

        # Add audio back using ffmpeg with compression (stay under 16MB)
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
            # Check final file size
            size_mb = os.path.getsize(output_path) / (1024 * 1024)
            print(f"Video created successfully: {output_path}")
            print(f"Final video size: {size_mb:.2f} MB")
        else:
            print(f"FFmpeg error: {result.stderr}")

    except Exception as e:
        print(f"An error occurred: {e}")  # Print the error message
    finally:
        # Clean up temporary files
        try:
            for file in os.listdir(processed_frames_folder):
                os.remove(os.path.join(processed_frames_folder, file))  # Remove each processed frame file
            os.rmdir(processed_frames_folder)  # Remove the processed frames directory
        except Exception as cleanup_error:
            print(f"Error during cleanup: {cleanup_error}")  # Print any cleanup errors

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()  # Create an argument parser
    parser.add_argument("image_path", help="Path to the input image file")  # Argument for the input image file path
    parser.add_argument("output_path", help="Path to the output video file")  # Argument for the output video file path
    parser.add_argument("text", help="Text to overlay on the video")  # Argument for the text to overlay
    args = parser.parse_args()  # Parse command-line arguments
    process(args.image_path, args.output_path, args.text)  # Call the process function with parsed arguments

