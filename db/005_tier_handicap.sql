-- 티어 핸디 표: 아이언부터 챌린저까지 9칸과, 같은 티어 남자와 겨룰 때 여자에게 더하는 점수. 비어 있으면 앱의 기본 표를 쓴다
alter table public.club add column th jsonb check (th is null or coalesce(jsonb_typeof(th)='array' and jsonb_array_length(th)=10,false));
