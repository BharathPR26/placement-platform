import {env} from '../config/env.js';
import {supabaseAdmin} from '../config/supabase.js';

// Read only authentication settings and zero-row counts. Never log tokens or response bodies.
export async function checkConnection(){
  const url=new URL(env.SUPABASE_URL);
  if(url.protocol!=='https:'||!url.hostname.endsWith('.supabase.co')){
    console.warn('Supabase automatic check skipped for custom or local URL.');
    return;
  }
  const signal=AbortSignal.timeout(10000);
  const auth=async()=>{
    const response=await fetch(new URL('/auth/v1/settings',url),{
      headers:{apikey:env.SUPABASE_ANON_KEY},redirect:'error',signal
    });
    if(!response.ok)return 'Auth HTTP '+response.status;
    const settings=await response.json();
    return typeof settings.external==='object'?null:'Unexpected Auth response';
  };
  const counts={};
  const tables=['skills','companies','college_records'];
  const results=await Promise.allSettled([auth(),...tables.map(async name=>{
    const {count,error,status}=await supabaseAdmin.from(name)
      .select('id',{head:true,count:'exact'}).abortSignal(signal);
    if(error||!Number.isInteger(count))return name+' '+(status?'HTTP '+status:'unreachable');
    counts[name]=count;
    return null;
  })]);
  const failures=results.map(r=>r.status==='fulfilled'?r.value:'Network error or timeout').filter(Boolean);
  if(failures.length){
    console.warn('Supabase check incomplete: '+failures.join(', ')+'. Verify internet, project URL, keys and migrations.');
    return;
  }
  console.log('Supabase connected: Auth settings OK, '+tables.map(t=>counts[t]+' '+t).join(', '));
  if(tables.some(t=>counts[t]===0))console.warn('Empty tables detected. Check seed data in your project.');
}