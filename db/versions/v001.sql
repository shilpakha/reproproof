-- Supabase provides auth.users, auth.uid(), authenticated and anon.
create schema rp;
revoke all on schema rp from public;
grant usage on schema rp to authenticated;
set local search_path = rp, pg_catalog;

create domain digest64 as text check(value ~ '^[0-9a-f]{64}$');
create domain token_id as text check(value ~ '^[A-Za-z0-9_-]{1,100}$');
create domain locator as jsonb check (
  jsonb_typeof(value)='object' and octet_length(value::text)<=1024 and (
    (value ? 'testId' and value - 'testId'='{}' and jsonb_typeof(value->'testId')='string' and length(value->>'testId') between 1 and 100)
    or (value ?& array['role','name'] and value - 'role' - 'name'='{}'
      and value->>'role' in ('button','textbox','checkbox','combobox','link','option')
      and jsonb_typeof(value->'name')='string' and length(value->>'name') between 1 and 200)
  )
);

create table cases (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users,
 title text not null check(length(trim(title)) between 1 and 200),
 current_version int not null default 1 check(current_version>0),
 updated_at timestamptz not null default now(), deleted_at timestamptz,
 unique(id,owner_id)
);
create index cases_owner on cases(owner_id,updated_at desc);
create table revisions (
 id uuid primary key default gen_random_uuid(),
 case_id uuid not null references cases on delete cascade,
 insert_tx xid8 not null default pg_current_xact_id(),
 version int not null check(version>0),
 parent_id uuid, merged_from_id uuid,
 revision_type text not null default 'manual' check(revision_type in ('manual','merged','restored','minimized')),
 change_summary varchar(300), fixture_id token_id not null, seed token_id not null,
 capture_browser_version varchar(64) not null, spec_hash digest64 not null,
 unique(case_id,version), unique(case_id,id),
 foreign key(case_id,parent_id) references revisions(case_id,id),
 foreign key(case_id,merged_from_id) references revisions(case_id,id),
 check((version=1)=(parent_id is null)),
 check((revision_type='merged')=(merged_from_id is not null))
);
alter table cases add foreign key(id,current_version) references revisions(case_id,version)
 deferrable initially deferred;
