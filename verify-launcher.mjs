// No real child process, server, network request or .env file in these tests.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EventEmitter} from 'node:events';
import {runInNewContext} from 'node:vm';
function source(path){
  return readFileSync(new URL(path,import.meta.url),'utf8').replace(/^import .*?;\r?$/gm,'').replaceAll('import.meta.url','baseUrl');
}
const mockProcess=()=>Object.assign(new EventEmitter(),{env:{},exit(){throw Error('Unexpected exit');}});
const calls=[];
const launcher=mockProcess();
const context={
  baseUrl:import.meta.url,URL,process:launcher,fileURLToPath:url=>url.pathname,
  existsSync:()=>true,readFileSync:()=>'',parseEnv:()=>({}),console:{log(){},error(){},warn(){}},
  setTimeout:()=>0,clearTimeout(){},
  spawn(exe,args,options){
    const child=Object.assign(new EventEmitter(),{exitCode:null,kill(){this.killed=true;}});
    calls.push({child,args,options});return child;
  }
};
runInNewContext(source('start.mjs'),context);
assert.equal(calls.length,1);
const backend=mockProcess();
backend.env=calls[0].options.env;
backend.send=msg=>calls[0].child.emit('message',msg);
const server=new EventEmitter();
const ports=[];
server.listen=(port,host)=>{assert.equal(host,'127.0.0.1');ports.push(port);return server;};
server.address=()=>({port:ports.at(-1)});
const env={PORT:4000,SUPABASE_URL:'https://sample.supabase.co'};
runInNewContext(source('backend/src/server.js').replace("import('./services/checkConnection.js')",'Promise.resolve({checkConnection(){}})'),{
  ...context,env,logger:{info(){}},process:backend,createApp:()=>server
});
server.emit('error',{code:'EADDRINUSE'});
assert.deepEqual(ports,[4000,4001]);
assert.equal(calls.length,1);
server.emit('listening');
assert.equal(calls.length,2);
const frontend=calls[1];
assert.equal(frontend.options.env.PLACEIQ_LOCAL_PORT,'4001');
assert.equal(frontend.options.env.VITE_PLACEMENT_PROJECT,'sample.supabase.co');
assert.ok(!frontend.args.includes('--strictPort'));
const config=runInNewContext(source('frontend/vite.config.js').replace('export default defineConfig','defineConfig'),{
  process:{env:frontend.options.env},defineConfig:o=>o,react:()=>({}),localLogin:()=>({})
});
assert.equal(config.server.strictPort,false);
assert.equal(config.server.proxy['/api'].target,'http://127.0.0.1:4001');
launcher.emit('SIGINT');
assert.ok(calls.every(c=>c.child.killed));
const counts={skills:40,companies:8,college_records:30};
for(const status of [200,401]){
  let result='';
  const check=runInNewContext(source('backend/src/services/checkConnection.js').replace('export async','async')+'\ncheckConnection',{
    env,URL,AbortSignal,console:{log:s=>result=s,warn:s=>result=s},
    fetch:async()=>({ok:status===200,status,json:async()=>({external:{}})}),
    supabaseAdmin:{from:name=>({select:(field,options)=>{
      assert.equal(options.head,true);return {abortSignal:()=>({count:counts[name]})};
    }})}
  });
  await check();
  assert.match(result,status===200?/40 skills, 8 companies, 30 college_records/:/incomplete.*401/);
}
console.log('Simulated busy API port, Vite fallback, proxy pairing, shutdown and Supabase checks passed.');
