(()=>{
'use strict';
const host=document.getElementById('boxReader');if(!host)return
host.textContent=''
const root=host.attachShadow({mode:'open'})
root.innerHTML=`<style>
:host{display:block;color:#102e50;font-size:16px;line-height:1.45;--blue:#0969b6}
*{box-sizing:border-box}button,input,select{font:inherit;min-height:44px;max-width:100%;border:1px solid #cedef0;background:white;color:#164c82;padding:8px 13px;border-radius:12px}button{cursor:pointer;font-weight:650}button:hover{border-color:#1482cd}button:disabled{opacity:.48;cursor:default}button:focus-visible,select:focus-visible{outline:3px solid #48bde4}
.bar,.tabs,.tools,.actions,.stats{display:flex;align-items:center;flex-wrap:wrap;gap:8px}.bar{justify-content:space-between}.tabs{margin:16px 0}.tabs button{border-radius:24px}.active{background:#095ca8;color:white;border-color:#095ca8}.ok{color:#087357}.warn{color:#a25700}.yes{background:#067759;color:white;border:0}.muted,small{color:#56718d;font-size:14px}.stats{display:grid;grid-template-columns:repeat(4,1fr);margin:14px 0}.card,.stats>div{background:white;border:1px solid #d3e2f2;padding:16px;border-radius:18px;min-width:0}.stats b{display:block;font-size:26px}.stats>div{padding:12px 16px}.grid{display:grid;grid-template-columns:minmax(245px,3fr) minmax(300px,5fr);gap:14px}.list{max-height:72vh;overflow:auto;min-width:0}.list button{display:block;width:100%;text-align:left;margin-bottom:7px;overflow-wrap:anywhere;padding:12px}.list button.selected{background:#e7f4ff;border:2px solid #0074c4;padding:11px}.list small{display:block}.card h3{font-size:18px;margin:0 0 8px}.viewer{height:clamp(260px,41vh,525px);background:#0d243e;position:relative;border-radius:14px;overflow:auto;margin:10px 0;color:#d1e8ff}.viewer img{position:absolute;object-fit:contain;touch-action:auto}.viewer span{display:block;text-align:center;margin:30px 12px}.actions{margin-top:14px}.actions button{flex:1}.choice{display:grid;gap:10px;grid-template-columns:minmax(0,2fr) minmax(100px,1fr);margin-top:10px}.choice select{width:100%;min-width:0}.notice{padding:12px;background:#fff2d9;color:#8d470b;border-radius:10px;margin-top:10px}.notice:empty{display:none}.customer{padding:13px 0;border-bottom:1px solid #dbe8f6;overflow-wrap:anywhere}.tag{display:inline-block;border-radius:9px;padding:4px 10px;margin:4px 4px 0 0;background:#f1f5fa}.tag.ok{background:#e3f7ee}.tag.warn{background:#fff1d9}.empty{text-align:center;padding:34px 15px}.tools button{padding:6px 12px}.foot{margin:14px 0}.card{overflow-wrap:anywhere}
@media(max-width:690px){.grid{display:flex;flex-direction:column}.list{max-height:180px}.stats{grid-template-columns:1fr 1fr}.stats>div,.card{padding:11px}.stats b{font-size:22px}.tabs button{font-size:14px;padding:7px 10px}.choice{grid-template-columns:1fr}.bar{gap:12px}.viewer{height:320px}.tools{gap:5px}.tools button{padding:6px 9px}}
:host-context(html[data-theme=dark]){color:#ecf5ff;color-scheme:dark}
:host-context(html[data-theme=dark]) :is(.card,.stats>div,button,input,select){background:#162943;color:#e3f1ff;border-color:#385273}
:host-context(html[data-theme=dark]) :is(small,.muted){color:#bad1e9}
:host-context(html[data-theme=dark]) :is(.active,.selected){background:#124f88;border-color:#56bdff}
:host-context(html[data-theme=dark]) .yes{background:#08765b}
:host-context(html[data-theme=dark]) .ok{color:#66e7b6}
:host-context(html[data-theme=dark]) .warn{color:#ffc67c}
:host-context(html[data-theme=dark]) .tag{background:#253750;color:#ebf5ff}
.queueGroup{margin-bottom:14px}.groupHead{position:sticky;top:0;z-index:1;border-radius:12px;background:#103b6f;color:#fff;padding:10px 12px;margin:0 0 6px;overflow-wrap:anywhere;box-shadow:0 2px 5px #11365e18}
.groupHead h3{margin:0;font-size:16px;line-height:1.4}.groupHead .counts{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin-top:5px;font-size:14px;font-weight:600}.counts .manual{color:#98f2c9}.counts .auto{color:#b4e2ff}.counts .left{background:#ffe8b4;color:#764306;padding:1px 7px;border-radius:8px}.counts .done{color:#073d2b;background:#adf6ce;padding:1px 7px;border-radius:8px}
.queueGroup button{scroll-margin-top:108px}.queueGroup button b{color:inherit;font-weight:800}.queueGroup button small{font-size:14px}
@media(max-width:690px){.list.grouped{max-height:clamp(245px,38vh,340px)}.groupHead{padding:8px 10px}}
</style>
<div class="bar"><div class="tools"><input aria-label="วันที่ส่งรูป" type="date" id="day"><button id="now">วันนี้</button><button id="prev">เมื่อวาน</button></div><button id="refresh">↻ อัปเดต</button></div>
<div class="stats" id="stats"></div><div class="muted" id="status" role="status"></div>
<div class="notice" id="note" role="alert"></div><div class="tabs" id="tabs"></div><div id="desk"></div>
<div class="foot muted">ใช้ตรวจป้ายเท่านั้น · ไม่มีผลต่อการยืนยันหน้ากล่อง บิล หรือการรับชำระเงิน<br>ดึงภาพจาก LINE ได้ไม่เกิน 48 ชั่วโมงหลังส่ง และอาจหมดอายุก่อนนั้น · ประมวลผลอัตโนมัติเมื่อเครื่องอ่านบน Mac ทำงาน</div>`
const $=id=>root.getElementById(id),el=(tag,txt='',cl='')=>{const n=document.createElement(tag);n.textContent=txt;n.className=cl;return n}
const button=(txt,fn,c='')=>{const b=el('button',txt,c);b.type='button';b.onclick=fn;return b}
const date=(days=0)=>new Date(Date.now()+7*3600000-days*86400000).toISOString().slice(0,10)
const fmt=n=>new Date(n).toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Bangkok'})
const api='https://kkvqdvxbtdswgyqamuld.supabase.co/functions/v1/box-review-v1'
const pub='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtrdnFkdnhidGRzd2d5cWFtdWxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyODQ4NTIsImV4cCI6MjExMzg2MDg1Mn0.Padsj-Ahe1ax7rCk7LZ-gnIMdg4EI9TDn-ScedeMh4w'
let client,open=false,day=date(),data,filter='review',selected='',epoch=0,serial=0,imgURL,loading=false,busy=false,pendingEdit=false
let interval
const note=m=>$('note').textContent=m
function release(){serial++;if(imgURL)URL.revokeObjectURL(imgURL);imgURL=null}
let follow=null
function reset(){follow=null;epoch++;release();data=null;loading=false;selected='';pendingEdit=false;for(const key of ['desk','stats','tabs','status','note'])$(key).replaceChildren()}
let bound=false
function connect(sb){client=sb;if(!bound)sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'){client=null;reset();note('กรุณาเข้าสู่ระบบใหม่')}});bound=true;if(open)load()}
async function apiCall(action,fields={}){
 if(!client)throw Error('กรุณาเข้าสู่ระบบ POS ก่อนตรวจรูป')
 const d=day,s=await client.auth.getSession()
 if(!s.data?.session?.access_token)throw Error('กรุณาเข้าสู่ระบบ POS อีกครั้ง')
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),32000)
 try{
 const r=await fetch(api,{method:'POST',cache:'no-store',redirect:'error',signal:ctrl.signal,headers:{authorization:'Bearer '+pub,apikey:pub,'content-type':'application/json'},body:JSON.stringify({action,day:d,...fields,jwt:s.data.session.access_token})})
 if(!r.ok)throw Error(({401:'สิทธิ์เชื่อมต่อหมดอายุ กรุณาเข้าสู่ระบบใหม่',403:'บัญชีนี้ไม่มีสิทธิ์ตรวจรูป หรือหมดเวลาเข้าสู่ระบบ',404:'รูปถูกยกเลิกส่งแล้ว',409:'แผนหรือผลตรวจเปลี่ยนแล้ว กดอัปเดตก่อนตรวจอีกครั้ง',410:'รูปหมดอายุแล้ว',400:'เลือกวันย้อนหลังได้ไม่เกิน 7 วัน'})[r.status]||'เชื่อมต่อระบบตรวจรูปไม่ได้ ลองอัปเดตอีกครั้ง')
 return action==='image'?await r.blob():await r.json()
 }finally{clearTimeout(timer)}
}
function change(d){if(busy||!d){$('day').value=day;return;}reset();day=d;$('day').value=d;filter='review';load()}
$('now').onclick=()=>change(date());$('prev').onclick=()=>change(date(1));$('day').onchange=e=>change(e.target.value);$('refresh').onclick=()=>{if(!busy){pendingEdit=false;load()}}
async function load(quiet=false){
 if(!open||loading||busy||quiet&&document.hidden)return
 const ep=epoch;loading=true
 if(!quiet)$('status').textContent='กำลังตรวจรายการจาก LINE และ POS…'
 try{
 const next=await apiCall('list')
 if(ep!==epoch||!open)return
 $('status').textContent='อัปเดต '+fmt(Date.now())+' · ตรวจรายการใหม่ทุก 45 วินาที · รอเครื่องอ่าน '+next.rows.filter(r=>r.state==='wait').length+' รูป'
 if(busy)return
 if(quiet&&pendingEdit&&data&&JSON.stringify(data)!==JSON.stringify(next)){
 const oldRow=data.rows.find(x=>x.id===selected),fresh=next.rows.find(x=>x.id===selected)
 if(fresh&&JSON.stringify(fresh)===JSON.stringify(oldRow)&&JSON.stringify(next.boxes)===JSON.stringify(data.boxes)){note('มีรายการใหม่ · อัปเดตหลังตรวจรูปนี้เสร็จ');return}
 pendingEdit=false
 }
 if(!quiet||JSON.stringify(data)!==JSON.stringify(next)){data=next;note('');paint()}
 }catch(e){if(ep===epoch){$('status').textContent='ยังไม่ได้รับข้อมูลล่าสุด';note(e.message)}}
 finally{if(ep===epoch)loading=false}
}
function active(v){
 open=v;clearInterval(interval);reset()
 if(!v)return
 $('day').min=date(7);$('day').max=date();$('day').value=day;load();interval=setInterval(()=>load(true),45000)
}
const match=r=>['match','checked'].includes(r.state),review=r=>['review','stale'].includes(r.state)
const box=r=>data.boxes.find(b=>b.id===r.key)
const suggest=r=>data.boxes.find(b=>b.plan===r.suggestPlan)
// Keep the original LINE order and photo numbers outside the pending queue.
const thaiNames=new Intl.Collator('th',{numeric:true})
function queueOrder(a,b){
 const x=a.planInfo,y=b.planInfo
 if(!x||!y)return Number(!x)-Number(!y)
 if(x.plan!==y.plan)return thaiNames.compare(x.name,y.name)||String(x.plan).localeCompare(String(y.plan))
 const number=c=>Number(/^[ญล]\s*([1-9]\d*)$/.exec(c||'')?.[1])||Infinity
 return number(a.code)-number(b.code)||Date.parse(a.time)-Date.parse(b.time)||String(a.id).localeCompare(String(b.id))
}
function queueEntry(r){return {planInfo:box(r)||suggest(r),code:r.code,time:r.time,id:r.id,row:r}}
function countPlan(plan,boxes,rows){
 const ids=new Set(boxes.filter(b=>b.plan===plan).map(b=>b.id))
 const manual=new Set(),auto=new Set()
 for(const row of rows){
  if(!ids.has(row.key))continue
  if(row.state==='checked')manual.add(row.key)
  if(row.state==='match')auto.add(row.key)
 }
 for(const id of manual)auto.delete(id)
 return {total:ids.size,manual:manual.size,auto:auto.size,left:ids.size-manual.size-auto.size}
}
function groupHead(b){
 const head=el('div','','groupHead')
 head.append(el('h3',b?b.name||'ไม่มีชื่อบนป้าย':'ยังระบุลูกค้าไม่ได้'))
 if(!b)return head
 const n=countPlan(b.plan,data.boxes,data.rows),counts=el('div','','counts')
 counts.append(el('span','รวม '+n.total+' กล่อง'),el('span','ยืนยันแล้ว '+n.manual,'manual'))
 if(n.auto)counts.append(el('span','ตรงอัตโนมัติ '+n.auto,'auto'))
 counts.append(el('span','เหลือ '+n.left,n.left?'left':'done'))
 head.append(counts)
 return head
}
function paint(){
 const oldList=$('desk').querySelector('.list')
 const scroll=oldList?.scrollTop||0
 const oldPicked=oldList?.querySelector('.selected')
 const offset=oldPicked?oldPicked.getBoundingClientRect().top-oldList.getBoundingClientRect().top:0
 release()
 const {boxes,rows}=data,hits=new Set(rows.filter(match).map(r=>r.key)),need=rows.filter(review).map(queueEntry).sort(queueOrder).map(x=>x.row)
 const stat=(txt,n,cl)=>{const d=el('div',txt);d.append(el('b',String(n),cl));return d}
 $('stats').replaceChildren(stat('กล่อง POS',boxes.length),stat('รูปจาก LINE',rows.length),stat('ป้ายตรง',hits.size,'ok'),stat('รอตรวจ',need.length,'warn'))
 const tabs=[['review','รอตรวจ',need],['customers','แยกลูกค้า'],['ok','ป้ายตรง',rows.filter(match)],['all','ทุกรูป',rows]]
 $('tabs').replaceChildren(...tabs.map(([k,t,items])=>button(t+(items?' '+items.length:''),()=>{if(busy||filter===k)return;follow=null;filter=k;selected='';pendingEdit=false;note('');paint()},filter===k?'active':'')))
 const desk=$('desk');desk.replaceChildren()
 if(filter==='customers'){
 const card=el('div','','card');card.append(el('h3','ยังไม่พบป้ายตรง '+(boxes.length-hits.size)+' กล่อง'),el('small','สีเขียว = ป้ายตรง · สีส้ม = มีรูปให้ตรวจ · สีเทา = ยังไม่พบคู่'))
 const search=el('input');search.placeholder='ค้นหาลูกค้า';search.type='search';search.setAttribute('aria-label','ค้นหาลูกค้า')
 const list=el('div')
 function draw(){list.replaceChildren()
 for(const plan of new Set(boxes.map(b=>b.plan))){
 const arr=boxes.filter(b=>b.plan===plan);if(!arr[0].name.toLowerCase().includes(search.value.trim().toLowerCase()))continue
 const d=el('div','','customer');d.append(el('b',(arr[0].name||'ไม่ระบุชื่อ')+' · '+arr.filter(b=>hits.has(b.id)).length+'/'+arr.length),el('br'))
 for(const b of arr){const r=rows.find(x=>match(x)&&x.key===b.id)||need.find(x=>x.key===b.id)
 d.append(r?button((match(r)?'✓ ':'? ')+b.code,()=>{filter=match(r)?'ok':'review';selected=r.id;paint()},'tag '+(match(r)?'ok':'warn')):el('span',b.code,'tag'))}
 list.append(d)
 }}
 search.oninput=draw;draw();card.append(el('p'),search,list);desk.append(card);return
 }
 const items=tabs.find(t=>t[0]===filter)[2]
 if(!items.length&&!follow){desk.append(el('div',rows.length?'ไม่มีรูปในหมวดนี้ · ดูรายการที่รอเครื่องอ่านได้ใน “ทุกรูป”':'ยังไม่มีรูปจากกลุ่ม LINE ในวันที่เลือก','card empty'));return}
 let r=items.find(x=>x.id===selected)
 if(follow&&filter==='review'){
  const same=items.filter(x=>x.id!==follow.id&&follow.plan&&(box(x)||suggest(x))?.plan===follow.plan)
  r=same.find(x=>queueOrder(queueEntry(x),follow)>0)||same[0]
  if(r)follow=null
 }else r=r||items[0]
 selected=r?.id||''
 const grid=el('div','','grid'),list=el('div','','list'),panel=el('div','','card')
 let parent=list,previous
 const grouped=filter==='review'
 if(grouped)list.classList.add('grouped')
 for(const x of items){
 const b=box(x)||suggest(x)
 if(grouped&&(parent===list||previous!==b?.plan)){
  previous=b?.plan;parent=el('section','','queueGroup');parent.append(groupHead(b));list.append(parent)
 }
 const btn=button('รูป '+(rows.indexOf(x)+1)+' · '+fmt(x.time)+' น.',()=>{
 if(busy||x.id===selected)return
 follow=null;selected=x.id;pendingEdit=false;note('')
 const top=list.scrollTop
 list.querySelector('.selected')?.classList.remove('selected');btn.classList.add('selected')
 release();panel.replaceChildren();detail(panel,x);list.scrollTop=top
 },x===r?'selected':'')
 if(grouped)btn.prepend(el('b',(x.code||'ไม่พบรหัส')+'  ·  '))
 else btn.append(el('small',(b?b.name+' · ':'')+(x.code||'—')))
 btn.append(el('small',x.reason,match(x)?'ok':review(x)?'warn':'muted'));parent.append(btn)}
 grid.append(list,panel);desk.append(grid)
 if(r)detail(panel,r)
 else{
  const finished=boxes.find(b=>b.plan===follow.plan)
  panel.append(finished?groupHead(finished):el('h3',follow.name||'บันทึกผลแล้ว'),el('p','ไม่มีรูปอื่นในคิวของลูกค้ารายนี้','ok'))
  if(items.length)panel.append(button('ตรวจรายการถัดไป',()=>{const next=items.find(x=>queueOrder(queueEntry(x),follow)>0)||items[0];follow=null;selected=next.id;paint()},'active'))
 }
 const chosen=list.querySelector('.selected')
 list.scrollTop=scroll
 if(chosen){
  const y=chosen.getBoundingClientRect().top-list.getBoundingClientRect().top
  const sticky=grouped?chosen.parentElement.firstElementChild.offsetHeight+6:0
  if(y<sticky||y+chosen.offsetHeight>list.clientHeight)list.scrollTop+=y-Math.max(sticky,Math.min(offset,list.clientHeight-chosen.offsetHeight))
 }
}
async function save(r,action,b,choice){
 if(busy)return
 const focus=b||data.boxes.find(x=>x.plan===choice)||box(r)||suggest(r)
 const ep=epoch
 if(action==='label'&&!confirm('ยืนยันว่าป้ายในรูปตรงกับ '+b.name+' · '+b.code+' ใช่ไหม?'))return
 if(action==='undo'&&!confirm('ถอนผลตรวจรูปนี้เพื่อกลับไปตรวจใหม่?'))return
 busy=true;pendingEdit=true;note('กำลังบันทึกผลตรวจ…')
 try{await apiCall(action,{id:r.id,plan:b?.plan,rev:b?.rev,box:b?.id,stamp:r.stamp})
 if(ep===epoch){
 busy=false;pendingEdit=false
 if(filter==='review'&&action!=='undo'&&focus)follow={plan:focus.plan,name:focus.name,planInfo:focus,code:b?.code||r.code,id:r.id,time:r.time}
 if(loading){epoch++;loading=false}
 await load()
 }}
 catch(e){if(ep===epoch)note(e.message)}
 finally{busy=false}
}
function detail(panel,r){
 const b=box(r),title=el('h3',b?b.name+' · '+b.code:suggest(r)?suggest(r).name+' · '+(r.code||'เลือกรหัส'):'รูป '+(data.rows.indexOf(r)+1)+' · '+(r.code||'ไม่พบรหัส'))
 panel.append(title,el('div',r.reason,match(r)?'ok':'warn'))
 const frame=el('div','','viewer'),tools=el('div','','tools'),actions=el('div','','actions')
 const pic=el('img');pic.alt='ป้ายหน้ากล่อง';let scale=1,angle=0,loaded=false
 function resize(){pic.style.cssText='width:'+100*scale+'%;height:'+100*scale+'%;left:0;top:0;transform:rotate('+angle+'deg)';frame.scrollLeft=frame.clientWidth*(scale-1)/2;frame.scrollTop=frame.clientHeight*(scale-1)/2}
 const request=async()=>{
 const ticket=++serial;frame.replaceChildren(el('span','กำลังเปิดรูปจาก LINE…'))
 try{const blob=await apiCall('image',{id:r.id});if(ticket!==serial)return
 imgURL=URL.createObjectURL(blob);pic.src=imgURL;await pic.decode();if(ticket!==serial)return
 loaded=true;frame.replaceChildren(pic);resize();allow()
 }catch(e){if(ticket===serial)frame.replaceChildren(el('span',e.message))}
 }
 tools.append(button('−',()=>{scale=Math.max(1,scale-.5);resize()}),button('＋',()=>{scale=Math.min(5,scale+.5);resize()}),button('หมุน 90°',()=>{angle=(angle+90)%360;resize()}),button('พอดี',()=>{angle=0;scale=1;resize()}))
 const show=()=>{view.replaceChildren(frame,tools);request()}
 const view=el('div');panel.append(view);view.style.marginTop='10px'
 const customer=el('select'),code=el('select'),choose=el('div','','choice')
 customer.setAttribute('aria-label','ลูกค้า');code.setAttribute('aria-label','กล่อง')
 const btn=button('✓ ยืนยันป้าย',()=>save(r,'label',data.boxes.find(x=>x.id===code.value)),'yes')
 function allow(){btn.disabled=!loaded||!code.value||r.state==='wait'||!!r.duplicate||r.expired}
 function codes(){code.replaceChildren(new Option('เลือกกล่อง',''));for(const x of data.boxes.filter(x=>x.plan===customer.value)){
 const opt=new Option(x.code,x.id);opt.disabled=!x.confirmed||data.rows.some(y=>y.id!==r.id&&y.key===x.id&&y.state==='checked');code.add(opt)
 }allow()}
 if(r.stamp){actions.append(button('ถอนผลตรวจ',()=>save(r,'undo')))}
 else if(!r.expired){
 if(r.state!=='wait'&&!r.duplicate){
 customer.add(new Option('เลือกลูกค้า',''))
 for(const p of new Set([...data.boxes].sort((a,b)=>a.name.localeCompare(b.name,'th')).map(x=>x.plan))){const x=data.boxes.find(y=>y.plan===p);customer.add(new Option((x.name||'ไม่ระบุชื่อ')+(x.confirmed?'':' · แผนรอยืนยัน'),p))}
 customer.onchange=()=>{pendingEdit=true;codes()};code.onchange=()=>{pendingEdit=true;allow()}
 if(b||suggest(r))customer.value=(b||suggest(r)).plan;codes()
 if(b?.confirmed&&[...code.options].some(o=>o.value===b.id&&!o.disabled))code.value=b.id
 choose.append(customer,code);panel.append(choose);actions.append(btn)
 }
 actions.append(button('ข้ามรูปนี้',()=>save(r,'ignore',null,customer.value)))
 }
 panel.append(actions)
 if(r.expired)view.append(el('p','พ้นเวลาเปิดรูป 48 ชั่วโมง','muted'))
 else if(review(r))show()
 else view.append(button('เปิดรูปเพื่อตรวจ',show))
}
window.DamBoxReview={connect,active}
window.addEventListener('hashchange',()=>{if(location.hash==='#box-review')window.go?.('boxreview')});if(location.hash==='#box-review'&&window.go)window.go('boxreview')
})()
