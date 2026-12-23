연말 사용 안내(PDF, 영상) 만드는 도구. 이름과 숫자는 모두 예시 자료다.
빈 폴더에 이 파일들과 `site-src/badge.js`, `docs/icons/logo.png`를 두고 `npm i qrcode-generator` 뒤에 (`srv.js`의 R은 저장소 위치)
1. `python3 build.py preview`, `mkdir f && node stills.js`, `node pdf.js` : guide.pdf
2. `python3 music.py` (옛 캐럴 직접 편곡, fluidsynth 필요), 소리 크기를 맞춰 bgm2.wav
3. `node render.js 60 v60`, `bash mux.sh` : guide.mp4. 글과 순서는 scenes.js. 한 장면만 다시: `node render.js 60 v60 br`
