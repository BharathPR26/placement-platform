import {describe,it,expect,vi,beforeEach} from 'vitest';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import api from '../services/apiClient.js';
import HistoryPage from '../pages/HistoryPage.jsx';
import {StudentDashboard,TpoDashboard} from '../pages/Dashboards.jsx';
import AdminPage from '../pages/AdminPage.jsx';
vi.mock('../services/apiClient.js',()=>({default:{get:vi.fn(),post:vi.fn(),put:vi.fn()}}));
const mount=page=>render(<MemoryRouter>{page}</MemoryRouter>);
beforeEach(()=>vi.resetAllMocks());
describe('role workflows',()=>{
 it('shows empty assessment history',async()=>{
  api.get.mockResolvedValue({data:[],meta:{total:0}});mount(<HistoryPage/>);
  expect(await screen.findByText(/no assessments yet/i)).toBeInTheDocument();
 });
 it('shows academics and certificate status on the student dashboard',async()=>{
  api.get.mockResolvedValue({data:{profile:{full_name:'Student'},academics:{cgpa:8.1},profile_completion:{score:65},certificate_count:2,latest_predictions:[],history_count:0}});
  mount(<StudentDashboard/>);expect(await screen.findByText(/2 certificates/i)).toBeInTheDocument();
 });
 it('applies the TPO threshold only to the student list',async()=>{
  api.get.mockImplementation(async path=>path.includes('analytics')?{data:{summary:{assessed:1,not_assessed:2},readiness_distribution:{},department_readiness:[],company_readiness:[],common_gaps:[]}}:{data:[],meta:{total:0}});
  mount(<TpoDashboard/>);await screen.findByText(/awaiting assessment/);
  fireEvent.change(screen.getByLabelText('threshold'),{target:{value:'50'}});fireEvent.click(screen.getByText('Apply filters'));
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
  expect(screen.getByText('students on roster')).toHaveTextContent('9');
  expect(screen.queryByLabelText('department')).toBeNull();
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
