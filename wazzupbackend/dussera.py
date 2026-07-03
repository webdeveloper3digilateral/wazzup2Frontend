import cv2
from PIL import Image,ImageDraw,ImageFont
import sys
import numpy as np
import argparse
def overlay_image_with_text(overlay, output_path, text1):
    # Load the main image with Pillow
    image = Image.open("Assets/dussera_Temp.jpg")

    # Create a drawing object
    draw = ImageDraw.Draw(image)

    # Load the font
    font_path = "Assets/ROBOTOCONDENSED-MEDIUM.TTF"  # Replace with the path to your font file
    font_size1 = 100

    font1 = ImageFont.truetype(font_path, font_size1)


    # Define the text position and color
    

    color1 = (255, 255, 255)

    text1 = f"Dr. {text1}"
    text_bbox = draw.textbbox((0, 0), text1, font=font1)
    text_width = text_bbox[2] - text_bbox[0]
    image_width, _ = image.size
    x = (image_width - text_width) / 2
    position = (x, 1535)
    # Draw the text onto the image
    draw.text(position, text1, font=font1, fill=color1)
    # Convert the PIL image with text to an OpenCV image
    main_image = np.array(image)
    main_image = cv2.cvtColor(main_image, cv2.COLOR_RGB2BGR)

    # Load the overlay image, first remove background and add grey background
    
    # add_grey_background(overlay_image_path, temp_overlay_path)

    # Convert the main image to HSV color space
    hsv_image = cv2.cvtColor(main_image, cv2.COLOR_BGR2HSV)

    # Define the green color range in HSV
    lower_green = np.array([30, 40, 40])   # Lower bound of green (extended)
    upper_green = np.array([90, 255, 255]) # Upper bound of green

    # Create a mask for green regions
    mask = cv2.inRange(hsv_image, lower_green, upper_green)
    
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
    cv2.imwrite(output_path, main_image)
# Max 19 chars
def main(overlay_path,text,output_path):
    if len(text) <= 19:
        image=cv2.imread(overlay_path)
        height,width,_=image.shape
        print(overlay_path)
        print(f'Original image {height=}, {width=}')
        gray_image=cv2.cvtColor(image,cv2.COLOR_BGR2GRAY)
        face_cascade=cv2.CascadeClassifier('Assets/haarcascade_frontalface_alt2.xml')

        faces=face_cascade.detectMultiScale(gray_image,scaleFactor=1.06,     # try 1.05 for more precision (slower, but fewer misses)
    minNeighbors=10,      # increase (5–8) to reduce false positives
     )    # ignore very small detections

        print(f'{faces=}')
        # print(image.shape)
        if len(faces)==1:
            (x, y, w, h) = faces[0]
            print(f'face width/ image width is {w/width}')
            if w/width>=0.7:
                new_x = max(0, x - int(w * 0.6))       # wider crop
                new_w = min(image.shape[1],int(w * 2.2))                   # more width for ears/shoulders
                new_y = max(0, y - int(h * 0.2))       # move up slightly
                # print(new_w-new_x)
                # new_h = min(abs(new_w-new_x),int(h * 1.75))                   # double height (to include shoulders)
                # print(f'{new_w=},{new_h=},{new_x=},{new_y=}')

                # Crop safely within image bounds
                face_roi = image[new_y:new_y+new_w, new_x:new_x+new_w]
                height,width,_=face_roi.shape
                # print(overlay_path)
                print(f'Cropped image {height=}, {width=}')
                # if width/height<1.0:
                #     sys.exit('Image width is lower than height')
                # cv2.imwrite('cropped.jpg',face_roi)
                # print(face_roi.shape)
            else:
                new_x = max(0, x - int(w * 0.6))       # wider crop
                new_w = min(image.shape[1],int(w * 2.2))                   # more width for ears/shoulders
                new_y = max(0, y - int(h * 0.5))       # move up slightly
                # print(new_w-new_x)
                new_h = min(abs(new_w-new_x),int(h * 1.75))                   # double height (to include shoulders)
                print(f'{new_w=},{new_h=},{new_x=},{new_y=}')

                # Crop safely within image bounds
                face_roi = image[new_y:new_y+new_w, new_x:new_x+new_w]
                height,width,_=face_roi.shape
                # print(overlay_path)
                print(f'Cropped image {height=}, {width=}')
                # if width/height<1.0:
                #     sys.exit('Image width is lower than height')
                # cv2.imwrite('cropped.jpg',face_roi)
                # print(face_roi.shape)


        else:
            
            sys.exit(f'no face or multiple faces detected {overlay_path}')

        overlay=face_roi
        # name_text='Priyanka Hemanft Jain'
        overlay_image_with_text(overlay,output_path,text)
    else:
        sys.exit('Text is greater than 19 characters')
if __name__=='__main__':
    parser=argparse.ArgumentParser(description='Program to crop a headshot from the input image and draw text for (Dussera) Template')
    parser.add_argument('overlay_image_path', type=str, help='Path to the overlay image')  # ← Image first
    parser.add_argument('name_text', type=str, help='Name text')                           # ← Name second
    parser.add_argument('output_path', type=str, help='Path to save the output image')
    args = parser.parse_args()

    main(args.overlay_image_path, args.name_text, args.output_path)

    # print(len(args.name_text))