create table steps (
 revision_id uuid references revisions on delete cascade,
 position smallint check(position between 1 and 200),
 action text not null check(action in ('click','fill','select','check','navigate')),
 locator locator not null, safe_value varchar(500), elapsed_ms int check(elapsed_ms>=0),
 safe_route token_id, error_category token_id, primary key(revision_id,position),
 check((action in ('fill','select'))=(safe_value is not null)),
 check(action<>'navigate' or (safe_route is not null and locator ? 'testId'))
);
create table assertions (
 revision_id uuid primary key references revisions on delete cascade,
 checkpoint token_id not null, target locator not null,
 expected varchar(500) not null, observed varchar(500) not null,
 check(trim(expected)<>'' and trim(observed)<>'' and expected<>observed)
);
create table runners (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users,
 allowed_fixtures token_id[] not null check(cardinality(allowed_fixtures)>0),
 pairing_digest digest64 unique, pairing_expires_at timestamptz,
 credential_digest digest64 unique, revoked_at timestamptz, last_seen timestamptz,
 check((pairing_digest is null)=(pairing_expires_at is null)),
 check(num_nonnulls(pairing_digest,credential_digest)=1)
);
create index runners_owner on runners(owner_id);
create table jobs (
 id uuid primary key default gen_random_uuid(), revision_id uuid not null references revisions on delete cascade,
 runner_id uuid references runners, baseline_group_id uuid,
 requested_sha text not null check(requested_sha ~ '^[a-f0-9]{40}$'),
 requested_purpose text not null check(requested_purpose in ('base','fixed','candidate')),
 kind text not null check(kind in ('run','minimize')),
 status text not null default 'queued' check(status in ('queued','running','completed','failed','cancelled')),
 request_id uuid not null, payload_hash digest64 not null, unique(revision_id,request_id),
 lease_generation int not null default 0 check(lease_generation>=0), expires_at timestamptz,
 check(status<>'running' or (runner_id is not null and expires_at is not null and lease_generation>0)),
 check((kind='minimize')=(baseline_group_id is not null)),
 check((kind='minimize')=(requested_purpose='candidate'))
);
create index pending on jobs(status,expires_at) where status in ('queued','running');
create index by_runner on jobs(runner_id);
create index by_baseline on jobs(baseline_group_id);
create table run_groups (
 id uuid primary key default gen_random_uuid(), job_id uuid not null references jobs on delete cascade,
 lease_generation int not null, candidate_number int not null default 0,
 retained_positions smallint[] not null check(cardinality(retained_positions) between 1 and 200),
 purpose text not null check(purpose in ('base','fixed','candidate')),
 git_sha text not null check(git_sha ~ '^[a-f0-9]{40}$'),
 browser_version varchar(64) not null, config_hash digest64 not null, spec_hash digest64 not null,
 unique(job_id,lease_generation,candidate_number),
 check(case when purpose='candidate' then candidate_number between 1 and 30 else candidate_number=0 end)
);
alter table jobs add foreign key(baseline_group_id) references run_groups;
create table attempts (
 group_id uuid references run_groups on delete cascade, ordinal smallint check(ordinal between 1 and 5),
 checkpoint token_id, resolved_target locator, safe_actual varchar(500),
 outcome text not null check(outcome in ('match','pass','different','invalid')),
 duration_ms int not null check(duration_ms>=0), primary key(group_id,ordinal)
);
create table artifacts (
 id uuid primary key default gen_random_uuid(), revision_id uuid not null references revisions on delete cascade,
 private_path text unique not null check(private_path ~ '^[a-z0-9_-]+/[a-z0-9_-]+[.](json|zip|png)$'),
 digest digest64 not null
);
create index artifact_revision on artifacts(revision_id);
create table cleanups (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users,
 case_id uuid unique, status text not null check(status in ('pending','failed','completed')),
 foreign key(case_id,owner_id) references cases(id,owner_id) on delete set null (case_id)
);
create index cleanup_owner on cleanups(owner_id);
create table security_events (
 id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete set null,
 request_id uuid not null, event_type text not null check(event_type in
 ('VALIDATION_FAILED','UNAUTHORIZED_ACCESS','PAYLOAD_LIMIT_EXCEEDED','RATE_LIMIT_EXCEEDED','UNAPPROVED_TARGET','UNSUPPORTED_ACTION')),
 severity text not null check(severity in ('low','medium','high')),
 resource_type token_id not null, reason_code token_id not null
);
create index event_user on security_events(user_id);

do $$
declare t text;
begin
 foreach t in array array['cases','revisions','steps','assertions','runners','jobs',
   'run_groups','attempts','artifacts','cleanups','security_events'] loop
   execute format('alter table rp.%I add created_at timestamptz not null default now()',t);
   execute format('alter table rp.%I enable row level security',t);
 end loop;
end $$;
create index event_retention on security_events(created_at);
create index claim_queue on jobs(created_at) where status='queued';

create function revision_guard() returns trigger language plpgsql set search_path=rp,pg_catalog as $$
begin
 if tg_op='UPDATE' then raise exception 'Immutable revision data'; end if;
 if tg_op='DELETE' then
  if exists(select from cases where id=old.case_id) then raise exception 'Delete the case instead'; end if;
  return old;
 end if;
 if exists(select from revisions where id in (new.parent_id,new.merged_from_id) and version>=new.version)
 then raise exception 'Invalid ancestor'; end if;
 return new;
end $$;
create trigger revision_guard before insert or update or delete on revisions
 for each row execute function revision_guard();

create function enforce_complete() returns trigger language plpgsql set search_path=rp,pg_catalog as $$
begin
 if exists(select from revisions where id=new.id) and
   (not exists(select from assertions where revision_id=new.id)
    or not coalesce((select count(*)=max(position) from steps where revision_id=new.id),false))
 then raise exception 'A revision needs one assertion and contiguous steps'; end if;
 return null;
