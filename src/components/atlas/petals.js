// A petal is drawn pointing upwards from the heart. Stagger overlapping
// tiers a little so the smaller buds still read clearly on the home vines.
export const path=(d,c,ink='#97534a66',w=.55)=>'<path d="'+d+'" fill="'+c+'" stroke="'+ink+'" stroke-width="'+w+'"/>'
export const core=(r,c)=>'<circle r="'+r+'" fill="'+c+'"/><circle cx="-1" cy="-1" r=".8" fill="#fff5b8"/>'
export const ring=(count,d,paints,size=1,offset=0,ink='#9e54535c')=>Array.from({length:count},(_,i)=>{
  const a=(i*360/count+offset+2*Math.sin(3*i)).toFixed(1)
  const z=(size*(1+.052*Math.sin(7*i))).toFixed(2)
  return '<g transform="rotate('+a+') scale('+z+')">'+path(d,paints[i%paints.length],ink)+'</g>'
}).join('')
export const bloom=(s,y=.83,tilt=-6)=>'<g transform="translate(0 -7) rotate('+tilt+') scale(1 '+y+')">'+s+'</g>'
export const slim='M0 0Q-4-8-1-12Q2-15 2-9Q2-3 0 0Z'
export const spoon='M0 0C-1-4-5-7-3-11Q0-15 3-11C4-7 2-2 0 0Z'
export const silk='M0 0C-6-1-8-10-5-10Q-3-14 0-11Q6-14 6-8Q5-3 0 0Z'
export const spear='M0 0Q-5-5 0-13Q5-8 0 0Z'
