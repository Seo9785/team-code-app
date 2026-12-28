사용 안내(사진, 영상) 만드는 도구. 2026-12-28부터 연말 장식 대신 볼링 레인 모양(금색과 남색)이다. 여러 도구는 `REPO=<저장소 위치>` 를 붙여 돌린다. 이름과 숫자는 모두 예시 자료다.
빈 폴더에 이 파일들과 `site-src/badge.js`, `docs/icons/logo.png`, `docs/icons/icon3-192.png`(이름은 icon.png)를 두고 `npm i qrcode-generator` 뒤에 (`srv.js`의 R은 저장소 위치)
1. `python3 build.py preview`, `mkdir f && node stills.js`, `python3 crop.py`, `node shots.js guide pg 2.5` : 쪽마다 사진 한 장 (PDF가 필요하면 `node pdf.js`)
2. `python3 music.py` (옛 캐럴 직접 편곡, fluidsynth 필요), 소리 크기를 맞춰 bgm2.wav (`ffmpeg -i bgm.wav -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 48000 bgm2.wav`)
3. `pip install supertonic` 뒤에 `python3 voice.py F2` : 읽는 목소리(voice_mem.wav, voice_op.wav)와 자막 시간(sub.json). 읽는 말은 voice.py 에 있다. 목소리는 Supertonic 3 (F2를 어린아이처럼 바꿈, rubberband가 든 ffmpeg 필요)
4. `node render.js 60 v60`, `bash mux.sh v60 guide mem` : guide.mp4. 글과 순서는 scenes.js. 한 장면만 다시: `node render.js 60 v60 br`

운영진용: `mkdir o && node op.js`, `python3 mkop.py`, `node shots.js guide_op po 2.5`, `SC=./scenes_op.js node render.js 60 v60o`, `bash mux.sh v60o guide_op op`
카톡 안내 화면(docs/start/)은 site-src/start.html 이 원본이고 build.py 가 만든다. 쪽 그림 p01~p22.webp 와 guide.mp4(720p)는 회원용을 바꾸면 다시 만들어 넣는다.
장면의 `pre` 안 `js:...` 와 동작의 `run:"..."` 은 예시 앱 화면 안에서 그대로 실행한다 (회원 화면에서 운영진이 참석자를 넣어 준 것처럼 보일 때 쓴다).

## 게임 시연 영상 (연말 분위기 아님)
- 장면 `scenes_game.js`, 읽는 말 `texts_game.json`, 그림 `art_game.js`, 음악 `music_game.py`(직접 지은 가락, 152 BPM 312박 = 123.15초).
- 만들기: `python3 voice_game.py F2` → `python3 music_game.py` → `node render_game.js 60 vg` → `bash mux.sh vg game game`.
- `node render_game.js 20 ck "" 1.6` 은 1.6초마다 한 장씩만 뽑아 빨리 확인한다. 장면 길이를 바꾸면 312박과 mux.sh 길이도 같이 바꾼다.

## 2026-12-28 회원용 영상
- 장면 17개, 258박 = 101.84초. `ONLY=mem python3 voice.py F2` 로 회원용 목소리만 만든다. 운영진용은 장면 15개, 226박 = 89.21초 (`ONLY=op`, `SC=./scenes_op.js`).
- 미리보기: `node render.js 20 ck2 "" 1.1`, `node board.js` 가 구성 그림 두 장을 만든다.
- 음악은 Suno 로 만든 88초 연주곡(저장소에 넣지 않음)이다. `music_loop.py` 로 되풀이할 곳을 찾고 `music_join.py` 로 12.47초를 이어 붙인 뒤 rubberband 로 152 BPM, 101.84초에 맞춘다(bgm_mem.wav). 운영진용은 이어 붙이지 않고 89.21초로만 맞춘다(bgm_op.wav).
- 다 만든 뒤 720p 30프레임으로 줄여 docs/start/guide.mp4 에, 5.3초 화면을 poster.jpg 에 넣는다.
