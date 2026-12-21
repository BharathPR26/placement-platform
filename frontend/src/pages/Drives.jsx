import {useState} from 'react';
import {useDrives} from '../hooks/useDrives.js';
import {Link} from 'react-router-dom';
import api from '../services/apiClient.js';

export default function Drives({staff=false}){
  const {rows,error,retry}=useDrives();
  const [status,say]=useState(''),[busy,lock]=useState(false);
  async function submit(e){
    e.preventDefault();
    const form=e.currentTarget;
    const data=Object.fromEntries(new FormData(form));
    if(new Date(data.when).getTime()<=Date.now()){say('Choose a future drive time.');return;}
    lock(true);say('');
    try{
      await api.post('/drives',{...data,when:new Date(data.when).toISOString()});
      form.reset();say('Published to student dashboards and calendars.');retry();
    }catch(e){say(e.message);}
    finally{lock(false);}
  }
  async function cancel(row){
    if(!window.confirm('Notify all students that the '+row.company+' drive is cancelled?'))return;
    lock(true);say('');
    try{await api.delete('/drives/'+row.id);say('Cancellation published.');retry();}
    catch(e){say(e.message);}
    finally{lock(false);}
  }
  return <section style={{overflowWrap:'anywhere'}}>
    {staff&&<><h1>Schedules</h1>
      <form className="panel drive-form" onSubmit={submit}>
        <h2>Schedule a placement drive</h2>
        <label>Company<input required name="company" maxLength={100}/></label>
        <label>Drive date and time (local)<input required name="when" type="datetime-local"/></label>
        <label>Venue or meeting link<input required name="venue" maxLength={180}/></label>
        <label>Message for students<textarea required name="message" maxLength={800} rows={3}/></label>
        <small>Students will see this on their dashboard and calendar.</small>
        <button disabled={busy}>Publish to all students</button>
        <p role="status">{status}</p>
      </form></>}
    <div className="panel">
      <h2>{staff?'Upcoming drives':'Notifications'}</h2>
      {error&&<p role="alert">Drive updates unavailable. <button onClick={()=>retry()}>Retry</button></p>}
      {!error&&!rows&&<p>Checking placement drives…</p>}
      {!error&&rows?.length===0&&<p>No upcoming placement drives.</p>}
      <div aria-live="polite">{rows?.map(r=><article key={r.id}>
        <h3>{r.cancelled?'Cancelled · ':''}{r.company}</h3>
        <time dateTime={r.when}>{new Date(r.when).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</time>
        {!r.cancelled&&<><p>{r.venue}</p><p style={{whiteSpace:'pre-wrap'}}>{r.message}</p>
          {!staff&&<Link to={'/calendar?drive='+encodeURIComponent(r.id)}>View in calendar</Link>}
          {staff&&r.canCancel&&<button disabled={busy} onClick={()=>cancel(r)}>Cancel drive</button>}</>}
      </article>)}</div>
    </div>
  </section>;
}
