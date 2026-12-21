import {Link} from 'react-router-dom';
import './BackLink.css';
export default function BackLink({companies=false}){
  const label=companies?'Back to companies':'Back to overview';
  return <Link className="portal-back" title={label} aria-label={label} to={companies?'/companies':'/dashboard'}>←</Link>;
}
