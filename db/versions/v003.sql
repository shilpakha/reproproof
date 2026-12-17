-- Public wrapper invokes a private, narrowly scoped routine as the signed-in caller.
create function rp.case_operation(op text, key_id uuid, payload jsonb)
returns jsonb language plpgsql security definer
set search_path=pg_catalog,rp as $$
declare
 actor uuid := auth.uid();
 c rp.cases;
 rev rp.revisions;
 out_id uuid;
 v int;
 parent uuid;
 a jsonb := payload->'assertion';
 actions jsonb := payload->'steps';
 result jsonb;
begin
 if actor is null then raise sqlstate 'PT401' using message='Authentication required'; end if;
 if octet_length(payload::text)>1048576 then raise sqlstate 'PT413' using message='Too large'; end if;
 if op='list' then
   select coalesce(jsonb_agg(to_jsonb(t)),'[]') into result from (
    select id,title,current_version as version,updated_at from rp.cases
    where owner_id=actor and deleted_at is null
      and (payload->>'cursor' is null or id>(payload->>'cursor')::uuid)
    order by id limit least(51,greatest(1,(payload->>'limit')::int)+1)
   ) t;
   return result;
 elsif op='cleanup' then
   select jsonb_build_object('id',id,'status',status) into result from rp.cleanups
   where id=key_id and owner_id=actor;
   if found then return result; end if;
   raise sqlstate 'PT404' using message='Unavailable';
 elsif op='create' then
   key_id:=gen_random_uuid();
   v:=1;
 else
   select * into c from rp.cases where id=key_id and owner_id=actor and deleted_at is null for update;
   if not found then raise sqlstate 'PT404' using message='Unavailable'; end if;
   if op='delete' then
     return jsonb_build_object('cleanupId',rp.begin_cleanup(key_id,actor));
   elsif op='history' then
     select jsonb_agg(jsonb_build_object('revisionId',id,'version',version,'type',revision_type,
       'createdAt',created_at) order by version desc) into result from rp.revisions where case_id=key_id;
     return result;
   elsif op='read' then
     select * into rev from rp.revisions where case_id=key_id
      and version=coalesce((payload->>'version')::int,c.current_version);
     if not found then raise sqlstate 'PT404' using message='Unavailable'; end if;
     return jsonb_build_object('caseId',key_id,'title',c.title,'revisionId',rev.id,
       'version',rev.version,'fixtureId',rev.fixture_id,'seed',rev.seed,
       'steps',(select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('action',action,'locator',locator,
          'value',safe_value,'route',safe_route)) order by position) from rp.steps where revision_id=rev.id),
       'assertion',(select jsonb_build_object('checkpoint',checkpoint,'target',target,
          'expected',expected,'observed',observed) from rp.assertions where revision_id=rev.id));
   elsif op='edit' then
     if (payload->>'version')::int is distinct from c.current_version then
       raise sqlstate 'PT412' using message='Version conflict';
     end if;
     select id into parent from rp.revisions where case_id=key_id and version=c.current_version;
     select max(version)+1 into v from rp.revisions where case_id=key_id;
   else raise sqlstate 'PT422' using message='Unsupported operation';
   end if;
 end if;

 -- Recheck the demo fixture independently of the HTTP adapter.
 if (payload->>'fixtureId'='demo-store' and payload->>'seed'='cart-01'
   and jsonb_typeof(payload->'title')='string' and length(trim(payload->>'title')) between 1 and 200
   and (payload->>'title') !~ '[[:cntrl:]]'
   and a->>'checkpoint'='checkout' and a->'target'='{"testId":"total"}'::jsonb
   and a->>'expected' ~ '^₹?([0-9]{1,8}|[0-9]{1,3}(,[0-9]{3}){1,2})$' and a->>'observed' ~ '^₹?([0-9]{1,8}|[0-9]{1,3}(,[0-9]{3}){1,2})$'
   and jsonb_typeof(a->'expected')='string' and jsonb_typeof(a->'observed')='string'
   and translate(a->>'expected','₹,','')::int<>translate(a->>'observed','₹,','')::int
   and jsonb_typeof(actions)='array' and jsonb_array_length(actions) between 1 and 200) is not true
 then raise sqlstate 'PT422' using message='Invalid draft'; end if;
 if exists(select from jsonb_array_elements(actions) s where (
    (s->>'action'='click' and s->'locator'->>'role'='button'
     and s->'locator'->>'name' in ('Add headphones','Open reviews','Close reviews','Apply SAVE10',
       'View delivery help','Close help','Checkout','Go to checkout'))
    or (s->>'action'='fill' and s->'locator'='{"testId":"coupon"}'::jsonb and s->>'value'='SAVE10')
    or (s->>'action'='select' and s->'locator'='{"testId":"delivery"}'::jsonb and s->>'value' in ('standard','express'))
    or (s->>'action'='check' and s->'locator'='{"testId":"gift"}'::jsonb)
    or (s->>'action'='navigate' and s->'locator'='{"testId":"page"}'::jsonb and s->>'route' in ('cart','checkout'))
   ) is not true or (s->>'action'<>'navigate' and s->>'route' is not null)
     or s - array['action','locator','value','route'] <> '{}'::jsonb)
 then raise sqlstate 'PT422' using message='Unsupported action'; end if;
 if op='create' then
   insert into rp.cases(id,owner_id,title) values(key_id,actor,payload->>'title');
 else
   update rp.cases set title=payload->>'title' where id=key_id;
 end if;
 insert into rp.revisions(case_id,version,parent_id,fixture_id,seed,capture_browser_version,spec_hash)
 values(key_id,v,parent,'demo-store','cart-01','unspecified',
    encode(sha256(convert_to(jsonb_build_array('demo-store','cart-01',actions,a)::text,'UTF8')),'hex'))
 returning id into out_id;
 insert into rp.steps(revision_id,position,action,locator,safe_value,safe_route)
 select out_id,i,s->>'action',s->'locator',s->>'value',s->>'route'
 from jsonb_array_elements(actions) with ordinality as e(s,i);
 insert into rp.assertions(revision_id,checkpoint,target,expected,observed)
 values(out_id,a->>'checkpoint',a->'target',a->>'expected',a->>'observed');
 if op='edit' then perform rp.promote(key_id,actor,c.current_version,v); end if;
 return jsonb_build_object('caseId',key_id,'revisionId',out_id,'version',v);
end $$;

create function public.reproproof_cases(op text,key_id uuid,payload jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select rp.case_operation(op,key_id,payload)
$$;
revoke all on function rp.case_operation(text,uuid,jsonb), public.reproproof_cases(text,uuid,jsonb) from public,anon;
grant execute on function rp.case_operation(text,uuid,jsonb), public.reproproof_cases(text,uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
