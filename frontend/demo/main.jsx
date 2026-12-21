import CalendarPage from '../src/pages/CalendarPage.jsx';
import {createRoot} from 'react-dom/client';
import {HashRouter,Route,Routes,Navigate,Outlet} from 'react-router-dom';
import '../src/styles/global.css';
import '../src/styles/workspace.css';
import WorkspaceShell from '../src/components/WorkspaceShell.jsx';
import {StudentDashboard} from '../src/pages/Dashboards.jsx';
import ProfilePage from '../src/pages/ProfilePage.jsx';
import Assessments from '../src/pages/Assessments.jsx';
import OverallPage from '../src/pages/OverallPage.jsx';
import CompaniesPage from '../src/pages/CompaniesPage.jsx';
import PredictionPage from '../src/pages/PredictionPage.jsx';
import HistoryPage from '../src/pages/HistoryPage.jsx';
function Demo(){
  return <div className="placement-workspace">
    <p style={{background:'#fff2cd',color:'#614404',borderRadius:12,padding:'10px 16px',margin:'0 0 1rem'}}>
      <strong>Offline student demo</strong> · Use sample details only. Profile edits and reports reset on reload. Practice scores and tasks stay in this browser.
    </p>
    <Outlet/>
  </div>;
}
createRoot(document.getElementById('root')).render(<HashRouter><Routes>
  <Route element={<WorkspaceShell/>}><Route element={<Demo/>}>
    <Route path="/dashboard" element={<StudentDashboard/>}/>
    <Route path="/profile" element={<ProfilePage/>}/>
    <Route path="/assessments" element={<Assessments/>}/>
    <Route path="/roadmap" element={<OverallPage view="roadmap"/>} />
    <Route path="/progress" element={<OverallPage view="progress"/>} />
    <Route path="/overall-readiness" element={<OverallPage/>}/>
    <Route path="/companies" element={<CompaniesPage/>}/>
    <Route path="/companies/:companyId/readiness" element={<PredictionPage/>}/>
    <Route path="/predictions/:id" element={<PredictionPage/>}/>
    <Route path="/history" element={<HistoryPage/>}/>
    <Route path="/calendar" element={<CalendarPage/>}/>
    <Route path="*" element={<Navigate to="/dashboard" replace/>}/>
  </Route></Route>
</Routes></HashRouter>);