-- Apply before deploying delete-account. This changes foreign keys, not user records.
-- Account data is removed by the same database delete that removes its Auth owner.
begin;
do $$
declare
  item record;
  constraint_row record;
  relation regclass;
  column_number smallint;
  already_cascades boolean;
begin
  for item in select * from (values
    ('characters','user_id'),('goals','user_id'),('devotions','user_id'),
    ('activity_logs','user_id'),('profiles','user_id'),('feedback_reports','user_id'),
    ('friendships','requester_id'),('friendships','addressee_id')
  ) as owned(table_name,column_name) loop
    relation := to_regclass(format('public.%I',item.table_name));
    if relation is null then continue; end if;
    select attnum into column_number from pg_attribute where attrelid=relation and attname=item.column_name and not attisdropped;
    if column_number is null then continue; end if;
    already_cascades := false;
    for constraint_row in select conname,confdeltype from pg_constraint
      where conrelid=relation and contype='f' and confrelid='auth.users'::regclass
      and conkey=array[column_number]::smallint[] loop
      if constraint_row.confdeltype='c' then already_cascades := true;
      else execute format('alter table %s drop constraint %I',relation,constraint_row.conname); end if;
    end loop;
    if not already_cascades then
      execute format('alter table %s add constraint %I foreign key (%I) references auth.users(id) on delete cascade',
        relation,item.table_name || '_' || item.column_name || '_account_cascade',item.column_name);
    end if;
  end loop;
end $$;
create or replace function public.account_deletion_ready()
returns boolean language plpgsql stable security invoker set search_path = '' as $function$
declare item record; relation regclass; column_number smallint;
begin
  for item in select * from (values
    ('characters','user_id'),('goals','user_id'),('devotions','user_id'),
    ('activity_logs','user_id'),('profiles','user_id'),('feedback_reports','user_id'),
    ('friendships','requester_id'),('friendships','addressee_id')
  ) as owned(table_name,column_name) loop
    relation := pg_catalog.to_regclass(pg_catalog.format('public.%I',item.table_name));
    if relation is null then continue; end if;
    select attnum into column_number from pg_catalog.pg_attribute
      where attrelid=relation and attname=item.column_name and not attisdropped;
    if column_number is null then continue; end if;
    if not exists(select 1 from pg_catalog.pg_constraint where conrelid=relation
      and contype='f' and confrelid='auth.users'::regclass and confdeltype='c'
      and conkey=array[column_number]::smallint[]) then return false; end if;
  end loop;
  return true;
end $function$;
revoke all on function public.account_deletion_ready() from public,anon,authenticated;
grant execute on function public.account_deletion_ready() to service_role;
commit;
