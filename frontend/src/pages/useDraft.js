import {useEffect,useState} from 'react';
import {useStudentId} from '../hooks/useAuth.jsx';

// Keep draft edits across internal routes only, scoped to the current student.
import {drafts} from '../services/draftStore.js';
export function useDraft(section){
  const owner=useStudentId();
  const key=owner&&owner+'/'+section;
  const [draft,put]=useState(null),[base,setBase]=useState(null),[warning,warn]=useState('');
  const dirty=JSON.stringify(draft)!==JSON.stringify(base);
  useEffect(()=>{
    if(!dirty)return;
    function leave(e){e.preventDefault();e.returnValue='';}
    window.addEventListener('beforeunload',leave);
    return ()=>window.removeEventListener('beforeunload',leave);
  },[dirty]);
  function acceptDraft(fields,saved=false){
    setBase(fields);
    if(saved)drafts.delete(key);
    const prior=drafts.get(key);
    if(prior&&JSON.stringify(prior.base)!==JSON.stringify(fields)){
      warn('Saved information changed. Review your restored draft before saving.');
    }else warn('');
    put(prior?.value??fields);
  }
  function setDraft(value){
    if(key&&JSON.stringify(value)!==JSON.stringify(base))drafts.set(key,{base,value});
    else drafts.delete(key);
    put(value);
  }
  return {draft,setDraft,dirty,warning,acceptDraft,reset:()=>acceptDraft(base,true)};
}
