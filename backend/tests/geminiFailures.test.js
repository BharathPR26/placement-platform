import {jest} from '@jest/globals';
import {randomUUID} from 'node:crypto';
jest.unstable_mockModule('../src/config/env.js',()=>({env:{GEMINI_FREE_TIER_CONFIRMED:'true',GEMINI_MODEL:'gemini-3.1-flash-lite',GEMINI_API_KEY:randomUUID(),GEMINI_TIMEOUT_MS:100}}));
const {generateRoadmap,roadmapSchema}=await import('../src/ai/roadmap.js');
const original=global.fetch;
afterEach(()=>{global.fetch=original;});
test.each(['timeout','invalid response'])('retries once and falls back after %s',async(reason)=>{
 global.fetch=jest.fn(async()=>{if(reason==='timeout')throw new DOMException('Timed out','TimeoutError');
   return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:'{"score":100}'}]}}]})};});
 const {source,model_name,...body}=await generateRoadmap({gaps:['SQL'],negative_factors:[]});
 expect(global.fetch).toHaveBeenCalledTimes(2);
 expect(source).toBe('fallback');expect(roadmapSchema.safeParse(body).success).toBe(true);
});
