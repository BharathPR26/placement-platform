import {useEffect,useState} from 'react';
import api from '../services/apiClient.js';

export function useDrives(){
  const [rows,setRows]=useState(null),[error,fail]=useState('');
  const [revision,reload]=useState(0);
  useEffect(()=>{
    let active=true,loading=false;
    async function load(){
      if(loading||document.hidden)return;
      loading=true;
      try{
        const {data}=await api.get('/drives');
        if(!Array.isArray(data))throw Error('Invalid drive list');
        if(active){setRows(data);fail('');}
      }catch(e){if(active)fail(e.message);}
      finally{loading=false;}
    }
    load();
    const timer=setInterval(load,15000);
    document.addEventListener('visibilitychange',load);
    return ()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',load);};
  },[revision]);
  return {rows,error,retry:()=>reload(n=>n+1)};
}
