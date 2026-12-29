import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
try{
await db.exec(`create role anon;create role authenticated;create schema auth;grant usage on schema auth to authenticated;create function auth.uid() returns text language sql as $$select 'test'::text$$;create function public.is_report_viewer() returns boolean language sql as $$ select false $$;create table app_records(store text,id text,data jsonb,deleted boolean default false);grant select on app_records to authenticated;`)
await db.exec(readFileSync('activity.sql','utf8'))
await db.exec(`insert into app_records values ('pos.orders','1','{"customerId":"c","phone":"PROHIBITED","items":[{"productId":"p","qty":2}]}'),('pos.boxLabels','2','{"boxes":[{"type":"ญ","number":1,"items":[{"name":"demo","qty":2}]}]}'),('dp_hist_v1','3','{"no":"INV-demo","note":"PROHIBITED"}'),('pos.purchases','4','{"qty":1}'),('dp_hist_v1','__order','[]');
update app_records set data=data;
update app_records set data=data||'{"updatedAt":"t"}' where id='1';
update app_records set data=data||'{"confirmedAt":"t"}' where id='2';
update app_records set data=data||'{"voidedAt":"t"}' where id='4';
update app_records set deleted=true where id='3';
delete from app_records where id='1';
set role authenticated;insert into damrong_activity(source,action) values ('pos','copy_box');`)
const {rows}=await db.query('select * from damrong_activity order by happened_at')
assert.deepEqual(rows.map(x=>x.action),['add','add','add','add','confirm','void','delete','delete','copy_box'])
assert.equal(rows[1].after_info.boxes[0].code,'ญ1')
assert(!JSON.stringify(rows).includes('PROHIBITED'))
for(const sql of ["insert into damrong_activity(source,action) values ('pos','delete')","delete from damrong_activity","update damrong_activity set action='edit'"])await assert.rejects(db.exec(sql))
await db.exec('reset role; create or replace function public.is_report_viewer() returns boolean language sql as $$select true$$;set role authenticated')
assert.equal((await db.query('select * from damrong_activity')).rows.length,0)
await db.exec('reset role;set role anon');await assert.rejects(db.query('select * from damrong_activity'))
console.log('PASS',rows.length)
} catch(e){console.error(e.message,e.detail,e.position);process.exitCode=1}finally{await db.close()}
