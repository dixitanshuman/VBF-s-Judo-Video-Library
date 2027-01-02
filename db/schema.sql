create table events (
  id int generated always as identity primary key,
  name text not null unique,
  slug text not null unique,
  year int not null
);
create table athletes (
  id int generated always as identity primary key,
  name text not null,
  state text not null default '',
  -- Filled from the sportswise roster. "current" athletes get a tile on the opening page.
  roster_id text unique,
  gender text check (gender in ('Female', 'Male')),
  level text check (level in ('Sub-Junior', 'Cadet', 'Junior', 'Senior')),
  weight_class text check (weight_class ~ '^[+-][0-9]{2,3}$'),
  current boolean not null default false,
  photo_key text unique,
  unique (name, state),
  check (not current or (gender is not null and level is not null and weight_class is not null))
);
create table matches (
  id int generated always as identity primary key,
  event_id int not null references events,
  athlete_id int not null references athletes,
  weight_class text not null check (weight_class ~ '^[+-][0-9]{2,3}$'),
  round text not null,
  contest_no int,
  mat text,
  opponent text not null,
  result text check (result in ('Won', 'Lost')),
  contest_seconds int check (contest_seconds >= 0),
  note text,
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  youtube_start int,
  youtube_end int,
  video_key text unique,
  video_bytes bigint,
  video_seconds real,
  video_at timestamptz,
  unique (event_id, athlete_id, weight_class, round),
  check (youtube_end > youtube_start)
);
create index on matches (athlete_id);
create table users (
  id int generated always as identity primary key,
  email text not null unique check (email = lower(email)),
  name text not null,
  role text not null default 'viewer' check (role in ('admin', 'viewer')),
  password_hash text not null,
  active boolean not null default true,
  -- Chosen on the settings page; empty until then. lib/prefs.ts holds the allowed values.
  language text,
  mode text,
  palette text,
  created_at timestamptz not null default now()
);
-- The library has exactly one admin; everyone else is a viewer.
create unique index one_admin on users (role) where role = 'admin';
-- user_id null: invitation for a new person. user_id set: password reset for that person.
create table invites (
  token_hash text primary key,
  role text not null check (role in ('admin', 'viewer')),
  user_id int references users on delete cascade,
  expires_at timestamptz not null
);
create table sessions (
  token_hash text primary key,
  user_id int not null references users on delete cascade,
  expires_at timestamptz not null
);
create table upload_keys (
  token_hash text primary key,
  user_id int not null unique references users on delete cascade,
  created_at timestamptz not null default now()
);
-- Keys for the Android home screen widget. They can only read the list of matches.
create table widget_keys (
  token_hash text primary key,
  user_id int not null references users on delete cascade,
  created_at timestamptz not null default now()
);
create index on widget_keys (user_id);
create table login_failures (
  email text not null,
  ip text not null,
  at timestamptz not null default now()
);
create index on login_failures (at);
