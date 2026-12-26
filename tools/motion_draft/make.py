"""모션 시안 한 장을 만든다. 사용: python3 build.py preview && python3 tools/motion_draft/make.py 나올파일.html"""
import re,sys,pathlib
H=pathlib.Path(__file__).parent;h=(H.parents[1]/'tests/preview.html').read_text()
def r(a,b):
    global h
    assert h.count(a)==1,(a[:60],h.count(a));h=h.replace(a,b)
h=re.sub(r'<div id="pv">.*?</div></div>\n',lambda m:(H/'bar.html').read_text(),h,count=1,flags=re.S)
r('<title>Team CODE 앱 미리보기</title>','<title>클럽 앱 모션 시안</title>')
h=re.sub(r'<meta name="claude:search".*?>',lambda m:'<meta name="claude:search" content="볼링 클럽 Team CODE 앱에 움직임을 넣은 시안. 위쪽 버튼을 누르면 시작 로고, 포커 카드, 뽑기, 팀 빙고, 보스전, 에버 흐름, 시즌 결산의 움직임이 나온다. 검정과 금색 폰 화면, 예시 자료. Bowling club app motion prototype.">',h,count=1)
r("K='teamcode-preview-12'","K='teamcode-motion-draft'")
i=h.index('\n</style>');h=h[:i]+'''
body{max-width:480px;margin-inline:auto}#pv{position:sticky;top:0;z-index:9;border-bottom:1px solid var(--line)}#pv .in{display:block;padding:8px 0}.mb_{display:flex;gap:6px;overflow-x:auto;padding:3px 16px;scrollbar-width:none}.mb_ button{flex:none;min-height:44px;padding:0 14px;font-size:15px;color:var(--ink)}.mb_ button.on{background:var(--gold);color:var(--on)}#mt{padding:6px 16px 0;font-size:14px;line-height:1.4;min-height:46px}
header{position:relative!important;top:0!important}nav{max-width:480px;margin-inline:auto}'''+h[i:]
i=h.index('<div id="splash"');j=h.index('\n',i);sp=h[i:j]
r('<body>\n',"<body>\n<script>try{localStorage.removeItem('teamcode-motion-draft');localStorage.removeItem('tc-boss');localStorage.setItem('tc-guide-m1','1');localStorage.setItem('tc-news-m1','2026-12-27b')}catch(e){}</script>\n")
J=(H/'demo.js').read_text().replace('window.SPL_',repr(re.sub(r'data:image/png;base64,[A-Za-z0-9+/=]+','@@',sp))+".replaceAll('@@',document.querySelector('#logo img').src)")
r('if(LIVE)gate();else window',J+'\nif(LIVE)gate();else window')
pathlib.Path(sys.argv[1]).write_text(h);print(len(h))
