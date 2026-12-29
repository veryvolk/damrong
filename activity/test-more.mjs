import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
try{
await db.exec(`create role anon;create role authenticated;create schema auth;create function auth.uid() returns text language sql as $$select 'test'::text$$;create function public.is_report_viewer() returns boolean language sql as $$select false$$;create table app_records(store text,id text,data jsonb,deleted boolean default false);`)
await db.exec(readFileSync('activity.sql','utf8'))
await db.exec(`insert into app_records values ('dp_v4','all','[{"name":"one","price":11},{"name":"two","price":13}]');
update app_records set data='[{"name":"one","price":12},{"name":"two","price":13}]';
insert into app_records values ('dp_products_v1','p','{"name":"one","cHist":[{"d":"test","to":5}]}');
insert into app_records values ('pos.orders','abc','{"confirmed":false}');update app_records set data='{"confirmed":true}' where id='abc';
`)
await db.exec(`begin;delete from app_records;rollback;`)
const {rows}=await db.query('select * from damrong_activity order by happened_at')
assert.equal(rows.length,5)
assert.equal(rows[1].before_info.prices.length,1);assert.equal(rows[1].after_info.prices[0].price,'12')
assert.equal(rows[2].after_info.cost,'5');assert.equal(rows[4].action,'confirm')
await db.exec("alter table damrong_activity add constraint stop_test check (false) not valid;insert into app_records values ('pos.orders','new','{}')")
assert.equal((await db.query("select * from app_records where id='new'")).rows.length,1)
console.log('PASS: price, cost, confirm, rollback, fail-open')
}catch(e){console.error(e.message);process.exitCode=1}finally{await db.close()}
