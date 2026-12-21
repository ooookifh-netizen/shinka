# Build index.html from src/ (run: python3 build.py)
import os
d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'src')
r=lambda f:open(os.path.join(d,f),encoding='utf-8').read()
m=r('part_main.js').replace('/*GROUP*/',r('part_group.js'))
ui=r('part_head.js')+m.replace("addEventListener('hashchange'",r('part_extra.js')+r('part_audio.js')+"\naddEventListener('hashchange'",1)+r('part_play.js')
open(os.path.join(os.path.dirname(d),'index.html'),'w',encoding='utf-8').write(r('shell.html').replace('/*LOGIC*/',r('logic.js')).replace('/*UI*/',ui))
print('built index.html')
