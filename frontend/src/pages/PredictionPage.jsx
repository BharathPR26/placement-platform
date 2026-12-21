import BackLink from '../components/BackLink.jsx';
import {AssessmentStatus,Breakdown} from './OverallPage.jsx';
import {WeeklyPlan} from './Progress.jsx';
import {Snapshot} from './HistoryPage.jsx';
import { useEffect,useState } from 'react';
import { Link,useParams } from 'react-router-dom';
import api from '../services/apiClient.js';
import {results,readiness} from '../services/practice.js';
import {useStudentId} from '../hooks/useAuth.jsx';
import ScoreRing from '../components/ScoreRing.jsx';
import Roadmap from '../components/Roadmap.jsx';
export function Result({row}) {
  return <article className="report"><header className="report-head"><ScoreRing score={row.score} label="Readiness score"/><div><h2>{row.company.name}</h2><span className="status-pill">{row.label.replaceAll('_',' ')}</span><p>Model {row.model_version} · Trained on synthetic data</p></div></header>
    {row.eligibility&&<section className="panel"><h3>{row.eligibility.status}</h3>
      {row.eligibility.reasons.map(reason=><p key={reason}>{reason}</p>)}
      <p>Academic cutoffs do not affect preparation points. Skills and experience are evaluated separately.</p>
    </section>}
    <nav className="report-jumps" aria-label="Report sections"><a href="#score-breakdown">Score breakdown</a><a href="#skill-gaps">Skill gaps</a>{row.roadmap&&<a href="#learning-roadmap">Learning roadmap</a>}</nav>
    <h2 id="score-breakdown">Score breakdown</h2>{row.eligibility&&<p>Reference points earned and remaining. The DNN estimate can differ slightly. Experience counts when an entry names a target skill or a recognized related technology.</p>}<div className="overview-panels">
    {Object.entries(row.factors).map(([direction,factors])=><section className="panel" key={direction}><h3>{direction==='positive'?'Strengths':row.eligibility?'Points remaining':'Factors lowering the score'}</h3>
      <dl className="record-fields">{factors.map(f=><div key={f.feature}><dt>{f.label}</dt><dd>{(100*f.impact).toFixed(1)} pts</dd></div>)}</dl>{!factors.length&&<p>No factors reported.</p>}</section>)}</div>
    <section className="panel"><h2 id="skill-gaps">Skill and requirement gaps</h2>{row.gaps.length===0?<p>All listed requirements met.</p>:<table><thead><tr><th>Requirement</th><th>Your profile</th><th>Target</th></tr></thead><tbody>{row.gaps.map(g=><tr key={g.skill_id||g.gap_type}><td>{g.label}</td><td>{g.actual_value}</td><td>{g.required_value}</td></tr>)}</tbody></table>}</section>
    <Roadmap value={row.roadmap}/></article>;
}
export default function PredictionPage(){
  const {id,companyId}=useParams(), [row,setRow]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const owner=useStudentId();
  const [profileOnly,setProfileOnly]=useState(false);
  const practice=!id&&!profileOnly&&results(owner).length>0;
  const [preview,setPreview]=useState(null);
  useEffect(()=>{
    let active=true;
    setRow(null);setError('');setPreview(null);
    (id?api.get('/predictions/'+id):readiness(owner,profileOnly?[]:results(owner))).then(({data})=>{
      if(!active) return;
      if(id) setRow(data);
      else {
        const item=data.current_scores?.find(item=>item.company.id===companyId);
        setPreview(item);
        const missing=data.overall_readiness?.missing?.filter(field=>field.trim().toLowerCase()!=='internship status');
        if(!item) setError(missing?.length
          ? 'Complete your profile first. Missing '+missing.join(', ')
          : data.overall_readiness?.missing?.length?'The running server needs an update. Internships are optional.':'No active skill requirements for this company.');
      }
    }).catch(e=>{if(active)setError(e.message);});
    return ()=>{active=false;};
  },[id,companyId,owner,profileOnly]);
  async function run(){setBusy(true);setError('');try{setRow((await api.post('/predict',{company_id:companyId,force:Boolean(row)})).data);}catch(e){setError(e.message);}finally{setBusy(false);}}
  return <section className="ready-report"><BackLink companies/><h1>{preview&&!row?preview.company.name+" Placement Readiness Score":"Company readiness"}</h1>{error&&<p role="alert">{error}</p>}{row&&<Result row={row}/>}
    {!id&&results(owner).length>0&&<p>{practice?'Practice preview. Server reports use your profile only.':'Showing your saved profile only.'} <button disabled={busy} onClick={()=>{setPreview(null);setProfileOnly(!profileOnly);}}>{practice?'View saved profile score':'View practice score'}</button></p>}
    {!row&&preview&&<article className="panel">
      <ScoreRing score={preview.score} label="Current preparation"/>
      <h3>{preview.eligibility.status}</h3>
      {preview.eligibility.reasons.map(reason=><p key={reason}>{reason}</p>)}
      {preview.evidence?.length>0&&<details>
        <summary>How your experience matches this role</summary>
        <p>Matching uses skill keywords. Duplicate titles or roles count once. A keyword match does not verify quality.</p>
        {preview.evidence.map(e=><p key={e.name}><b>{e.name}</b> &middot; {e.target?
          <>{e.count} distinct matches from {e.total} entries. Target {e.target}.{e.terms.length?' Matched '+e.terms.join(', ')+'.':''}</>:
          'No points assigned for this role.'}</p>)}
      </details>}
      <AssessmentStatus rows={profileOnly?[]:results(owner)}/>
      <Breakdown report={preview}/>
      <WeeklyPlan report={preview}/>
      {practice&&<Snapshot report={preview} practice/>}
    </article>}
    {companyId&&!practice&&<button disabled={busy} onClick={run}>{busy?'Assessing…':row?'Run fresh assessment':'Save assessment and roadmap'}</button>}
    <p><Link to="/history">Saved Reports</Link></p></section>;
}
