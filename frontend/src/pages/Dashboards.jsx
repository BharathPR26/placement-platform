import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import api from '../services/apiClient.js';
import ScoreRing from '../components/ScoreRing.jsx';

function OverallReadiness({report}) {
  const [confirmed,setConfirmed]=useState(false);
  if (!report) return null;
  return <section className="panel" aria-labelledby="overall-heading">
    <h2 id="overall-heading">Overall placement readiness</h2>
    <p>Demo rubric · General placement preparation across departments</p>
    {report.missing.length ? <p>Details needed to calculate your score: {report.missing.join(', ')}.
      {' '}<Link to="/profile">Review profile</Link></p> :
      report.confirmEmpty.length > 0 && !confirmed ? <>
        <p>Your profile has no recorded {report.confirmEmpty.join(' or ')}.</p>
        <button onClick={()=>setConfirmed(true)}>Count these as zero and show score</button>{' '}
        <Link to="/profile">Update profile</Link>
      </> : <>
        <h3>{report.score} / 100 preparation points</h3>
        <dl className="record-fields">{report.areas.map(area=><div key={area.name}>
          <dt>{area.name}</dt><dd><strong>{area.points} / {area.max}</strong><p>{area.detail}</p></dd>
        </div>)}</dl>
        <p><strong>Next step</strong> · {report.nextStep}</p>
      </>}
  </section>;
}

