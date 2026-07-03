import moviepy as mp
import sys
import argparse
import multiprocessing

# Get number of available cores
num_cores = multiprocessing.cpu_count()
# Optionally scale down to avoid full load
threads = max(1, int(num_cores * 0.75))
parser=argparse.ArgumentParser(description="Program to Place gifs onto the base image(Diwali 2025)")
parser.add_argument('--r_firstname',type=str,help="Reciever's First name")
parser.add_argument('--r_lastname',type=str,default='',help="Reciever's Last name")
parser.add_argument('--s_name',type=str,help="Sender's name")
parser.add_argument('--output',type=str,help="Path to Save .mp4")
args = parser.parse_args()
firstname = args.r_firstname.upper().strip()
lastname=args.r_lastname.upper().strip()
sender_name=args.s_name.strip()
output_path=args.output

if len(firstname)>17 or len(lastname)>17:
    sys.exit('Max 17 characters')
if len(sender_name)>30:
    sys.exit('Max 30 Chars')

# print(len(text)) #17 max chars
letter_image_clips = []
letter_image_clips_still=[]
j = 0

# Load base image
base_image = mp.ImageClip('bg (2).png')

# Measure one letter to calculate spacing
sample_image = mp.VideoFileClip(f'./appear/M.gif')
appear_duration=sample_image.duration
# print(appear_duration)
final_video_duration=(len(firstname+lastname)*appear_duration)+5
# print(len(firstname+lastname)*appear_duration)
# print(final_video_duration)
# w, h = sample_image.resized(0.5).size
firstname_size = len(firstname) * 35
lastname_size=len(lastname)*35
first_name_y=210
#Firstname X pos
diff = base_image.size[0] - firstname_size
firstnameletter_x = max(0,int(diff / 2))
#Lastname X pos
diff = base_image.size[0] - lastname_size
lastnameletter_x = max(0,int(diff / 2))
font_color='#F5D89C'

# print(letter_x)
# letter_y = int(base_image.size[1] / 2 - h / 2)  # vertically center
if lastname!='':

    for i in firstname:
        if i == " ":
            firstnameletter_x+=35
        else:
            image = mp.VideoFileClip(f'./appear/{i}.gif',has_mask=True)
            # print(letter_x)
            # print(j)
            # print(image.duration)
            
            image = image.with_position((firstnameletter_x-40, first_name_y)).with_start(j)
            last_image_ending=j+appear_duration
            image_still=mp.VideoFileClip(f'./loop/{i}.gif',has_mask=True)
            image_still=image_still.with_position((firstnameletter_x-40, first_name_y)).with_start(j+appear_duration).with_effects([mp.vfx.Loop(duration=final_video_duration-(j+appear_duration))])
            text_clip=mp.TextClip('./Rotunda-Regular.ttf',sender_name+'\n',font_size=36,color=font_color).with_position(('center',630)).with_duration(final_video_duration)
            fps=image.fps
            # print(fps)
            # print(image.duration)
            letter_image_clips.append(image)
            letter_image_clips_still.append(image_still)
            firstnameletter_x += int(35)  # move to next letter
            j += appear_duration  # sequential timing
    j=last_image_ending
    # letter_x = max(0,int(diff / 2))
    for i in lastname:
        if i == " ":
            lastnameletter_x+=35
        else:


            image = mp.VideoFileClip(f'./appear/{i}.gif',has_mask=True)
            # print(letter_x)
            # print(j)
            # print(image.duration)
            
            image = image.with_position((lastnameletter_x-40, 'center')).with_start(j)
            last_image_ending=j+appear_duration
            image_still=mp.VideoFileClip(f'./loop/{i}.gif',has_mask=True)
            image_still=image_still.with_position((lastnameletter_x-40, 'center')).with_start(j+appear_duration).with_effects([mp.vfx.Loop(duration=final_video_duration-(j+appear_duration))])
            # text_clip=mp.TextClip('./Fontspring-DEMO-4a-rotunda-regular.otf','Shailesh Naik',font_size=45,color=font_color).with_position(('center',630)).with_duration(final_video_duration)
            fps=image.fps
            # print(fps)
            # print(image.duration)
            letter_image_clips.append(image)
            letter_image_clips_still.append(image_still)
            lastnameletter_x += int(35)  # move to next letter
            j += appear_duration  # sequential timing

else:
    for i in firstname:
        if i == " ":
            firstnameletter_x+=35
        else:
            image = mp.VideoFileClip(f'./appear/{i}.gif',has_mask=True)
            # print(letter_x)
            # print(j)
            # print(image.duration)
            
            image = image.with_position((firstnameletter_x-40, 'center')).with_start(j)
            
            image_still=mp.VideoFileClip(f'./loop/{i}.gif',has_mask=True)
            image_still=image_still.with_position((firstnameletter_x-40, 'center')).with_start(j+appear_duration).with_effects([mp.vfx.Loop(duration=final_video_duration-(j+appear_duration))])
            text_clip=mp.TextClip('./Rotunda-Regular.ttf',sender_name+'\n',font_size=36,color=font_color).with_position(('center',630)).with_duration(final_video_duration)
            fps=image.fps
            # print(fps)
            # print(image.duration)
            letter_image_clips.append(image)
            letter_image_clips_still.append(image_still)
            firstnameletter_x += int(35)  # move to next letter
            j += appear_duration  # sequential timing
audio_clip=mp.AudioFileClip('indian-hindu-diwali-music-419361 (1).aac')
# Composite all letters over background
letters = mp.CompositeVideoClip([base_image, text_clip, *letter_image_clips,*letter_image_clips_still]).with_audio(audio_clip).with_duration(final_video_duration)
letters=letters.with_effects([mp.afx.AudioFadeIn("00:00:01"),mp.afx.AudioFadeOut('00:00:01')])

# Export
# import time
# cur=time.time()
# print(threads)
letters.write_videofile(
    output_path,
    fps=25,
    codec='libx264',
    audio_codec='aac',
    preset='veryfast',
    ffmpeg_params=['-pix_fmt', 'yuv420p', '-movflags', '+faststart'],
    logger=None,
    threads=int(threads)
)
# fin=time.time()
# print(f'Time Taken: {fin-cur}')