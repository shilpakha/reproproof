create index current_revision on rp.cases(id,current_version);
create index cleanup_case_owner on rp.cleanups(case_id,owner_id);
create index revision_ancestry on rp.revisions(case_id,parent_id);
create index revision_merges on rp.revisions(case_id,merged_from_id);

-- Explicit denial also applies if permissive policies are added later.
create policy internal_only on rp.artifacts as restrictive to anon,authenticated using(false) with check(false);
create policy internal_only on rp.security_events as restrictive to anon,authenticated using(false) with check(false);
create policy internal_only on public.reproproof_version as restrictive to anon,authenticated using(false) with check(false);

-- Standalone PostgreSQL does not provide Supabase Storage.
do $$
begin
 if to_regclass('storage.buckets') is not null then
   insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
   values ('reproproof-evidence','reproproof-evidence',false,5242880,
           array['application/json','application/zip','image/png']);
 end if;
end $$;
