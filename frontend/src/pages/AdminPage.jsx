import {useEffect,useRef,useState} from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import api from '../services/apiClient.js';
const tabs={'college-records':'College records',companies:'Companies',users:'Staff users'};
const defaults={min_cgpa:0,min_tenth_marks:0,min_twelfth_marks:0,max_backlogs:0,min_communication:1,min_projects:0,min_internships:0,min_certificates:0};
function CompanyEditor({company,skills,busy,save}){
  const c=company||{};
  return <form onSubmit={e=>{e.preventDefault();const form=new FormData(e.currentTarget);
    const requirements=Object.fromEntries(Object.keys(defaults).map(k=>[k,Number(form.get(k))]));
    const target_skills=skills.filter(s=>form.get(s.id)).map(s=>({skill_id:s.id,importance:form.get(s.id)}));
    save(c.id?'put':'post','/admin/companies'+(c.id?'/'+c.id:''),{name:form.get('name'),role_title:form.get('role_title'),
      company_track:form.get('company_track'),description:form.get('description'),is_active:form.has('is_active'),requirements,target_skills});}}>
    <fieldset disabled={busy}><legend>{c.id?'Edit company':'Create company'}</legend>
    {['name','role_title','description'].map(k=><label key={k}>{k.replace('_',' ')} <input name={k} required={k!=='description'} defaultValue={c[k]||''}/></label>)}
    <label>Track <select name="company_track" defaultValue={c.company_track||'other'}>{['service','product','core','other'].map(k=><option key={k}>{k}</option>)}</select></label>
    <label><input type="checkbox" name="is_active" defaultChecked={c.is_active??true}/> Active</label>
    {Object.entries(defaults).map(([k,v])=><label key={k}>{k.replaceAll('_',' ')} <input required name={k} type="number" min="0" step={['min_cgpa','min_tenth_marks','min_twelfth_marks'].includes(k)?'.01':'1'} defaultValue={c.requirements?.[k]??v}/></label>)}
    {skills.map(s=><label key={s.id}>{s.name}<select name={s.id} defaultValue={c.target_skills?.find(t=>t.skill_id===s.id)?.importance||''}>
    <option value="">Unused</option><option>required</option><option>preferred</option></select></label>)}<button>Save company</button></fieldset></form>;
}
function StudentProfile({id}){
  const [profile,setProfile]=useState(null),[error,setError]=useState('');
  useEffect(()=>{
    let active=true;
    api.get('/admin/students/'+id).then(r=>active&&setProfile(r.data)).catch(e=>active&&setError(e.message));
    return ()=>{active=false;};
  },[id]);
  if(error) return <p role="alert">{error}</p>;
  if(!profile) return <p role="status">Loading profile.</p>;
  const groups={
    Skills:profile.skills.map(s=>[s.name,s.level]),
    Projects:profile.projects.map(p=>[p.title,p.description,p.tech_stack?.join(', '),p.project_url]),
    Internships:profile.internships.map(i=>[i.company_name,i.role_title,i.duration_months+' months',i.description]),
    Achievements:profile.achievements.map(a=>[a.title,a.achievement_type,a.description,a.achieved_on])
  };
  return <article><h3>{profile.full_name}</h3>
    <p>Phone {profile.phone} · Certificates {profile.certificate_count} · Profile {profile.profile_completion.score}% complete</p>
    <p>Career interests: {profile.career_interests.join(', ') || 'None listed'}</p>
    <p>Communication level: {profile.communication_level ?? 'Unspecified'}</p>
    {Object.entries(groups).map(([label,rows])=><section key={label}><h4>{label}</h4>
      {rows.length ? <ul>{rows.map((row,i)=><li key={i}>{row.filter(Boolean).join(' · ')}</li>)}</ul> : <p>None listed</p>}</section>)}
  </article>;
}

