// Build a standalone student demo using public fixtures, never backend/.env.
import {readFileSync,writeFileSync} from 'node:fs';
import {build} from './frontend/node_modules/esbuild/lib/main.js';
import {fileURLToPath} from 'node:url';
import {version} from './backend/src/services/overallReadiness.js';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const sql=readFileSync('supabase/seed/02_companies.sql','utf8');
const titles=new Map([...sql.matchAll(/\('([^']+)',\s+'([^']+)',\s+'(?:service|product|core)'/g)].map(m=>[m[1],m[2]]));
const names=['min_cgpa','min_tenth_marks','min_twelfth_marks','max_backlogs','min_communication','min_projects','min_internships','min_certificates'];
const roles=[...sql.matchAll(/\('([^']+)',\s+([\d.]+(?:,\s+\d+){7})\)/g)].map(([,name,values],i)=>{
  const numbers=values.split(',').map(Number);
  return {id:String(i+1),name,role_title:titles.get(name),description:'Illustrative campus requirements',is_active:true,
    requirements:Object.fromEntries(names.map((key,j)=>[key,numbers[j]])),target_skills:[]};
});
for(const [,company,name,importance] of sql.matchAll(/\('([^']+)',\s*'([^']+)',\s*'(preferred|required)'\)/g)){
  roles.find(r=>r.name===company).target_skills.push({skill_id:name,skill:{name},importance});
}
if(!roles.length||roles.some(r=>!r.role_title||!r.target_skills.length))throw Error('Check the demo catalog before building.');
const demoSkills=Array.from(readFileSync(new URL('./supabase/seed/01_skills.sql',import.meta.url),'utf8').matchAll(/\('([^']+)',\s*'(?:technical|soft)'/g),m=>m[1]);
const options={
  entryPoints:['frontend/demo/main.jsx'],bundle:true,write:false,jsx:'automatic',minify:true,outdir:'build',
  define:{'import.meta.env.VITE_STUDENT_ARCHIVE':'"false"','process.env.NODE_ENV':'"production"',DEMO_SKILLS:JSON.stringify(demoSkills),DEMO_ROLES:JSON.stringify(roles),DEMO_MODEL:JSON.stringify(version)},
  plugins:[{name:'isolated-demo',setup(api){
    api.onResolve({filter:/\/(apiClient\.js|useAuth\.jsx)$/},()=>({path:fileURLToPath(new URL('./frontend/demo/data.js',import.meta.url))}));
    api.onResolve({filter:/\/overallReadiness\.js$/},()=>({path:fileURLToPath(new URL('./frontend/demo/scorer.js',import.meta.url))}));
  }}]
};
if(process.argv.includes('--check')){
  await build({...options,entryPoints:['frontend/demo/check.jsx'],platform:'node',packages:'external',
    minify:false,format:'cjs',outdir:undefined,outfile:'frontend/dist/student-check.cjs',write:true});
  console.log('Compiled offline student component fixture.');
}else{
const result=await build(options);
const js=result.outputFiles.find(f=>f.path.endsWith('.js')).text.replace(/<\/script/gi,'<\\/script');
const css=result.outputFiles.find(f=>f.path.endsWith('.css')).text.replace(/@import[^;]*googleapis[^;]*;/g,'');
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; connect-src \'none\'; script-src \'unsafe-inline\' \'unsafe-eval\'; worker-src blob:; style-src \'unsafe-inline\'; media-src blob:; frame-src \'self\' data:; img-src data: blob:"><title>Placement Predictor | Offline student demo</title><style>'+css+'</style></head><body><div id="root"></div><script>'+js+'</script></body></html>';
writeFileSync('Placement-Predictor-Demo.html',html);
console.log('Built Placement-Predictor-Demo.html with '+roles.length+' sample roles and '+version);

}
