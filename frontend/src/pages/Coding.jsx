import {useState,useRef,useEffect} from 'react';
import {difficulty} from './questions.js';

import {problems} from './problems.js';

// Run only student-entered code in an opaque-origin, network-disabled worker.
// Only test inputs cross the boundary. Never expose application tokens or profile data.
const frameHtml=`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:; connect-src 'none'">
<script>
onmessage=({data,ports})=>{
  const port=ports[0];
  const source="onmessage=({data})=>{try{const f=Function('input',data.code);postMessage(data.inputs.map(x=>{const v=f(x);return ['number','boolean','string'].includes(typeof v)||v===null?v:undefined}));}catch{postMessage(false)}}";
  try{
    const worker=new Worker(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
    worker.onmessage=e=>{worker.terminate();port.postMessage(e.data)};
    worker.onerror=()=>{worker.terminate();port.postMessage(false)};
    worker.postMessage(data);
    setTimeout(()=>worker.terminate(),1500);
  }catch{port.postMessage(false)}
};
</script>`;

function execute(code,cases,signal){
  return new Promise(resolve=>{
    const frame=document.createElement('iframe');
    const channel=new MessageChannel();
    frame.setAttribute('sandbox','allow-scripts');
    frame.hidden=true;
    const timer=setTimeout(()=>done('Time limit reached. Check loops and try again.'),2500);
    function abort(){done('Cancelled');}
    function done(value){
      clearTimeout(timer);signal.removeEventListener('abort',abort);
      channel.port1.close();frame.remove();resolve(value);
    }
    signal.addEventListener('abort',abort);
    channel.port1.onmessage=({data})=>{
      if(!Array.isArray(data))return done('Could not run this code. Check your JavaScript syntax and input types.');
      const i=cases.findIndex(([,expected],j)=>expected!==data[j]);
      done(i<0?'Passed':'Check input '+JSON.stringify(cases[i][0])+'. Expected '+JSON.stringify(cases[i][1])+', received '+String(data[i]).slice(0,80)+'.');
    };
    frame.onload=()=>frame.contentWindow.postMessage({code,inputs:cases.map(c=>c[0])},'*',[channel.port2]);
    frame.srcdoc=frameHtml;
    document.body.append(frame);
  });
}

export default function Coding({finish}){
  const [index,go]=useState(0),[codes,edit]=useState({}),[checks,record]=useState({});
  const [busy,setBusy]=useState(false);
  const active=useRef(null);
  useEffect(()=>()=>active.current?.abort(),[]);
  const [title,cases]=problems[index],{level,marks}=difficulty(index);
  async function run(){
    const controller=new AbortController();
    active.current=controller;
    setBusy(true);
    const message=await execute(codes[index],cases,controller.signal);
    if(!controller.signal.aborted){record({...checks,[index]:message});setBusy(false);}
  }
  function submit(){
    const missed=[];
    let total=0;
    problems.forEach(([name],i)=>{
      if(checks[i]==='Passed')total+=difficulty(i).marks;
      else missed.push(name+'\n'+problems[i][2]);
    });
    finish(total,'Coding',missed);
  }
  return <>
    <p>Write JavaScript function bodies using <code>input</code>. Run each solution or mark it skipped for zero points. Only the final submission changes your score.</p>
    <div className="exercise-nav">{problems.map((_,i)=><button key={i} aria-current={index===i?'step':undefined} className={i===index?'':'secondary'} disabled={busy} onClick={()=>go(i)}>{i+1}{checks[i]==='Passed'?' +':checks[i]?' -':''}</button>)}</div>
    <h3>{index+1} / 10 · {level} · {marks} points</h3>
    <p>{title}</p>
    <pre>Input {JSON.stringify(cases[0][0])}   Expected {JSON.stringify(cases[0][1])}</pre>
    <label>Function body<textarea aria-label="JavaScript solution" rows={7} spellCheck={false} maxLength={5000} placeholder="return input.length;" disabled={busy}
      value={codes[index]||''} onChange={e=>{edit({...codes,[index]:e.target.value});record({...checks,[index]:null});}}/></label>
    <button disabled={busy||!codes[index]?.trim()} onClick={run}>{busy?'Running...':'Run tests'}</button>
    <button className="secondary" disabled={busy||checks[index]==='Passed'} onClick={()=>{record({...checks,[index]:'Skipped'});go(Math.min(index+1,9));}}>Skip</button>
    {index<9&&<button disabled={busy} onClick={()=>go(index+1)}>Next problem</button>}
    <p role="status">{checks[index]} · {Object.values(checks).filter(Boolean).length}/10 checked or skipped</p>
    <button disabled={busy||!problems.every((_,i)=>checks[i])} onClick={submit}>Submit code</button>
  </>;
}