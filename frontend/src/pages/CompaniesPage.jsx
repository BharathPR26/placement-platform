import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/apiClient.js';
import {useAuth} from '../hooks/useAuth.jsx';
export default function CompaniesPage() {
  const {user}=useAuth();
  const [items,setItems] = useState(null);
  const [page,setPage] = useState(1);
  const [search,setSearch] = useState('');
  const [error,setError] = useState('');
  useEffect(()=>{
    let active = true;
    async function load(){
      const catalog=[];
      for(let next=1; active; next++){
        const {data,meta}=await api.get('/companies',{params:{page:next,page_size:100}});
        catalog.push(...data);
        if(!data.length || catalog.length>=meta.total) break;
      }
      if(active) setItems(catalog);
    }
    load().catch(e=>active && setError(e.message));
    return ()=>{active=false;};
  },[]);
  const query=search.trim().toLowerCase();
  const matches=items?.filter(c=>(c.name+' '+c.role_title).toLowerCase().includes(query));
  const total=matches?.length ?? 0;
  return <section><h1>Company &amp; role selection</h1>
    <label className="catalog-search">Find a company or role<input type="search" placeholder="Search companies and roles" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/></label>
    {error && <p role="alert">{error}</p>}
    {!items && !error && <p>Loading companies.</p>}{items && !total && <p>{query?'No companies match your search.':'No active companies.'}</p>}
    <div className="company-grid">{matches?.slice((page-1)*20,page*20).map(c=><article key={c.id}><span className="company-mark" aria-hidden="true">{c.name.slice(0,1)}</span><h2>{c.name}</h2><p>{c.role_title}</p><p>{c.description}</p>
      <details><summary>Role requirements</summary><dl>{Object.entries(c.requirements || {}).map(([k,v])=><div key={k}><dt>{k.replaceAll('_',' ')}</dt><dd>{v}</dd></div>)}</dl>
      <ul>{c.target_skills.map(t=><li key={t.skill_id}>{t.skill.name} ({t.importance})</li>)}</ul></details>
      {user.role==='student'&&<Link className="workspace-action" to={'/companies/'+c.id+'/readiness'}>View readiness for {c.name}</Link>}</article>)}</div>
    {total>20 && <nav><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button>
    <button disabled={page*20>=total} onClick={()=>setPage(page+1)}>Next</button></nav>}</section>;
}
