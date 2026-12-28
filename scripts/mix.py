"""Offline stereo print. Inputs in output/audio. Time in seconds, levels in dBFS."""
import json,subprocess as sp
import numpy as np
from functools import lru_cache
rate=32000
mix=np.zeros((56*rate,2),np.float32)
@lru_cache(None)
def load(name):
    buf=sp.check_output(['ffmpeg','-v','error','-i','output/audio/'+name+'.wav','-f','f32le','-ac','2','-ar',str(rate),'-'])
    return np.frombuffer(buf,dtype='<f4').reshape(-1,2)
def cue(name,start,level,offset=0,length=60,pan=0,fade=.02,out=.1,envelope=None):
    pos=round(start*rate)
    data=load(name)[round(offset*rate):round((offset+length)*rate)][:len(mix)-pos].copy()
    t=np.arange(len(data))/rate
    data*=min(.88/np.max(np.abs(data)),10**(level/20)/np.sqrt(np.mean(data*data)))
    data*=np.minimum(1,np.minimum(t/fade,(len(data)/rate-t)/out))[:,None]
    if envelope is not None:data*=envelope[pos:pos+len(data),None]
    data*=[1-max(0,pan),1+min(0,pan)]
    mix[pos:pos+len(data)]+=data
timeline=np.arange(len(mix))/rate
duck=np.ones(len(mix))
for i,(at,role,_) in enumerate(json.load(open('src/lines.json'))):
    name='v'+str(i)
    cue(name,at,-18.8,pan=.1 if role else -.1,fade=.004,out=.028)
    cue(name,at+.087,-40,pan=-.33 if role else .33)
    stop=at+len(load(name))/rate
    duck=np.minimum(duck,np.interp(timeline,[at-.29,at,stop-.1,stop+.42],[1,.46,.46,1]))
cue('moon',0,-21,0,10.26,out=1.62,envelope=duck)
cue('moon',15.92,-20.5,10.17,fade=1.41,out=1.28,envelope=duck)
cue('night',0,-45,length=14,fade=1,out=2)
cue('night',36,-39,fade=3,out=3)
cue('night',50,-40,fade=2,out=2)
cue('door',2.11,-24,length=2.41,out=.33)
cue('steps',9.05,-19,pan=.45)
cue('steps',14.4,-18,offset=.74,length=2.94,pan=.29)
cue('gears',17.1,-23)
cue('gears',21.92,-26)
for i in range(6):
    cue('steel',18.46+i*1.84-.44,-30 if i in (2,4) else -24,length=1.8,pan=.3*(-1)**i,out=.36)
for at in [29.17,29.99]:
    cue('steps',at,-19,.78,.52)
cue('gears',35.36,-23,length=2.7)
cue('door',35.94,-20)
for at in [6.28,38.92]:
    cue('steps',at,-30,length=3.14)
print('raw peak',abs(mix).max())
mix=.96*np.tanh(mix*1.28)
sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(rate),'-i','-','-c:a','libmp3lame','-b:a','128k','public/audio/moon.mp3'],input=mix.astype('<f4').tobytes(),check=True)
