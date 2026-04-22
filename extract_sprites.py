from PIL import Image
import os

def extract_sprites():
    input_path = r'C:\Users\Administrator\Downloads\Gemini_Generated_Image_ow2534ow2534ow25.png'
    output_dir = r'c:\Users\Administrator\Desktop\AlienInvasion  X\www\images'
    
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)

    img = Image.open(input_path).convert("RGBA")
    width, height = img.size
    
    rows = 4
    cols = 7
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
            
            # Rotate 180 degrees (right side 2 times) as requested
            sprite = sprite.rotate(180)
            
            # Trim the sprite
            bbox = sprite.getbbox()
            if bbox:
                sprite = sprite.crop(bbox)
            
            # Save the sprite
            sprite.save(os.path.join(output_dir, f'new_sprite_{r}_{c}.png'))
            print(f"Saved (Rotated 180): new_sprite_{r}_{c}.png")

if __name__ == "__main__":
    extract_sprites()
