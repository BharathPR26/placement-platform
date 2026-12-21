import {demoNames} from '../services/demoNames.js';
import {useEffect,useState} from 'react';
import api from '../services/apiClient.js';
import {useDraft} from './useDraft.js';

const labels={semester:'Semester',cgpa:'CGPA',tenth_marks:'10th Marks',twelfth_marks:'12th Marks',backlog_count:'Active backlogs'};
export default function ProfilePage(){
  const {draft,setDraft,dirty,warning,acceptDraft,reset}=useDraft('contact');
  const [profile,set]=useState(null),[message,status]=useState(''),[busy,lock]=useState(false);
  function accept(data,saved=false){
    set(data);
    acceptDraft({phone:data.phone??'',interests:(data.career_interests??[]).join('\n')},saved);
  }
  useEffect(()=>{
    let active=true;
    api.get('/profile/me').then(({data})=>{if(active)accept(data);}).catch(e=>{if(active)status(e.message);});
    return ()=>{active=false;};
  },[]);
  async function submit(e){
    e.preventDefault();
    const career_interests=draft.interests.split('\n').map(line=>line.trim()).filter(Boolean);
    if(career_interests.length>5||career_interests.some(s=>s.length>50)){
      status('Use up to 50 characters per line and at most five lines.');return;
    }
    lock(true);status('');
    try{
      const {data}=await api.put('/profile/contact',{phone:draft.phone.trim(),career_interests});
      accept(data,true);status('Profile saved.');
    }catch(e){status(e.message);}finally{lock(false);}
  }
  return <section><h1>My Profile</h1>
    <p role="status">{message||(!profile&&'Loading profile...')}</p>
    {profile&&draft&&<>
      <section className="panel"><h2>{profile.full_name}</h2>
        <dl className="record-fields">{Object.entries({USN:profile.usn,Email:profileEmail(profile),Department:profile.department,Batch:profile.batch_year}).map(([k,v])=>
          <div key={k}><dt>{k}</dt><dd>{v??'Unavailable'}</dd></div>)}</dl>
        <strong>Profile completion {profile.profile_completion.score}%</strong>
        {profile.profile_completion.missing?.length>0&&<p>Missing {profile.profile_completion.missing.join(', ')}</p>}
      </section>
      <section className="panel"><h2>Academic details</h2><dl className="record-fields">
        {Object.entries(labels).map(([k,label])=><div key={k}><dt>{label}</dt><dd>{profile.academics?.[k]??'Unavailable'}</dd></div>)}
      </dl></section>
      <form onSubmit={submit}><fieldset disabled={busy}><legend>Contact and interests</legend>
        <label>Contact number<input required type="tel" autoComplete="tel" value={draft.phone} onChange={e=>{status('');setDraft({...draft,phone:e.target.value});}}/></label>
        <label>Career interests (optional)<textarea rows={2} placeholder="Which roles or fields interest you?" value={draft.interests} onChange={e=>{status('');setDraft({...draft,interests:e.target.value});}}/></label>
        {warning&&<p role="alert">{warning}</p>}
        <div className="profile-actions"><button disabled={!dirty}>Save Profile</button>
          {dirty&&<button type="button" onClick={reset}>Discard changes</button>}</div>
      </fieldset></form>
    </>}
  </section>;
}

function profileEmail({email,usn}){
  const match=/^([a-z]+)\.[a-z]+@demo\.college\.edu$/.exec(email);
  return import.meta.env.DEV && import.meta.env.VITE_LOCAL_STUDENT_DEMO &&
    /^1DM\d{2}[A-Z]{2}\d{3}$/.test(usn) && match && demoNames.includes(match[1])
    ? match[1]+'34@gmail.com' : email;
}
