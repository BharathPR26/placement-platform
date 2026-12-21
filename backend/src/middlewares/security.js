import {AppError} from '../utils/errors.js';

export function headers(_req,res,next){
  res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer',
    'Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"});
  next();
}
export function rateLimit({limit=240,windowMs=60000,key=req=>req.ip}={}){
  const clients=new Map();
  let resetAt=Date.now()+windowMs;
  return (req,res,next)=>{
    const now=Date.now();
    if(now>=resetAt){clients.clear();resetAt=now+windowMs;}
    const client=key(req), count=(clients.get(client)||0)+1;
    if(count>limit){
      res.set('Retry-After',String(Math.ceil((resetAt-now)/1000)));
      return next(new AppError('RATE_LIMITED','Too many requests. Try again shortly.'));
    }
    clients.set(client,count);return next();
  };
}
