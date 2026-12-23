-- Step 2, run on LIVE in one transaction, with step 1's result in place of :'data'.
-- Adds new matches and updates existing ones. It never deletes, and never touches accounts.
create temp table incoming on commit drop as
select * from json_to_recordset(:'data') as t(
  event text, slug text, year int, athlete text, state text, weight_class text, round text, contest_no int, mat text,
  opponent text, result text, contest_seconds int, note text, youtube_id text, youtube_start int, youtube_end int,
  video_key text, video_bytes bigint, video_seconds real, video_at timestamptz);

insert into events (name, slug, year) select distinct event, slug, year from incoming
on conflict (name) do update set slug = excluded.slug, year = excluded.year;

insert into athletes (name, state) select distinct athlete, state from incoming on conflict do nothing;

insert into matches as m (event_id, athlete_id, weight_class, round, contest_no, mat, opponent, result, contest_seconds,
  note, youtube_id, youtube_start, youtube_end, video_key, video_bytes, video_seconds, video_at)
select e.id, a.id, i.weight_class, i.round, i.contest_no, i.mat, i.opponent, i.result, i.contest_seconds,
  i.note, i.youtube_id, i.youtube_start, i.youtube_end, i.video_key, i.video_bytes, i.video_seconds, i.video_at
from incoming i join events e on e.name = i.event join athletes a on a.name = i.athlete and a.state = i.state
on conflict (event_id, athlete_id, weight_class, round) do update set
  contest_no = excluded.contest_no, mat = excluded.mat, opponent = excluded.opponent, result = excluded.result,
  contest_seconds = excluded.contest_seconds, note = excluded.note, youtube_id = excluded.youtube_id,
  youtube_start = excluded.youtube_start, youtube_end = excluded.youtube_end, video_key = excluded.video_key,
  video_bytes = excluded.video_bytes, video_seconds = excluded.video_seconds, video_at = excluded.video_at;