export function StudentDashboard(){
  const [data,set]=useState(null),[error,fail]=useState('');
  useEffect(()=>{api.get('/dashboard/student').then(r=>set(r.data)).catch(e=>fail(e.message));},[]);
  return <section><h1>Student dashboard</h1>{error&&<p role="alert">{error}</p>}{data?<>
    <div className="overview-heading"><div><h2>Welcome, {data.profile.full_name}</h2><p>{[data.profile.department,data.profile.usn].filter(Boolean).join(' · ')}</p></div>
      <Link className="workspace-action" to="/companies">Select a company →</Link></div>
    <OverallReadiness report={data.overall_readiness}/>
    <div className="metric-grid">
      <article><ScoreRing score={data.most_recent_prediction?.score} label="Latest company readiness"/><div><h3>Latest company readiness</h3><p>{data.most_recent_prediction?.company.name || 'No assessment yet'}</p></div></article>
      <article><ScoreRing score={data.profile_completion.score} label="Profile completion"/><div><h3>Profile completion</h3><Link to="/profile">Edit profile →</Link></div></article>
    </div>
    <div className="overview-panels"><section className="panel"><h2>Latest scores by company</h2>
      {data.latest_predictions.length ? <ul className="ledger">{data.latest_predictions.map(p=><li key={p.id}><Link to={'/predictions/'+p.id}>{p.company.name}<strong>{p.score}/100 →</strong></Link></li>)}</ul>
      : <p>Select a company to run your first assessment.</p>}
      <Link to="/history">Assessment history ({data.history_count}) →</Link></section>
      <section className="panel"><h2>Preparation profile</h2><dl className="record-fields">
      <div><dt>Academics</dt><dd>CGPA {data.academics?.cgpa ?? 'unavailable'}</dd></div>
      <div><dt>Supporting documents</dt><dd>{data.certificate_count} certificates</dd></div></dl>
      {data.most_recent_prediction && <Link to={'/predictions/'+data.most_recent_prediction.id}>Open latest report →</Link>}</section></div></>:!error&&<p>Loading dashboard…</p>}</section>;
}
const workshopTopics = {
  communication: ['Interview communication', 'Practise a short introduction and answer a mock interview question in pairs.'],
  projects: ['Project building lab', 'Build a small project and practise explaining its design decisions.'],
  internships: ['Internship application clinic', 'Prepare a targeted application and get feedback on it.'],
  certificates: ['Certification planning clinic', 'Choose a relevant course and plan how to demonstrate the skill.'],
};
function WorkshopPlan({gaps}) {
  const sessions=gaps.flatMap(gap=>{
    const topic=workshopTopics[gap.gap_type] || (gap.gap_type.endsWith('_skill')
      ? [gap.label+' practice lab','Demonstrate '+gap.label+', then have students complete a practical exercise independently.'] : null);
    return topic ? [{topic,gap}] : [];
  }).sort((a,b)=>b.gap.student_count-a.gap.student_count).slice(0,3);
  return <section className="panel"><h2>Recommended workshops</h2>
    {sessions.length ? <ol>{sessions.map(({topic,gap})=><li key={gap.gap_type+gap.label}>
      <strong>{topic[0]}</strong> · {gap.student_count} affected {gap.student_count===1?'student':'students'}
      <p>{topic[1]}</p></li>)}</ol> : <p>No workshop topics identified from the current assessment gaps.</p>}
  </section>;
}
export function TpoDashboard({departmentOnly=false}){
  const [filters,setFilters]=useState({}),[page,setPage]=useState(1),[result,set]=useState(null),[error,fail]=useState('');
  useEffect(()=>{let active=true;set(null);fail('');const common=Object.fromEntries(Object.entries(filters).filter(([k])=>['company_id','department','batch_year'].includes(k)));
    Promise.all([api.get('/tpo/analytics',{params:common}),api.get('/tpo/students',{params:{...filters,page}})])
    .then(([a,s])=>active&&set({a:a.data,s:s.data,total:s.meta.total})).catch(e=>active&&fail(e.message));return()=>{active=false;};
  },[filters,page]);
  return <section><h1>{departmentOnly?'Department placement analytics':'Placement officer dashboard'}</h1><form className="filter-grid" onSubmit={e=>{e.preventDefault();setPage(1);setFilters(Object.fromEntries([...new FormData(e.currentTarget)].filter(([,v])=>v!=='')));}}>
    {['department','batch_year','company_id','search','threshold'].filter(k=>!departmentOnly || k!=='department').map(k=><label key={k}>{k.replace('_',' ')} <input name={k}/></label>)}
    {Object.entries({label:['ready','near_ready','needs_training'],assessed:['true','false'],sort:['score_asc','score_desc','name']}).map(([k,v])=><label key={k}>{k}<select name={k}><option value="">Any</option>{v.map(i=><option key={i}>{i}</option>)}</select></label>)}<button>Apply filters</button></form>
    {error&&<p role="alert">{error}</p>}{result?<><h2>Company readiness</h2>
    <p>Each assessed student counts once, using their best score across their latest company assessments. Select a company to see readiness for that target.</p>
    <div className="cohort-stats"><article><strong>{result.a.summary.total_students+(result.a.unregistered??0)}</strong> students on roster</article>
    <article><strong>{result.a.unregistered??0}</strong> awaiting registration</article><article><strong>{result.a.summary.assessed}</strong> assessed</article><article><strong>{result.a.summary.not_assessed}</strong> registered, awaiting assessment</article>
    {Object.entries(result.a.readiness_distribution).map(([k,v])=><article key={k}><strong>{v}</strong>{k.replaceAll('_',' ')}</article>)}</div>
    <div className="overview-panels">{[['Departments',result.a.department_readiness],['Companies',result.a.company_readiness]].map(([title,rows])=><section className="panel" key={title}><h2>{title}</h2>
      {rows.map(r=><div className="chart-row" key={r.company_id||r.department}><span>{r.company_name||r.department}</span><strong>{r.avg_score??'—'} / 100</strong>
        <progress max="100" value={r.avg_score??0} aria-label={'Average readiness for '+(r.company_name||r.department)}/><small>{r.ready_count} ready</small></div>)}{!rows.length&&<p>No assessments in this group.</p>}</section>)}</div>
    <section className="panel"><h2>Common gaps</h2><dl className="record-fields">{result.a.common_gaps.map(g=><div key={g.gap_type+g.label}><dt>{g.label}</dt><dd>{g.student_count} students</dd></div>)}</dl>{!result.a.common_gaps.length&&<p>No recorded gaps.</p>}</section>
    <WorkshopPlan gaps={result.a.common_gaps}/>
    <h2>Students</h2><table><thead><tr>{['Name','USN','Department','Score','Top gaps'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{result.s.map(s=><tr key={s.student_id}><td>{s.full_name}</td><td>{s.usn}</td><td>{s.department}</td><td>{s.score??'Not assessed'}</td><td>{s.top_gaps.join(', ')}</td></tr>)}</tbody></table>
    <button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button><button disabled={page*20>=result.total} onClick={()=>setPage(page+1)}>Next</button></>:!error&&<p>Loading cohort…</p>}</section>;
}
