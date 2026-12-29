-- One-time install after reviewing owner access. No historical backfill.
begin;
set local lock_timeout='1500ms';
set local statement_timeout='10s';
create schema damrong_log;
revoke all on schema damrong_log from public,anon,authenticated;
create table damrong_log.owner_account(singleton boolean primary key check(singleton), uid uuid not null);
alter table damrong_log.owner_account enable row level security;
revoke all on damrong_log.owner_account from public,anon,authenticated;
insert into damrong_log.owner_account(singleton,uid)
 values(true,(select id from auth.users where deleted_at is null));
create function damrong_log.allowed() returns boolean stable language sql security definer set search_path='' as $$
 select exists(select 1 from damrong_log.owner_account where uid=auth.uid())
$$;
revoke all on function damrong_log.allowed() from public,anon;
grant usage on schema damrong_log to authenticated;
grant execute on function damrong_log.allowed() to authenticated;
create table public.damrong_devices(
 device_id uuid primary key, label text not null check(char_length(btrim(label)) between 1 and 40 and label !~ '[[:cntrl:]]')
);
alter table public.damrong_devices enable row level security;
revoke all on public.damrong_devices from public,anon,authenticated;
grant select,insert,update on public.damrong_devices to authenticated;
create policy devices_owner on public.damrong_devices for all to authenticated
 using ((select damrong_log.allowed())) with check ((select damrong_log.allowed()));
create table public.damrong_activity (
 device_id uuid, device_type text check(device_type in ('Mac','iPad','iPhone','Android','Windows','Other')),
 id uuid primary key default gen_random_uuid(),
 happened_at timestamptz not null default clock_timestamp(),
 source text not null, action text not null,
 ref text, fields text[], before_info jsonb, after_info jsonb
);
create index on public.damrong_activity(happened_at desc,id desc);
alter table public.damrong_activity enable row level security;
revoke all on public.damrong_activity from public,anon,authenticated;
grant select,insert(source,action,device_id,device_type) on public.damrong_activity to authenticated;
create policy activity_read on public.damrong_activity for select to authenticated
 using ((select damrong_log.allowed()));
create policy activity_ui on public.damrong_activity for insert to authenticated
 with check ((select damrong_log.allowed())
 and source in ('home','pos','bill','price','slip','report')
 and action in ('open','copy','copy_box','copy_boxes','copy_bill','copy_purchase','copy_prices','print','export','open_boxes','open_purchase','open_history','open_suppliers','open_total'));
-- Only document references, product labels, quantities and selected business fields.
create function damrong_log.summary(s text,d jsonb) returns jsonb
language plpgsql immutable strict set search_path='' as $$
declare v jsonb; x jsonb;
begin
 v:=jsonb_build_object('date',left(d->>'date',10));
 if s='dp_pay_v1' then v:=v||jsonb_build_object('amount',d->>'amount');end if;
 if s='dp_hist_v1' then v:=v||jsonb_build_object('no',left(d->>'no',50),'grand',d->>'grand','status',d->>'status');end if;
 if s in ('pos.orders','pos.boxLabels') then v:=v||jsonb_build_object('cid',d->>'customerId','confirmed',case when s='pos.orders' then d->>'confirmed'='true' else coalesce(d->>'confirmedAt','')<>'' end);end if;
 if s='pos.purchases' then v:=v||jsonb_build_object('sid',d->>'supplierId','qty',d->>'qty','product',left(d->>'productName',90),'round',d->>'roundNumber');end if;
 if s in ('pos.products','dp_products_v1') then v:=v||jsonb_build_object('product',left(d->>'name',90));end if;
 if s='dp_products_v1' and jsonb_typeof(d->'cHist')='array' then
 x:=d->'cHist'->-1;v:=v||jsonb_build_object('costDay',x->>'d','cost',x->>'to');end if;
 if s in ('pos.orders','dp_hist_v1') and jsonb_typeof(d->'items')='array' then
 select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('name',left(i->>'name',90),'pid',i->>'productId','qty',i->>'qty','price',i->>'price'))) into x from jsonb_array_elements(d->'items') i;
 v:=v||jsonb_build_object('items',x);end if;
 if s='pos.boxLabels' and jsonb_typeof(d->'boxes')='array' then
 select jsonb_agg(jsonb_build_object('code',concat(b->>'type',b->>'number'),'items',
 (select jsonb_agg(jsonb_build_object('name',left(i->>'name',90),'qty',i->>'qty')) from jsonb_array_elements(case when jsonb_typeof(b->'items')='array' then b->'items' else '[]' end) i))) into x from jsonb_array_elements(d->'boxes') b;
 v:=v||jsonb_build_object('boxes',x);end if;
 return jsonb_strip_nulls(v);
