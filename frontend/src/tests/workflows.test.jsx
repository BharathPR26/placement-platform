import {describe,it,expect,vi,beforeEach} from 'vitest';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import api from '../services/apiClient.js';
import HistoryPage from '../pages/HistoryPage.jsx';
import Drives from '../pages/Drives.jsx';
import CalendarPage from '../pages/CalendarPage.jsx';
import {StudentDashboard,TpoDashboard} from '../pages/Dashboards.jsx';
import AdminPage from '../pages/AdminPage.jsx';
vi.mock('../hooks/useAuth.jsx',async importOriginal=>({
  ...await importOriginal(),useStudentId:()=> 'workflow-student',useAuth:()=>({user:{full_name:'Demo',role:'tpo'}})
}));
vi.mock('../services/apiClient.js',()=>({default:{get:vi.fn(),post:vi.fn(),put:vi.fn()}}));
const mount=page=>render(<MemoryRouter>{page}</MemoryRouter>);
beforeEach(()=>vi.resetAllMocks());
describe('role workflows',()=>{
 it('follows an officer schedule through the notification link into the student calendar',async()=>{
  const notices=[];
  api.get.mockImplementation(async path=>{
    if(path==='/drives')return {data:[...notices]};
    if(path==='/tpo/analytics')return {data:{summary:{assessed:0,not_assessed:1},readiness_distribution:{},company_readiness:[],department_readiness:[],common_gaps:[]}};
    if(path==='/dashboard/student')return {data:{profile:{full_name:'Student'},profile_completion:{score:60},latest_predictions:[],history_count:0}};
    return {data:[],meta:{total:0}};
  });
  api.post.mockImplementation(async(path,input)=>{
    expect(path).toBe('/drives');
    notices.push({...input,id:'drive-test',cancelled:false});
    return {data:{published:true}};
  });
  const officer=mount(<Routes><Route path="/" element={<TpoDashboard/>}/><Route path="/schedules" element={<Drives staff/>}/></Routes>);
  await screen.findByText('Total students');
  fireEvent.click(screen.getByText('Manage schedules'));
  const inputs={company:'Test drive',when:'2099-05-01T00:15',venue:'Lab 5',message:'Bring ID'};
  for(const [name,value] of Object.entries(inputs)){
    fireEvent.change(officer.container.querySelector('[name="'+name+'"]'),{target:{value}});
  }
  fireEvent.click(screen.getByText('Publish to all students'));
  await screen.findByText('Published to student dashboards and calendars.');
  officer.unmount();
  mount(<Routes><Route path="/" element={<StudentDashboard/>}/><Route path="/calendar" element={<CalendarPage/>}/></Routes>);
  fireEvent.click(await screen.findByText('View in calendar'));
  expect(await screen.findByLabelText('2099-05-01 with placement drive')).toHaveAttribute('aria-pressed','true');
  expect(screen.getAllByText('Bring ID')).toHaveLength(2);
 });
 it('opens the published drive date and removes the mark on cancellation without changing personal events',async()=>{
  const drive={id:'sample',company:'Campus hiring',when:new Date(2099,3,12,9,30).toISOString(),venue:'Hall A',message:'Bring a resume.'};
  const key='placement.events.v1.workflow-student';
  const own=JSON.stringify([{id:'mine',date:'2099-04-13',time:'12:00',type:'Reminder',title:'Practice'}]);
  localStorage.setItem(key,own);
  api.get.mockResolvedValueOnce({data:[drive]}).mockResolvedValueOnce({data:[{...drive,cancelled:true}]});
  render(<MemoryRouter initialEntries={['/calendar?drive=sample']}><CalendarPage/></MemoryRouter>);
  const mark=await screen.findByLabelText('2099-04-12 with placement drive');
  expect(mark).toHaveAttribute('aria-pressed','true');
  expect(mark).toHaveClass('drive-date');
  expect(screen.getAllByText('Campus hiring')).toHaveLength(2);
  expect(screen.getAllByText('Hall A')).toHaveLength(2);
  expect(screen.queryByLabelText('Delete Campus hiring')).toBeNull();
  fireEvent(document,new Event('visibilitychange'));
  await waitFor(()=>expect(screen.queryByText('Campus hiring')).toBeNull());
  expect(screen.getByText(/Cancelled · Campus hiring/)).toBeInTheDocument();
  expect(screen.getByLabelText('2099-04-12')).not.toHaveClass('drive-date');
  expect(screen.getByLabelText('Edit Practice')).toBeInTheDocument();
  expect(localStorage.getItem(key)).toBe(own);
  localStorage.removeItem(key);
 });
 it('publishes a drive and shows its cancellation to students',async()=>{
  const when='2099-01-01T10:00';
  const drive={id:'one',company:'Demo Ltd',when:new Date(when).toISOString(),venue:'Hall A',message:'Bring a resume.'};
  api.get.mockResolvedValueOnce({data:[]}).mockResolvedValueOnce({data:[{...drive,canCancel:true}]});
  api.post.mockResolvedValueOnce({data:{published:true}});
  const tpo=mount(<Drives staff/>);
  await screen.findByText('No upcoming placement drives.');
  for(const [name,value] of Object.entries({...drive,when})){
    if(name!=='id')fireEvent.change(tpo.container.querySelector('[name="'+name+'"]'),{target:{value}});
  }
  fireEvent.click(screen.getByRole('button',{name:'Publish to all students'}));
  expect(await screen.findByText('Cancel drive')).toBeInTheDocument();
  expect(api.post).toHaveBeenCalledWith('/drives',expect.objectContaining({company:drive.company,when:drive.when}));
  tpo.unmount();
  api.get.mockResolvedValueOnce({data:[{...drive,cancelled:true}]});
  mount(<Drives/>);
  expect(await screen.findByText('Cancelled · Demo Ltd')).toBeInTheDocument();
  expect(screen.queryByText('Cancel drive')).toBeNull();
  expect(screen.queryByText('Bring a resume.')).toBeNull();
 });
 it('displays live company and overall scores separately from saved reports',async()=>{
  api.get.mockResolvedValue({data:{profile:{full_name:'Student'},profile_completion:{score:60},
    overall_readiness:{score:74.8,academicStatus:'No active backlogs',missing:[],confirmEmpty:[],companyCount:1,areas:[]},
    current_scores:[{company:{id:'test',name:'Demo role'},score:88.2,eligibility:{status:'Academically ineligible'}}],
    latest_predictions:[],history_count:0}});
  mount(<StudentDashboard/>);
  expect(await screen.findByText('74.8 / 100 preparation points')).toBeInTheDocument();
  expect(screen.getByText('(Academically Not Eligible)')).toBeInTheDocument();
  expect(screen.queryByText('Know Your Readiness')).toBeNull();
  expect(screen.getByText(/88.2/).closest('a')).toHaveAttribute('href','/companies/test/readiness');
 });
 it('shows empty assessment history',async()=>{
  api.get.mockResolvedValue({data:[],meta:{total:0}});mount(<HistoryPage/>);
  expect(await screen.findByText(/no evaluations yet/i)).toBeInTheDocument();
 });
 it('shows academics and certificate status on the student dashboard',async()=>{
  api.get.mockResolvedValue({data:{profile:{full_name:'Student'},academics:{cgpa:8.1},profile_completion:{score:65},certificate_count:2,latest_predictions:[],history_count:0}});
  mount(<StudentDashboard/>);expect(await screen.findByText(/2 certificates/i)).toBeInTheDocument();
 });
 it('filters the roster and analytics by selected company name',async()=>{
  api.get.mockImplementation(async path=>{
    if(path==='/companies')return {data:[{id:'role-id',name:'Example',role_title:'Developer'}],meta:{total:1}};
    if(path==='/tpo/analytics')return {data:{summary:{assessed:0,not_assessed:0},readiness_distribution:{},department_readiness:[],company_readiness:[],common_gaps:[]}};
    return {data:[],meta:{total:0}};
  });
  mount(<TpoDashboard/>);
  await screen.findByRole('option',{name:/Example.*Developer/});
  fireEvent.change(screen.getByRole('combobox',{name:'Company'}),{target:{value:'role-id'}});
  fireEvent.click(screen.getByText('Apply filters'));
  await screen.findByText('No students match these filters.');
  expect(api.get).toHaveBeenCalledWith('/tpo/analytics',{params:{company_id:'role-id'}});
  expect(api.get).toHaveBeenCalledWith('/tpo/students',{params:{page:1,company_id:'role-id'}});
 });
 it('applies the TPO threshold only to the student list',async()=>{
  api.get.mockImplementation(async path=>path.includes('analytics')?{data:{summary:{assessed:1,not_assessed:2},readiness_distribution:{},department_readiness:[],company_readiness:[],common_gaps:[]}}:{data:[],meta:{total:0}});
  mount(<TpoDashboard/>);await screen.findByText(/Assessment pending/);
  fireEvent.change(screen.getByLabelText('Score below'),{target:{value:'50'}});fireEvent.click(screen.getByText('Apply filters'));
  await waitFor(()=>expect(api.get).toHaveBeenCalledWith('/tpo/students',{params:{threshold:'50',page:1}}));
 });
 it('shows department readiness and ranks workshops by affected students',async()=>{
  const analytics={summary:{total_students:6,assessed:4,not_assessed:2},unregistered:3,
    readiness_distribution:{ready:2,near_ready:1,needs_training:1},department_readiness:[],company_readiness:[],
    common_gaps:[{gap_type:'communication',label:'communication',student_count:2},
      {gap_type:'technical_skill',label:'SQL',student_count:3},{gap_type:'cgpa',label:'cgpa',student_count:4}]};
  api.get.mockImplementation(async path=>path.includes('analytics')?{data:analytics}:{data:[],meta:{total:0}});
  mount(<TpoDashboard departmentOnly/>);
  expect(await screen.findByText('SQL practice lab')).toBeInTheDocument();
  expect(screen.getByRole('list').firstElementChild).toHaveTextContent('SQL practice lab');
  expect(screen.getByText('Total students')).toHaveTextContent('9');
  expect(screen.queryByLabelText('Department')).toBeNull();
 });
 it('opens Staff users after Companies has loaded',async()=>{
  api.get.mockImplementation(async path=>({data:path==='/admin/companies'
    ? [{id:'company',name:'Sample Company',role_title:'Engineer'}]
    : path==='/admin/users' ? [{id:'staff',full_name:'Sample Officer',role:'tpo'}] : [],meta:{total:1}}));
  mount(<AdminPage/>);
  fireEvent.click(screen.getByRole('button',{name:'Companies'}));
  await screen.findByRole('button',{name:'Edit Sample Company'});
  fireEvent.click(screen.getByRole('button',{name:'Staff users'}));
  expect(await screen.findByText(/Sample Officer/)).toBeInTheDocument();
  expect(screen.getByText('Create staff account')).toBeInTheDocument();
 });
 it('opens staff creation from the admin panel',async()=>{
  api.get.mockResolvedValue({data:[],meta:{total:0}});mount(<AdminPage/>);fireEvent.click(screen.getByRole('button',{name:'Staff users'}));
  expect(await screen.findByText('Create staff account')).toBeInTheDocument();
 });
});
