-- The packing tables that have a tablet.
create table station (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create unique index station_name on station (workspace_id, name);

-- The people at the tables. They share a tablet, so each has a short number instead of an account.
create table person (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  pin text not null,
  may_pass integer not null default 0,
  left_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create unique index person_name on person (workspace_id, name) where left_at is null;

create table job (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  client text not null,
  closed_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index job_workspace on job (workspace_id, created_at);

-- What has to be on the box. A version never changes: a correction is a new version, and needs a new approval.
create table job_version (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  job_id text not null references job(id) on delete cascade,
  n integer not null,
  artwork text not null,
  barcode_format text not null,
  barcode_value text not null,
  codes text not null,
  rule text not null default '',
  amount integer,
  practice text,
  made_by text,
  made_by_name text not null,
  approved_by text,
  approved_by_name text,
  approved_at text,
  back_by_name text,
  back_why text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create unique index job_version_n on job_version (job_id, n);

create trigger job_version_fixed before update of job_id, n, artwork, barcode_format, barcode_value, codes, rule, amount, made_by, made_by_name on job_version
begin select raise(abort, 'a version can not be changed'); end;
create trigger job_version_approved_once before update on job_version when old.approved_at is not null
begin select raise(abort, 'an approved version can not be changed'); end;

-- One stretch of work at one table: from the first box, confirmed by two people, to the end.
create table run (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  job_id text not null references job(id) on delete cascade,
  version_id text not null references job_version(id) on delete cascade,
  station_id text not null references station(id),
  station_name text not null,
  packer text not null,
  first_a text not null,
  first_b text not null,
  first_read text not null,
  practice integer not null default 0,
  ended_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index run_job on run (workspace_id, job_id);

-- One line for each box. Lines are added and never changed.
create table box (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  run_id text not null references run(id) on delete cascade,
  job_id text not null,
  version_id text not null,
  n integer not null,
  verdict text not null check (verdict in ('pass', 'stop', 'look')),
  why text not null,
  read text not null,
  tries integer not null,
  packer text not null,
  at text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create unique index box_n on box (run_id, n);
create index box_job on box (workspace_id, job_id, at);
create trigger box_fixed before update on box begin select raise(abort, 'the log can not be changed'); end;

-- What a person did with a box: set aside, let through, looked at again, or the same box twice.
create table decision (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  box_id text not null unique references box(id) on delete cascade,
  what text not null check (what in ('aside', 'passed', 'again', 'repeat')),
  person text not null,
  reason text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create trigger decision_fixed before update on decision begin select raise(abort, 'the log can not be changed'); end;

-- Pictures are kept only when the plant asked for it.
create table box_picture (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  box_id text not null unique references box(id) on delete cascade,
  file text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create table choice (
  id text primary key,
  workspace_id text not null unique references organization(id) on delete cascade,
  keep_pictures integer not null default 0
);
