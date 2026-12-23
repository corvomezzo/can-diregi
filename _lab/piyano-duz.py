# tek seferlik düzeltme betiği (yamayı stdin'den python olarak alır)
import sys
p='src/calgi/piyano.js'; s=open(p,encoding='utf8').read()
def r(a,b,adet=None):
    global s
    c=s.count(a)
    if c==0 or (adet and c!=adet): raise SystemExit(f'BULUNAMADI ({c}): {a[:90]}')
    s=s.replace(a,b)
exec(sys.stdin.read()); open(p,'w',encoding='utf8').write(s); print('tamam')
