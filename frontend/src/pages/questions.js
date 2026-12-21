export const levels=['Easy','Medium','Difficult','Highly difficult'];
export const points=[6,10,12,16];
export function difficulty(i){
  const tier=Math.floor(i/3);
  return {level:levels[tier],marks:points[tier]};
}
