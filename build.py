#!/usr/bin/env python3
"""site-src 를 합쳐 docs/ (GitHub Pages) 를 만든다. 사용: python3 build.py"""
import base64,sys,hashlib,json,re,pathlib
R=pathlib.Path(__file__).parent;S=R/'site-src';D=R/'docs'
URL='https://qowqslcjtbfknkhqmjzb.supabase.co';KEY='sb_publishable_k53MqR4F6-N_TBHp1YCGmQ_yBl9FGCG'
app=(S/'app.js').read_text().replace('/*__MOTION__*/',(S/'motion.js').read_text()).replace('/*__PLAY__*/',(S/'play.js').read_text()+(S/'how.js').read_text()).replace('/*__DOGAM__*/',(S/'dogam.js').read_text()).replace('/*__BAG__*/',(S/'bag.js').read_text()).replace('/*__SIM__*/',(S/'sim.js').read_text()).replace('/*__BADGE__*/',(S/'badge.js').read_text().split('if(typeof module')[0]).replace('/*__QR__*/',(S/'qr.js').read_text().split('if(typeof module')[0])
if 'preview' in sys.argv:
    h=(S/'index.html').read_text().replace('__LOGO__','data:image/png;base64,'+base64.b64encode((D/'icons/logo.png').read_bytes()).decode()).replace('<script src="app.js"></script>','<script>\n'+app.replace('icons/rules.webp','data:image/webp;base64,'+base64.b64encode((D/'icons/rules.webp').read_bytes()).decode())+'</script>');(R/'tests/preview.html').write_text(h);sys.exit()
def cut(s,t):
    global app
    i=app.index(s);j=app.index(t,i);app=app[:i]+app[j:]
