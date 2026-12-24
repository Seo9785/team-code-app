연말 사용 안내(사진, 영상) 만드는 도구. 이름과 숫자는 모두 예시 자료다.
빈 폴더에 이 파일들과 `site-src/badge.js`, `docs/icons/logo.png`, `docs/icons/icon3-192.png`(이름은 icon.png)를 두고 `npm i qrcode-generator` 뒤에 (`srv.js`의 R은 저장소 위치)
1. `python3 build.py preview`, `mkdir f && node stills.js`, `python3 crop.py`, `node shots.js guide pg 2.5` : 쪽마다 사진 한 장 (PDF가 필요하면 `node pdf.js`)
2. `python3 music.py` (옛 캐럴 직접 편곡, fluidsynth 필요), 소리 크기를 맞춰 bgm2.wav (`ffmpeg -i bgm.wav -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 48000 bgm2.wav`)
3. `pip install supertonic` 뒤에 `python3 voice.py F2` : 읽는 목소리(voice_mem.wav, voice_op.wav)와 자막 시간(sub.json). 읽는 말은 voice.py 에 있다. 목소리는 Supertonic 3 (F2를 어린아이처럼 바꿈, rubberband가 든 ffmpeg 필요)
4. `node render.js 60 v60`, `bash mux.sh v60 guide mem` : guide.mp4. 글과 순서는 scenes.js. 한 장면만 다시: `node render.js 60 v60 br`

운영진용: `mkdir o && node op.js`, `python3 mkop.py`, `node shots.js guide_op po 2.5`, `SC=./scenes_op.js node render.js 60 v60o`, `bash mux.sh v60o guide_op op`
카톡 안내 화면(docs/start/)은 site-src/start.html 이 원본이고 build.py 가 만든다. 쪽 그림 p01~p21.webp 와 guide.mp4(720p)는 회원용을 바꾸면 다시 만들어 넣는다.
장면의 `pre` 안 `js:...` 와 동작의 `run:"..."` 은 예시 앱 화면 안에서 그대로 실행한다 (회원 화면에서 운영진이 참석자를 넣어 준 것처럼 보일 때 쓴다).