end $$;
create constraint trigger complete after insert on revisions deferrable initially deferred
 for each row execute function enforce_complete();

create function child_guard() returns trigger language plpgsql set search_path=rp,pg_catalog as $$
begin
 if tg_op='DELETE' and not exists(select from revisions where id=old.revision_id) then return old; end if;
 if tg_op='INSERT' and exists(select from revisions where id=new.revision_id
   and insert_tx=pg_current_xact_id()) then return new; end if;
 raise exception 'Edit through a new revision';
end $$;
create trigger step_guard before insert or update or delete on steps for each row execute function child_guard();
create trigger assertion_guard before insert or update or delete on assertions for each row execute function child_guard();

create function check_job() returns trigger language plpgsql set search_path=rp,pg_catalog as $$
begin
 if new.status in ('queued','running') and not exists(
   select from revisions r join cases c on c.id=r.case_id
   where r.id=new.revision_id and c.deleted_at is null and
   (new.runner_id is null or exists(select from runners w where w.id=new.runner_id
     and w.owner_id=c.owner_id and w.revoked_at is null and w.credential_digest is not null
     and r.fixture_id=any(w.allowed_fixtures))))
 then raise exception 'Unavailable case or runner'; end if;
 if new.kind='minimize' and new.status in ('queued','running') and not exists(
   select from run_groups g join jobs j on j.id=g.job_id
   where g.id=new.baseline_group_id and j.revision_id=new.revision_id
    and g.git_sha=new.requested_sha and g.purpose='base' and j.status='completed'
    and g.lease_generation=j.lease_generation
    and (select count(*) from attempts where group_id=g.id and outcome='match')=5)
 then raise exception 'Baseline required'; end if;
 return new;
end $$;
create trigger job_guard before insert or update on jobs for each row execute function check_job();

create function claim(worker uuid) returns setof jobs language sql set search_path=rp,pg_catalog as $$
 update jobs set runner_id=worker,status='running',lease_generation=lease_generation+1,
   expires_at=clock_timestamp()+interval '90 seconds'
 where id=(select j.id from jobs j join revisions r on r.id=j.revision_id
   join cases c on c.id=r.case_id join runners w on w.owner_id=c.owner_id
   where w.id=worker and w.revoked_at is null and w.credential_digest is not null
   and r.fixture_id=any(w.allowed_fixtures) and c.deleted_at is null
   and (j.status='queued' or (j.status='running' and j.expires_at<=clock_timestamp()))
   order by j.created_at,j.id limit 1 for update of j skip locked) returning *
$$;

create function result_guard() returns trigger language plpgsql set search_path=rp,pg_catalog as $$
declare j jobs; g run_groups; a assertions; positions smallint[];
begin
 if tg_table_name='run_groups' then g:=new;
 else select * into strict g from run_groups where id=new.group_id; end if;
 select * into strict j from jobs where id=g.job_id for update;
 if j.status<>'running' or j.expires_at<=clock_timestamp() or j.lease_generation<>g.lease_generation
    or not exists(select from runners where id=j.runner_id and revoked_at is null)
    or g.purpose<>j.requested_purpose or g.git_sha<>j.requested_sha
 then raise exception 'Stale or incompatible run'; end if;
 if tg_table_name='run_groups' then
  select array_agg(position order by position) into positions from steps where revision_id=j.revision_id
    and (g.purpose<>'candidate' or position=any(g.retained_positions));
  if positions is distinct from g.retained_positions or (g.purpose<>'candidate' and
    g.spec_hash<>(select spec_hash from revisions where id=j.revision_id))
  then raise exception 'Invalid action subset or spec'; end if;
 else
  select * into strict a from assertions where revision_id=j.revision_id;
  new.outcome:=case when new.checkpoint is distinct from a.checkpoint or new.resolved_target is distinct from a.target
    or new.safe_actual is null then 'invalid' when new.safe_actual=a.expected then 'pass'
    when new.safe_actual=a.observed then 'match' else 'different' end;
 end if;
 return new;
