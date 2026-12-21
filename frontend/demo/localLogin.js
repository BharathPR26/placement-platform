// Local Vite middleware only. Excluded from the production app and Supabase Auth.
import {readFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {demoNames} from '../src/services/demoNames.js';

export function localLogin(){
  return {
    name:'placement-local-student-demo',
    apply:'serve',
    config(){
      const project=process.env.VITE_PLACEMENT_PROJECT;
      const active=Boolean(process.env.PLACEIQ_LOCAL_PORT&&project&&enabledHere(join(homedir(),'AppData','Local','Temp'),project));
      return {define:{'import.meta.env.VITE_LOCAL_STUDENT_DEMO':JSON.stringify(active)}};
    },
    configureServer(server){
      const port=Number(process.env.PLACEIQ_LOCAL_PORT);
      if(!Number.isInteger(port)||port<1||port>65535||process.env.NODE_ENV!=='development')return;
      const dir=join(homedir(),'AppData','Local','Temp');
      const project=process.env.VITE_PLACEMENT_PROJECT;
      if(!project||!enabledHere(dir,project))return;
      server.middlewares.use('/api/auth/login/demo',async(req,res)=>{
        res.setHeader('Content-Type','application/json');
        res.setHeader('Cache-Control','no-store');
        const reject=(status=401,message='Invalid demo login.')=>{
          res.statusCode=status;
          res.end(JSON.stringify({success:false,error:{code:'DEMO_LOGIN_ERROR',message}}));
        };
        const host=req.headers.host;
        if(!['::1','127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||
          !/^(localhost|127\.0\.0\.1):\d+$/.test(host)||req.headers.origin!=='http://'+host||
          req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return reject(403);
        try{
          let raw='';
          for await(const chunk of req){raw+=chunk;if(raw.length>1024)return reject(400);}
          const {email,password}=JSON.parse(raw);
          const staff=project==='bxropszxvxadvvbhpjku.supabase.co' &&
            ['anika','kiran'].find(n=>email===n+'tpo43@gmail.com');
          const name=staff||demoNames.find(n=>email===n+'34@gmail.com');
          if(!name||password!==name+'@34')return reject();
          let mail,secret;
          if(staff){
            // Only the two existing local test identities. Never send the stored secret to the browser.
            const lines=readFileSync(join(dir,'Placement-Predictor-TPO.txt'),'utf8').split(/\r?\n/);
            mail='placement.tpo.'+staff+'34@example.com';
            const index=lines.indexOf('Supabase login: '+mail);
            secret=index>=0&&/^Password: (\S+)$/.exec(lines[index+1])?.[1];
            if(!secret)return reject(503,'The local TPO demo file is unavailable.');
          }else{
          const rows=readFileSync(join(dir,'Placement-Predictor-demo-30.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(r=>r.split(','));
          const matches=rows.filter(([usn,mail,,status])=>/^1DM\d{2}[A-Z]{2}\d{3}$/.test(usn)&&
            /^[a-z]+\.[a-z]+@demo\.college\.edu$/.test(mail)&&mail.split('.')[0]===name&&status==='registered');
          if(matches.length!==1)return reject(503,'Demo login unavailable. Use the original student login.');
            [,mail,secret]=matches[0];
          }
          const response=await fetch('http://127.0.0.1:'+port+'/api/auth/login',{
            method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
            headers:{'Content-Type':'application/json'},body:JSON.stringify({email:mail,password:secret})
          });
          const body=await response.json();
          if(response.status===429)return reject(429,'Please try again in a minute.');
          if(response.status>=500)return reject(503,'Sign-in is temporarily unavailable. Please retry in a minute.');
          if(!body.success)return reject(503,'The saved demo account could not sign in. Ask the project owner to check its registration.');
          const user=body.data?.user;
          if(staff ? user?.role!=='tpo'||user.student_id :
            user?.role!=='student'||!user.student_id||user.full_name.trim().split(/\s+/)[0].toLowerCase()!==name)
            return reject(503,'The demo profile does not match this account.');
          res.end(JSON.stringify(body));
        }catch{return reject(503,'Local demo login unavailable. Use the original student login.');}
      });
    }
  };
}
function enabledHere(dir,project){
  try{return readFileSync(join(dir,'Placement-Predictor-demo-project.txt'),'utf8').trim()===project;}
  catch{return false;}
}
