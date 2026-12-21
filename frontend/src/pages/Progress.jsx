import {useEffect} from 'react';
import {tasks,plan} from '../services/plan.js';
import {connected,documentRows,persist} from '../services/workspace.js';
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {useStudentId} from '../hooks/useAuth.jsx';

const resources={
  Java:['Java learning guides','https://dev.java/learn/'],
  'Object-Oriented Programming':['Java classes and objects','https://dev.java/learn/'],
  SQL:['PostgreSQL tutorial','https://www.postgresql.org/docs/current/tutorial.html'],
  DBMS:['Relational database tutorial','https://www.postgresql.org/docs/current/tutorial.html'],
  Python:['Python tutorial','https://docs.python.org/3/tutorial/'],
  'Data Structures':['Data structure challenges','https://www.hackerrank.com/domains/data-structures'],
  Algorithms:['Algorithm challenges','https://www.hackerrank.com/domains/algorithms'],
  'Problem Solving':['Programming challenges','https://www.hackerrank.com/domains/algorithms']
};
function load(key){
  if(!key)return [];
  try{
    const value=JSON.parse(localStorage.getItem(key)||'[]');
    return Array.isArray(value)?value:[];
  }catch{return [];}
}
function save(key,rows){
  if(!key)return false;
  try{localStorage.setItem(key,JSON.stringify(rows));return true;}
  catch{return false;}
}

export function WeeklyPlan({report,track=false}){
  const owner=useStudentId(),scope=report.company?.id||'overall';
  const storage='placement.steps.v2.'+owner+'.'+scope;
  const [done,set]=useState(()=>documentRows(owner,'tasks',scope)??load(storage));
  const [error,fail]=useState(''),[busy,wait]=useState(false);
  const steps=tasks(report),weeks=plan(report);
  const signature=JSON.stringify(steps);
  const [history]=useState(()=>documentRows(owner,'plans',scope)??load(storage+'.plans'));
  const previous=history.find(row=>row.score!==report.score);
  useEffect(()=>{
    if(!track||!owner||JSON.stringify(history[0]?.weeks)===signature)return;
    const next=[{weeks:JSON.parse(signature),score:report.score,date:Date.now()},...history].slice(0,8);
    let active=true;
    queueMicrotask(async()=>{
      if(!active)return;
      try{
        await persist(owner,'plans',scope,next);
        save(storage+'.plans',next);
      }catch{if(active)fail('Plan backup failed. Reload to retry.');}
    });
    return ()=>{active=false;};
  },[owner,scope,track,signature]);
  async function toggle(id){
    if(busy)return;
    const next=done.includes(id)?done.filter(x=>x!==id):[...done,id].slice(-80);
    wait(true);fail('');
    try{
      if(connected(owner))await persist(owner,'tasks',scope,next);
      if(!save(storage,next)&&!connected(owner))throw Error();
      set(next);
    }catch{fail('Unable to save progress. Reload to check for changes.');}
    finally{wait(false);}
  }
  const content=<>
    {error&&<p role="alert">{error}</p>}
    {weeks.map(([title,,skill],i)=>{
      const resource=Object.hasOwn(resources,skill)?resources[skill]:null;
      const ids=steps[i].map((t,j)=>i+'/'+j+'/'+t);
      const count=ids.filter(id=>done.includes(id)).length;
      return <article className="panel step-week" key={i}>
        <small>Week {i+1}</small><h3>{title}</h3>
        {track&&<><progress aria-label={'Week '+(i+1)} max="4" value={count}/><p>{count} completed / {4-count} pending</p></>}
        {steps[i].map((t,j)=>track?<label className="week-check" key={j}><input type="checkbox" disabled={busy} checked={done.includes(ids[j])} onChange={()=>toggle(ids[j])}/>{t}</label>:<p key={j}>{j+1}. {t}</p>)}
        {resource&&<a href={resource[1]} target="_blank" rel="noopener noreferrer">{resource[0]}</a>}
      </article>;
    })}
  </>;
  return track?<section><p>{connected(owner)?'Account progress':'Local progress'} &middot; Current readiness {report.score}%</p>
    {previous&&<p>Previous plan {previous.score}% / Current plan {report.score}%. Checking tasks does not change your score.</p>}
    {content}<Link to="/assessments">Reassess your skills</Link></section>:
    <details className="plan-preview panel"><summary>View Your 4-Week Personalized Roadmap{report.company?' for '+report.company.name:''}</summary>{content}</details>;
}
export function Roadmaps({report,companies=[]}){
  const [id,choose]=useState(companies[0]?.company.id);
  const current=companies.find(r=>r.company.id===id);
  return <><WeeklyPlan report={report} track/>
    {current&&<section><h2>Your 4-Week Personalized Roadmap for {current.company.name}</h2>
      <label>Company<select value={id} onChange={e=>choose(e.target.value)}>{companies.map(r=><option key={r.company.id} value={r.company.id}>{r.company.name}</option>)}</select></label>
      <WeeklyPlan key={id} report={current} track/></section>}</>;
}
