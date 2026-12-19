'use strict';
const vm=require('node:vm'),fs=require('node:fs'),test=require('node:test'),assert=require('node:assert/strict');
function setup(){
 const logs=[], sheets=new Map(), sent=[], ticketRows=[];
 function makeSheet(name,rows=[]){
  const s={rows,getLastRow:()=>rows.length,getLastColumn:()=>Math.max(1,...rows.map(r=>r.length)),getRange(r,c,n=1,m=1){
   return {getValues:()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>rows[r+i-1]?.[c+j-1]??'')),
    getDisplayValues:()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>String(rows[r+i-1]?.[c+j-1]??''))),
    getValue:()=>rows[r-1]?.[c-1]??'',
    setValues(v){for(let i=0;i<v.length;i++){rows[r+i-1]??=[];for(let j=0;j<v[i].length;j++)rows[r+i-1][c+j-1]=v[i][j];}return this;}
   };
  }};
  sheets.set(name,s);return s;
 }
 const ctx=vm.createContext({Date,console,Map,Set,Number,Math,String,Array,Object,JSON,Error,TypeError,RangeError,
   SpreadsheetApp:{openById:()=>({getSheetByName:name=>sheets.get(name),insertSheet:name=>makeSheet(name)}),flush:()=>{}},
   PropertiesService:{getScriptProperties:()=>({getProperty:()=>''})},LockService:{getScriptLock:()=>({tryLock:()=>true,waitLock:()=>{},releaseLock:()=>{}})},MailApp:{sendEmail:e=>sent.push(e.subject)},
   Utilities:{formatDate:()=>'',getUuid:()=> 'id'}});
 vm.runInContext(fs.readFileSync(__dirname+'/../backend/Code.gs','utf8'),ctx);
 const created=new Date(Date.now()-7*86400000);
 const row=Array(18).fill('');row[1]='ICT-TROUBLE-9001';row[3]=created;row[13]='DALAM TINDAKAN';row[15]='tech@example.test';ticketRows.push(row);
 makeSheet('TIKET',[Array(18).fill('header'),row]);makeSheet('SEJARAH_TIKET',[Array(9).fill('header')]);
 ctx.session_=()=>({admin:true,email:'admin@example.test'});ctx.rows_=name=>name==='TIKET'?ticketRows.map(r=>r.map(v=>v instanceof Date?v.toISOString():v)):[];
 ctx.hash_=s=>'hash:'+s;ctx.history_=(...x)=>logs.push(x);ctx.technicians_=()=>[{email:'tech@example.test'}];ctx.notifyGroup_=(...x)=>{sent.push(x);return true;};
 ctx.gmailKey_=s=>s||'';
 return {ctx,sheets,logs,sent,row,created,run:s=>vm.runInContext(s,ctx)};
}
test('triage rejects unauthorised and invalid inputs',()=>{
 const a=setup();a.ctx.session_=()=>({admin:false});assert.throws(()=>a.ctx.slaTriage_('t',{}),/FORBIDDEN/);
 const b=setup();assert.throws(()=>b.ctx.slaTriage_('t',{id:'ICT-TROUBLE-9001',priority:'bad',partsClass:'WITH_PARTS',revision:0,reason:'test reason'}),/INPUT/);
});
test('valid triage persists KPKM and internal deadlines; stale revision rejected',()=>{
 const a=setup(),data={id:a.row[1],priority:'P1',partsClass:'WITH_PARTS',revision:0,expected:'DALAM TINDAKAN',reason:'alat ganti diperlukan'};
 const result=a.ctx.slaTriage_('t',data);assert.equal(result.revision,1);assert.equal(a.logs.length,1);
 const meta=a.ctx.slaRows_().get(data.id);
 const v=a.ctx.slaView_(a.created,null,a.row[13],meta,[]);
 assert.equal(v.priority,'P1');assert.equal(v.partsClass,'WITH_PARTS');assert.ok(v.kpkmResolutionDueAt>v.priorityResolutionDueAt);
 assert.throws(()=>a.ctx.slaTriage_('t',data),/CONFLICT/);
});
test('historical without classification shows N/A, cannot freeze',()=>{
 const a=setup(),v=a.ctx.slaView_(a.created,null,'SELESAI',null,[]);
 assert.equal(v.kpkmResolutionDueAt,null);assert.throws(()=>a.ctx.slaFreeze_(a.row[1],a.created,new Date()),/SLA_TRIAGE/);
});
test('freeze preserves original deadline on closed ticket despite calendar change',()=>{
 const a=setup(),id=a.row[1];a.ctx.slaTriage_('t',{id,priority:'P2',partsClass:'WITHOUT_PARTS',revision:0,expected:'DALAM TINDAKAN',reason:'No spare part'});
 const before=a.ctx.slaView_(a.created,null,'DALAM TINDAKAN',a.ctx.slaRows_().get(id),[]);
 const resolved=new Date();a.ctx.slaFreeze_(id,a.created,resolved);
 const after=a.ctx.slaView_(a.created,resolved,'SELESAI',a.ctx.slaRows_().get(id),['2026-12-21']);
 assert.equal(after.slaFrozen,true);assert.equal(after.kpkmResolutionDueAt,before.kpkmResolutionDueAt);assert.equal(after.resolvedAt,resolved.getTime());
});
test('escalation deduplicates successful alerts',()=>{
 const a=setup();a.ctx.slaTriage_('t',{id:a.row[1],priority:'P1',partsClass:'WITHOUT_PARTS',revision:0,expected:'DALAM TINDAKAN',reason:'No spare part'});
 a.ctx.slaEscalationTick();const count=a.sent.length;assert.ok(count>0);a.ctx.slaEscalationTick();assert.equal(a.sent.length,count);
});
