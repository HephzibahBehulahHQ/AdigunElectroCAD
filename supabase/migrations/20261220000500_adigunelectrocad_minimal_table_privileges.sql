-- Product-local ACL tightening only. No rows, policies, Auth records or other schemas change.
begin;
do $$
declare relation text;
begin
  foreach relation in array array['adigunelectrocad.projects','adigunelectrocad.user_preferences','adigunelectrocad.my_data'] loop
    if not exists(select 1 from pg_class where oid=to_regclass(relation) and relkind='r' and relrowsecurity) then
      raise exception 'Expected existing RLS-enabled product table: %',relation;
    end if;
    if not exists(select 1 from pg_policy where polrelid=to_regclass(relation) and not polpermissive and pg_get_expr(polqual,polrelid) like '%adigunelectrocad_private.has_verified_session()%' and pg_get_expr(polwithcheck,polrelid) like '%adigunelectrocad_private.has_verified_session()%') then raise exception 'Expected restrictive verified-product-session policy on %',relation;end if;
  end loop;
end $$;
do $$
declare relation text; columns_sql text;
begin
  foreach relation in array array['adigunelectrocad.projects','adigunelectrocad.user_preferences','adigunelectrocad.my_data'] loop
    select string_agg(quote_ident(attname),',') into columns_sql from pg_attribute where attrelid=to_regclass(relation) and attnum>0 and not attisdropped;
    execute format('revoke all privileges (%s) on table %s from public,anon',columns_sql,relation);
    execute format('revoke references (%s) on table %s from authenticated',columns_sql,relation);
  end loop;
end $$;
revoke all privileges on table adigunelectrocad.projects,adigunelectrocad.user_preferences,adigunelectrocad.my_data from public,anon;
revoke truncate,references,trigger on table adigunelectrocad.projects,adigunelectrocad.user_preferences,adigunelectrocad.my_data from authenticated;
grant select,insert,update,delete on table adigunelectrocad.projects,adigunelectrocad.user_preferences,adigunelectrocad.my_data to authenticated;
-- Preserve the existing member CRUD contract; restrictive verified-session RLS still controls rows.
do $$
declare relation text; privilege text;
begin
  foreach relation in array array['adigunelectrocad.projects','adigunelectrocad.user_preferences','adigunelectrocad.my_data'] loop
    foreach privilege in array array['TRUNCATE','REFERENCES','TRIGGER'] loop
      if has_table_privilege('authenticated',relation,privilege) then raise exception 'Unexpected authenticated privilege on %: %',relation,privilege;end if;
    end loop;
    foreach privilege in array array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] loop
      if has_table_privilege('anon',relation,privilege) then raise exception 'Unexpected anonymous privilege on %: %',relation,privilege;end if;
    end loop;
  end loop;
end $$;
commit;
