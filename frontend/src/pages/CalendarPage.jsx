import {useSearchParams} from 'react-router-dom';
import {useDrives} from '../hooks/useDrives.js';
import {connected,documentRows,persist} from '../services/workspace.js';
import {drafts} from '../services/draftStore.js';
import {useEffect,useState} from 'react';
import {useAuth,useStudentId} from '../hooks/useAuth.jsx';
import './Journey.css';

const types=['Reminder','Placement drive','Study goal','Assessment deadline','Preparation','Personal'];
const pad=n=>String(n).padStart(2,'0');
const dayKey=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
const blank=date=>({date,time:'09:00',title:'',type:types[0]});
const fromDate=date=>new Date(date+'T12:00');
function read(key){
  const rows=JSON.parse(localStorage.getItem(key)||'[]');
  if(!Array.isArray(rows))throw Error();
  return rows.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
}
export default function CalendarPage(){
  const owner=useStudentId();
  return owner?<Calendar key={owner} storage={'placement.events.v1.'+owner}/>:null;
}
function Calendar({storage}){
  const owner=useStudentId(),name=useAuth().user?.full_name?.trim().split(/\s+/)[0];
  const {rows:drives,error:driveError,retry}=useDrives();
  const [params,setParams]=useSearchParams();
  const requested=params.get('drive');
  const [saving,setSaving]=useState(false);
  function currentRows(){
    const remote=documentRows(owner,'events');
    return remote?[...remote].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)):read(storage);
  }
  const [now,tick]=useState(Date.now);
  const today=dayKey(new Date(now));
  const [day,choose]=useState(()=>drafts.get(storage)?.date||today);
  const [draft,put]=useState(()=>drafts.get(storage)||blank(today));
  function edit(value){
    if(value.id||value.title)drafts.set(storage,value);
    else drafts.delete(storage);
    put(value);
  }
  const [events,set]=useState([]),[error,fail]=useState(''),[message,notify]=useState('');
  useEffect(()=>{
    function sync(){
      try{set(currentRows());fail('');}catch{fail('Calendar storage unavailable. Check browser settings.');}
    }
    sync();
    const timer=setInterval(()=>tick(Date.now()),30000);
    window.addEventListener('storage',sync);
    return ()=>{clearInterval(timer);window.removeEventListener('storage',sync);};
  },[storage]);
  useEffect(()=>{
    if(!requested||!drives)return;
    const target=drives.find(r=>r.id===requested&&!r.cancelled);
    if(target){
      const key=dayKey(new Date(target.when));
      choose(key);
      put(old=>old.id||old.title?old:{...old,date:key});
    }else notify('This placement drive has ended or was cancelled.');
    setParams({}, {replace:true});
  },[requested,drives,setParams]);
  const dirty=!!draft.id||!!draft.title;
  useEffect(()=>{
    if(!dirty)return;
    function warn(e){e.preventDefault();e.returnValue='';}
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[dirty]);
  function select(date){
    choose(date);notify('');
    if(!draft.id)edit({...draft,date});
  }
  async function save(item,remove=false){
    if(saving)return;
    setSaving(true);
    try{
      const current=currentRows();
      const existing=current.find(e=>e.id===item.id);
      if(item.id&&(!existing||existing.revision!==item.revision))throw Error();
      const rows=current.filter(e=>e.id!==item.id);
      if(!remove)rows.push({...item,title:item.title.trim(),id:item.id||crypto.randomUUID(),revision:Date.now()});
      if(connected(owner))await persist(owner,'events','overall',rows);
      localStorage.setItem(storage,JSON.stringify(rows));
      set(read(storage));fail('');notify(remove?'Event deleted.':'Event saved.');
      if(!remove){choose(item.date);edit(blank(item.date));tick(Date.now());}
      else if(draft.id===item.id)edit(blank(day));
    }catch{fail('Could not save. Check browser storage or reopen the event if it changed elsewhere.');}
    finally{setSaving(false);}
  }
  const date=fromDate(day),year=date.getFullYear(),month=date.getMonth();
  const offset=(new Date(year,month,1).getDay()+6)%7;
  const count=new Date(year,month+1,0).getDate();
  // Never write staff notices into a student's private calendar.
  const placements=(drives??[]).filter(r=>!r.cancelled&&Date.parse(r.when)>now).map(r=>{
    const date=new Date(r.when);
    return {id:'drive-'+r.id,title:r.company,type:'TPO placement drive',date:dayKey(date),
      time:pad(date.getHours())+':'+pad(date.getMinutes()),drive:r};
  });
  const driveDates=new Set(placements.map(e=>e.date));
  const cancellations=(drives??[]).filter(d=>d.cancelled&&Date.parse(d.when)>now);
  const combined=[...events,...placements].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const upcoming=combined.filter(e=>new Date(e.date+'T'+e.time).getTime()+60000>now);
  const marked=new Set(combined.map(e=>e.date));
  function list(rows){
    return rows.map(e=><article className="agenda-item" key={e.id}>
      <small>{e.type} &middot; {fromDate(e.date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})} &middot; {e.time}</small>
      <b>{e.title}</b>
      {e.drive?<><span>{e.drive.venue}</span><p style={{whiteSpace:'pre-wrap'}}>{e.drive.message}</p></>:<>
      <button type="button" aria-label={'Edit '+e.title} onClick={()=>{
        if(dirty&&!window.confirm('Discard current event edits?'))return;
        choose(e.date);edit(e);notify('');document.getElementById('event-title')?.focus();
      }}>Edit</button>
      <button type="button" aria-label={'Delete '+e.title} onClick={()=>window.confirm('Delete this event?')&&save(e,true)}>Delete</button></>}
    </article>);
  }
  return <section className="journey"><h1>{name?name+"'s Calendar":'Student Calendar'}</h1>
    <small>{connected(owner)?'Account calendar':'Local calendar'}{saving?' / Saving...':''}</small>
    {error&&<p role="alert">{error}</p>}<p role="status">{message}</p>
    {driveError&&<p role="alert">Placement drives may be out of date. <button onClick={retry}>Retry</button></p>}
    {cancellations.length>0&&<section className="panel" aria-live="polite">
      <h2>Cancelled placement drives</h2>
      {cancellations.map(d=><p key={d.id}>Cancelled · {d.company} · {new Date(d.when).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</p>)}
    </section>}
    <div className="calendar-layout">
      <div className="panel"><div className="journey-line">
        <button aria-label="Previous month" onClick={()=>select(dayKey(new Date(year,month-1,1)))}>&lsaquo;</button>
        <b>{date.toLocaleDateString('en-IN',{month:'long',year:'numeric'})}</b>
        <button aria-label="Next month" onClick={()=>select(dayKey(new Date(year,month+1,1)))}>&rsaquo;</button>
      </div>
      <div className="month-grid">
        {['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=><small key={d}>{d}</small>)}
        {Array.from({length:offset},(_,i)=><span key={i}/>)}
        {Array.from({length:count},(_,i)=>{
          const key=dayKey(new Date(year,month,i+1));
          return <button key={key} aria-label={key+(driveDates.has(key)?' with placement drive':marked.has(key)?' with events':'')} aria-pressed={day===key}
            aria-current={today===key?'date':undefined} className={driveDates.has(key)?'drive-date':marked.has(key)?'marked':''} onClick={()=>select(key)}>{i+1}</button>;
        })}
      </div>
      <button onClick={()=>select(today)}>Today</button>
      <small className="drive-key">Placement drive</small>
      <h2>{date.toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'short'})}</h2>
      {marked.has(day)?list(combined.filter(e=>e.date===day)):<p>No events planned.</p>}</div>
      <form className="panel" onSubmit={e=>{e.preventDefault();if(draft.title.trim())save(draft);}}>
        <h2>{draft.id?'Edit event':'New event'}</h2>
        <label>Event title<input id="event-title" required maxLength={100} value={draft.title} placeholder="Mock interview" onChange={e=>edit({...draft,title:e.target.value})}/></label>
        <label>Category<select value={draft.type} onChange={e=>edit({...draft,type:e.target.value})}>{types.map(t=><option key={t}>{t}</option>)}</select></label>
        <label>Date<input type="date" min="1000-01-01" max="9999-12-31" required value={draft.date} onChange={e=>edit({...draft,date:e.target.value})}/></label>
        <label>Time<input type="time" required value={draft.time} onChange={e=>edit({...draft,time:e.target.value})}/></label>
        <button disabled={saving||!draft.title.trim()}>{draft.id?'Update event':'Add event'}</button>
        {dirty&&<button type="button" onClick={()=>edit(blank(day))}>Cancel</button>}
      </form>
    </div>
    <section className="panel"><h2>Upcoming events and reminders</h2>{upcoming.length?list(upcoming):<p>No upcoming events.</p>}</section>
  </section>;
}
