import sys,os,glob
from playwright.sync_api import sync_playwright
ex=sorted(glob.glob(os.path.expanduser("~/AppData/Local/ms-playwright/chromium-*/chrome-win*/chrome.exe")))[-1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=ex,args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"]); pg=b.new_page()
    pg.on("console",lambda m:print(m.text[:500]) if 'vite' not in m.text else None); pg.on("pageerror",lambda e:print("HATA",str(e)[:900], (e.stack or '')[:900]))
    pg.goto("http://localhost:5190/_lab/ufleme-denetim.html",wait_until="commit")
    try: pg.wait_for_function("window.hazir",timeout=120000); print(pg.evaluate("window.sonuc"))
    except Exception as e: print('zaman asimi')
    b.close()
