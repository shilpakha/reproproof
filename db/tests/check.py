"""Run only against a disposable PostgreSQL cluster with CREATEDB and CREATEROLE."""
import os
import subprocess
from uuid import uuid4
import psycopg
from psycopg import sql, errors
from sqlalchemy.engine import make_url

admin = make_url(os.environ["TEST_DATABASE_URL"])
name = "rp_test_" + uuid4().hex[:12]
with psycopg.connect(os.environ["TEST_DATABASE_URL"], autocommit=True) as root:
    root.execute(sql.SQL("create database {}").format(sql.Identifier(name)))
url = admin.set(database=name).render_as_string(hide_password=False)
db = psycopg.connect(url, autocommit=True)
q = db.execute
q("""
do $$ begin
 if not exists(select from pg_roles where rolname='authenticated') then create role authenticated; end if;
 if not exists(select from pg_roles where rolname='anon') then create role anon; end if;
end $$;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as
$$select current_setting('request.jwt.claim.sub',true)::uuid$$;
grant usage on schema auth to authenticated;
""")
for _ in range(2):
    subprocess.run(["alembic","upgrade","head"],check=True,env=dict(os.environ,DATABASE_URL=url))
assert q("select version_num from public.reproproof_version").fetchone()==("rp003",)
assert q("select public,file_size_limit from storage.buckets").fetchall()==[(False,5242880)]
print(q("show server_version").fetchone())
q("set search_path=rp,pg_catalog")
def reject(stmt, error=errors.RaiseException, args=None):
    try:
        q(stmt, args)
    except error as exc:
        if error is errors.ProgrammingError:
            assert exc.sqlstate == "P0412"
        return
    raise AssertionError(stmt)

assert q("select count(*) from pg_tables where schemaname='rp' and rowsecurity").fetchone()==(11,)
a,b,c,r,w,j,g=[uuid4() for _ in range(7)]
q("insert into auth.users values(%s),(%s)",(a,b))
case="insert into cases(id,owner_id,title) values(%s,%s,'Checkout')"
reject(case,errors.ForeignKeyViolation,(c,a))
rev="""insert into revisions(id,case_id,version,fixture_id,seed,capture_browser_version,spec_hash)
 values(%s,%s,1,'demo','cart','130',repeat('f',64))"""
reject("with x as ("+case+" returning id) "+rev,args=(c,a,r,c))
with db.transaction():
    q(case,(c,a))
    q(rev,(r,c))
    q("""insert into steps(revision_id,position,action,locator)
      values(%s,1,'click','{"testId":"buy"}')""",(r,))
    q("""insert into assertions(revision_id,checkpoint,target,expected,observed)
      values(%s,'total','{"testId":"total"}','900','1000')""",(r,))
    for action,loc in [('unknown','{"testId":"buy"}'),('click','{"testId":"buy","unknown":1}')]:
        try:
            with db.transaction():
                q("insert into steps(revision_id,position,action,locator) values(%s,2,%s,%s)",(r,action,loc))
        except errors.CheckViolation:
            continue
        raise AssertionError('invalid input allowed')
reject("update assertions set expected='1'")
reject("delete from steps")
q("""insert into runners(id,owner_id,allowed_fixtures,credential_digest)
 values(%s,%s,'{demo}',repeat('a',64))""",(w,a))
job="""insert into jobs(id,revision_id,requested_sha,requested_purpose,kind,request_id,payload_hash)
 values(%s,%s,repeat('a',40),'base','run',%s,repeat('a',64))"""
q(job,(j,r,j))
reject(job,errors.UniqueViolation,(uuid4(),r,j))
with psycopg.connect(url) as second:
    with db.transaction():
        assert q("select id from claim(%s)",(w,)).fetchone()==(j,)
        assert not second.execute("select id from rp.claim(%s)",(w,)).fetchone()
q("""insert into run_groups(id,job_id,lease_generation,retained_positions,purpose,git_sha,browser_version,config_hash,spec_hash)
 values(%s,%s,1,'{1}','base',repeat('a',40),'130',repeat('a',64),repeat('f',64))""",(g,j))
attempt="""insert into attempts(group_id,ordinal,checkpoint,resolved_target,safe_actual,duration_ms)
 values(%s,%s,'total','{"testId":"total"}',%s,50) returning outcome"""
for i in range(1,6):
    assert q(attempt,(g,i,'1000')).fetchone()==('match',)
