import {record} from '../validators/admin.validators.js';
import {AppError} from '../utils/errors.js';
const invalid=message=>new AppError('VALIDATION_ERROR',message);
function parse(text){
  const rows=[];let row=[],value='',quoted=false,closed=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){
      if(c==='"'&&text[i+1]==='"'){value+='"';i++;}
      else if(c==='"'){quoted=false;closed=true;}
      else value+=c;
    }else if(c===',' || c==='\n' || c==='\r'){
      row.push(value);value='';closed=false;
      if(c!==','){if(c==='\r'&&text[i+1]==='\n')i++;rows.push(row);row=[];}
    }else if(c==='"'&&!value&&!closed){quoted=true;}
    else if(c==='"'||closed){throw invalid('Invalid CSV quoting');}
    else value+=c;
    if(rows.length>5001 || row.length>10) throw invalid('CSV exceeds the row or column limit');
  }
  if(quoted)throw invalid('Unclosed CSV quote');
  if(row.length||value||closed){row.push(value);rows.push(row);}
  return rows;
}
export function collegeCsv(input){
  const [header,...rows]=parse(input.replace(/^\uFEFF/,''));
  const fields=Object.keys(record.shape);
  if(header?.length!==fields.length||!fields.every(f=>header.includes(f))) throw invalid('CSV header must contain all ten college record fields');
  if(!rows.length||rows.length>5000)throw invalid('Supply between 1 and 5000 records');
  const errors=[],records=[],seen=new Set(),emails=new Set();
  rows.forEach((values,i)=>{
    const data=Object.fromEntries(header.map((key,j)=>[key,values[j]?.trim()]));
    for(const key of fields.slice(4)) data[key]=data[key]?Number(data[key]):NaN;
    const parsed=record.safeParse(data);
    if(values.length!==fields.length||!parsed.success){errors.push({row:i+2,message:parsed.error?.issues.map(e=>e.path.join('.')+' '+e.message).join(', ')||'Wrong column count'});return;}
    const r=parsed.data;r.usn=r.usn.toUpperCase();
    if(seen.has(r.usn)||emails.has(r.email))errors.push({row:i+2,message:'Duplicate USN or email'});
    seen.add(r.usn);emails.add(r.email);records.push(r);
  });
  if(errors.length)throw new AppError('VALIDATION_ERROR','Correct the listed rows before importing',errors);
  return records;
}
