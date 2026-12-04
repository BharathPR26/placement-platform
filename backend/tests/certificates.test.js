import {jest} from '@jest/globals';
import request from 'supertest';
import {randomUUID} from 'node:crypto';
import {createFakeSupabase} from './helpers/fakeSupabase.js';
const fake=createFakeSupabase(),records=new Map(),objects=new Map(),ok=data=>({data,error:null});
jest.unstable_mockModule('../src/config/supabase.js',()=>fake.module);
jest.unstable_mockModule('../src/models/certificate.model.js',()=>({
 upload:async(path,bytes)=>{objects.set(path,bytes);return ok({});},
 insert:async row=>{const id=randomUUID();records.set(id,{id,...row});return ok({id,title:row.title});},
 sign:async(paths,ttl)=>ok(paths.map(path=>({signedUrl:'https://example.invalid/'+path+'?ttl='+ttl}))),
 list:async owner=>{const data=[...records.values()].filter(r=>r.student_id===owner);return {...ok(data),count:data.length};},
 find:async(owner,id)=>ok(records.get(id)?.student_id===owner?records.get(id):null),
 removeFile:async path=>{objects.delete(path);return ok({});},
 removeRow:async(owner,id)=>{if(records.get(id)?.student_id===owner)records.delete(id);return ok({});},
}));
const {createApp}=await import('../src/app.js');
const app=createApp();
async function student(usn,email){
 fake.addCollegeRecord({usn,email});const password='ExamplePass123';
 const r=await request(app).post('/api/auth/register').send({usn,email,password,phone:'9876543210'});
 expect(r.status).toBe(201);fake.confirmEmail(email);
 const session=await request(app).post('/api/auth/login').send({email,password});
 return 'Bearer '+session.body.data.access_token;
}
test('multipart upload, signed list, cross-student isolation, size limit and deletion',async()=>{
 const a=await student('ABC123','a@demo.college.edu'),b=await student('XYZ123','b@demo.college.edu');
 const upload=(bytes,type)=>request(app).post('/api/certificates').set('Authorization',a)
   .field('title','Evidence').field('certificate_type','course').attach('file',bytes,{filename:'proof',contentType:type});
 for(const [mime,hex] of [['image/jpeg','ffd8ff'],['image/png','89504e470d0a1a0a'],['application/pdf','255044462d']]){
   expect((await upload(Buffer.from(hex,'hex'),mime)).status).toBe(201);
 }
 expect((await upload(Buffer.from('text'),'image/png')).status).toBe(415);
 expect((await upload(Buffer.alloc(5242881),'application/pdf')).status).toBe(413);
 const own=await request(app).get('/api/certificates').set('Authorization',a);
 expect(own.body.data).toHaveLength(3);expect(own.body.data[0].signed_url).toContain('ttl=900');
 const id=own.body.data[0].id;
 expect((await request(app).get('/api/certificates').set('Authorization',b)).body.data).toEqual([]);
 expect((await request(app).delete('/api/certificates/'+id).set('Authorization',b)).status).toBe(404);
 expect((await request(app).delete('/api/certificates/'+id).set('Authorization',a)).status).toBe(200);
 expect(objects.size).toBe(2);
});
