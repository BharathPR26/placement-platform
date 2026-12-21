import { env } from './config/env.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';

const app = createApp();

const local=process.env.PLACEMENT_LOCAL==='1'&&typeof process.send==='function';
const server=app.listen(env.PORT,local?'127.0.0.1':undefined);
let preferred=env.PORT;
server.on('error',error=>{
  if(local&&error.code==='EADDRINUSE'&&preferred<Math.min(65535,env.PORT+20)){
    console.warn('Port '+preferred+' is busy. Trying '+(preferred+1)+'.');
    server.listen(++preferred,'127.0.0.1');
    return;
  }
  console.error('API could not listen:',error.code);
  process.exit(1);
});
server.once('listening',()=>{
  const {port}=server.address();
  logger.info({port,environment:env.NODE_ENV},'API listening');
  if(local){
    process.send({type:'listening',port,project:new URL(env.SUPABASE_URL).hostname});
    import('./services/checkConnection.js').then(({checkConnection})=>checkConnection())
      .catch(()=>console.warn('Supabase connection could not be verified.'));
  }
});
if(local)process.on('disconnect',()=>shutdown('disconnect'));

function shutdown(signal) {
  logger.info({ signal }, 'Shutting down');
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
