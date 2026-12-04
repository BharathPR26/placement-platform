import { useEffect, useState } from 'react';
import api from '../services/apiClient.js';

const sections = {
  skills: { skill_id: '', level: 'beginner' },
  projects: { title: '', description: '', tech_stack: [], project_url: '' },
  internships: { company_name: '', role_title: '', duration_months: 1, description: '' },
  achievements: { achievement_type: 'other', title: '', description: '', achieved_on: '' },
};
const choices = { level: ['beginner','intermediate','advanced'], achievement_type: ['hackathon','competition','award','other'] };
const label = key => key.replaceAll('_',' ');
async function all(path) {
  const rows = [];
  for (let page = 1; ; page++) {
    const {data, meta} = await api.get(path, {params:{page,page_size:100}});
    rows.push(...data);
    if (rows.length >= meta.total || data.length < 100) return rows;
  }
}
export default function ProfilePage() {
  const [profile,setProfile] = useState(null);
  const [draft,setDraft] = useState(null);
  const [skills,setSkills] = useState([]);
  const [files,setFiles] = useState([]);
  const [busy,setBusy] = useState(false);
  const [status,setStatus] = useState('');
  function accept(data) {
    setProfile(data);
    const fields = {};
    for (const key of ['phone','communication_level','has_no_internship','career_interests',...Object.keys(sections)]) fields[key] = data[key];
    fields.skills = fields.skills.map(({skill_id,level}) => ({skill_id,level}));
    setDraft(fields);
  }
  async function load() {
    const [record, taxonomy, certificates] = await Promise.all([api.get('/profile/me'), all('/skills'), all('/certificates')]);
    accept(record.data); setSkills(taxonomy); setFiles(certificates);
  }
  useEffect(() => { load().catch(error => setStatus(error.message)); }, []);
  async function run(action,message) {
    setBusy(true);
    try { await action(); setStatus(message); } catch(error) { setStatus(error.message); } finally { setBusy(false); }
  }
  function edit(key,value) { setDraft(current => ({...current,[key]:value})); }
  function changeRow(group,index,key,value) {
    edit(group,draft[group].map((item,i) => i === index ? {...item,[key]:value} : item));
  }
  async function refreshCertificates() {
    const [record, certificates] = await Promise.all([api.get('/profile/me'), all('/certificates')]);
    setProfile(record.data); setFiles(certificates);
  }
  return <section>
    <h1>Student profile</h1><p role="status">{status || (!profile && 'Loading profile…')}</p>
    {profile && <>
      <section className="panel"><h2>{profile.full_name}</h2><p>{profile.usn} · {profile.department} · Batch {profile.batch_year}</p>
      <dl className="record-fields">{Object.entries(profile.academics || {}).map(([key,value]) => <div key={key}><dt>{label(key)}</dt><dd>{value}</dd></div>)}</dl>
      <p>Profile completion <strong>{profile.profile_completion.score}%</strong></p></section>
      <form onSubmit={e=>{e.preventDefault();const body={...draft,career_interests:draft.career_interests.map(v=>v.trim()).filter(Boolean),
        projects:draft.projects.map(p=>({...p,tech_stack:p.tech_stack.map(v=>v.trim()).filter(Boolean)}))};
        run(async()=>accept((await api.put('/profile/me',body)).data),'Profile saved');}}>
        <fieldset disabled={busy}><legend>Contact and interests</legend>
          <label>Phone <input required value={draft.phone} onChange={e=>edit('phone',e.target.value)}/></label>
          <label>Communication level <select value={draft.communication_level ?? ''} onChange={e=>edit('communication_level',Number(e.target.value)||null)}>
            <option value="">Choose level</option>{[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}</select></label>
          <label>Career interests (one per line)<textarea value={draft.career_interests.join('\n')} onChange={e=>edit('career_interests',e.target.value.split('\n'))}/></label>
          <label><input type="checkbox" checked={draft.has_no_internship} onChange={e=>edit('has_no_internship',e.target.checked)}/> I have no internship</label>
        </fieldset>
        {Object.entries(sections).map(([group,template])=><fieldset key={group} disabled={busy}><legend>{label(group)}</legend>
          {draft[group].map((row,index)=><div key={index}>{Object.keys(template).map(key=><label key={key}>{label(key)} {
            key==='skill_id' ? <select required value={row[key]} onChange={e=>changeRow(group,index,key,e.target.value)}><option value="">Choose skill</option>{skills.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select> :
            choices[key] ? <select value={row[key]} onChange={e=>changeRow(group,index,key,e.target.value)}>{choices[key].map(v=><option key={v}>{v}</option>)}</select> :
            <input type={key==='achieved_on'?'date':key==='duration_months'?'number':'text'} value={Array.isArray(row[key])?row[key].join(','):row[key]??''}
            onChange={e=>changeRow(group,index,key,key==='duration_months'?Number(e.target.value):key==='tech_stack'?e.target.value.split(','):e.target.value||null)}/>}</label>)}
            <button type="button" onClick={()=>edit(group,draft[group].filter((_,i)=>i!==index))}>Remove entry</button></div>)}
          <button type="button" onClick={()=>edit(group,[...draft[group],{...template, ...(group==='projects'?{project_url:null}:{}), ...(group==='achievements'?{achieved_on:null}:{})}])}>Add entry</button>
        </fieldset>)}<button disabled={busy}>Save profile</button>
      </form>
      <h2>Certificates</h2>
      <form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const body=new FormData(form);run(async()=>{
        await api.post('/certificates',body);form.reset();await refreshCertificates();
      },'Certificate uploaded');}}><fieldset disabled={busy}><legend>Upload certificate</legend>
        <label>Title <input name="title" required maxLength={200}/></label>
        <label>Type <select name="certificate_type">{['course','internship','workshop','hackathon','other'].map(v=><option key={v}>{v}</option>)}</select></label>
        <label>PDF, JPEG or PNG (up to 5 MB) <input name="file" required type="file" accept="application/pdf,image/jpeg,image/png"/></label>
        <button>Upload</button></fieldset></form>
      {files.length===0 && <p>No certificates uploaded.</p>}
      <ul>{files.map(file=><li key={file.id}><a href={file.signed_url} target="_blank" rel="noreferrer">{file.title}</a>{' '}
        <button disabled={busy} onClick={()=>run(async()=>{await api.delete('/certificates/'+file.id);await refreshCertificates();},'Certificate deleted')}>Delete {file.title}</button></li>)}</ul>
    </>}
  </section>;
}
