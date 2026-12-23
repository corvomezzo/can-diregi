# çoklu görüntü: python _lab/cek.py cikti-oneki "sorgu1" "sorgu2" ...   (sorgu: model.html? sonrası). W,H ortam değişkeni
import sys,os,glob
from playwright.sync_api import sync_playwright
W,H=int(os.environ.get('W',900)),int(os.environ.get('H',900)); ex=sorted(glob.glob(os.path.expanduser("~/AppData/Local/ms-playwright/chromium-*/chrome-win*/chrome.exe")))[-1]; P=os.environ.get('P','5190')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=ex,args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"]); fs=[]
    for i,q in enumerate(sys.argv[2:]):
        pg=b.new_page(viewport={"width":W,"height":H}); f=lambda m:print(i,m.text.encode('ascii','replace').decode()[:900]) if 'vite' not in m.text else None
        pg.on("console",f); pg.on("pageerror",lambda e:print(i,"HATA",str(e).encode('ascii','replace').decode()[:900])); pg.goto(f"http://localhost:{P}/_lab/ufleme-yol.html?{q}",wait_until="commit")
        try: pg.wait_for_function("window.hazir",timeout=40000)
        except Exception as e: print(i,'zaman asimi')
        o=f"{sys.argv[1]}-{i}.png"; pg.screenshot(path=o); fs.append(o); pg.close()
    b.close()
if len(fs)>1:
    from PIL import Image
    im=[Image.open(f) for f in fs]; n=len(im); c=min(n,int(os.environ.get('C',3))); r=-(-n//c); S=Image.new('RGB',(c*W,r*H))
    for i,m in enumerate(im): S.paste(m,((i%c)*W,(i//c)*H))
    S.save(sys.argv[1]+'.png')
else: os.replace(fs[0],sys.argv[1]+'.png')
