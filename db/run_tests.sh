#!/bin/bash
# 시험용 DB에 001부터 끝까지 올리고 test.sql 과 play_test.sql 을 돌린다. FAIL 과 PASS 개수를 보여 준다
cd "$(dirname "$0")/.."; P=$(mktemp -d /tmp/clubt.XXXX); chown postgres $P; B=/usr/lib/postgresql/16/bin; N=$((5599+${N:-0}))
trap 'su postgres -c "$B/pg_ctl -D $P/d -m fast stop" >/dev/null; rm -rf "$P"' EXIT
su postgres -c "$B/initdb -D $P/d -A trust >/dev/null && $B/pg_ctl -D $P/d -o '-p $N -k $P' -l $P/log -w start" >/dev/null
S="psql -h $P -p $N -U postgres -v ON_ERROR_STOP=1 -q"; $S -f db/local_stub.sql 2>/dev/null; for f in db/0*.sql; do $S -f $f || exit 1; done
cat db/test.sql db/play_test.sql | $S >$P/out 2>&1; grep -E "FAIL|ERROR" $P/out; echo "PASS $(grep -c PASS $P/out), FAIL $(grep -cE 'FAIL|ERROR' $P/out)"
