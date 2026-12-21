// Fixed problem forms keep the answer key independently computable.
const levels=['Easy','Medium','Difficult'];
function questions(n){
 const k=n+2;
 return [
 ['What is 20% of '+(50*n)+'?',10*n,'Divide by five.'],
 ['Find the average of '+[n,n+4,n+8].join(', ')+'.',n+4,'The middle of three equally spaced numbers is their mean.'],
 ['Split '+(5*n)+' in the ratio 2:3. Find the smaller part.',2*n,'Multiply the total by 2/5.'],
 ['A bus covers '+(40*n)+' km in '+n+' hours. Find its speed in km/h.',40,'Divide distance by time.'],
 ['Find simple interest on Rs '+(100*n)+' at 5% for 2 years.',10*n,'Principal times rate times years.'],
 ['What follows in the arithmetic sequence '+[n,n+3,n+6].join(', ')+'?',n+9,'Add three.'],
 ['How many minutes are in '+n+' hours and 15 minutes?',60*n+15,'Each hour has sixty minutes.'],
 ['If '+n+' pens cost Rs '+(12*n)+', how much do five cost?',60,'Five times the unit price.'],
 ['What is the perimeter of a square with side '+n+' cm?',4*n,'Add all four sides.'],
 ['How many integers from 1 through '+(3*n)+' are multiples of 3?',n,'Divide the upper bound by three.'],
 ['After a 20% discount the price is Rs '+(80*n)+'. Find the original price.',100*n,'Divide by 0.8.'],
 ['A number increases by 25% to '+(5*n)+'. Find the starting number.',4*n,'The original equals four fifths of the final value.'],
 ['A car travels equal distances at 30 and 60 km/h. Find average speed.',40,'Divide twice the distance by the two travel times combined.'],
 ['If '+n+' workers take 12 days, how many days do '+(3*n)+' equally productive workers take?',4,'Total worker-days are constant.'],
 ['Two consecutive odd numbers sum to '+(4*n)+'. Find the larger.',2*n+1,'Add one to half their sum.'],
 ['A bag contains '+n+' red and '+(3*n)+' blue balls. Find the percentage chance of drawing blue.',75,'Three of every four balls are blue.'],
 ['A student ranks '+n+' from the top and '+(n+5)+' from the bottom, without ties. How many students are there?',2*n+4,'Add ranks and subtract one.'],
 ['A tank fills in '+(2*n)+' minutes. How many minutes do two identical taps take together?',n,'Double the rate.'],
 ['Find the next term if consecutive differences increase by two: '+[n,n+2,n+6,n+12].join(', ')+'.',n+20,'Add eight.'],
 ['A shop buys '+n+' books at Rs 80 each and sells each at Rs 100. Find profit percent.',25,'Profit divided by cost times 100.'],
 ['A price of Rs '+(100*n)+' rises 20% then falls 20%. Find the final price.',96*n,'Multiply by 1.2 and then 0.8.'],
 ['Pipes fill a tank in '+(3*n)+' and '+(6*n)+' minutes. How long together, in minutes?',2*n,'Add the reciprocal rates and invert.'],
 ['Find compound interest on Rs '+(100*n)+' for 2 years at 10% compounded annually.',21*n,'Subtract principal from principal times 1.21.'],
 ['How many distinct pairs can be formed from '+k+' candidates?',k*(k-1)/2,'Use k times (k minus one) divided by two.'],
 ['Two dice are rolled. How many ordered outcomes have a sum of 8 or 9?',9,'There are five outcomes for eight and four for nine.'],
 ['In a class of '+(10*n)+', '+(6*n)+' know Java, '+(5*n)+' know SQL and '+n+' know neither. How many know both?',2*n,'Subtract the union from the sum of the two counts.'],
 ['A train at 72 km/h passes a pole in '+n+' seconds and a platform in '+(3*n)+' seconds. Find platform length in metres.',40*n,'Multiply the extra time by 20 metres per second.'],
 ['A boat moves at 12 km/h in still water. Current is 4 km/h. Find total hours for '+(16*n)+' km each way.',3*n,'Add distance divided by 16 and distance divided by 8.'],
 ['A team average rises from 40 to 42 after adding one player to '+n+' players. Find the new player score.',42+2*n,'Subtract the old total from the new total.'],
 ['A bag has three red and two blue balls. Two are drawn without replacement. What is the probability of both being red, as a percentage?',30,'Multiply 3/5 by 2/4 and convert to percent.']
 ];
}
export function aptitude(values=[]){
 return Array.from({length:30},(_,i)=>{
   const n=Number.isInteger(values[i])&&values[i]>=3&&values[i]<=24?values[i]:3+Math.floor(Math.random()*22);
   const [prompt,value,why]=questions(n)[i];
   const step=Math.max(1,Math.floor(value/10));
   const options=[value,value-step,value+step,value+2*step].map(String);
   for(let j=3;j>0;j--){const k=Math.floor(Math.random()*(j+1));[options[j],options[k]]=[options[k],options[j]];}
   return {prompt,level:levels[Math.floor(i/10)],options,answer:String(value),why};
 });
}
