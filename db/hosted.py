"""Emit one transaction-ready Supabase migration with matching Alembic stamp."""
from pathlib import Path
from sys import argv

version = argv[1]
if version not in ("001", "002", "003"):
    raise ValueError("Unknown revision")
if version == "001":
    print("create table public.reproproof_version(version_num varchar(32) primary key);")
else:
    previous = f"rp{int(version)-1:03d}"
    print(f"""do $$ begin
      if not exists(select from public.reproproof_version where version_num='{previous}')
      then raise exception 'Expected {previous}'; end if;
    end $$;""")
print(Path(__file__).with_name("versions").joinpath(f"v{version}.sql").read_text())
if version == "001":
    print("insert into public.reproproof_version values ('rp001');")
else:
    print(f"update public.reproproof_version set version_num='rp{version}';")
