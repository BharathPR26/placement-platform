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
 it('opens staff creation from the admin panel',async()=>{
  api.get.mockResolvedValue({data:[],meta:{total:0}});mount(<AdminPage/>);fireEvent.click(screen.getByRole('button',{name:'Staff users'}));
  expect(await screen.findByText('Create staff account')).toBeInTheDocument();
 });
});
