import {rateLimit} from '../src/middlewares/security.js';
test('rate limiter applies separate fixed-window budgets by client',()=>{
 const limit=rateLimit({limit:1});const res={set(){}}, calls=[];
 const attempt=ip=>limit({ip},res,error=>calls.push(error?.code??'allowed'));
 attempt('client-a');attempt('client-a');attempt('client-b');
 expect(calls).toEqual(['allowed','RATE_LIMITED','allowed']);
});
