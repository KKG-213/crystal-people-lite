import assert from 'node:assert/strict';import {randomBytes} from 'node:crypto';
const endpoint=process.env.CRYSTAL_API_URL, origin=process.env.CRYSTAL_ORIGIN;
assert.ok(endpoint&&origin,'Set CRYSTAL_API_URL and CRYSTAL_ORIGIN');
const workspace=randomBytes(32).toString('hex');
const call=async(data,status=200)=>{
 const res=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json',origin},body:JSON.stringify(data),signal:AbortSignal.timeout(20000)});
 const out=await res.json();assert.equal(res.status,status,JSON.stringify({action:data.action,status:res.status,error:out.error}));return out;
};
await call({action:'history',employeeId:1},401);
const m=await call({action:'login',role:'manager',workspace});
const payload={action:'save',token:m.token,employeeId:2,month:'2026-12',output:4,attendance:5,teamwork:3,comment:'Synthetic check: update stock notes before handover.',nextStep:'Add a one-line handover summary at the end of each shift.'};
await call({...payload,output:6},400);await call(payload);await call({...payload,output:5});
const e=await call({action:'login',role:'employee',employeeId:2,workspace});
const x=await call({action:'history',token:e.token,employeeId:1});
assert.equal(x.employeeId,2); assert.equal(x.reviews.length,1); assert.equal(x.reviews[0].output_quality,5);assert.equal(x.reviews[0].comment,payload.comment);
await call({...payload,token:e.token},403);
const other=await call({action:'login',role:'employee',employeeId:2,workspace:randomBytes(32).toString('hex')});
const y=await call({action:'history',token:other.token,employeeId:2});assert.equal(y.reviews.length,0);
console.log('PASS: authenticated role switch, score validation, one-row upsert, persistence, employee scope and workspace isolation.');
if(process.env.TEST_CRYSTAL_AI==='1'){const a=await call({action:'suggest',token:m.token,comment:payload.comment});assert.ok(a.suggestion.length>=10);console.log('PASS: AI returned an actionable suggestion.');}
for(const seat of [m,e,other])await call({action:'logout',token:seat.token});
