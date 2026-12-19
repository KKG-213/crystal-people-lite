import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import {Card, Col, ConfigProvider, Empty, Row, Segmented, Select, Statistic, Tag, Timeline} from 'antd';
import {STAFF} from './staff.js';
import './styles.css';
const endpoint=import.meta.env.VITE_CRYSTAL_API_URL||'';
const monthNow=()=>new Date().toISOString().slice(0,7);
const names=[['output','Output quality'],['attendance','Attendance'],['teamwork','Teamwork']];
const emptyReview={output:3,attendance:3,teamwork:3,comment:'',nextStep:''};
const formatMonth=s=>new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(s.slice(0,7)+'-14T00:00:00Z'));
const makeKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
const storage={get(k){try{return sessionStorage.getItem(k)}catch{return null}},set(k,v){try{sessionStorage.setItem(k,v)}catch{}},remove(k){try{sessionStorage.removeItem(k)}catch{}}};
function getWorkspace(){
 const key='cp.workspace';
 const valid=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
 const active=storage.get(key);
 try {
   const shared=localStorage.getItem(key);
   if(valid(active)){
     if(!valid(shared))localStorage.setItem(key,active);
     return active;
   }
   const chosen=valid(shared)?shared:makeKey();
   if(!valid(shared))localStorage.setItem(key,chosen);
   storage.set(key,chosen);
   return chosen;
 } catch {
   const chosen=valid(active)?active:makeKey();
   storage.set(key,chosen);
   return chosen;
 }
}
const workspace=getWorkspace();
const pickerUrl=()=>location.pathname+location.search;
function openDashboard(){
 if(location.hash!=='#dashboard')history.pushState({crystalDashboard:true},'',pickerUrl()+'#dashboard');
}
function goToRolePicker(){
 if(location.hash!=='#dashboard')return;
 if(history.state?.crystalDashboard)history.back();
 else history.replaceState(null,'',pickerUrl());
}
async function api(data,signal){
 if(!endpoint)throw new Error('The Supabase endpoint has not been configured.');
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal});
 const b=await r.json().catch(()=>({}));
 if(!r.ok){let e=new Error(b.error||'The service could not complete that request.');e.status=r.status;throw e;}
 return b;
}
function CommentDictation({disabled,onText}){
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 const active=useRef(null),[recording,setRecording]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>()=>{const instance=active.current;active.current=null;if(instance)try{instance.abort();}catch{}},[]);
 function toggle(){
  if(active.current){try{active.current.stop();}catch{}return;}
  if(!Recognition||disabled)return;
  let instance;
  try{instance=new Recognition();}catch{setMessage('Dictation is unavailable. You can still type your comment.');return;}
  active.current=instance;
  instance.lang=/^hi(?:-|$)/i.test(navigator.language||'')?'hi-IN':'en-IN';
  instance.continuous=true;
  instance.interimResults=false;
  let gotText=false,failed=false;
  instance.onresult=event=>{
   if(active.current!==instance)return;
   const chunks=[];
   for(let i=event.resultIndex;i<event.results.length;i++){const result=event.results[i];const text=result[0]?.transcript?.trim();if(result.isFinal&&text)chunks.push(text);}
   if(chunks.length){gotText=true;onText(chunks.join(' '));}
  };
  instance.onerror=event=>{
   if(active.current!==instance)return;
   failed=true;
   const detail=event.error==='not-allowed'||event.error==='service-not-allowed'?'Microphone access was not allowed. You can still type your comment.':event.error==='no-speech'?'No speech detected. Try again or type your comment.':'Dictation is unavailable right now. You can still type your comment.';
   setMessage(detail);
  };
  instance.onend=()=>{
   if(active.current!==instance)return;
   active.current=null;
   setRecording(false);
   if(!failed)setMessage(gotText?'Dictation added. Review the text before saving.':'No speech detected. Try again or type your comment.');
  };
  try{instance.start();setRecording(true);setMessage('Listening… Tap Stop when finished.');}catch{active.current=null;setMessage('Could not start the microphone. You can still type your comment.');}
 }
 return Recognition?<div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',margin:'8px 0 12px'}}>
  <button className="secondary" type="button" onClick={toggle} disabled={disabled&&!recording} aria-label={recording?'Stop dictation':'Dictate comment'} aria-pressed={recording} aria-describedby="dictation-help">
   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false" style={{verticalAlign:'middle',marginRight:6}}><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11v1a7 7 0 0014 0v-1M12 19v3M9 22h6"/></svg>{recording?'Stop dictation':'Dictate'}
  </button>
  <small id="dictation-help" className="quiet">Demo data only. Your browser may send audio to its speech service.</small>
  {message&&<small role="status" className="quiet" style={{flexBasis:'100%'}}>{message}</small>}
 </div>:null;
}
function HomeRoleIcon({manager=false}){
 const style={width:32,height:32,flex:'0 0 32px',boxSizing:'border-box',padding:6,borderRadius:9,background:manager?'#e8effb':'#eae7fa',color:manager?'#245eb0':'#5744a8'};
 return <svg style={style} aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{manager?<><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a1 1 0 011-1h6a1 1 0 011 1v2M3 12a16 16 0 0018 0M12 12v3"/></>:<><circle cx="12" cy="7.5" r="3.5"/><path d="M5 21v-2a5 5 0 015-5h4a5 5 0 015 5v2"/></>}</svg>;
}
function Roster({value,onChange,id,disabled}){
 return <Select id={id} aria-label={id==='pick'?'Team member':'Employee profile'} disabled={disabled} value={value} onChange={onChange} showSearch={false} listHeight={192} listItemHeight={32} virtual options={STAFF.map((label,i)=>({label,value:i+1}))} styles={{popup:{listItem:{height:32,minHeight:32,paddingBlock:4}}}} style={{width:'100%'}} notFoundContent="No matching employee"/>;
}
function History({rows,loading,name}){return <section className="panel timeline"><div className="panel-heading"><div><p className="eyebrow">Review history</p><h2>{name}</h2></div><span className="pill">{rows.length} {rows.length===1?'review':'reviews'}</span></div>{loading?<p className="quiet">Loading reviews…</p>:!rows.length?<p className="empty">No reviews yet. Monthly feedback will appear here after a manager saves it.</p>:<ol>{rows.map(r=><li key={r.review_month}><h3>{formatMonth(r.review_month)}</h3><div className="metrics">{[['Output',r.output_quality],['Attendance',r.attendance],['Teamwork',r.teamwork]].map(([label,val])=><span key={label}>{label}: <b>{val}/5</b></span>)}</div><p className="feedback">{r.comment}</p></li>)}</ol>}</section>}
const metrics=[['output_quality','Output quality','#1677ff'],['attendance','Attendance','#167653'],['teamwork','Teamwork','#722ed1']];
function sampleMonth(ago){
 const d=new Date();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-ago);return d.toISOString().slice(0,10);
}
const samples=[
 {review_month:sampleMonth(1),output_quality:4,attendance:4,teamwork:5,comment:'Handovers are more consistent. Keep the checklist visible for the next shift.'},
 {review_month:sampleMonth(2),output_quality:4,attendance:3,teamwork:4,comment:'Work was accurate. Flag delays before the shift starts.'},
 {review_month:sampleMonth(3),output_quality:3,attendance:3,teamwork:4,comment:'Reliable teamwork. Record one clear handover note each shift.'}
];
function ScoreTrend({rows}){
 const list=rows.slice(0,6).reverse(),x=i=>58+i*510/(list.length-1),y=v=>151-(v-1)*29;
 return <><svg viewBox="0 0 620 195" role="img" aria-label="Monthly ratings out of five. Exact scores are listed in the review cards below.">
 {[1,2,3,4,5].map(v=><g key={v}><text x="34" y={y(v)+4} fill="#595959">{v}</text><line x1="58" y1={y(v)} x2="570" y2={y(v)} stroke="#e8e8e8"/></g>)}
 {list.map((r,i)=><text key={r.review_month} x={x(i)} y="178" textAnchor="middle" fill="#595959" fontSize="11">{formatMonth(r.review_month).slice(0,3)} {r.review_month.slice(2,4)}</text>)}
 {metrics.map(([k,label,color])=><g key={k}><polyline fill="none" stroke={color} strokeWidth="3" points={list.map((r,i)=>x(i)+','+y(r[k])).join(' ')}/>{list.map((r,i)=><circle key={r.review_month} cx={x(i)} cy={y(r[k])} r="4" fill={color}><title>{formatMonth(r.review_month)+' · '+label+': '+r[k]+'/5'}</title></circle>)}</g>)}
 </svg><div className="score-legend">{metrics.map(([k,label,color])=><span key={k}><b style={{color}}>●</b> {label}</span>)}</div></>;
}
function ManagerMetrics({rows,name,loading}){
 const [metric,select]=useState('all');
 const selected=metrics.filter(([key])=>metric==='all'||metric===key);
 const latest=rows[0];
 const months=Array.from({length:6},(_,i)=>sampleMonth(i));
 const known=new Set(rows.map(r=>r.review_month.slice(0,10)));
 const reviewed=months.filter(m=>known.has(m)).length;
 const coverage=[{label:'Review saved',value:reviewed,fill:'#255ea9'},{label:'No review',value:6-reviewed,fill:'#e0e7f3'}];
 const coverageCard=<Card className="manager-chart-card coverage-card" title="Review coverage"><div className="coverage-visual"><div className="coverage-ring" role="img" aria-label={reviewed+' of 6 monthly reviews saved'}><ResponsiveContainer width="100%" height={166} minWidth={0}><PieChart><Pie data={coverage} dataKey="value" nameKey="label" innerRadius="65%" outerRadius="90%" startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>{coverage.map(s=><Cell key={s.label} fill={s.fill}/>)}</Pie><Tooltip formatter={(value,label)=>[value+' months',label]}/></PieChart></ResponsiveContainer><div className="coverage-center" aria-hidden="true"><b>{reviewed}/6</b><span>reviews</span></div></div><div className="coverage-legend"><strong>Last six months</strong>{coverage.map(s=><span key={s.label}><i style={{background:s.fill}}/>{s.value} {s.label.toLowerCase()}</span>)}<small>Includes the current month.</small></div></div></Card>;
 const points=rows.slice(0,12).reverse().map(r=>({...r,label:new Intl.DateTimeFormat('en',{month:'short',year:'2-digit',timeZone:'UTC'}).format(new Date(r.review_month+'T00:00:00Z'))}));
 return <section className="manager-metrics" aria-labelledby="employee-overview-title">
 <div className="panel-heading" style={{margin:"0 0 12px"}}><h2 id="employee-overview-title" style={{margin:0,fontSize:22}}>Employee overview</h2><Tag color="processing">{name}</Tag></div>
 <ConfigProvider theme={{token:{colorPrimary:'#1677ff',borderRadius:8}}}>
 <Card loading={loading}>
 {!latest?<div className="manager-chart-grid"><Card className="manager-chart-card"><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No saved reviews yet for this employee."/></Card>{coverageCard}</div>:<>
 <div className="metrics-latest"><strong>{formatMonth(latest.review_month)}</strong><span>Latest saved review</span></div>
 <div className="manager-kpis">{[...metrics,['average','Average score','#a34c20']].map(([key,label,color],i)=>{const value=r=>key==='average'?metrics.reduce((n,[k])=>n+r[k],0)/3:r[key];const delta=rows[1]?+(value(latest)-value(rows[1])).toFixed(1):null;return <div className={'manager-score kpi-'+i} key={key}><div className="kpi-label">{label}</div><div className="kpi-value">{key==='average'?value(latest).toFixed(1):value(latest)} <small>/ 5</small></div><span>{delta===null?'Latest rating':delta===0?'No change vs prior review':(delta>0?'+':'')+delta+' vs prior review'}</span></div>})}</div><div className="manager-chart-grid">
 {points.length>1&&<Card className="manager-chart-card"><div className="manager-chart-heading"><strong>Monthly score trend</strong><Segmented aria-label="Filter performance metrics" options={[{label:'All metrics',value:'all'},...metrics.map(([value,label])=>({value,label}))]} value={metric} onChange={select}/></div>
 <ResponsiveContainer width="100%" height={240} minWidth={0}><LineChart data={points} margin={{left:-22,right:15,top:16,bottom:5}}><CartesianGrid stroke="#e9edf2" vertical={false}/><XAxis dataKey="label" tick={{fontSize:11}}/><YAxis domain={[1,5]} ticks={[1,2,3,4,5]} tick={{fontSize:11}}/><Tooltip formatter={(value,label)=>[value+' / 5',label]}/>{selected.map(([key,label,color])=><Line key={key} dataKey={key} name={label} stroke={color} strokeWidth={2.5} dot={{r:4}} activeDot={{r:6}} isAnimationActive={false}/>)}</LineChart></ResponsiveContainer>
 <div className="score-legend">{selected.map(([key,label,color])=><span key={key}><b style={{color}}>●</b> {label}</span>)}</div></Card>}
 <Card className="manager-chart-card"><div className="manager-chart-heading"><strong>Scores by metric</strong><span>{points.length===1?'A trend needs two reviews.':formatMonth(latest.review_month)}</span></div>
 <ResponsiveContainer width="100%" height={162} minWidth={0}><BarChart layout="vertical" data={metrics.map(([key,label,color])=>({label,color,score:latest[key]}))} margin={{left:8,right:15,top:6,bottom:4}}><XAxis type="number" domain={[0,5]} ticks={[0,1,2,3,4,5]} tick={{fontSize:11}}/><YAxis dataKey="label" type="category" width={92} tick={{fontSize:11}}/><Tooltip formatter={value=>[value+' / 5','Score']}/><Bar dataKey="score" radius={[0,6,6,0]} isAnimationActive={false}>{metrics.map(([key,,color])=><Cell key={key} fill={color}/>)}</Bar></BarChart></ResponsiveContainer></Card>{coverageCard}</div>
 </>}
 </Card>
 </ConfigProvider>
 </section>;
}
function EmployeeReviewTimeline({rows}){
 const currentYear=String(new Date().getUTCFullYear());
 const years=[...new Set([currentYear,...rows.map(r=>r.review_month.slice(0,4))])].sort().reverse();
 const [selectedYear,setYear]=useState(''),[selectedMonth,setMonth]=useState('');
 const year=selectedYear||rows[0]?.review_month.slice(0,4)||currentYear;
 const matches=rows.filter(r=>r.review_month.startsWith(year+'-'));
 const byMonth=new Map(matches.map(r=>[r.review_month.slice(0,7),r]));
 const lookup=Array.from({length:12},(_,i)=>{
   const key=year+'-'+String(i+1).padStart(2,'0'), row=byMonth.get(key);
   return {key,label:formatMonth(key).slice(0,3),row,output_quality:row?.output_quality??null,attendance:row?.attendance??null,teamwork:row?.teamwork??null};
 });
 const visible=selectedMonth?matches.filter(r=>r.review_month.startsWith(selectedMonth)):matches;
 return <Card className="employee-year-timeline" title="Saved review timeline" extra={<label className="timeline-year-label">Year <select aria-label="Review year" value={year} onChange={e=>{setYear(e.target.value);setMonth('')}}>{years.map(y=><option key={y}>{y}</option>)}</select></label>}>
   <p className="quiet">January to December · {matches.length} {matches.length===1?'month':'months'} reviewed</p>
   <div className="timeline-chart-scroll"><div className="timeline-chart-inner"><div role="img" aria-label={'Monthly scores for '+year+'. Months without a saved review have no bars.'}><ResponsiveContainer width="100%" height={215} minWidth={0}><BarChart data={lookup} margin={{left:-20,right:12,top:8,bottom:0}} barGap={2}><CartesianGrid stroke="#e9edf2" vertical={false}/><XAxis dataKey="label" tick={{fontSize:11}} interval={0}/><YAxis domain={[0,5]} ticks={[0,1,2,3,4,5]} tick={{fontSize:11}}/><Tooltip formatter={(v,label)=>[v+' / 5',label]}/>{metrics.map(([key,label,color])=><Bar key={key} dataKey={key} name={label} fill={color} radius={[3,3,0,0]} isAnimationActive={false}/>)}</BarChart></ResponsiveContainer></div>
   <div className="timeline-months" role="group" aria-label="Filter feedback by month">{lookup.map(m=><button key={m.key} type="button" className={'timeline-month'+(m.row?' has-review':'')} aria-label={formatMonth(m.key)+(m.row?' · review saved':' · no review')} aria-pressed={selectedMonth===m.key} onClick={()=>setMonth(selectedMonth===m.key?'':m.key)}><b>{m.label}</b><span>{m.row?'Saved':'—'}</span></button>)}</div></div></div>
   <div className="score-legend timeline-chart-legend">{metrics.map(([key,label,color])=><span key={key}><b style={{color}}>●</b> {label}</span>)}<span><b>—</b> No review</span></div>
   <div className="timeline-feedback-controls"><strong>{selectedMonth?formatMonth(selectedMonth)+' feedback':'Feedback for '+year}</strong>{selectedMonth&&<button type="button" className="secondary" onClick={()=>setMonth('')}>Show all months</button>}</div>
   {visible.length?<Timeline items={visible.map(r=>({content:<><h3>{formatMonth(r.review_month)}</h3><p>{metrics.map(([key,label])=>label+' '+r[key]+'/5').join(' · ')}</p><p>{r.comment}</p></>}))}/>:<p className="quiet">{selectedMonth?'No saved review for this month.':'No saved reviews for this year yet.'}</p>}
 </Card>;
}
function EmployeeDashboard({rows,loading,name}){
 return <ConfigProvider theme={{token:{colorPrimary:'#1677ff',borderRadius:8}}}><section className="employee-insights"><div className="panel-heading"><h2>{name}</h2><Tag color="processing">Employee view</Tag></div>
 {loading?<Card loading aria-label="Loading saved reviews"/>:<>
 {rows.length>0&&<Row gutter={[12,12]}>{metrics.map(([k,label,color])=><Col xs={24} sm={8} key={k}><Card><Statistic title={label+' · '+formatMonth(rows[0].review_month)} value={rows[0][k]} suffix="/ 5" styles={{content:{color}}}/></Card></Col>)}</Row>}
 <EmployeeReviewTimeline key={name} rows={rows}/>
 {name==='Om Malik'&&rows.length<2&&<Card title="Sample trend" extra={<Tag color="gold">Illustrative data</Tag>}><p>Examples only. These are not saved reviews.</p><ScoreTrend rows={samples}/><ol>{samples.map(r=><li key={r.review_month}>{formatMonth(r.review_month)}: {metrics.map(([k,label])=>label+' '+r[k]+'/5').join(' · ')}</li>)}</ol></Card>}
 </>}</section></ConfigProvider>;
}
function App(){
 const [seat,S]=useState(()=>{try{return location.hash==='#dashboard'?JSON.parse(storage.get('cp.seat')||'null'):null}catch{return null}});
 const [employee,E]=useState(1),[role,R]=useState('manager'),[picked,P]=useState(1),[month,M]=useState(monthNow),[review,D]=useState(emptyReview);
 const [rows,H]=useState([]),[rowsFor,setRowsFor]=useState(null),[loading,L]=useState(false),[busy,B]=useState(false),[ai,A]=useState(false),[aiMessage,setAiMessage]=useState(''),[error,F]=useState(''),[ok,O]=useState('');
 const viewRef=useRef(null);
 viewRef.current={seat,picked};
 const commentInput=useRef(null);
 const formKey=useRef('');formKey.current=JSON.stringify([picked,month,review.comment]);
 const chosen=seat?.role==='employee'?seat.employeeId:picked;
 function report(e){if(e.name==='AbortError')return;if(e.status===401){S(null);storage.remove('cp.seat');if(location.hash==='#dashboard')history.replaceState(null,'',pickerUrl());}F(e.message);}
 useEffect(()=>{if(!seat)return;const controller=new AbortController();L(true);H([]);api({action:'history',token:seat.token,employeeId:chosen},controller.signal).then(r=>{if(controller.signal.aborted)return;H(r.reviews);setRowsFor(chosen);L(false);}).catch(e=>{if(e.name!=='AbortError'){report(e);L(false);}});return()=>controller.abort();},[seat,chosen]);
 useEffect(()=>{const x=rows.find(r=>r.review_month===month+'-01');D(x?{output:x.output_quality,attendance:x.attendance,teamwork:x.teamwork,comment:x.comment,nextStep:x.next_step||''}:emptyReview);setAiMessage('');},[rows,month]);
 useEffect(()=>{
  function onNavigation(){
   if(location.hash==='#dashboard'){
    if(!viewRef.current?.seat)history.replaceState(null,'',pickerUrl());
    return;
   }
   const current=viewRef.current;
   if(current?.seat)resetToPicker(current.seat,current.picked);
  }
  window.addEventListener('popstate',onNavigation);
  onNavigation();
  return()=>window.removeEventListener('popstate',onNavigation);
 },[]);
 async function login(e){e.preventDefault();B(true);F('');O('');try{const a=await api({action:'login',role,employeeId:employee,workspace});storage.set('cp.seat',JSON.stringify(a));P(employee);openDashboard();S(a);}catch(e){report(e);}finally{B(false);}}
 function resetToPicker(old,employeeId){
  E(old.role==='employee'?old.employeeId:employeeId);R(old.role);
  S(null);F('');O('');H([]);storage.remove('cp.seat');
  api({action:'logout',token:old.token}).catch(()=>{});
 }
 function logout(){
  if(location.hash==='#dashboard'&&history.state?.crystalDashboard){goToRolePicker();return;}
  goToRolePicker();if(seat)resetToPicker(seat,picked);
 }
 async function save(e){e.preventDefault();B(true);F('');O('');try{const a=await api({action:'save',token:seat.token,employeeId:picked,month,...review});H(v=>[a.review,...v.filter(x=>x.review_month!==a.review.review_month)].sort((x,y)=>y.review_month.localeCompare(x.review_month)));O('Review saved to Supabase.');}catch(e){report(e);}finally{B(false);}}
 async function draft(){const note=review.comment.trim(),key=formKey.current;
  if(note.length<12){setAiMessage('Write a manager comment of at least 12 characters before requesting AI help.');commentInput.current?.focus();return;}
  A(true);F('');setAiMessage('');try{const a=await api({action:'suggest',token:seat.token,comment:note,mode:'coaching'});if(key===formKey.current){const feedback=a.coaching?.feedback?.trim();if(!feedback)throw Error('No improved feedback returned. Your comment is unchanged.');D(v=>({...v,comment:feedback}));}}catch(e){if(e.status===401)report(e);else if(key===formKey.current)setAiMessage(e.message);}finally{A(false);}}
 const messages=<>{error&&<p className="error" role="alert">{error}</p>}{ok&&<p className="good" role="status">{ok}</p>}</>;
 return <><header><div className="brand"><div className="logo" aria-hidden="true">CP</div><div>Crystal People <span>Lite</span><small>MONTHLY PERFORMANCE CHECK-INS</small></div></div>{seat?<button className="secondary" onClick={logout}>Switch role</button>:<span className="pill">Fictional demo data</span>}</header><main>{!seat?<section className="welcome home-welcome"><div className="intro home-intro"><div className="home-intro-copy"><p className="eyebrow">Monthly performance check-ins</p><h1>Review performance.<br/>Plan what’s next.</h1><p>Score the month and give specific feedback people can act on.</p></div><ol className="home-steps" aria-label="How the demo works"><li><span>01</span><div><strong>Write a review</strong><small>Rate output, attendance and teamwork.</small></div></li><li><span>02</span><div><strong>Turn feedback into action</strong><small>Improve your feedback with AI if you want it.</small></div></li><li><span>03</span><div><strong>Review progress</strong><small>See saved scores and feedback by month.</small></div></li></ol></div><form className="panel sign-in home-access" onSubmit={login}><p className="eyebrow">Demo access</p><h2>Choose your role</h2><p className="quiet home-access-lede">Explore one of 20 fictional employee profiles. No account needed.</p><div className="choice home-role-choice" role="radiogroup" aria-label="Demo role"><label><input type="radio" aria-label="Manager" name="role" checked={role==='manager'} onChange={()=>R('manager')}/><span style={{display:'flex',alignItems:'center',gap:10,minWidth:0}}><HomeRoleIcon manager/><span><strong>Manager</strong><small>Write a review and see team member metrics.</small></span></span></label><label><input type="radio" aria-label="Employee" name="role" checked={role==='employee'} onChange={()=>R('employee')}/><span style={{display:'flex',alignItems:'center',gap:10,minWidth:0}}><HomeRoleIcon/><span><strong>Employee</strong><small>See your scores and manager feedback.</small></span></span></label></div>{role==='employee'&&<div className="home-profile"><label htmlFor="profile">Employee profile</label><Roster id="profile" value={employee} onChange={E}/></div>}{messages}<button className="home-cta" type="submit" disabled={busy}>{busy?'Signing in…':'Enter demo'}</button><p className="quiet home-privacy"><strong>Fictional data only.</strong> To see the review you saved, switch to the same employee in this browser.</p></form></section>:<><section className={seat.role==='manager'?'page-title manager-banner':'page-title'}><p className="eyebrow">{seat.role==='manager'?'Manager dashboard':'Employee dashboard'}</p><h1>{seat.role==='manager'?'Performance dashboard':'Your check-in timeline'}</h1><p>{seat.role==='manager'?'See monthly scores, spot changes, and give feedback that people can act on.':'Read your monthly scores and manager feedback.'}</p></section>{seat.role==='manager'?<div className="manager-board"><div className="manager-toolbar"><div className="manager-person"><label htmlFor="pick" style={{fontSize:16,color:"#163c73"}}>Team member</label><Roster id="pick" disabled={busy} value={picked} onChange={x=>{P(x);O('');F('');}}/></div></div><section className="manager-workbench" style={{gridTemplateColumns:"minmax(0,1fr)"}} aria-labelledby="workspace-title"><div className="page-title manager-banner"><h2 id="workspace-title">Manager workspace</h2></div><form className="panel editor" onSubmit={save}><h3>Write a review</h3><div className="fields"><div><label htmlFor="month">Review month</label><input id="month" type="month" required value={month} onChange={e=>{M(e.target.value);F('');O('');}}/></div></div><fieldset><legend>Performance ratings</legend>{names.map(([k,label])=><div className="scale" key={k} style={{borderLeft:`3px solid ${{output:"#255ea9",attendance:"#6750a4",teamwork:"#087f79"}[k]}`,paddingLeft:10}}><strong id={'label-'+k}>{label}</strong><div role="group" aria-labelledby={'label-'+k}>{[1,2,3,4,5].map(n=><button type="button" key={n} aria-pressed={review[k]===n} aria-label={label+' '+n} onClick={()=>D(v=>({...v,[k]:n}))}>{n}</button>)}</div></div>)}</fieldset><label htmlFor="comment">Manager comment</label><textarea id="comment" ref={commentInput} disabled={loading} required maxLength="1000" value={review.comment} onChange={e=>{D(v=>({...v,comment:e.target.value}));setAiMessage('');O('');}} placeholder="Example: Handover notes list stock changes, but two notes missed who should follow up."/><CommentDictation key={picked+'-'+month} disabled={loading||busy||ai} onText={text=>{D(v=>({...v,comment:(v.comment.trimEnd()+(v.comment.trim()?' ':'')+text).slice(0,1000)}));setAiMessage('');O('');}}/><div className="ai"><button className="secondary" type="button" disabled={ai||loading} onClick={draft}>{loading?'Loading review…':ai?'Drafting…':'Improve with AI'}</button>{aiMessage&&<p className="error" role="alert">{aiMessage}</p>}</div>{messages}<button disabled={busy||loading} type="submit">{busy?'Saving…':'Save monthly review'}</button><p className="quiet">Saving the same employee and month updates the existing review.</p></form></section><ManagerMetrics key={picked} rows={rowsFor===picked?rows:[]} loading={loading} name={STAFF[picked-1]}/><History rows={rowsFor===picked?rows:[]} loading={loading} name={STAFF[picked-1]}/></div>:<>{messages}<EmployeeDashboard rows={rows} loading={loading} name={STAFF[chosen-1]}/></>}</>}</main><footer>Hiring prototype · Synthetic data only</footer></>;}
createRoot(document.getElementById('root')).render(<App/>);
