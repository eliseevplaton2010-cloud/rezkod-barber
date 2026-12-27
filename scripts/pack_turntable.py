"""Pack the rendered turntable frames into compact sprite sheets for the web."""
from PIL import Image, ImageFilter
from pathlib import Path
import sys
root=Path(sys.argv[1])
w,h,n,cols=480,384,48,8
for palette in ('chrome','pink','lime'):
    sheet=Image.new('RGBA',(w*cols,h*(n//cols)))
    for i in range(n):
        with Image.open(root/'turntable'/f'{palette}-{i:02}.png') as frame:
            assert frame.size==(w,h), (palette,i,frame.size)
            frame=frame.convert('RGBA').transpose(Image.Transpose.ROTATE_180)
            sheet.paste(frame, (i%cols*w,i//cols*h))
    sheet.save(root/f'turntable-{palette}.webp',format='WEBP',quality=84,method=4,exact=True)
