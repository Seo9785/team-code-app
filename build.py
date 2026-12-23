#!/usr/bin/env python3
"""site-src 를 합쳐 docs/ (GitHub Pages) 를 만든다. 사용: python3 build.py"""
import base64,sys,hashlib,json,re,pathlib
R=pathlib.Path(__file__).parent;S=R/'site-src';D=R/'docs'
URL='https://qowqslcjtbfknkhqmjzb.supabase.co';KEY='sb_publishable_k53MqR4F6-N_TBHp1YCGmQ_yBl9FGCG'
app=(S/'app.js').read_text().replace('/*__BADGE__*/',(S/'badge.js').read_text().split('if(typeof module')[0])
if 'preview' in sys.argv:
    h=(S/'index.html').read_text().replace('__LOGO__','data:image/png;base64,'+base64.b64encode((D/'icons/logo.png').read_bytes()).decode()).replace('<script src="app.js"></script>','<script>\n'+app+'</script>');(R/'tests/preview.html').write_text(h);sys.exit()
def cut(s,t):
    global app
    i=app.index(s);j=app.index(t,i);app=app[:i]+app[j:]
cut('/* 미리보기용 예시 자료','function boot(');cut('const localStore=','let tt,did')
app=app.replace('st||localStore(seed())','st');cut('window.claude?.hot?.snapshot','if(LIVE)gate();');app=app[:app.index('if(LIVE)gate();')]+'gate();\n}\n'
assert 'seed(' not in app and 'localStore' not in app and 'claude' not in app
h=(S/'index.html').read_text()
h=re.sub(r'<div id="pv">.*?</div></div>\n','',h,flags=re.S);h=re.sub(r'<meta name="claude:search".*?>\n','',h);h=re.sub(r'#pv\{.*\n','',h)
assert '#pv' not in h and 'id="who"' not in h
h=h.replace('<title>Team CODE 앱 미리보기</title>','<title>Team CODE</title>').replace('initial-scale=1">','initial-scale=1,viewport-fit=cover">')
csp=f"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; font-src https://cdn.jsdelivr.net; img-src 'self' data:; connect-src 'self' {URL} {URL.replace('https','wss')} https://cdn.jsdelivr.net; base-uri 'none'; form-action 'self'; object-src 'none'"
h=h.replace('<title>',f'''<meta http-equiv="Content-Security-Policy" content="{csp}">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#1c1810">
<meta name="description" content="Team CODE 볼링 클럽 회원용 앱">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icons/icon3-192.png"><link rel="apple-touch-icon" href="icons/apple3-180.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Team CODE"><meta name="apple-mobile-web-app-status-bar-style" content="black">
<title>''',1)
h=h.replace('</style>','nav{padding-bottom:env(safe-area-inset-bottom)}.ins{width:100%;max-width:460px;margin:auto auto 0;border:0;border-radius:24px 24px 0 0;padding:24px 20px calc(20px + env(safe-area-inset-bottom));background:var(--card);color:var(--ink)}.ins::backdrop{background:rgb(0 0 0/.65)}.ins ol{list-style:none;margin:18px 0;padding:0;display:grid;gap:18px}.ins li{display:flex;gap:14px;align-items:flex-start}.ins svg{flex:none;width:46px;height:46px;padding:11px;border-radius:12px;background:var(--key);color:var(--gold)}#inst{margin-bottom:14px}\n</style>')
h=h.replace('__LOGO__','icons/logo.png')
files={'config.js':f"window.CLUB={json.dumps({'url':URL,'key':KEY})};\n",'remote.js':(S/'remote.js').read_text(),'pwa.js':(S/'pwa.js').read_text(),'app.js':app}
h=h.replace('<script src="app.js"></script>',''.join(f'<script src="{x}"></script>' for x in['config.js','supabase-2.57.4.js','remote.js','pwa.js','app.js']))
files['index.html']=h
files['manifest.webmanifest']=json.dumps({'id':'./','name':'Team CODE','short_name':'Team CODE','description':'Team CODE 볼링 클럽 회원용 앱','lang':'ko','start_url':'./','scope':'./','display':'standalone','orientation':'portrait','background_color':'#0c0d10','theme_color':'#1c1810','icons':[{'src':'icons/icon3-192.png','sizes':'192x192','type':'image/png'},{'src':'icons/icon3-512.png','sizes':'512x512','type':'image/png'},{'src':'icons/mask3-512.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},ensure_ascii=False,indent=1)
for k,v in files.items():(D/k).write_text(v)
L=['./','config.js','supabase-2.57.4.js','remote.js','pwa.js','app.js','manifest.webmanifest','icons/logo.png','icons/icon3-192.png']
sw=(S/'sw.js').read_text().replace('__FILES__',json.dumps(L));ver=hashlib.sha256(''.join(files.values()).encode()+sw.encode()).hexdigest()[:10]
(D/'sw.js').write_text(sw.replace('__VER__',ver));(D/'.nojekyll').write_text('');print('ok',ver)