q("update jobs set status='completed'")
reject(attempt,args=(g,1,'900'))
q("""insert into jobs(revision_id,requested_sha,requested_purpose,kind,request_id,payload_hash,baseline_group_id)
 values(%s,repeat('a',40),'candidate','minimize',gen_random_uuid(),repeat('c',64),%s)""",(r,g))
for user,n in [(a,1),(b,0)]:
    q("select set_config('request.jwt.claim.sub',%s,false)",(str(user),))
    q("set role authenticated")
    assert q("select count(*) from rp.attempts").fetchone()==(5*n,)
    reject("select credential_digest from rp.runners",errors.InsufficientPrivilege)
    reject("select * from rp.security_events",errors.InsufficientPrivilege)
    reject("delete from rp.cases",errors.InsufficientPrivilege)
    q("reset role")
q("set role anon")
reject("select * from rp.cases",errors.InsufficientPrivilege)
q("reset role")
q("update jobs set status='cancelled' where status='queued'")
fixed,fg=uuid4(),uuid4()
q(job.replace("'base'","'fixed'").replace("'a',40","'b',40"),(fixed,r,fixed))
q("select id from claim(%s)",(w,))
q("""insert into run_groups(id,job_id,lease_generation,retained_positions,purpose,git_sha,browser_version,config_hash,spec_hash)
 values(%s,%s,1,'{1}','fixed',repeat('b',40),'130',repeat('a',64),repeat('f',64))""",(fg,fixed))
def verified():
    return q("select verified(%s,%s,%s)",(g,fg,a)).fetchone()[0]
for i in range(1,6):
    assert not verified()
    assert q(attempt,(fg,i,'900')).fetchone()==('pass',)
q("update jobs set status='completed' where id=%s",(fixed,))
assert verified()
edit=uuid4()
with db.transaction():
    q("""insert into revisions(id,case_id,parent_id,version,fixture_id,seed,capture_browser_version,spec_hash)
        values(%s,%s,%s,2,'demo','cart','130',repeat('1',64))""",(edit,c,r))
    q("insert into steps(revision_id,position,action,locator) select %s,position,action,locator from steps",(edit,))
    q("insert into assertions(revision_id,checkpoint,target,expected,observed) select %s,checkpoint,target,'850',observed from assertions",(edit,))
    q("select promote(%s,%s,1,2)",(c,a))
assert not verified()
reject("select promote(%s,%s,1,2)",errors.ProgrammingError,(c,a))
reject("select begin_cleanup(%s,%s)",args=(c,b))
q("select begin_cleanup(%s,%s)",(c,a))
q("delete from cases")
assert q("select case_id from cleanups").fetchone()==(None,)
assert q("select count(*) from attempts").fetchone()==(0,)
# Exercise the public RPC with a synthetic authenticated identity.
from psycopg.types.json import Jsonb
from pathlib import Path
import json
draft=json.loads(Path("docs/design/api.md").read_text().split("```json")[1].split("```")[0])
rpc="select public.reproproof_cases(%s,%s,%s)"
q("set role anon")
reject(rpc,errors.InsufficientPrivilege,("list",None,Jsonb({})))
q("reset role")
q("set role authenticated")
def switch(actor):
    q("select set_config('request.jwt.claim.sub',%s,false)",(str(actor),))
def call(op,case=None,**data):
    return q(rpc,(op,case,Jsonb(data))).fetchone()[0]
switch(a)
record=call("create",**draft)
cid=record["caseId"]
assert call("read",cid)["steps"]==draft["steps"]
assert call("edit",cid,version=1,**draft)["version"]==2
assert len(call("history",cid))==2
assert call("read",cid,version=1)["version"]==1
def denied(code,op,**args):
    try:
        call(op,cid,**args)
    except psycopg.Error as exc:
        assert exc.sqlstate==code,exc
        return
    raise AssertionError(op)
denied('PT412','edit',version=1,**draft)
denied('PT422','edit',version=2,**dict(draft,steps=[{"action":"unknown"}]))
switch(b)
assert call("list",limit=20)==[]
for op in ("read","history","edit","delete"):
    denied("PT404",op)
switch(a)
assert len(call("list",limit=20))==1
receipt=call("delete",cid)["cleanupId"]
assert call("cleanup",receipt)["status"]=="pending"
assert call("list",limit=20)==[]
q("reset role")
print("PASS authenticated case RPC, versions, ownership and deletion")
db.close()
with psycopg.connect(os.environ["TEST_DATABASE_URL"],autocommit=True) as root:
    root.execute(sql.SQL("drop database {}").format(sql.Identifier(name)))
print("PASS migration, constraints, queue contention, matching, RLS and purge")
