-- Existing duplicates intentionally stop this migration rather than discarding reflections.
-- Inspect duplicates first with:
-- select user_id,date,count(*) from public.devotions group by user_id,date having count(*)>1;
create unique index if not exists devotions_one_entry_per_user_day
  on public.devotions(user_id,date);
