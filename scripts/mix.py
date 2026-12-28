"""Build independent Phase 3 audio cues from the local production masters."""
import subprocess as sp
from pathlib import Path
out = Path("public/audio")
out.mkdir(exist_ok=True, parents=True)
def cut(source, name, start, length, gain, fade=.05, stereo=False):
    sp.run(['ffmpeg','-v','error','-y','-ss',str(start),'-t',str(length),'-i',str(source),
        '-af',f'volume={gain}dB,afade=t=in:d=0.01,afade=t=out:st={length-fade}:d={fade}',
        '-ar','32000','-ac',str(2 if stereo else 1),'-b:a','128k' if stereo else '80k',str(out/(name+'.mp3'))],check=True)
raw=Path('output/audio')
for name,start,duration in [('search',0,17),('rush',17,19),('dawn',36,13.96)]:
    cut(raw/'moon.wav',name,start,duration,-2,.48,True)
for name,start,duration in [('night',0,16),('steel',0,1.75),('steps',.78,.55),('door',.44,2.8),('gears',0,2.3),('v0',0,2.68)]:
    cut(raw/(name+'.wav'),name,start,duration,0)
cut('output/audition/791.wav','thanks',0,2.2,0)
