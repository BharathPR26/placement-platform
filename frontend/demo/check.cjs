const {JSDOM}=require('jsdom');
const {window}=new JSDOM('',{url:'https://placeiq.invalid/'});
for(const key of ['window','document','HTMLElement','Node','localStorage','navigator','MutationObserver','getComputedStyle']){
  Object.defineProperty(globalThis,key,{value:window[key],configurable:true});
}
globalThis.fetch=()=>{throw Error('Network access disabled in offline tests');};
require('../dist/student-check.cjs');
