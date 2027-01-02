#!/bin/bash
# 시험용 DB를 띄우고 화면 연결 코드를 점검한 뒤 치운다. 사용: local_run.sh <postgrest 경로> [점검 명령]
cd "$(dirname "$0")/.."; P=$(mktemp -d /tmp/clubpg.XXXX); chown postgres $P; B=/usr/lib/postgresql/16/bin
trap 'kill $R 2>/dev/null; su postgres -c "$B/pg_ctl -D $P/d -m fast stop" >/dev/null; rm -rf "$P"' EXIT
su postgres -c "$B/initdb -D $P/d -A trust >/dev/null && $B/pg_ctl -D $P/d -o '-p $((5499+${N:-0})) -k $P' -l $P/log -w start" >/dev/null
S="psql -h $P -p $((5499+${N:-0})) -U postgres -v ON_ERROR_STOP=1 -q"
$S -f db/local_stub.sql 2>/dev/null; $S -f db/001_schema.sql; $S -f db/002_side_pins.sql; $S -f db/003_side_entry.sql; $S -f db/004_meal.sql; $S -f db/005_tier_handicap.sql; $S -f db/006_info_guest.sql ; $S -f db/007_push.sql; $S -f db/008_photos.sql; $S -f db/009_push_yes.sql; $S -f db/010_says.sql; $S -f db/011_ideas.sql; $S -f db/012_push_maker.sql; $S -f db/013_checks.sql ; $S -f db/014_nudge.sql ; $S -f db/015_bung_ever.sql ; $S -f db/016_captain.sql ; $S -f db/017_open_join.sql ; $S -f db/018_host_picks.sql ; $S -f db/019_birthday.sql ; $S -f db/020_meets.sql ; $S -f db/021_invite.sql ; $S -f db/022_meets_own.sql; $S -f db/023_meet_go.sql; $S -f db/024_plays.sql; $S -f db/025_bung_rsvp.sql; $S -f db/026_gear_ledger_eve.sql; $S -f db/027_own_scores.sql; $S -f db/028_ledger_auto.sql; $S -f db/029_push_keep.sql; $S -f db/030_side_hc.sql; $S -f db/031_avg_follow.sql; $S -f db/032_cover_own.sql; $S -f db/033_balls.sql; $S -f db/034_ball_bag.sql; $S -f db/035_gear_50.sql; $S -f db/036_my_throw.sql; $S -f db/037_my_throw_each.sql; $S -f db/038_my_throw_style.sql; $S -f db/039_ball_core.sql
$S <<'Q'
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(coalesce(nullif(current_setting('request.jwt.claims',true),'')::json->>'sub',current_setting('request.jwt.claim.sub',true)),'')::uuid $$;
insert into auth.users select ('00000000-0000-0000-0000-00000000000'||x)::uuid from generate_series(1,5) x;
insert into public.members(uid,n,a,op,status) values('00000000-0000-0000-0000-000000000001','운영',150,true,'ok'),('00000000-0000-0000-0000-000000000002','가',150,false,'ok'),('00000000-0000-0000-0000-000000000003','나',150,false,'ok'),('00000000-0000-0000-0000-000000000004','대기',null,false,'wait');
Q
PGRST_DB_URI="postgres://postgres@127.0.0.1:$((5499+${N:-0}))/postgres" PGRST_DB_SCHEMAS=public PGRST_DB_ANON_ROLE=anon PGRST_JWT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx PGRST_SERVER_PORT=$((5480+${N:-0})) $1 >/tmp/pgrst.log 2>&1 & R=$!
for i in $(seq 60); do curl -sf -o /dev/null http://127.0.0.1:$((5480+${N:-0}))/ && break; sleep .3; done
export CLUB_DB="host=127.0.0.1 port=$((5499+${N:-0})) user=postgres dbname=postgres"; timeout 165 ${2:-node tests/t_remote.js}
