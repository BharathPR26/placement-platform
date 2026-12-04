import { useEffect,useState } from 'react';
import { Link,useParams } from 'react-router-dom';
import api from '../services/apiClient.js';
import Roadmap from '../components/Roadmap.jsx';
export function Result({row}) {
  return <article><h2>{row.score}/100 · {row.label.replaceAll('_',' ')}</h2><p>{row.company.name} · {row.model_version}</p>
    <p>Readiness estimate from a model trained on synthetic data.</p>
    {Object.entries(row.factors).map(([direction,factors])=><section key={direction}><h3>{direction==='positive'?'Strengths':'Factors lowering the score'}</h3>
      <ul>{factors.map(f=><li key={f.feature}>{f.label} ({(100*f.impact).toFixed(1)} points)</li>)}</ul></section>)}
    <h3>Gaps</h3>{row.gaps.length===0?<p>All listed requirements met.</p>:<ul>{row.gaps.map(g=><li key={g.skill_id||g.gap_type}>{g.label} · {g.actual_value} / {g.required_value}</li>)}</ul>}
    <Roadmap value={row.roadmap}/></article>;
}
export default function PredictionPage(){
  const {id,companyId}=useParams(), [row,setRow]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>{setRow(null);setError('');if(id) api.get('/predictions/'+id).then(r=>setRow(r.data)).catch(e=>setError(e.message));},[id,companyId]);
  async function run(){setBusy(true);setError('');try{setRow((await api.post('/predict',{company_id:companyId,force:Boolean(row)})).data);}catch(e){setError(e.message);}finally{setBusy(false);}}
  return <section><h1>Company readiness</h1>{error&&<p role="alert">{error}</p>}{row&&<Result row={row}/>}
    {companyId&&<button disabled={busy} onClick={run}>{busy?'Assessing…':row?'Run fresh assessment':'Assess my readiness'}</button>}
    <p><Link to="/history">Prediction history</Link></p></section>;
}
