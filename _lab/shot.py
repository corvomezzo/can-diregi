# kullanım: python _lab/shot.py URL cikti.png [genislik yukseklik bekleme_ms js]
import sys
from playwright.sync_api import sync_playwright
u,o=sys.argv[1],sys.argv[2]; w=int(sys.argv[3]) if len(sys.argv)>3 else 1500; h=int(sys.argv[4]) if len(sys.argv)>4 else 1000
wait=int(sys.argv[5]) if len(sys.argv)>5 else 800; js=sys.argv[6] if len(sys.argv)>6 else None
with sync_playwright() as p:
    import glob,os
    ex=sorted(glob.glob(os.path.expanduser("~/AppData/Local/ms-playwright/chromium-*/chrome-win*/chrome.exe")))[-1]
    b=p.chromium.launch(executable_path=ex,args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"]); pg=b.new_page(viewport={"width":w,"height":h})
    pg.on("console",lambda m:print("C:",m.text.encode("ascii","replace").decode())); pg.on("pageerror",lambda e:print("E:",e))
    pg.goto(u); pg.wait_for_timeout(wait)
    if js: print(pg.evaluate(js)); pg.wait_for_timeout(400)
    pg.screenshot(path=o); b.close()
