// Offline integration test. Only the persistence and auth providers are simulated.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
globalThis.fetch=()=>{throw Error('No network in this test');};
const fixtures={
  'config/env.js':`export const env={NODE_ENV:'development',DEMO_STUDENT_LOGIN:true,ALLOWED_EMAIL_DOMAINS:['example.org']};`,
  'utils/logger.js':`export const logger={error(){},warn(){}};`,
  'models/collegeRecords.model.js':`
    const record={id:'fixture',email:'sample@example.org',usn:'SAMPLE01',full_name:'Sample Student',cgpa:8,department:'CSE',batch_year:2028};
    export const findByUsnAndEmail=(id,email)=>id===record.usn&&email===record.email?record:null;
    export function claim(id,student){record.claimed_by_student_id=student;return true;}
  `,
  'models/students.model.js':`
    let student;
    export const insert=row=>student={...row,id:'one'};
    export const findByAuthUserId=id=>student?.auth_user_id===id?student:null;
    export function insertAcademics(data){if(data.student_id!=='one'||data.cgpa!==8)throw Error('Wrong snapshot');}
  `,
  'models/tpoUsers.model.js':'export const findByAuthUserId=()=>null;',
  'models/authUsers.model.js':`
    let user,pass;
    export function createConfirmedUser({email,password,role}){
      pass=password;
      return user={email,id:'sample',app_metadata:{role}};
    }
    export function signInWithPassword({email,password}){
      if(user?.email!==email||pass!==password)throw Object.assign(Error('Invalid login credentials'),{code:'invalid_credentials'});
      return {user,session:{access_token:'sample',refresh_token:'fixture',expires_in:120}};
    }
    export const getUserByToken=token=>token==='sample'?user:null;
  `
};
registerHooks({load(url,ctx,next){
  for(const [path,source] of Object.entries(fixtures))if(url.endsWith('/backend/src/'+path))return {format:'module',source,shortCircuit:true};
  return next(url,ctx);
}});
const {registerBody,loginBody}=await import('./backend/src/validators/auth.validators.js');
const {register,login,authenticateToken}=await import('./backend/src/services/auth.service.js');
const form=registerBody.parse({email:'Sample@Example.org',usn:'SAMPLE01',phone:'99999 00000',password:'sample-only'});
assert.equal(form.phone,'9999900000');
assert.equal(form.email,'sample@example.org');
assert.equal(registerBody.safeParse({...form,phone:'123'}).success,false);
await assert.rejects(register({...form,usn:'OTHER01'}),{code:'COLLEGE_RECORD_NOT_FOUND'});
const result=await register(form);
assert.equal(result.student_id,'one');
assert.equal(result.email_confirmation_required,false);
await assert.rejects(register(form),{code:'RECORD_ALREADY_CLAIMED'});
const credentials=loginBody.parse({email:form.email,password:form.password});
await assert.rejects(login({...credentials,password:'incorrect'}),{code:'INVALID_CREDENTIALS'});
const session=await login(credentials);
assert.equal(session.user.role,'student');
assert.equal((await authenticateToken(session.access_token)).student_id,'one');
console.log('Offline registration, missing record, duplicate record, validation, login and identity checks passed.');