cut('/* 미리보기 놀이 */','/* 미리보기 놀이 끝 */');cut('/* 미리보기용 예시 자료','function boot(');cut('const localStore=','let tt,did')
app=app.replace('st||localStore(seed())','st');cut('window.claude?.hot?.snapshot','if(LIVE)gate();');app=app[:app.index('if(LIVE)gate();')]+'gate();\n}\n'
assert 'localPlay' not in app and 'seed(' not in app and 'localStore' not in app and 'claude' not in app
assert 'howB=' in app and 'playBox=' in app and 'dgAct=' in app and 'bagAct=' in app and 'simM=' in app and 'DOGAM' not in app and 'BAGSEED' not in app  # 설명 창이 빠진 채 올라가 게임 탭이 멈춘 적이 있다 (2026-12-28 고침)
h=(S/'index.html').read_text()
h=re.sub(r'<div id="pv">.*?</div></div>\n','',h,flags=re.S);h=re.sub(r'<meta name="claude:search".*?>\n','',h);h=re.sub(r'#pv\{.*\n','',h)
assert '#pv' not in h and 'id="who"' not in h
h=h.replace('<title>Team CODE 앱 미리보기</title>','<title>Team CODE</title>').replace('initial-scale=1">','initial-scale=1,viewport-fit=cover">')
csp=f"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; font-src https://cdn.jsdelivr.net; img-src 'self' data: blob: {URL}; connect-src 'self' {URL} {URL.replace('https','wss')} https://cdn.jsdelivr.net; base-uri 'none'; form-action 'self'; object-src 'none'"
h=h.replace('<title>',f'''<meta http-equiv="Content-Security-Policy" content="{csp}">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#1c1810">
<meta name="description" content="Team CODE 볼링 클럽 회원용 앱">
<meta property="og:title" content="Team CODE 앱"><meta property="og:description" content="우리 클럽 일정, 팀, 점수를 한곳에서 봐요"><meta property="og:image" content="https://seo9785.github.io/team-code-app/start/og.jpg">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icons/icon3-192.png"><link rel="apple-touch-icon" href="icons/apple3-180.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Team CODE"><meta name="apple-mobile-web-app-status-bar-style" content="black">
<title>''',1)
h=h.replace('</style>','nav{padding-bottom:env(safe-area-inset-bottom)}.ins{width:100%;max-width:460px;margin:auto auto 0;border:0;border-radius:24px 24px 0 0;padding:24px 16px calc(16px + env(safe-area-inset-bottom));background:var(--card);color:var(--ink)}.ins::backdrop{background:rgb(0 0 0/.65)}.ins ol{list-style:none;margin:16px 0;padding:0;display:grid;gap:16px}.ins li{display:flex;gap:12px;align-items:flex-start}.ins svg{flex:none;width:46px;height:46px;padding:11px;border-radius:12px;background:var(--key);color:var(--gold)}#inst{margin-bottom:12px}\n</style>')
h=h.replace('__LOGO__','icons/logo.png')
# 올린 직후에는 서버가 파일마다 10분까지 옛것을 줄 수 있어서, 새 app.js 가 옛 모양(CSS)과 함께 열린 적이 있다 (2026-12-30).
# 모양의 번호가 다르면 app.js 가 새 모양을 받아 갈아입힌다. 화면을 다시 열지 않아서 적던 점수는 그대로다
css=re.search(r'<style>(.*?)</style>',h,re.S).group(1);cv=hashlib.sha256(css.encode()).hexdigest()[:10];h=h.replace('<style>',f'<style data-c="{cv}">',1)
app+=f"""(async()=>{{const s=document.querySelector('style[data-c]')||document.querySelector('style');if(!s||s.dataset.c==='{cv}')return;
  for(let i=0;i<5;i++){{try{{const r=await fetch('index.html?c={cv}'+i,{{cache:'no-store'}}),n=r.ok&&new DOMParser().parseFromString(await r.text(),'text/html').querySelector('style[data-c="{cv}"]');if(n){{s.textContent=n.textContent;s.dataset.c='{cv}';return}}}}catch(e){{}}await new Promise(r=>setTimeout(r,4000))}}}})();
"""
files={'config.js':f"window.CLUB={json.dumps({'url':URL,'key':KEY})};\n",'remote.js':(S/'remote.js').read_text(),'pwa.js':(S/'pwa.js').read_text(),'app.js':app}
h=h.replace('<script src="app.js"></script>',''.join(f'<script src="{x}"></script>' for x in['config.js','supabase-2.57.4.js','remote.js','pwa.js','app.js']))
files['index.html']=h
files['manifest.webmanifest']=json.dumps({'id':'./','name':'Team CODE','short_name':'Team CODE','description':'Team CODE 볼링 클럽 회원용 앱','lang':'ko','start_url':'./','scope':'./','display':'standalone','orientation':'portrait','background_color':'#0c0d10','theme_color':'#1c1810','icons':[{'src':'icons/icon3-192.png','sizes':'192x192','type':'image/png'},{'src':'icons/icon3-512.png','sizes':'512x512','type':'image/png'},{'src':'icons/mask3-512.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},ensure_ascii=False,indent=1)
for k,v in files.items():(D/k).write_text(v)
# 카톡으로 보내는 안내 화면 (docs/start/). 그림과 영상은 tools/guide 로 만든 것
P=['표지','처음 할 일 세 가지','안드로이드 폰에 깔기','아이폰에 깔기','가입하기','앱 둘러보기','정기전 참석과 참가비','벙 참석과 벙 만들기','폰 알림','팀과 레인','내 점수 적기','티어 뱃지','티어 핸디','개인 사이드','토너먼트','게임 규칙 설명 버튼','응원과 한마디','랭킹과 내 기록','업적 뱃지','맞대결과 시즌 결산','자주 묻는 것','마무리와 QR']
(D/'start/index.html').write_text((S/'start.html').read_text().replace('__PAGES__',''.join((f'<a href="start/#slot">' if i in(3,22) else '')+f'<img src="start/p{i:02d}.webp" width="810" height="1440" loading="lazy" alt="{i}쪽 {t}">'+('</a>' if i in(3,22) else '') for i,t in enumerate(P,1))))
(D/'start/start.js').write_text((S/'start.js').read_text())
L=['./','config.js','supabase-2.57.4.js','remote.js','pwa.js','app.js','manifest.webmanifest','icons/logo.png','icons/rules.webp','icons/icon3-192.png','icons/badge.png']
sw=(S/'sw.js').read_text().replace('__FILES__',json.dumps(L));ver=hashlib.sha256(''.join(files.values()).encode()+sw.encode()).hexdigest()[:10]
(D/'sw.js').write_text(sw.replace('__VER__',ver));h=re.sub(r'<script src="(config|remote|pwa|app)\.js"',rf'<script src="\1.js?v={ver}"',h);(D/'index.html').write_text(h.replace('<html lang="ko">',f'<html lang="ko" data-ver="{ver}">',1));(D/'.nojekyll').write_text('');print('ok',ver)
