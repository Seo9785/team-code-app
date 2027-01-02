-- 2027-01-02 더한 것: 볼도감 공마다 코어 그림. 비공개 보관함 balls 의 파일 이름(.webp 앞)이고, 같은 코어를 쓰는 공끼리 한 그림을 함께 쓴다.
-- 비어 있으면 앱이 예시 모양을 그리고 예시라고 알린다. 운영진이 공을 고쳐도(ball_save) 이 칸은 그대로 남는다
alter table public.balls add column cpic text not null default '' check (cpic ~ '^[a-z0-9]{0,40}$');
