import {collegeCsv} from '../src/services/collegeCsv.js';
import {studentFilters} from '../src/validators/dashboard.validators.js';
const header='usn,email,full_name,department,batch_year,semester,cgpa,tenth_marks,twelfth_marks,backlog_count';
const row='ABC123,student@example.edu,"Name, Student",CSE,2028,5,8,82,84,0';
test('quoted CSV is accepted and duplicates report the offending row',()=>{
 expect(collegeCsv(header+'\r\n'+row)[0].full_name).toBe('Name, Student');
 try{collegeCsv([header,row,row].join('\n'));throw Error('Expected rejection');}catch(e){expect(e.details[0].row).toBe(3);}
});
test('TPO filters preserve false and reject invalid threshold and query syntax',()=>{
 expect(studentFilters.parse({assessed:'false'}).assessed).toBe('false');
 expect(studentFilters.safeParse({threshold:101}).success).toBe(false);
 expect(studentFilters.safeParse({search:'a,b'}).success).toBe(false);
});