end $$;
create trigger group_guard before insert on run_groups for each row execute function result_guard();
create trigger attempt_guard before insert on attempts for each row execute function result_guard();

-- Browser roles have no write privileges. Backend grants are a separate integration step.
revoke all on all tables in schema rp from public,anon,authenticated;
revoke execute on all functions in schema rp from public,anon,authenticated;
grant select on cases,revisions,steps,assertions,jobs,run_groups,attempts,cleanups to authenticated;
grant select(id,owner_id,last_seen,revoked_at,allowed_fixtures) on runners to authenticated;
create policy owned on cases for select to authenticated using(owner_id=(select auth.uid()) and deleted_at is null);
create policy owned on runners for select to authenticated using(owner_id=(select auth.uid()));
create policy owned on cleanups for select to authenticated using(owner_id=(select auth.uid()));
create policy owned on revisions for select to authenticated using(exists(select from cases where id=case_id));
create policy owned on steps for select to authenticated using(exists(select from revisions where id=revision_id));
create policy owned on assertions for select to authenticated using(exists(select from revisions where id=revision_id));
create policy owned on jobs for select to authenticated using(exists(select from revisions where id=revision_id));
create policy owned on run_groups for select to authenticated using(exists(select from jobs where id=job_id));
create policy owned on attempts for select to authenticated using(exists(select from run_groups where id=group_id));
reset search_path;

set local search_path=rp,pg_catalog;
create function promote(case_key uuid, actor uuid, expected_version int, next_version int)
returns void language plpgsql set search_path=rp,pg_catalog as $$
begin
 update cases c set current_version=next_version,updated_at=clock_timestamp()
 where c.id=case_key and c.owner_id=actor and c.deleted_at is null
 and current_version=expected_version and next_version>expected_version
 and exists(select from revisions child join revisions parent on parent.id=child.parent_id
   where child.case_id=c.id and child.version=next_version and parent.version=expected_version);
 if not found then raise exception 'Stale or inaccessible revision' using errcode='P0412'; end if;
end $$;

create function verified(base_id uuid, fixed_id uuid, actor uuid)
returns boolean language sql stable set search_path=rp,pg_catalog as $$
 select exists(
  select from run_groups b join jobs j on j.id=b.job_id
  join revisions r on r.id=j.revision_id join cases c on c.id=r.case_id
  join jobs k on k.revision_id=r.id join run_groups f on f.job_id=k.id
  where b.id=base_id and f.id=fixed_id and c.owner_id=actor and c.deleted_at is null
   and r.version=c.current_version and j.status='completed' and k.status='completed'
   and b.purpose='base' and f.purpose='fixed' and b.git_sha<>f.git_sha
   and b.lease_generation=j.lease_generation and f.lease_generation=k.lease_generation
   and b.spec_hash=f.spec_hash and b.config_hash=f.config_hash and b.browser_version=f.browser_version
   and (select count(*) from attempts where group_id=b.id and outcome='match')=5
   and (select count(*) from attempts where group_id=f.id and outcome='pass')=5
 )
$$;
create function begin_cleanup(case_key uuid,actor uuid) returns uuid
language plpgsql set search_path=rp,pg_catalog as $$
declare receipt uuid;
begin
 update cases set deleted_at=coalesce(deleted_at,now()) where id=case_key and owner_id=actor;
 if not found then raise exception 'Case unavailable'; end if;
 update jobs set status='cancelled',lease_generation=lease_generation+1
 where revision_id in (select id from revisions where case_id=case_key) and status in ('running','queued');
 insert into cleanups(owner_id,case_id,status) values(actor,case_key,'pending')
 on conflict(case_id) do update set case_id=excluded.case_id returning id into receipt;
 return receipt;
end $$;
revoke execute on all functions in schema rp from public,authenticated,anon;
alter table public.reproproof_version enable row level security;
revoke all on public.reproproof_version from public,authenticated,anon;
reset search_path;
