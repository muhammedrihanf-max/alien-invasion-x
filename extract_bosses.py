from PIL import Image
import os

def extract_bosses():
    input_path = r'C:\Users\Administrator\Downloads\Gemini_Generated_Image_xr9pxxr9pxxr9pxx.png'
    output_dir = r'c:\Users\Administrator\Desktop\AlienInvasion  X\www\images'
    
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)

    img = Image.open(input_path).convert("RGBA")
    width, height = img.size
    
    rows = 3
    cols = 4
    cell_w = width // cols
    cell_h = height // rows

    for r in range(rows):
        for c in range(cols):
            left = c * cell_w
            top = r * cell_h
            right = left + cell_w
            bottom = top + cell_h
            
            sprite = img.crop((left, top, right, bottom))
            
            # Simple White to Transparent
            datas = sprite.getdata()
            new_data = []
            for item in datas:
                if item[0] > 240 and item[1] > 240 and item[2] > 240:
                    new_data.append((255, 255, 255, 0))
                else:
                    new_data.append(item)
            
            sprite.putdata(new_data)
            
            # Rotate 90 degrees clockwise (RIGHT) to face DOWN
            # Pointy bit is on the right, so 90 deg clockwise makes it the bottom.
            sprite = sprite.rotate(-90, expand=True)
            
            # Trim the sprite
            bbox = sprite.getbbox()
            if bbox:
                sprite = sprite.crop(bbox)
            
            # Save the sprite
            sprite.save(os.path.join(output_dir, f'high_rank_boss_{r}_{c}.png'))
            print(f"Saved (High-Rank Boss): high_rank_boss_{r}_{c}.png")

if __name__ == "__main__":
    extract_bosses()
