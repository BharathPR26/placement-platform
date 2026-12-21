import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';

const paths = {
  calendar:'M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4',
  overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  profile:'M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M4 21v-2a8 8 0 0 1 16 0v2',
  companies:'M3 21h18 M5 21V4h10v17 M15 10h4v11 M8 8h4 M8 12h4 M8 16h4',
  readiness:'M3 20h18 M5 17v-5 M12 17V7 M19 17V3',
  history:'M3 10a9 9 0 1 1 1 7 M3 4v6h6 M12 7v5l3 2',
  staff:'M3 7h18v14H3z M8 7V4h8v3 M3 12h18',
};
const menus = {
  student:[['Overview','/dashboard','overview'],['My Profile','/profile','profile'],['Skills & Assessments','/assessments','staff'],['Overall Readiness','/overall-readiness','readiness'],['Company Match','/companies','companies'],['Personalized Roadmap','/roadmap','history'],['Saved Reports','/history','history'],['My Progress','/progress','readiness'],['Student Calendar','/calendar','calendar']],
  admin:[['Administration','/admin','staff'],['Dashboard','/tpo','overview'],['Companies','/companies','companies']],
  tpo:[['Dashboard','/tpo','overview'],['Companies','/companies','companies'],['Schedules','/schedules','calendar']],
  department_admin:[['Dashboard','/department/analytics','overview'],['Department students','/department','profile']],
};
export const homeFor = role => menus[role]?.[0][1] || '/account';
export function BrandMark(){
  return <svg aria-hidden="true" viewBox="0 0 32 32" width="32" height="32" fill="currentColor"><path d="M1 10 16 3l15 7-15 7zM7 15l9 4 9-4v6l-9 5-9-5zM28 13h2v10h-2z"/></svg>;
}
export default function WorkspaceShell(){
  const {user,logout}=useAuth();
  const {pathname}=useLocation();
  const [menu,setMenu]=useState(false);
  const links=menus[user.role] || [];
  const roleName={student:'Student',admin:'College admin',tpo:'Placement officer',department_admin:'Department admin'}[user.role];
  return <div className="portal">
    <header className="portal-bar"><Link className="portal-brand" to={homeFor(user.role)}><BrandMark/>Placement Predictor</Link>
      <span className="portal-title">Campus Placement Intelligence</span>
      <Link className="identity" to="/account"><b>{user.full_name?.trim()[0]}</b>{roleName}</Link>
      <button className="menu-toggle" onClick={()=>setMenu(!menu)} aria-controls="workspace-nav" aria-expanded={menu}>Menu</button>
    </header>
    <aside className={'portal-rail'+(menu?' open':'')} id="workspace-nav">
      <nav aria-label="Workspace navigation">{links.map(([label,to,icon])=><NavLink key={to} to={to} onClick={()=>setMenu(false)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[icon]}/></svg>{label}</NavLink>)}</nav>
      <button onClick={logout}>{user.offlineDemo?'Restart demo':'Log out'}</button>
    </aside>
    <main key={pathname} id="main-content" className="portal-content"><Outlet/></main>
  </div>;
}
