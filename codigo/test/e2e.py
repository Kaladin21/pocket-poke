import json,subprocess,sys,io,random
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
srv=subprocess.Popen(['node','--input-type=module','-e','''import {route} from "/root/poke/test/real.mjs";import http from "http";http.createServer((q,r)=>{const j=route(q.url.slice(1).replace(/\\/$/,""));r.statusCode=j?200:404;r.end(JSON.stringify(j||{}))}).listen(8099,()=>console.log("ok"))'''],stdout=subprocess.PIPE);srv.stdout.readline()
import urllib.request
def blob(seed,s=60):
    r=random.Random(seed);im=Image.new('RGBA',(s,s));d=ImageDraw.Draw(im);c=tuple(r.randint(60,240) for _ in range(3));d.ellipse((4,s//4,s-4,s-1),fill=c);d.rectangle((s//3,s//2,s//3+3,s//2+5),fill='black');d.rectangle((s*2//3,s//2,s*2//3+3,s//2+5),fill='black');b=io.BytesIO();im.save(b,'PNG');return b.getvalue()
state={'fail':False}
def api(rt):
    if state['fail']: return rt.fulfill(status=503,headers={'access-control-allow-origin':'*'},body='x')
    p=rt.request.url.split('/v2/')[1]
    try: b=urllib.request.urlopen('http://localhost:8099/'+p).read();rt.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=b)
    except Exception as e: print('404',p);rt.fulfill(status=404,headers={'access-control-allow-origin':'*'},body='{}')
errs=[];miss=[];seen=set()
import os
def raw(r):
    u=r.request.url;H={'access-control-allow-origin':'*'}
    if '/Pokemon-3D-api/' in u:
        q=u.split('/models/opt/')[1];f='/tmp/p3d/models/opt/'+q;seen.add(q)
        if state.get('no3d'): return r.fulfill(status=404,headers=H,body='')
    else: f='/tmp/spr/'+u.split('/master/')[1] if '/master/' in u else '/x'
    if os.path.exists(f): return r.fulfill(status=200,headers=H,body=open(f,'rb').read(),content_type='image/gif' if f.endswith('gif') else 'image/png' if f.endswith('png') else 'application/octet-stream')
    if '/cries/' not in u: miss.append(u)
    r.fulfill(status=404,headers=H,body='')
def shot(p,n): p.wait_for_timeout(500);p.screenshot(path=f'/root/poke/test/{n}.png')
import atexit;atexit.register(srv.kill)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);cx=b.new_context(viewport={'width':390,'height':780},has_touch=True,accept_downloads=True)
    cx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file','blob','data')) else r.abort())
    cx.route('https://pokeapi.co/**',api)
    cx.route('https://raw.githubusercontent.com/**',raw)
    p=cx.new_page();p.set_default_timeout(12000);p.add_init_script('const R=requestAnimationFrame;window.requestAnimationFrame=f=>setTimeout(()=>R(f),180)');p.on('pageerror',lambda e:errs.append(str(e)));p.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'ERR_FAILED' not in m.text else None)
    U='file:///root/poke/index.html';p.goto(U);shot(p,'01new')
    C=lambda a:p.click(f'[data-a="{a}"]:not([disabled])',timeout=15000)
    C('roll');p.wait_for_selector('[data-a="ball:0"]')
    for i in range(3):C(f'ball:{i}')
    p.wait_for_function("document.querySelectorAll('.balls .m3 img').length>=2",timeout=30000);shot(p,'02balls');before=p.inner_text('.balls');p.reload();p.wait_for_selector('.balls em');assert p.inner_text('.balls')==before
    C('ball:1');p.fill('#nick','<b>Tito');C('adopt');C('go:opts');C('d3');C('go:home')
    try:p.wait_for_selector('#pet .ready',timeout=20000)
    except Exception:print('SIN3D',p.evaluate("document.querySelector('#pet').innerHTML.slice(0,300)"),errs[-3:])
    shot(p,'03home');bb=p.query_selector('#pet').bounding_box();p.mouse.move(bb['x']+bb['width']/2,bb['y']+bb['height']/2);p.mouse.down();p.mouse.move(bb['x']+bb['width']/2+110,bb['y']+30,steps=6);shot(p,'03spin');p.mouse.up()
    C('pat');C('bath');C('go:bag');shot(p,'04bag');C('use:oran-berry');C('go:shop');C('btab:med');C('buy:potion');shot(p,'05shop');C('go:home');C('go:stats');shot(p,'06stats');C('tutor');p.wait_for_selector('text=Recordar');shot(p,'07tutor');C('go:stats');C('go:home')
    C('play');p.mouse.move(100,150);shot(p,'08game')
    for i in range(60):p.mouse.move(40+(i*53)%310,150);p.wait_for_timeout(350)
    p.wait_for_selector('#pet',timeout=9000);C('go:opts');C('fast');C('snd');shot(p,'09opts')
    with p.expect_download() as d:C('exp')
    sv=json.load(open(d.value.path()));assert sv['nick']=='<b>Tito'
    C('go:home');C('go:train');shot(p,'10train');C('fight:0')
    def fight(snap=None):
        k=0
        while True:
            k+=1;assert k<900
            if p.query_selector('.foot [data-a^="go:"]'):return
            if snap and k==snap[1]:p.wait_for_function("document.querySelectorAll('.fig .m3').length>=1");p.wait_for_timeout(1500);shot(p,snap[0])
            m=p.query_selector('.mv[data-a^="mv:"]:not([disabled])');s=[x for x in p.query_selector_all('[data-a^="sw:"]') if 'Debilitado' not in x.inner_text()]
            try:
                if m:
                    ms=p.query_selector_all('.mv:not([disabled])');best=[x for x in ms if 'eficaz' in x.inner_text() and 'Poco' not in x.inner_text()] or [x for x in ms if 'Estado' not in x.inner_text()] or ms;best[0].click(timeout=500)
                elif s and 'Quién' in p.inner_text('#msg'):s[-1].click(timeout=500)
                else:p.click('#msg',timeout=500)
            except Exception:pass
            p.wait_for_timeout(40)
    fight(('11battle',30));shot(p,'12result')
    # mascota fuerte para recorrer la torre
    p.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('poke-pet',1);q.onsuccess=()=>{const t=q.result.transaction('s','readwrite'),o=t.objectStore('s');o.get('save').onsuccess=e=>{const s=JSON.parse(e.target.result);s.pet.iv=s.pet.iv.map(()=>31);s.pet.ev=[80,80,80,80,80,80];delete s.rules;s.gens=[0,1,2,3];s.pet.types=['normal'];s.pet.spr.f='x';s.pet.lvl=60;s.pet.exp=250000;s.pet.hp=30;s.energy=100;s.coins=9999;s.last=Date.now()+1;const j=JSON.stringify(s);localStorage.setItem('poke-pet-save',j);o.put(j,'save')};t.oncomplete=r}})""")
    p.reload();p.wait_for_selector('text=Partida actualizada',timeout=20000);p.wait_for_timeout(800);C('go:tower');shot(p,'13tower');C('enter');p.wait_for_selector('[data-a="duel"]');shot(p,'14lobby')
    p.reload();C('go:tower')
    for f in range(1,4):
        assert f'Piso {f} de 50' in p.inner_text('#bot');p.wait_for_timeout(1500);p.screenshot(path=f'/root/poke/test/14b{f}.png');C('duel');fight(('15tw',12) if f==1 else None);t=p.inner_text('#bot');assert 'superado' in t,t
        if f==1:shot(p,'16win')
        C('go:swap');C('sg:0');C('sr:1');
        if f==1:shot(p,'17swap')
        if f==2:p.reload();C('go:tower');C('sg:0');C('sr:1')
        n=p.inner_text('[data-a="sr:1"] b');C('trade' if f%2 else 'climb');p.wait_for_selector('[data-a="duel"]')
        if f%2:assert n in p.inner_text('[data-a="lead:1"]')
    shot(p,'18f7');C('go:home');shot(p,'19home')
    # rendirse reinicia
    C('go:tower');C('duel');p.wait_for_timeout(300)
    while not p.query_selector('[data-a="flee"]:not([disabled])'):p.click('#msg')
    C('flee');C('flee');assert 'desde el 1' in p.inner_text('#bot');C('go:home');C('go:tower');assert p.query_selector('[data-a="enter"]')
    # salto al piso 50, evolución, fallo de red
    C('enter');p.wait_for_selector('[data-a="duel"]')
    p.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('poke-pet',1);q.onsuccess=()=>{const t=q.result.transaction('s','readwrite'),o=t.objectStore('s');o.get('save').onsuccess=e=>{const s=JSON.parse(e.target.result);s.run.floor=50;s.bond=100;s.food=s.clean=s.mood=20;delete s.rules;s.gens=[0,1,2,3];s.pet.types=['normal'];s.pet.spr.f='x';s.pet.lvl=60;s.learn=['outrage'];s.last=Date.now()+1;const j=JSON.stringify(s);localStorage.setItem('poke-pet-save',j);o.put(j,'save')};t.oncomplete=r}})""")
    p.reload();C('go:tower');C('duel');fight();assert 'Conquistaste' in p.inner_text('#bot');C('go:fame');shot(p,'20fame');C('go:home')
    if p.query_selector('[data-a="go:learn"]'):C('go:learn');p.wait_for_selector('[data-a^="forget"]');shot(p,'21learn');C('forget:0')
    while not p.query_selector('#pet'):C('nolearn')
    if not p.query_selector('[data-a="go:stats"]'):C('nolearn')
    C('go:stats');p.wait_for_timeout(600);ev=p.query_selector('[data-a^="evolve"]:not([disabled])');print('evo',bool(ev))
    if ev:ev.click();p.wait_for_selector('text=¡Ahora es',timeout=9000);shot(p,'22evo');C('go:home')
    else:C('go:home')
    state['fail']=True;C('go:train');C('fight:3');p.wait_for_timeout(6000);shot(p,'23err');
    state['fail']=False
    if p.query_selector('.ov .btn.go'):p.click('.ov .btn.go')
    p.wait_for_selector('#msg');p.wait_for_function("document.querySelectorAll('.fig .ready').length==2",timeout=30000);p.set_viewport_size({'width':1280,'height':760});p.wait_for_timeout(2500);shot(p,'24desk')
    b.close()
srv.kill();print('modelos',len(seen),'faltan',set(miss));print('ERR',[e for e in errs if '503' not in e and '404' not in e][:8]);print('E2E OK')
