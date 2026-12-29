(function(){
 'use strict';
 let client,source,failed=false,token=0,events=[],limit=30;
 const $=id=>document.getElementById(id);
 const key='damrong_activity_device_v1';
 const ua=navigator.userAgent;
 const type=/iPad/.test(ua)||(/Mac/.test(ua)&&navigator.maxTouchPoints>0)?'iPad':/iPhone/.test(ua)?'iPhone':/Macintosh/.test(ua)?'Mac':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':'Other';
 let device=null,names=new Map(),types=new Map();
 try{
  let saved=localStorage.getItem(key);
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(saved)){
   saved=crypto.randomUUID();localStorage.setItem(key,saved);
  }
  device=saved;
 }catch{}
 function tag(req){
  try{if(device&&typeof req.setHeader==='function')return req.setHeader('X-Client-Info','damrong/'+type+'/'+device)}catch{}
  return req
 }
 function deviceName(id){
  if(!id||id==='unknown')return 'ไม่ระบุเครื่อง';
  const t=types.get(id);
  return (names.get(id)||(t&&t!=='Other'?t:'เครื่อง'))+' · '+id.slice(0,5)+(device===id?' (เครื่องนี้)':'')
 }
 function updatePicker(){
  const select=$('actDevice'),chosen=select.value;
  const ids=new Set([...names.keys(),...events.map(x=>x.device)]);
  if(device)ids.add(device);
  if(chosen)ids.add(chosen);
  select.replaceChildren(new Option('ทุกเครื่อง',''),...Array.from(ids,id=>new Option(deviceName(id),id)));
  select.value=chosen;
  $('actDeviceTitle').textContent=device?'ชื่อเครื่องนี้ · '+type+' '+device.slice(0,5):'เบราว์เซอร์นี้เก็บรหัสเครื่องไม่ได้';
  $('actName').value=names.get(device)||'';
  $('actSaveDevice').disabled=!device||!client;
 }
 async function saveDevice(){
  const label=$('actName').value.trim(),msg=$('actSaved');
  if(!label||!device||!client){msg.textContent='กรุณากรอกชื่อเครื่อง';return}
  $('actSaveDevice').disabled=true;msg.textContent='กำลังบันทึก…';
  try{
   const r=await client.from('damrong_devices').upsert({device_id:device,label},{onConflict:'device_id'});
   if(r.error)throw Error();
   names.set(device,label);updatePicker();draw();msg.textContent='บันทึกแล้ว';
  }catch{msg.textContent='บันทึกชื่อไม่ได้ กรุณาลองใหม่'}
  finally{$('actSaveDevice').disabled=false}
 }
 const zones={'pos.orders':'ออเดอร์','pos.boxLabels':'หน้ากล่อง','pos.purchases':'จัดซื้อ','pos.products':'สินค้า POS','pos.customers':'ลูกค้า','pos.suppliers':'Supplier','pos.overrides':'การเลือกแพ','pos.meta':'การตั้งค่า POS',dp_hist_v1:'บิล',dp_pay_v1:'การรับเงิน',dp_cost_v1:'ต้นทุน',dp_billcost_v1:'ต้นทุนบิล',dp_products_v1:'สินค้า',dp_prodcat_v1:'หมวดสินค้า',dp_v4:'ราคาขาย',dp_cust_v1:'ฐานลูกค้า',dp_sales_v1:'ผู้ขาย',dp_comm_v1:'ค่าคอมมิชชัน',dp_fixedcost_v1:'ค่าใช้จ่าย',dp_commpay_v1:'จ่ายค่าคอมมิชชัน',dp_bankinfo_v1:'ข้อมูลธนาคาร',dp_commstart_v1:'ตั้งค่าคอมมิชชัน',home:'หน้าหลัก',price:'ราคา',pos:'POS',bill:'ใบส่งของ',slip:'สลิป',report:'รายงาน'};
 const ui={open:'เปิดหน้า',copy:'คัดลอก',copy_box:'คัดลอกป้ายกล่อง',copy_boxes:'คัดลอกป้ายทุกกล่อง',copy_bill:'คัดลอกไปออกบิล',copy_purchase:'คัดลอกยอดจัดซื้อ',copy_prices:'คัดลอกราคา',print:'เปิดหน้าพิมพ์',export:'สั่งส่งออกไฟล์',open_boxes:'เปิดหน้ากล่อง',open_purchase:'เปิดจัดซื้อ',open_history:'เปิดประวัติออเดอร์',open_suppliers:'เปิดฐาน Supplier',open_total:'เปิดยอดรวมจัดซื้อ'};
 const fields={name:'ชื่อ',qty:'จำนวน',items:'รายการสินค้า',boxes:'การจัดกล่อง',date:'วันที่',confirmed:'ยืนยันออเดอร์',confirmedAt:'ยืนยันหน้ากล่อง',labelName:'ชื่อบนป้าย',labelPhone:'เบอร์บนป้าย',labelTransport:'ขนส่งบนป้าย',phone:'เบอร์โทร',note:'หมายเหตุ',notes:'หมายเหตุ',customerId:'ลูกค้า',supplierId:'แพ',price:'ราคา',costs:'ต้นทุน',cHist:'ประวัติทุน',tpHist:'ประวัติราคาขาย',grand:'ยอดรวม',status:'สถานะ',paidAt:'วันที่ชำระ',voidedAt:'ยกเลิกรอบ',transport:'ขนส่ง',cust:'ลูกค้า',hidden:'การแสดงสินค้า',billDisc:'ส่วนลด'};
 function record(action){
  if(!client||!Object.prototype.hasOwnProperty.call(ui,action))return;
  try{Promise.resolve(client.from('damrong_activity').insert({source,action,device_id:device,device_type:type})).then(r=>{if(r.error)failed=true},()=>{failed=true})}catch{failed=true}
 }
 function connect(sb,app){
  if(!sb||client===sb)return;
  client=sb;source=app;record('open');
  window.addEventListener('beforeprint',()=>record('print'));
  if(app==='pos'&&$('page-activity')?.classList.contains('active'))load();
 }
 const stamp=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 function day(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok'}).format(new Date())}
 function describe(e,lookup){
  const s=e.source,v=e.after_info||e.before_info||{},zone=zones[s]||s;
  const kind=ui[e.action]?'ui':e.action==='void'?'delete':e.action;
  const group=s==='pos.orders'||e.action==='open_history'?'ออเดอร์':s==='pos.boxLabels'||['copy_box','copy_boxes','open_boxes'].includes(e.action)?'หน้ากล่อง':
   ['dp_hist_v1','dp_pay_v1','bill','slip'].includes(s)||e.action==='copy_bill'?'บิลและรับเงิน':
   s==='pos.purchases'||['open_total','open_purchase','copy_purchase'].includes(e.action)?'จัดซื้อ':
   ['price','dp_products_v1','dp_prodcat_v1','dp_v4','dp_cost_v1','dp_billcost_v1','pos.products'].includes(s)?'ราคาและสินค้า':
   ['pos.customers','pos.suppliers','dp_cust_v1'].includes(s)||e.action==='open_suppliers'?'ข้อมูลหลัก':'อื่น ๆ';
  const action=ui[e.action]||({add:'เพิ่ม',edit:'แก้ไข',confirm:'ยืนยัน',delete:'ลบ',void:'ยกเลิก'})[e.action]||'เปลี่ยน';
  const title=kind==='ui'?action+' · '+zone:s==='dp_hist_v1'&&kind==='add'?'ออกบิล':s==='pos.boxLabels'&&kind==='add'?'สร้างหน้ากล่อง':action+zone;
  function who(x){return [x.no,lookup.customers.get(x.cid)||lookup.suppliers.get(x.sid),x.product,s==='pos.customers'?lookup.customers.get(e.ref):s==='pos.suppliers'?lookup.suppliers.get(e.ref):''].filter(Boolean).join(' · ')}
  function item(i){return (i.name||lookup.products.get(i.pid)||i.pid||'สินค้า')+' × '+(i.qty??'—')+(i.price!=null?' @ '+i.price:'')}
  function info(x){
   if(!x)return '';
   return [who(x),x.date,x.round&&'รอบ '+x.round,x.qty&&x.qty+' กก.',x.amount!=null&&'รับเงิน '+x.amount+' บาท',x.grand!=null&&'ยอด '+x.grand+' บาท',x.status,x.cost!=null&&'ต้นทุน '+x.cost+' บาท · '+x.costDay,x.confirmed!=null&&(x.confirmed?'ยืนยันแล้ว':'รอยืนยัน'),...(x.items||[]).map(item),...(x.boxes||[]).map(b=>b.code+' · '+(b.items||[]).map(item).join(', ')),...(x.prices||[]).map(p=>p.name+' · '+p.price+' บาท')].filter(Boolean).join('\n')
  }
  const changed=kind==='edit'||kind==='confirm'?(e.fields||[]).map(k=>fields[k]).filter(Boolean).join(', '):'';
  const label=[who(v),v.date,v.boxes&&v.boxes.length+' กล่อง',v.qty&&v.qty+' กก.',v.confirmed!=null&&(v.confirmed?'ยืนยันแล้ว':'รอยืนยัน'),changed].filter(Boolean).join(' · ');
  const old=info(e.before_info),now=info(e.after_info);
  return {device:e.device_id||"unknown",time:stamp.format(new Date(e.happened_at)),kind,group,title,label,old,now,ref:e.ref,search:[title,label,old,now,e.ref].join(' ').toLowerCase()};
 }
 function el(tag,text,css){const node=document.createElement(tag);if(text)node.textContent=text;if(css)node.className=css;return node}
 function draw(){
  const q=$('actQuery').value.trim().toLowerCase(),g=$('actGroup').value,k=$('actKind').value;
  const list=events.filter(x=>(!$("actDevice").value||$("actDevice").value===x.device)&&(!g||x.group===g)&&(!k||x.kind===k)&&x.search.includes(q));
  $('actStatus').textContent=(list.length?'พบ '+list.length+' กิจกรรม · ล่าสุดก่อน':'ไม่พบกิจกรรมตามตัวกรอง')+(failed?' · มีเหตุการณ์จากหน้านี้ที่ส่งไม่สำเร็จ':'');
  $('actMore').hidden=list.length<=limit;
  $('actRows').replaceChildren(...list.slice(0,limit).map(x=>{
   const d=el('details'),s=el('summary'),txt=el('div',null,'actText'),diff=el('div',null,'actDiff');
   txt.append(el('b',x.title),el('small',x.label||x.group),el('small',deviceName(x.device),'actOrigin'));
   s.append(el('time',x.time),el('span',({ui:'ใช้งาน',add:'เพิ่ม',edit:'แก้ไข',delete:'ลบ / ยกเลิก',confirm:'ยืนยัน'})[x.kind],'actLabel '+x.kind),txt);
   if(x.old)diff.append(el('div','ก่อนเปลี่ยน\n'+x.old));
   if(x.now)diff.append(el('div','หลังเปลี่ยน\n'+x.now));
   if(x.ref)diff.append(el('div','รหัสอ้างอิง · '+x.ref));
   if(!diff.children.length)diff.append(el('div',x.title+' · '+x.time));
   d.append(s,diff);return d
  }));
 }
 async function load(){
  const ticket=++token,dt=$('actDay').value||day();
  $('actDay').value=dt;events=[];limit=30;$('actRows').replaceChildren();$('actMore').hidden=true;
  $('actStatus').textContent='กำลังโหลดประวัติ…';
  try{
   if(!client)throw Error();
   const registry=await client.from('damrong_devices').select('device_id,label');
   if(ticket!==token)return;
   if(registry.error)throw Error();
   names=new Map(registry.data.map(r=>[r.device_id,r.label]));
   const start=Date.parse(dt+'T00:00:00+07:00'),out=[];
   let last;
   do{
    let query=client.from('damrong_activity').select('id,happened_at,device_id,device_type,source,action,ref,fields,before_info,after_info').gte('happened_at',new Date(start).toISOString()).lt('happened_at',new Date(start+86400000).toISOString()).order('happened_at',{ascending:false}).order('id',{ascending:false}).limit(250);
    if(last)query=query.or('happened_at.lt.'+last.happened_at+',and(happened_at.eq.'+last.happened_at+',id.lt.'+last.id+')');
    const {data,error}=await query;
    if(ticket!==token)return;
    if(error||!data)throw Error();
    if(!data.length)break;
    if(last&&last.id===data.at(-1).id)throw Error();
    out.push(...data);last=data.at(-1);
   }while(true);
   const lookup={};let db={};
   try{db=JSON.parse(localStorage.getItem('damrong_pos_local_v1')||'{}')}catch{}
   for(const key of ['customers','suppliers','products'])lookup[key]=new Map((db?.[key]||[]).map(x=>[String(x.id),x.name]));
   types=new Map(out.filter(x=>x.device_id).map(x=>[x.device_id,x.device_type]));
   if(device)types.set(device,type);
   events=out.map(e=>describe(e,lookup));updatePicker();draw();
  }catch{if(ticket===token)$('actStatus').textContent='โหลดประวัติไม่ได้ โปรดตรวจการเชื่อมต่อ สิทธิ์ และการติดตั้งตารางกิจกรรม'}
 }
 function init(){
  if(!$('actDay'))return;
  $('actSaveDevice').onclick=saveDevice;updatePicker();
  $('actRefresh').onclick=load;$('actToday').onclick=()=>{$('actDay').value=day();load()};
  $('actDay').onchange=load;
  for(const id of ['actDevice','actGroup','actKind','actQuery'])$(id).oninput=()=>{limit=30;if(events.length)draw()};
  $('actMore').onclick=()=>{limit+=30;draw()};
 }
 window.addEventListener('pagehide',()=>{events=[];token++;$('actRows')?.replaceChildren()});
 window.addEventListener('pageshow',e=>{if(e.persisted&&$('page-activity')?.classList.contains('active'))load()});
 window.DamActivity={tag,record,connect,load,leave:()=>{token++;events=[];$('actRows')?.replaceChildren()}};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