function ProfileDialog({record,onClose}){
  const dialogRef=useRef(null);
  useEffect(()=>{
    const dialog=dialogRef.current;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={dialogRef} aria-labelledby="profile-title" className="student-profile-dialog"
    onCancel={e=>{e.preventDefault();onClose();}}>
    <header><h2 id="profile-title">{record.full_name} · Student profile</h2>
      <button type="button" onClick={onClose}>Close profile</button></header>
    {record.student_id ? <StudentProfile id={record.student_id}/> :
      <p role="alert">The server did not return the student ID. Restart the backend and refresh the roster.</p>}
  </dialog>;
}

export function DepartmentRecords(){
  const { user } = useAuth();
  return <AdminPage department={user.department}/>;
}

export default function AdminPage({department}){
  const [selected,setSelected]=useState(null);
  const [draft,setDraft]=useState(''),[search,setSearch]=useState('');
  const [listError,setListError]=useState('');
  function applySearch(value){
    setSearch(value.trim());
    setPage(1);
    setSelected(null);
  }
  const [staffRole,setStaffRole]=useState('department_admin');
  const [tab,setTab]=useState('college-records'),[page,setPage]=useState(1),[result,setResult]=useState(null);
  const [company,edit]=useState(null),[skills,setSkills]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[revision,refresh]=useState(0);
  useEffect(()=>{let active=true;setResult(null);setListError('');
    const params={page};
    if(tab==='college-records' && search) params.search=search;
    api.get('/admin/'+tab,{params}).then(r=>active&&setResult(r)).catch(e=>active&&setListError(e.message));return()=>{active=false;};},[tab,page,revision,search]);
  useEffect(()=>{if(tab!=='companies')return;let active=true;async function load(){const items=[];for(let p=1;;p++){
    const r=await api.get('/skills',{params:{page:p,page_size:100}});items.push(...r.data);if(items.length>=r.meta.total||r.data.length===0)break;
  }if(active)setSkills(items);}load().catch(e=>active&&setMessage(e.message));return()=>{active=false;};},[tab]);
  async function save(method,path,body,form){
    setBusy(true);try{const {data}=await api[method](path,body);setMessage(data.inserted!==undefined?
    data.inserted+' inserted, '+data.updated+' updated.':'Saved');form?.reset();edit(null);refresh(v=>v+1);}
    catch(e){setMessage([e.message,...(e.details||[]).map(d=>(d.row?'Row '+d.row+' · ':'')+d.message)].join('\n'));}finally{setBusy(false);}
  }
  return <section><h1>{department ? department+' students' : 'Administration'}</h1>{!department && <nav>{Object.entries(tabs).map(([k,v])=><button key={k} disabled={busy||tab===k} onClick={()=>{setSelected(null);setTab(k);setPage(1);setMessage('');edit(null);}}>{v}</button>)}</nav>}
    <p role="status" style={{whiteSpace:'pre-line'}}>{message}</p><h2>{tabs[tab]}</h2>
    {!department && tab==='college-records'&&<form onSubmit={e=>{e.preventDefault();save('post','/admin/college-records/import',new FormData(e.currentTarget),e.currentTarget);}}>
      <label>College records CSV (2 MB, 5,000 rows maximum) <input required name="file" type="file" accept=".csv"/></label><button disabled={busy}>Import records</button></form>}
    {tab==='college-records' && <form role="search" onSubmit={e=>{e.preventDefault();applySearch(draft);}}>
      <label>Find a student <input type="search" placeholder="Student name or USN" maxLength={100}
        value={draft} onChange={e=>setDraft(e.target.value)}/></label>
      <button type="submit">Search</button>
      {(draft || search) && <button type="button" onClick={()=>{setDraft('');applySearch('');}}>Clear</button>}
    </form>}
    {tab==='college-records' && result && search && <p role="status">{result.meta.total} matching student records for “{search}”</p>}
    {tab==='users'&&<form onSubmit={e=>{e.preventDefault();save('post','/admin/users',Object.fromEntries(new FormData(e.currentTarget)),e.currentTarget);}}>
      <fieldset disabled={busy}><legend>Create staff account</legend>{['full_name','email','password'].map(k=><label key={k}>{k.replace('_',' ')}
      <input required name={k} type={k==='full_name'?'text':k} autoComplete={k==='password'?'new-password':'off'}/></label>)}
      <label>Role<select name="role" value={staffRole} onChange={e=>setStaffRole(e.target.value)}>
        <option value="department_admin">Department admin</option><option value="tpo">Placement officer (college-wide)</option></select></label>
        {staffRole==='department_admin' && <label>Department (as listed in College records)<input name="department" required maxLength={200}/></label>}<button>Create account</button></fieldset></form>}
    {tab==='companies'&&skills&&<CompanyEditor key={(company?.id||'new')+'-'+revision} company={company} skills={skills} busy={busy} save={save}/>}
    {result?<>{tab==='college-records' ? <div style={{overflowX:'auto'}}><table><thead><tr>
      {['Student','USN','Department','Email','Batch','Semester','CGPA','10th marks','12th marks','Backlogs','Account'].map(h=><th key={h}>{h}</th>)}
      </tr></thead><tbody>{result.data.map(r=><tr key={r.id}>
        {['full_name','usn','department','email','batch_year','semester','cgpa','tenth_marks','twelfth_marks','backlog_count'].map(k=><td key={k}>{r[k]}</td>)}<td>{r.claimed?<button onClick={()=>setSelected(r)}>View profile</button>:department?'Unclaimed':<details><summary>Set registration email</summary>
        <form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;save('put','/admin/college-records/'+r.id+'/email',{email:new FormData(form).get('email'),previous_email:r.email},form);}}>
          <label>Student inbox for {r.usn}<input type="email" name="email" required maxLength={254}/></label>
          <button disabled={busy}>Save email</button></form></details>}</td>
      </tr>)}</tbody></table></div> : <ul>{result.data.map(r=><li key={r.id}>{r.full_name||r.name} · {tab==='companies'?r.role_title:tab==='users'?[r.role.replace('_',' '),r.department].filter(Boolean).join(' / '):r.usn+' · '+(r.claimed?'claimed':'unclaimed')}
    {tab==='companies'&&<button onClick={()=>edit(r)}>Edit {r.name}</button>}</li>)}</ul>}{!result.data.length&&<p>No records.</p>}
    {tab==='college-records' && selected && <ProfileDialog record={selected} onClose={()=>setSelected(null)}/>}
    {result.meta.total>20&&<nav><button disabled={page===1} onClick={()=>{setSelected(null);setPage(page-1);}}>Previous</button><button disabled={page*20>=result.meta.total} onClick={()=>{setSelected(null);setPage(page+1);}}>Next</button></nav>}</>:listError?<p role="alert">{listError}</p>:<p>Loading list…</p>}</section>;
}
