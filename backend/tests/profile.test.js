import { profileBody } from '../src/validators/profile.validators.js';
import { completion } from '../src/services/profile.service.js';
import { extension } from '../src/services/certificate.service.js';

const empty = {phone:'9876543210', skills:[], projects:[], internships:[], achievements:[],
  communication_level:null, has_no_internship:false, career_interests:[]};
test('rejects read-only fields and excessive lists', () => {
  expect(profileBody.safeParse(empty).success).toBe(true);
  for (const extra of [{cgpa:9}, {student_id:'x'}, {career_interests:Array(6).fill('engineering')}]) {
    expect(profileBody.safeParse({...empty,...extra}).success).toBe(false);
  }
});
test('weights academic link and internship declaration independently', () => {
  expect(completion(empty).score).toBe(0);
  expect(completion({...empty, academics:{}, has_no_internship:true}).score).toBe(30);
  expect(completion({...empty, academics:{}, skills:[1,2,3], internships:[1], projects:[1],
    career_interests:['engineering'], certificate_count:1, communication_level:3})).toEqual({score:100,missing:[]});
});
test.each([['image/png','89504e470d0a1a0a','png'],['application/pdf','255044462d','pdf'],['image/jpeg','ffd8ff','jpg']])('checks signature for %s',(mime,hex,ext)=>{
  expect(extension(mime,Buffer.from(hex,'hex'))).toBe(ext);
  expect(()=>extension(mime,Buffer.from('invalid'))).toThrow();
});
