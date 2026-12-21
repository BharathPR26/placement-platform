import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import {AppError} from '../utils/errors.js';

export const notice=z.object({
  company:z.string().trim().min(1).max(100),
  when:z.string().datetime().refine(s=>Date.parse(s)>Date.now(),'Choose a future drive time.'),
  venue:z.string().trim().min(1).max(180),
  message:z.string().trim().min(1).max(800)
}).strict();
export const noticeId=z.object({id:z.string().uuid()});

// One backend process per project. Persist the shared schedule outside the repository.
export function driveSchedule(dir){
  const file=join(dir,'drives.json');
  let pending=Promise.resolve();
  async function read(){
    try{return JSON.parse(await readFile(file,'utf8'));}
    catch(e){if(e.code==='ENOENT')return [];throw e;}
  }
  function change(fn){
    const job=pending.then(async()=>{
      const rows=fn((await read()).filter(r=>Date.parse(r.when)>Date.now()));
      await mkdir(dir,{recursive:true});
      const tmp=file+'.'+randomUUID();
      await writeFile(tmp,JSON.stringify(rows),{mode:0o600});
      await rename(tmp,file);
    });
    pending=job.catch(()=>{});
    return job;
  }
  return {
    async list(user){
      await pending;
      return (await read()).filter(r=>Date.parse(r.when)>Date.now())
        .sort((a,b)=>Date.parse(a.when)-Date.parse(b.when))
        .map(({owner,...r})=>({...r,canCancel:user.role==='tpo'&&owner===user.auth_user_id}));
    },
    publish(user,input){
      return change(rows=>{
        if(user.role!=='tpo'||!user.auth_user_id)throw new AppError('FORBIDDEN','TPO access required.');
        const data=notice.parse(input);
        if(rows.some(r=>r.company.toLowerCase()===data.company.toLowerCase()&&r.when===data.when))
          throw new AppError('VALIDATION_ERROR','This drive is already scheduled.');
        return [...rows,{...data,id:randomUUID(),owner:user.auth_user_id,cancelled:false}];
      });
    },
    cancel(user,id){
      return change(rows=>{
        const item=rows.find(r=>r.id===id);
        if(!item||user.role!=='tpo'||!user.auth_user_id||item.owner!==user.auth_user_id)
          throw new AppError('FORBIDDEN','Only the publishing officer can cancel this drive.');
        item.cancelled=true;
        return rows;
      });
    }
  };
}
