import {useEffect,useState} from 'react';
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
export default function AdminPage(){
  const [tab,setTab]=useState('college-records'),[page,setPage]=useState(1),[result,setResult]=useState(null);
  const [company,edit]=useState(null),[skills,setSkills]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[revision,refresh]=useState(0);
  useEffect(()=>{let active=true;setResult(null);api.get('/admin/'+tab,{params:{page}}).then(r=>active&&setResult(r)).catch(e=>active&&setMessage(e.message));return()=>{active=false;};},[tab,page,revision]);
  useEffect(()=>{if(tab!=='companies')return;let active=true;async function load(){const items=[];for(let p=1;;p++){
    const r=await api.get('/skills',{params:{page:p,page_size:100}});items.push(...r.data);if(items.length>=r.meta.total||r.data.length===0)break;
  }if(active)setSkills(items);}load().catch(e=>active&&setMessage(e.message));return()=>{active=false;};},[tab]);
  async function save(method,path,body,form){
    setBusy(true);try{const {data}=await api[method](path,body);setMessage(data.inserted!==undefined?
    data.inserted+' inserted, '+data.updated+' updated.':'Saved');form?.reset();edit(null);refresh(v=>v+1);}
    catch(e){setMessage([e.message,...(e.details||[]).map(d=>(d.row?'Row '+d.row+' · ':'')+d.message)].join('\n'));}finally{setBusy(false);}
  }
  return <section><h1>Administration</h1><nav>{Object.entries(tabs).map(([k,v])=><button key={k} disabled={busy||tab===k} onClick={()=>{setTab(k);setPage(1);setMessage('');edit(null);}}>{v}</button>)}</nav>
    <p role="status" style={{whiteSpace:'pre-line'}}>{message}</p><h2>{tabs[tab]}</h2>
    {tab==='college-records'&&<form onSubmit={e=>{e.preventDefault();save('post','/admin/college-records/import',new FormData(e.currentTarget),e.currentTarget);}}>
      <label>College records CSV (2 MB, 5,000 rows maximum) <input required name="file" type="file" accept=".csv"/></label><button disabled={busy}>Import records</button></form>}
    {tab==='users'&&<form onSubmit={e=>{e.preventDefault();save('post','/admin/users',Object.fromEntries(new FormData(e.currentTarget)),e.currentTarget);}}>
      <fieldset disabled={busy}><legend>Create staff account</legend>{['full_name','email','password'].map(k=><label key={k}>{k.replace('_',' ')}
      <input required name={k} type={k==='full_name'?'text':k} autoComplete={k==='password'?'new-password':'off'}/></label>)}
      <label>Role<select name="role"><option>tpo</option><option>admin</option></select></label><button>Create account</button></fieldset></form>}
    {tab==='companies'&&skills&&<CompanyEditor key={(company?.id||'new')+'-'+revision} company={company} skills={skills} busy={busy} save={save}/>}
    {result?<><ul>{result.data.map(r=><li key={r.id}>{r.full_name||r.name} · {tab==='companies'?r.role_title:tab==='users'?r.role:r.usn+' · '+(r.claimed?'claimed':'unclaimed')}
    {tab==='companies'&&<button onClick={()=>edit(r)}>Edit {r.name}</button>}</li>)}</ul>{!result.data.length&&<p>No records.</p>}
    {result.meta.total>20&&<nav><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button><button disabled={page*20>=result.meta.total} onClick={()=>setPage(page+1)}>Next</button></nav>}</>:<p>Loading list…</p>}</section>;
}
