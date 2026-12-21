import {anonymize,generateRoadmap,roadmapSchema} from '../src/ai/roadmap.js';
test('only allowlisted fields reach the generator and no-key output validates',async()=>{
  const profile={email:'private',academics:{cgpa:7.64},skills:[{name:'SQL'}],projects:[{title:'private'}],internships:[],achievements:[],
    certificate_count:0,communication_level:3};
  const payload=anonymize(profile,{name:'Demo',role_title:'Engineer'},{score:60,label:'near_ready',factors:{positive:[],negative:[]}},[]);
  expect(JSON.stringify(payload)).not.toMatch(/private|7\.64|email|cgpa/);
  const {source,model_name,...body}=await generateRoadmap(payload);
  expect(source).toBe('fallback');
  expect(roadmapSchema.parse(body)).toEqual(body);
  expect(roadmapSchema.safeParse({...body,score:1}).success).toBe(false);
});
