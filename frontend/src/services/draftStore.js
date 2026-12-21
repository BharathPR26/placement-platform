export const drafts=new class extends Map{
  get(k){try{return super.get(k)??(k.endsWith('/quiz')?JSON.parse(sessionStorage.getItem('pp:'+k)):undefined);}catch{return super.get(k);}}
  set(k,v){if(k.endsWith('/quiz'))try{sessionStorage.setItem('pp:'+k,JSON.stringify(v));}catch{}return super.set(k,v);}
  delete(k){try{sessionStorage.removeItem('pp:'+k);}catch{}return super.delete(k);}
  clear(){try{Object.keys(sessionStorage).filter(k=>k.startsWith('pp:')&&k.endsWith('/quiz')).forEach(k=>sessionStorage.removeItem(k));}catch{}super.clear();}
}();
export function clearDrafts(){drafts.clear();}
