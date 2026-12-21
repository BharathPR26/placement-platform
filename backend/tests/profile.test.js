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
test('completion ignores optional experience and treats zero backlogs as recorded',()=>{
  expect(completion(empty).score).toBe(15);
  const full={...empty,full_name:'Test',usn:'123',email:'test@example.org',department:'CSE',batch_year:2028,
    academics:{cgpa:7,tenth_marks:65,twelfth_marks:80,backlog_count:0}};
  expect(completion(full)).toEqual({score:100,missing:[]});
  expect(completion({...full,phone:null}).score).toBe(85);
});
test.each([['image/png','89504e470d0a1a0a','png'],['application/pdf','255044462d','pdf'],['image/jpeg','ffd8ff','jpg']])('checks signature for %s',(mime,hex,ext)=>{
  expect(extension(mime,Buffer.from(hex,'hex'))).toBe(ext);
  expect(()=>extension(mime,Buffer.from('invalid'))).toThrow();
});
