# VSCO-2-CE ve FreePats (ikisi de CC0) ses örneklerini indirir, kısaltır, tek kanallı mp3 yapar, perdesini ölçer
import urllib.request, urllib.parse, subprocess, os, json, sys
import numpy as np
from concurrent.futures import ThreadPoolExecutor
V="https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/"; G="https://raw.githubusercontent.com/freepats/spanish-classical-guitar/master/samples/"
N={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
def m(n,o=0):
    return N[n[:-1]]+12*(int(n[-1])+1+o)
J=[]
for n in "G3 C4 E4 A4 C5 E5 A5".split(): J.append(("keman",m(n),V+"Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_%s_f.wav"%n,3.2))
for n in "C2 G2 D3 A3 E4".split(): J.append(("viyola",m(n,1),V+"Strings/Viola Section/susvib/ViolaEns_susvib_%s_v2_1.wav"%n,3.2))
for n in "C1 G1 D2 A2 E3".split(): J.append(("cello",m(n,1),V+"Strings/Cello Section/susvib/susvib_%s_v3_1.wav"%n,3.4))
for n in "F#0 A#0 D1 E1 A1 E2".split(): J.append(("kontrbas",m(n,1),V+"Strings/Solo Contrabass/SusVib/BKCtbss_SusVib_%s_v3_rr1.wav"%n,3.4))
for n in "E2 A2 D3 G3 B3 E4 A4 E5".split(): J.append(("gitar",m(n),G+n+".flac",3.6))
for k in (4,8,12,16,20,24,28,32,36,40): J.append(("piyano",21+2*k if k<44 else 108,V+"Keys/Upright Piano/Player_dyn2_rr1_%03d.wav"%k,3.6))
for n in "C3 E3 A3 E4 A4 E5".split(): J.append(("flut",m(n,1),V+"Woodwinds/Flute/susvib/LDFlute_susvib_%s_v1_1.wav"%n,3.0))
for n in "F2 C3 G3 D4 A4".split(): J.append(("trompet",m(n,1),V+"Brass/Trumpet/sus/Sum_SHTrumpet_sus_%s_v3_rr1.wav"%n,2.8))
os.makedirs("public/ses",exist_ok=True); os.makedirs("_lab/ham",exist_ok=True)
def f0(x,sr,guess):
    x=x[int(.35*sr):int(.35*sr)+16384]; x=x-x.mean(); n=len(x); F=np.fft.rfft(x*np.hanning(n),2*n); r=np.fft.irfft(abs(F)**2)[:n]
    lo,hi=int(sr/(guess*1.09)),int(sr/(guess*.92))+2; k=lo+int(np.argmax(r[lo:hi])); a,b,c=r[k-1],r[k],r[k+1]; d=.5*(a-c)/(a-2*b+c) if (a-2*b+c) else 0
    # oktav denetimi: yarım ve iki kat gecikmedeki güç
    return sr/(k+d), r[k]/r[0], (r[int(round(k/2))]/r[0]), (r[min(n-1,2*k)]/r[0])
def do(j):
    a,mid,u,dur=j; ext=u.rsplit('.',1)[1]; h="_lab/ham/%s-%d.%s"%(a,mid,ext)
    if not os.path.exists(h):
        d=urllib.request.urlopen(urllib.parse.quote(u,safe=":/"),timeout=90).read(); open(h,"wb").write(d)
    raw=subprocess.run(["ffmpeg","-v","error","-i",h,"-ac","1","-ar","44100","-f","f32le","-"],capture_output=True).stdout
    x=np.frombuffer(raw,np.float32).copy(); e=np.abs(x); th=e.max()*.02; s=max(0,int(np.argmax(e>th))-200); x=x[s:s+int(dur*44100)]
    fo=int(.35*44100); x[-fo:]*=np.linspace(1,0,fo)**1.5; x[:120]*=np.linspace(0,1,120)
    rms=np.sqrt((x[:44100]**2).mean()); x*=min(.12/rms,.95/np.abs(x).max())
    g=440*2**((mid-69)/12); q=f0(x,44100,g); o="public/ses/%s-%d.mp3"%(a,mid)
    subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar","44100","-ac","1","-i","-","-b:a","72k",o],input=x.astype(np.float32).tobytes(),check=True)
    return a,mid,round(1200*np.log2(q[0]/g),1),round(float(q[1]),2),round(float(q[2]),2),os.path.getsize(o)
with ThreadPoolExecutor(8) as ex: R=list(ex.map(do,J))
D={}
for r in R:
    print(*r); D.setdefault(r[0],[]).append([r[1],r[2]])
json.dump(D,open("src/ses-haritasi.json","w")); print("toplam KB",sum(r[5] for r in R)//1024)