end $$;
create function damrong_log.capture() returns trigger language plpgsql security definer set search_path='' as $$
declare s text; k text; a jsonb; b jsonb; op text; changed text[]; pa jsonb; pb jsonb; tag text; dev uuid; typ text;
begin
 if tg_op<>'INSERT' then s:=old.store;k:=old.id;if not coalesce(old.deleted,false) then a:=old.data;end if;end if;
 if tg_op<>'DELETE' then s:=new.store;k:=new.id;if not coalesce(new.deleted,false) then b:=new.data;end if;end if;
 if k='__order' or a is not distinct from b then return null;end if;
 if jsonb_typeof(a)='object' or jsonb_typeof(b)='object' then
 select array_agg(f order by f) into changed from jsonb_object_keys(
 (case when jsonb_typeof(a)='object' then a else '{}'::jsonb end) ||
 (case when jsonb_typeof(b)='object' then b else '{}'::jsonb end)) f
 where a->f is distinct from b->f and f not in ('updatedAt','createdAt','_uid','id') and f ~ '^[A-Za-z_][A-Za-z_0-9]{0,45}$';
 end if;
 if jsonb_typeof(a)='object' and jsonb_typeof(b)='object' and a-'updatedAt' is not distinct from b-'updatedAt' then return null;end if;
 op:=case when b is null then 'delete'
 when s='pos.purchases' and coalesce(b->>'voidedAt','')<>'' and coalesce(a->>'voidedAt','')='' then 'void'
 when a is null then 'add'
 when s='pos.boxLabels' and coalesce(b->>'confirmedAt','')<>'' and a->>'confirmedAt' is distinct from b->>'confirmedAt' then 'confirm'
 when s='pos.orders' and b->>'confirmed'='true' and a->>'confirmed' is distinct from 'true' then 'confirm'
 else 'edit' end;
 pa:=damrong_log.summary(s,a);pb:=damrong_log.summary(s,b);
 if s='dp_v4' then
  with prev as (select i->>'code' code, i->>'name' name, i->>'price' price from jsonb_array_elements(case when jsonb_typeof(a)='array' then a else '[]' end) i),
  curr as (select i->>'code' code, i->>'name' name, i->>'price' price from jsonb_array_elements(case when jsonb_typeof(b)='array' then b else '[]' end) i),
  removed as (select * from prev except all select * from curr),
  added as (select * from curr except all select * from prev)
  select (select jsonb_build_object('prices',jsonb_agg(jsonb_build_object('name',left(coalesce(code,name),90),'price',price))) from removed),
         (select jsonb_build_object('prices',jsonb_agg(jsonb_build_object('name',left(coalesce(code,name),90),'price',price))) from added) into pa,pb;
 end if;
 tag:=nullif(current_setting('request.headers',true),'')::jsonb->>'x-client-info';
 if tag ~ '^damrong/(Mac|iPad|iPhone|Windows|Android|Other)/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
  typ:=split_part(tag,'/',2);dev:=split_part(tag,'/',3)::uuid;
 end if;
 insert into public.damrong_activity(source,action,ref,fields,before_info,after_info,device_id,device_type)
 values(s,op,case when s like 'pos.%' or s in ('dp_hist_v1','dp_pay_v1','dp_products_v1') then left(k,96) end,changed,pa,pb,dev,typ);
 return null;
exception when others then
 raise warning 'damrong activity unavailable (%)',sqlstate;
 return null;
end $$;
revoke all on function damrong_log.capture(),damrong_log.summary(text,jsonb) from public,anon,authenticated;
create trigger damrong_activity_capture after insert or update or delete on public.app_records
 for each row execute function damrong_log.capture();
notify pgrst, 'reload schema';
commit;
