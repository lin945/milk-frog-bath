export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const WASH_TIME=.69;
export function washMarks(marks,dt,spray,distances){
 if (!spray||!Number.isFinite(dt)||dt<=0) return 0;
 let removed=0;
 for (let i=0;i<marks.length;i++){
  const m=marks[i],d=distances[i];
  if(m.left<=0||!Number.isFinite(d)||d>m.reach)continue;
  const dose=(Math.min(dt,.05)/WASH_TIME)*clamp(1-d/m.reach,.18,1);
  m.left=clamp(m.left-dose,0,1);
  if(m.left===0) removed++;
 }
 return removed;
}
export function percentClean(marks){
 if(marks.length===0)return 0;
 return Math.floor(marks.reduce((sum,m)=>sum+1-clamp(m.left,0,1),0)*100/marks.length+.00001);
}
export function insideBath(x,z){
 // Keep the viewpoint out of the basin and restrict play to its front hemisphere.
 const range=clamp(Math.hypot(x,z),1.73,4.45), theta=clamp(Math.atan2(x,z),-1.10,1.10);
 return [Math.sin(theta)*range,Math.cos(theta)*range];
}
