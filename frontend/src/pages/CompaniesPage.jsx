import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/apiClient.js';
import {useAuth} from '../hooks/useAuth.jsx';
export default function CompaniesPage() {
  const {user}=useAuth();
  const [items,setItems] = useState(null);
  const [page,setPage] = useState(1);
  const [total,setTotal] = useState(0);
  const [error,setError] = useState('');
  useEffect(()=>{
    let active = true;
    setItems(null); setError('');
    api.get('/companies',{params:{page}}).then(({data,meta})=>{
      if(active){setItems(data);setTotal(meta.total);}
    }).catch(e=>active && setError(e.message));
    return ()=>{active=false;};
  },[page]);
  return <section><h1>Select a company</h1>{error && <p role="alert">{error}</p>}
    {!items && !error && <p>Loading companies…</p>}{items?.length===0 && <p>No active companies.</p>}
    <div className="company-grid">{items?.map(c=><article key={c.id}><span className="company-mark" aria-hidden="true">{c.name.slice(0,1)}</span><h2>{c.name}</h2><p>{c.role_title}</p><p>{c.description}</p>
      <details><summary>Role requirements</summary><dl>{Object.entries(c.requirements || {}).map(([k,v])=><div key={k}><dt>{k.replaceAll('_',' ')}</dt><dd>{v}</dd></div>)}</dl>
      <ul>{c.target_skills.map(t=><li key={t.skill_id}>{t.skill.name} ({t.importance})</li>)}</ul></details>
      {user.role==='student'&&<Link className="workspace-action" to={'/companies/'+c.id+'/readiness'}>View readiness for {c.name}</Link>}</article>)}</div>
    {total>20 && <nav><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button>
    <button disabled={page*20>=total} onClick={()=>setPage(page+1)}>Next</button></nav>}</section>;
}
