import {useEffect,useState} from 'react';
import api from '../services/apiClient.js';

export function useCompanyCatalog(){
  const [items,setItems]=useState(null);
  const [error,setError] = useState('');
  useEffect(()=>{
    let active = true;
    async function load(){
      const catalog=[];
      for(let next=1; active; next++){
        const {data,meta}=await api.get('/companies',{params:{page:next,page_size:100}});
        catalog.push(...data);
        if(!data.length || catalog.length>=meta.total) break;
      }
      if(active) setItems(catalog);
    }
    load().catch(e=>active && setError(e.message));
    return ()=>{active=false;};
  },[]);
  return {items,error};
}
