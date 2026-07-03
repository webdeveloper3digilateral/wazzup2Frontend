import shutil
import cv2
import textwrap
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import argparse
import os
import uuid

# Create a temporary folder for storing intermediate files
uuid_dir = str(uuid.uuid1())
temp_folder = f"audio_processing_{uuid_dir}"

temp_image = os.path.join(temp_folder, "image_temp.png")

def cut_image(image, output):
    image_path = image
    image = Image.open(image_path)

    # Define the crop area (left, upper, right, lower)
    crop_area = (217, 0, 1300, 1920)

    # Crop the image
    cropped_image = image.crop(crop_area)

    # Save the cropped image
    cropped_image.save(output)

def overlay_image_with_text(overlay_image_path, output_path, text1, text2, text3, text4):
    # Load the main image with Pillow
    image = Image.open("Assets/green2.jpg")

    # Create a drawing object
    draw = ImageDraw.Draw(image)

    # Load the font
    font_path = "Assets/ROBOTOCONDENSED-MEDIUM.TTF"  # Replace with the path to your font file
    font_path2 = "Assets/ROBOTOCONDENSED-SEMIBOLD.TTF"
    font_size1 = 55
    font_size2 = 45
    font_size3 = 33
    font_size4 = 33

    font1 = ImageFont.truetype(font_path2, font_size1)
    font2 = ImageFont.truetype(font_path2, font_size2)
    font3 = ImageFont.truetype(font_path, font_size3)
    font4 = ImageFont.truetype(font_path, font_size4)

    # Define the text position and color
    position = (248, 1410)
    position2 = (248, 1469)
    position3 = (248, 1525)
    position4 = (248, 1570)
    color = (89, 60, 109)
    color1 = (49, 0, 72)

    text1 = f"Dr. {text1}"
    draw.text(position, text1, font=font1, fill=color1)
    draw.text(position2, text2, font=font2, fill=color)

    # Wrap text3 to fit within 30 characters per line
    wrapped_text3 = textwrap.wrap(text3, width=30)
    line_spacing = 40
    current_position = position3[1]

    for line in wrapped_text3:
        draw.text((position3[0], current_position), line, font=font3, fill=color)
        current_position += line_spacing

    draw.text((position4[0], current_position), text4, font=font4, fill=color)

    # Convert the PIL image with text to an OpenCV image
    main_image = np.array(image)
    main_image = cv2.cvtColor(main_image, cv2.COLOR_RGB2BGR)

    # Load the overlay image
    overlay = cv2.imread(overlay_image_path, cv2.IMREAD_UNCHANGED)

    # Convert the main image to HSV color space
    hsv_image = cv2.cvtColor(main_image, cv2.COLOR_BGR2HSV)

    # Define the green color range in HSV
    # lower_green = np.array([30, 100, 100])
    # upper_green = np.array([85, 255, 255])
    
    lower_green = np.array([30, 40, 40])   # Lower bound of green (extended)
    upper_green = np.array([90, 255, 255]) # Upper bound of green

    # Create a mask for green regions
    mask = cv2.inRange(hsv_image, lower_green, upper_green)
    
    # Debugging: Save the mask for inspection
    # cv2.imwrite("debug_mask.jpg", mask)

    # Find contours of the green regions
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    for contour in contours:
        x, y, w, h = cv2.boundingRect(contour)

        # Resize the overlay image to fit the green region
        resized_overlay = cv2.resize(overlay, (w, h))
        
        # Debugging: Save the resized overlay
        # cv2.imwrite("debug_resized_overlay.jpg", resized_overlay)

        # Handle alpha channel for overlay
        if resized_overlay.shape[2] == 4:  # Check if overlay has an alpha channel
            alpha = resized_overlay[:, :, 3] / 255.0
            for c in range(3):  # Loop through BGR channels
                main_image[y:y+h, x:x+w, c] = (
                    alpha * resized_overlay[:, :, c] + (1 - alpha) * main_image[y:y+h, x:x+w, c]
                ).astype(np.uint8)
        else:
            # Fallback for no alpha channel
            for c in range(3):
                main_image[y:y+h, x:x+w, c] = np.where(mask[y:y+h, x:x+w] > 0,
                                                       resized_overlay[:, :, c],
                                                       main_image[y:y+h, x:x+w, c])
    # Save the final output
    cv2.imwrite(temp_image, main_image)
    cut_image(temp_image, output_path)

    # Clean up temporary files
    shutil.rmtree(temp_folder)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description='Overlay an image with text and another image based on color detection.')
    parser.add_argument('overlay_image_path', type=str, help ='Path to the overlay image')
    parser.add_argument('output_path', type=str, help='Path to save the output image')
    parser.add_argument('text1', type=str, help='Text for the first line')
    parser.add_argument('text2', type=str, help='Text for the second line')
    parser.add_argument('text3', type=str, help='Text for the third line')
    parser.add_argument('text4', type=str, help='Text for the fourth line')
    
    args = parser.parse_args()
    os.makedirs(temp_folder, exist_ok=True)
    overlay_image_with_text(args.overlay_image_path, args.output_path, args.text1, args.text2, args.text3, args.text4)


