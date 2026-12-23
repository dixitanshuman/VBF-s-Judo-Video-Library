-- Step 1, run on STAGING: returns the whole catalogue as one JSON value.
select coalesce(json_agg(json_build_object(
  'event', e.name, 'slug', e.slug, 'year', e.year, 'athlete', a.name, 'state', a.state,
  'weight_class', m.weight_class, 'round', m.round, 'contest_no', m.contest_no, 'mat', m.mat, 'opponent', m.opponent,
  'result', m.result, 'contest_seconds', m.contest_seconds, 'note', m.note, 'youtube_id', m.youtube_id,
  'youtube_start', m.youtube_start, 'youtube_end', m.youtube_end, 'video_key', m.video_key,
  'video_bytes', m.video_bytes, 'video_seconds', m.video_seconds, 'video_at', m.video_at) order by m.id), '[]')
from matches m join events e on e.id = m.event_id join athletes a on a.id = m.athlete_id;
