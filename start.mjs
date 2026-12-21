import { spawn } from 'node:child_process';
import { parseEnv } from 'node:util';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('./', import.meta.url);
const path = relative => fileURLToPath(new URL(relative, root));
for (const file of ['backend/node_modules/express/index.js', 'frontend/node_modules/vite/bin/vite.js']) {
  if (!existsSync(path(file))) {
    console.error('Missing dependencies. Run the dependency repair steps in README.md.');
    process.exit(1);
  }
}
if (!existsSync(path('backend/.env')) && !process.env.SUPABASE_URL) {
  console.error('Missing backend/.env. See the first install section of README.md.');
  process.exit(1);
}

const settings = existsSync(path('backend/.env')) ? parseEnv(readFileSync(path('backend/.env'),'utf8')) : {};
// Refuse to mix credentials inherited from a different terminal session.
for(const key of ['SUPABASE_URL','SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY']){
  if(settings[key] && process.env[key] && settings[key]!==process.env[key]){
    console.error('Conflicting '+key+' in terminal and backend/.env. Clear the terminal override before starting.');
    process.exit(1);
  }
}
const servers=[];
let closing=false;
const timer=setTimeout(()=>{console.error('Backend startup timed out.');stop(1);},30000);
function stop(code){
  if(closing)return;
  closing=true;
  clearTimeout(timer);
  process.exitCode=code;
  for(const child of servers)if(child.exitCode===null&&!child.killed)child.kill();
}
function launch(folder,args,env){
  const child=spawn(process.execPath,args,{
    cwd:path(folder),env,windowsHide:true,
    stdio:folder==='backend'?['inherit','inherit','inherit','ipc']:'inherit'
  });
  servers.push(child);
  child.on('error',error=>{console.error(folder,error.message);stop(1);});
  child.on('exit',code=>{
    if(closing)return;
    console.error(folder+' stopped. Check the error above.');
    stop(code??1);
  });
  return child;
}
process.on('SIGINT',()=>stop(0));
process.on('SIGTERM',()=>stop(0));
const backend=launch('backend',['src/server.js'],{
  ...process.env,DOTENV_CONFIG_PATH:path('backend/.env'),PLACEMENT_LOCAL:'1'
});
backend.once('message',message=>{
  if(closing)return;
  clearTimeout(timer);
  const {port,project}=message;
  if(message.type!=='listening'||!Number.isInteger(port)||port<1||port>65535||!project){
    console.error('Invalid backend startup response.');stop(1);return;
  }
  console.log('Placement Predictor API on port '+port+' | Supabase target: '+project);
  console.log('Open the NEW Local address printed by Vite below.');
  const clientEnv={...process.env};
  for(const name of Object.keys(clientEnv))if(/^(SUPABASE_|GEMINI_|ML_INTERNAL_KEY)/i.test(name))delete clientEnv[name];
  launch('frontend',['node_modules/vite/bin/vite.js','--host','localhost','--port','5173'],{
    ...clientEnv,PLACEIQ_LOCAL_PORT:String(port),VITE_API_BASE_URL:'/api',VITE_PLACEMENT_PROJECT:project
  });
});
