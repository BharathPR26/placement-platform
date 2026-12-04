import { useEffect,useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/apiClient.js';
export default function HistoryPage(){
  const [page,setPage]=useState(1),[result,setResult]=useState(null),[error,setError]=useState('');
  useEffect(()=>{let active=true;setResult(null);setError('');api.get('/predictions/history',{params:{page}}).then(r=>active&&setResult(r)).catch(e=>active&&setError(e.message));return()=>{active=false;};},[page]);
  return <section><h1>Prediction history</h1>{error&&<p role="alert">{error}</p>}{result ? <>
    {result.data.length===0&&<p>No assessments yet. <Link to="/companies">Select a company</Link></p>}
    <ul className="ledger history-ledger">{result.data.map(p=><li key={p.id}><Link to={'/predictions/'+p.id}><span>{p.company.name}<small>{new Date(p.created_at).toLocaleString()}</small></span><strong>{p.score}/100 →</strong></Link></li>)}</ul>
    {result.meta.total>20&&<nav><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button><button disabled={page*20>=result.meta.total} onClick={()=>setPage(page+1)}>Next</button></nav>}</>:!error&&<p>Loading history…</p>}</section>;
}
