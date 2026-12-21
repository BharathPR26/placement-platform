import {it,vi,expect,afterEach} from 'vitest';
import api from '../services/apiClient.js';
import {login} from '../services/authService.js';

vi.mock('../services/apiClient.js',()=>({default:{post:vi.fn()}}));
afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks();});

it.each(['anika','kiran'])('limits %s short login to the local demo',async name=>{
  vi.stubEnv('VITE_PLACEMENT_PROJECT','bxropszxvxadvvbhpjku.supabase.co');
  vi.stubEnv('VITE_LOCAL_STUDENT_DEMO',true);
  api.post.mockResolvedValue({data:{}});
  const input={email:name+'tpo43@gmail.com',password:'fixture'};
  await login(input);
  expect(api.post).toHaveBeenLastCalledWith('/auth/login/demo',input);
  vi.stubEnv('VITE_LOCAL_STUDENT_DEMO',false);
  await login(input);
  expect(api.post).toHaveBeenLastCalledWith('/auth/login',input);
});

it.each(['anika','kiran'])('routes the local %s alias through normal staff authentication',async name=>{
  vi.stubEnv('VITE_PLACEMENT_PROJECT','bxropszxvxadvvbhpjku.supabase.co');
  api.post.mockResolvedValue({data:{user:{role:'tpo'}}});
  const user='placement.tpo.'+name+'34';
  await login({email:user+'@gmail.com',password:'fixture'});
  expect(api.post).toHaveBeenCalledWith('/auth/login',{email:user+'@example.com',password:'fixture'});
});

it('does not map aliases on another project or intercept other Gmail logins',async()=>{
  api.post.mockResolvedValue({data:{}});
  const loginInfo={email:'placement.tpo.anika34@gmail.com',password:'fixture'};
  vi.stubEnv('VITE_PLACEMENT_PROJECT','another-project.supabase.co');
  await login(loginInfo);
  expect(api.post).toHaveBeenLastCalledWith('/auth/login',loginInfo);
  vi.stubEnv('VITE_PLACEMENT_PROJECT','bxropszxvxadvvbhpjku.supabase.co');
  const other={...loginInfo,email:'someoneelse@gmail.com'};
  await login(other);
  expect(api.post).toHaveBeenLastCalledWith('/auth/login',other);
});
