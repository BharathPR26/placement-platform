import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import api from '../services/apiClient.js';
import {Result} from './PredictionPage.jsx';

export function StudentDashboard(){
  const [data,set]=useState(null),[error,fail]=useState('');
  useEffect(()=>{api.get('/dashboard/student').then(r=>set(r.data)).catch(e=>fail(e.message));},[]);
  return <section><h1>Student dashboard</h1>{error&&<p role="alert">{error}</p>}{data?<>
    <h2>{data.profile.full_name}</h2><p>CGPA {data.academics?.cgpa} · Profile {data.profile_completion.score}% complete · {data.certificate_count} certificates</p>
    <p><Link to="/profile">Edit profile</Link> · <Link to="/companies">Select a company</Link> · <Link to="/history">History ({data.history_count})</Link></p>
    {data.most_recent_prediction?<Result row={data.most_recent_prediction}/>:<p>Select a company to run your first assessment.</p>}
    <h2>Latest scores by company</h2><ul>{data.latest_predictions.map(p=><li key={p.id}><Link to={'/predictions/'+p.id}>{p.company.name} · {p.score}/100</Link></li>)}</ul></>:!error&&<p>Loading dashboard…</p>}</section>;
}
export function TpoDashboard(){
  const [filters,setFilters]=useState({}),[page,setPage]=useState(1),[result,set]=useState(null),[error,fail]=useState('');
  useEffect(()=>{let active=true;set(null);fail('');const common=Object.fromEntries(Object.entries(filters).filter(([k])=>['company_id','department','batch_year'].includes(k)));
    Promise.all([api.get('/tpo/analytics',{params:common}),api.get('/tpo/students',{params:{...filters,page}})])
    .then(([a,s])=>active&&set({a:a.data,s:s.data,total:s.meta.total})).catch(e=>active&&fail(e.message));return()=>{active=false;};
  },[filters,page]);
  return <section><h1>Placement officer dashboard</h1><form onSubmit={e=>{e.preventDefault();setPage(1);setFilters(Object.fromEntries([...new FormData(e.currentTarget)].filter(([,v])=>v!=='')));}}>
    {['department','batch_year','company_id','search','threshold'].map(k=><label key={k}>{k.replace('_',' ')} <input name={k}/></label>)}
    {Object.entries({label:['ready','near_ready','needs_training'],assessed:['true','false'],sort:['score_asc','score_desc','name']}).map(([k,v])=><label key={k}>{k}<select name={k}><option value="">Any</option>{v.map(i=><option key={i}>{i}</option>)}</select></label>)}<button>Apply filters</button></form>
    {error&&<p role="alert">{error}</p>}{result?<><p>{result.a.summary.assessed} assessed · {result.a.summary.not_assessed} awaiting assessment</p>
    {Object.entries(result.a.readiness_distribution).map(([k,v])=><span key={k}>{k.replace('_',' ')} {v} · </span>)}
    <h2>Departments</h2><ul>{result.a.department_readiness.map(d=><li key={d.department}>{d.department} · average {d.avg_score??'—'} · {d.ready_count} ready</li>)}</ul>
    <h2>Companies</h2><ul>{result.a.company_readiness.map(c=><li key={c.company_id}>{c.company_name} · average {c.avg_score??'—'} · {c.ready_count} ready</li>)}</ul>
    <h2>Common gaps</h2><ul>{result.a.common_gaps.map(g=><li key={g.gap_type+g.label}>{g.label} · {g.student_count} students</li>)}</ul>
    <h2>Students</h2><table><thead><tr>{['Name','USN','Department','Score','Top gaps'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{result.s.map(s=><tr key={s.student_id}><td>{s.full_name}</td><td>{s.usn}</td><td>{s.department}</td><td>{s.score??'Not assessed'}</td><td>{s.top_gaps.join(', ')}</td></tr>)}</tbody></table>
    <button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button><button disabled={page*20>=result.total} onClick={()=>setPage(page+1)}>Next</button></>:!error&&<p>Loading cohort…</p>}</section>;
}
