import { useEffect,useState } from 'react';
import { Link,useParams } from 'react-router-dom';
import api from '../services/apiClient.js';
import ScoreRing from '../components/ScoreRing.jsx';
import Roadmap from '../components/Roadmap.jsx';
export function Result({row}) {
  return <article className="report"><header className="report-head"><ScoreRing score={row.score} label="Readiness score"/><div><h2>{row.company.name}</h2><span className="status-pill">{row.label.replaceAll('_',' ')}</span><p>Model {row.model_version} · Trained on synthetic data</p></div></header>
    <nav className="report-jumps" aria-label="Report sections"><a href="#score-breakdown">Score breakdown</a><a href="#skill-gaps">Skill gaps</a>{row.roadmap&&<a href="#learning-roadmap">Learning roadmap</a>}</nav>
    <h2 id="score-breakdown">Score breakdown</h2><div className="overview-panels">
    {Object.entries(row.factors).map(([direction,factors])=><section className="panel" key={direction}><h3>{direction==='positive'?'Strengths':'Factors lowering the score'}</h3>
      <dl className="record-fields">{factors.map(f=><div key={f.feature}><dt>{f.label}</dt><dd>{(100*f.impact).toFixed(1)} pts</dd></div>)}</dl>{!factors.length&&<p>No factors reported.</p>}</section>)}</div>
    <section className="panel"><h2 id="skill-gaps">Skill and requirement gaps</h2>{row.gaps.length===0?<p>All listed requirements met.</p>:<table><thead><tr><th>Requirement</th><th>Your profile</th><th>Target</th></tr></thead><tbody>{row.gaps.map(g=><tr key={g.skill_id||g.gap_type}><td>{g.label}</td><td>{g.actual_value}</td><td>{g.required_value}</td></tr>)}</tbody></table>}</section>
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
