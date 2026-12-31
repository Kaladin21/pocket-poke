import sys,os
from playwright.sync_api import sync_playwright
kind=sys.argv[1];yaw=float(sys.argv[2]);pre=sys.argv[3];R=f'/tmp/p3d/models/opt/{kind}/'
ids=[a for a in sys.argv[4].split(',')] if len(sys.argv)>4 else [str(i) for i in range(1,810) if os.path.exists(R+f'{i}.glb')]
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def h(r):
        u=r.request.url
        if '/m/' in u:return r.fulfill(body=open('/tmp/p3d/models/opt/'+u.split('/m/')[1],'rb').read())
        if u.endswith('.js'):return r.fulfill(content_type='text/javascript',body=open('/root/poke/test/audit.js').read())
        r.fulfill(content_type='text/html',body='<body style="margin:0"></body><script src="/a.js"></script>')
    N=98
    for k in range(0,len(ids),N):
        p=b.new_page(viewport={'width':1540,'height':860});p.on('console',lambda m:print(m.text[:150]) if m.type=='error' else 0);p.on('pageerror',lambda e:print('PE',str(e)[:300]));p.route('**/*',h);p.set_default_timeout(100000);p.goto('http://x.test/');p.wait_for_function('window.ok',timeout=8000)
        e=p.evaluate('([a,y,k])=>sheet(a,y,k)',[ids[k:k+N],yaw,kind]);print(k,e,flush=True);p.query_selector('canvas').screenshot(path=f'/root/poke/test/{pre}{k//N}.png');p.close()
