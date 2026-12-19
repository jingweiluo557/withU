// Hand-drawn paths. Only numeric dimensions, fixed symbols and palette indices enter the SVG.
const draw=(box,s,cls='')=>'<svg viewBox="'+box+'" class="'+cls+'" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">'+s+'</svg>'
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const group=(t,s)=>'<g transform="'+t+'">'+s+'</g>'
const at=(x,y,s,a=1,r=0)=>group('translate('+x+' '+y+') rotate('+r+') scale('+a+')',s)
const path=(d,fill='none',stroke='none',width=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'
const dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>'
const swish=(d,color='var(--stem)',w=1.8)=>path(d,'none',color,w)
const star=(x,y,n)=>at(x,y,path('M0-7Q1-1 5 0Q1 1 0 7Q-1 1-5 0Q-1-1 0-7','#ffe29d','#dca259',.65),n)
function backCat(ginger){
 const ink='#915f48',fur=ginger?'#f4be7e':'#fff9e9',shade=ginger?'#da8b4f':'#ead3b5'
 const tail=swish('M-10-6C-24 3-39-2-34-13Q-31-18-28-15',ink,9)
   +swish('M-10-6C-24 3-39-2-34-13Q-31-18-28-15',fur,6)
   +swish('M-25-5l-1 5m-5-7-4 3',shade,2.4)
 const coat=path('M-12-31Q-13-23-18-15C-28 5 1 4 13 1Q22-1 18-15L10-31Z',fur,ink,1.7)
   +path('M-18-10Q-16-3-5-2L10-1Q-20 5-18-10',shade)
   +swish('M-15-20l6 3m-8 3 6 2',shade,2.4)
 const head=path('M-21-43Q-22-65-17-62L-7-55Q0-57 8-55Q18-64 19-61L20-43C30-19-31-18-21-43Z',fur,ink,1.7)
   +path('M-18-58l6 5-6 3m34-8-6 5 6 3','#e7a28a')
   +swish('M-21-38l-6-2m6 5-6 1',ink,1.15)
   +(ginger?swish('M-6-53l1 5M0-54v8m6-7-1 5M-20-43l5 2m-5 3 5 1',shade,2.8)
     :at(-17,-50,times(5,j=>at(0,0,el(0,-3,2.2,3,'#f28d90'),1,j*72))+dot(0,0,2,'#fff0a1')))
 const scarf=swish('M-14-28Q-2-21 13-28',ginger?'#628e74':'#d97d78',5)
   +swish('M-11-27Q-2-23 8-26',ginger?'#b8d399':'#ffd4be',1.25)
 return tail+coat+head+scarf
}

const el=(x,y,w,h,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'"/>'
const wrap=(s,o)=>'<g opacity="'+o+'">'+s+'</g>'
const use=id=>'<use href="#'+id+'"/>'
const seq=(seed)=>{let v=seed;return ()=>((v=(v*16807)%2147483647)/2147483647)}
const words=["遇见你，刚刚好","心动又多了一天","有你在，我很安心","小事也想一起记得","你在的方向，有光","幸福又来敲门了","喜欢你，日复一日","各自生长，彼此相依"]
const verse=k=>'<i class="verse" aria-label="'+tone[k]+'的花语，'+words[k]+'">'+words[k]+'</i>'
const tone=['香槟玫瑰','绯粉玫瑰','洋甘菊','勿忘我','向日葵','铃兰','洋桔梗','双生花']
const blade=(x,y,a,z,i)=>at(x,y,path('M0 0Q-9-6 0-18Q8-7 0 0',i%2?'var(--fern,#a2b878)':'var(--leaf,#78945f)'),z,a)
const green='var(--petiole,#6b8e5a)'
const heart=path('M0 5C-13-2-6-10 0-4C6-11 12-2 0 5','#dc837a')
const today=d=>d.records.filter(r=>r.day===d.last)
function bud(k){
 if(k===0||k===1||k===6){
  const [c,l,ink]=k===0?['#ffbc72','#ffe2ac','#c7824a']:k===1?['#ed8e8c','#ffc2b0','#bc6066']:['#baa0d2','#e7cdea','#8e72a1']
  return path('M0 4L-11-3Q-11-17-4-14Q1-18 6-14Q11-14 11-6L5 4Z',l,ink,1.15)+swish('M-8-8Q-6-14 2-11C10-8 1-5-2-9',ink,1.4)+path('M-13-10Q-6-11 0-5Q8-11 13-9Q12 5 1 5Q-11 5-13-10',c,ink,1.2)+swish('M0-5Q5-3 6 2',ink,1.1)+swish('M-10-7Q-7-8-4-5',l,1.8)+path('M-10-3Q-3 1 9-5Q7 4 0 4Q-6 4-10-3',l,ink,.83)+swish('M-5 0Q1 2 5-1',c,1.15)
 }
 if(k===5)return swish('M0 4Q-4-20 7-16Q12-16 11-12M0-10Q-9-14-9-6M0-4Q7-6 7-2',green,1.6)+[[11,-9],[-9,-3],[7,1]].map(([x,y])=>at(x,y,path('M-6 2Q-4-7 0-6Q5-7 6 2Q4 5 1 3Q-2 6-6 2','#fff9e3','#95a678',1),.96,x<0?20:-16)).join('')
 if(k===7)return swish('M0 5Q0-9-8-5M0 5Q0-8 9-11',green,1.5)+at(-7,-6,simple('#ffa4a0','#fbc263',5),.64,-20)+at(8,-11,simple('#f48789','#ffcd71',5),.63,23)
 if(k===4)return simple('#ffbf49','#9b633c',9)
 if(k===3)return simple('#8dbee1','#fff0b6',5)
 return simple('#fffbee','#f4b749',7)
}
function simple(c,core,n){
 const w=n===5?7:4.7
 return group('translate(0 -5) scale(1 .76)',times(n,j=>at(0,0,path('M0 1Q-'+w+'-6 -'+w+'-10Q0-18 '+w+'-10Q'+w+'-5 0 1',c,'#7655302a',.85),j%2?.91:1,360*j/n))+dot(0,0,n===9?6:4.4,core))
}
const blooms=tone.map((_,k)=>bud(k))
const artIcon=(k,w=36)=>draw('-22 -21 44 43',swish('M0 2Q-2 10 1 18',green,1.8)+blade(0,16,-54,.8,0)+blade(0,13,53,.68,1)+blooms[k]).replace('<svg ','<svg width="'+w+'" ')
function leafDetail(x,y,a,z,i){
 const color=['var(--leaf)','var(--fern)','var(--petiole)'][i%3]
 return at(x,y,path('M0 0Q-7-4-5-11L-5.7-12L-4-12Q-2-16 1-19Q6-13 5-8L4-8L4.7-7Q4-3 0 0',color,'#3a623c77',.6)+path('M0 0Q-5-3-5-11L1-18Q-1-7 0 0','#eff8b52e')+swish('M0 0Q-1-8 1-16M0-5L-3-9M0-8L3-12','var(--vein)',.78),z,a)
}
function shoot(k,h,lean,z,id,j){
 const bend=lean*1.25+3*Math.sin(j*3.5),sign=j%2?-1:1
 const stem=swish('M0 0Q'+bend+' '+(-h*.43)+' '+lean+' '+(-h),green,1.9*z)
 const leaf=(p,a,sz,i)=>(id?leafDetail:blade)(2*(1-p)*p*bend+p*p*lean,-h*(.86*p+.14*p*p),a,sz*z*(id?1.28:1),i)

 const head=id?'<g data-pos="'+j+'"><rect x="-15" y="-17" width="30" height="25" fill="transparent"/>'+use(id+'f'+k)+'</g>':blooms[k]
 return stem+leaf(.32,sign*58,.88,1)+leaf(.58,-sign*52,.76,0)+at(lean,-h,head,z,Math.max(-34,Math.min(34,lean*3.1+13*Math.cos(j))))
}
function vines(d,joint,sprouts,attached){
 const day=today(d)
 const trace='M60 65C116 57 87 154 150 154Q170 159 190 159'
 const onVine=x=>{
  x=Math.min(x,380-x)
  if(x>=150)return 159-5*((x-190)/40)**2
  const bez=(t,a,b,c,d)=>a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t**3
  let l=0,r=1
  for(let j=0;j<18;j++){const t=(l+r)/2;if(bez(t,60,116,87,150)<x)l=t;else r=t}
  return bez((l+r)/2,65,57,154,154)
 }
 let out=joint?'<defs><clipPath id="pair-growth"><rect class="tip-window" width="194" height="180"/></clipPath></defs>':''
 for(let side=0;side<2;side++){
  // Only the main stem is clipped. A curling tendril must not appear detached
  // just because its free end bends back across the advancing tip.
  const leafAt=(x,art)=>'<g class="vine-leaf" style="--root:'+x+'">'+art+'</g>'
  let s=leafAt(106,at(106,onVine(106),swish('M0 0q-11 7-2 15q10 7 10-2q-1-4-5-1','var(--stem)',1)))
    +leafAt(139,at(139,onVine(139),swish('M0 0q8 7 1 12q-8 4-7-3','var(--stem)',1)))
  ;[[84,-54],[94,106],[101,-91],[111,6],[126,-116],[139,-12],[151,-135],[169,-52],[182,-135]].forEach(([x,r],j)=>s+=leafAt(x,blade(x,onVine(x),r,.46+j%3*.1,j)))
  let branch=''
  if(joint)branch='<g class="joining">'+swish(trace,'var(--stem)',1.7)+'</g>'+s
  else branch='<path d="M63 63Q87 74 109 63" stroke="#d59591" stroke-width="1.35" stroke-dasharray="2 6" fill="none"/>'+star(98,65,.68)
  if(!day.some(b=>b.type===side) && sprouts[side] && !joint){
   branch+=at(109,137,'<g class="seedling">'+swish('M-5 4Q2 0 8 4M0 3Q-2-7 2-13','var(--stem)',1.6)
     +blade(0,-4,-51,.92,1)+blade(1,-9,52,.9,0)+'</g>')
  }
  out+=side?group('translate(380 0) scale(-1 1)',branch):branch
 }
 const flower=(b,x,h,a,size,index,y=onVine(x))=>at(x,y,'<g data-vine-bloom="'+b.k+'" class="twig" style="--lag:-'+(index*.6)+'s">'+shoot(b.k,h,a,size,null,index)+'</g>')

 for(const side of [0,1]){
  const solo=day.filter(b=>b.type===side)
  solo.forEach((b,j)=>{
   const t=(j+1)/(solo.length+1),dir=side?-1:1
   if(attached){
    const x=91+47*t
    out+=flower(b,side?380-x:x,j%2?16:11,dir*(j%2?4:-6),solo.length>8?.42:.55,j+side)
   }else{
    // Independent bunches stay rooted below each person's side until the tips arrive.
    const spread=(t-.5)*42,x=122+spread*.86
    out+=flower(b,side?380-x:x,18+(j%3)*6,dir*spread*.55,solo.length>6?.4:.57,j+side,151+3*Math.cos(j))
   }
  })
 }
 const shared=day.filter(b=>b.type===2).reverse()
 const spread=shared.length>5?shared.map((_,j)=>104*(j/(shared.length-1)-.5)):shared.length===1?[0]:shared.length===2?[-13,13]:[0,-25,25,-51,51]
 shared.forEach((b,j)=>{
  const offset=spread[j],x=190+offset
  out+=flower(b,x,j===0?17:j%2?14:19,j===0?2:Math.sign(offset)*4,shared.length>8?.44:j===0?.65:.53,j+4)
 })
 return out
}
function letterbox(){
 const ink='#91594a'
 let s=el(0,29,19,3,'#5c51352b')+path('M-3 0H3V29H-3Z','#ca9367',ink,1.45)
 s+=path('M-22 5V-8Q-22-20-10-20L10-20Q22-19 22-6V5Z','#d86f64',ink,1.6)+path('M-22 5V-9C-22-24 3-24 3-9V5Z','#f0907c',ink,1.5)+swish('M-17-5H-2',ink,2)
 s+=swish('M12-7V-25',ink,2)+path('M12-25L24-24L23-17H12Z','#ffbd66',ink,1.2)+dot(12,-6,2.4,'#ffe8b9')
 s+=at(-10,-5,path('M-10 0V-12H10V0Z','#fff9e6',ink,1.2)+swish('M-10-12L0-5L10-12',ink,.95)+at(0,-5,heart,.48),1,-5)
 return '<g class="mail-wood">'+s+blade(4,30,55,.8,0)+blade(-3,30,-41,.63,1)+'</g>'
}
const postBox=draw('-31 -32 62 66',letterbox()).replace('<svg ','<svg width="60" ')
const beds=[[77,226],[332,226],[106,97],[286,97],[74,138],[314,138],[116,181],[286,181]]
function farGarden(id){
 const tint='var(--timber)',ink='var(--gable)'
 const pine=path('M-1 0V-10H1V0Z',ink)+path('M0-1C-8-2-5-19-2-26Q1-37 4-19Q9-2 0-1','var(--tree)')+path('M0-1Q-7-2-3-18L-1-10L2-23L1-7L4-11Q5-4 0-1','#244f4e44')
 const bush=path('M-12 2Q-14-5-7-5C-4-12 5-10 7-5Q14-5 12 2Z','var(--hedge)')+path('M-11 1Q-4 0-3-4Q0-2 5-5Q5-2 10-2L12 2Z','#32583b32')
 let s=at(147,65,pine,.78,-6)+at(157,66,pine,.51,4)+at(243,67,pine,.93,3)+at(251,66,pine,.56,-4)
 for(const [x,y,z] of [[89,65,.9],[108,63,.64],[135,66,.82],[160,66,.7],[186,68,1.02],[237,67,.91],[258,65,.84],[269,66,.77],[309,63,.6],[319,62,.76]])s+=at(x,y,bush,z)
 const windowLight=path('M-2 0V-5Q0-7 2-5V0Z','var(--lamp)',ink,.57)+swish('M0 0V-5M-2-3H2',ink,.5)
 let cottage=path('M-16 0V-12L-6-22L5-12V0Z','var(--stucco)',ink,.9)+path('M5-12H16V0H5Z','var(--wall)',ink,.8)
 cottage+=path('M6-18V-26H10V-19M5-26H11V-24H5Z','var(--brick)',ink,.8)+path('M-20-11L-6-25L9-24L20-11L4-10L-6-21L-16-10Z','var(--brick)',ink,.92)
 cottage+=swish('M-4-23L6-12M0-19l12-.2M3-15l12-.4','var(--rooflight)',.84)
 cottage+=path('M-10 0V-6Q-7-12-4-6V0Z','var(--door)',ink,.8)+dot(-5.3,-3,.56,'#ffe0a3')+dot(-6.5,-13,2.1,ink)+dot(-6.5,-13,1.32,'var(--lamp)')
 cottage+=at(10,-2,windowLight)+at(1,-2,windowLight,.88)+'<g class="midnight">'+dot(9,-5,9,'url(#'+id+'halo)')+dot(-6,-13,6,'url(#'+id+'halo)')+'</g>'
 cottage+=at(16,-1,bush,.5)+at(-15,0,bush,.35)+dot(14,-4,.86,'#ea9485')+dot(17,-3,.93,'#ffd394')
 s+=el(216,69,26,1.9,'#6d603e26')+at(213,68,cottage,1.02)+at(178,69,pine,.56)
 function fence(n){
  const rail=times(n,j=>at(j*9,Math.sin(j)*.75,path('M-1.9 0V-10L0-12L1.9-10V0',tint,'var(--rail)',.52),1,Math.sin(j*4)*3))
  const end=(n-1)*9+3
  return rail+swish('M-3-7H'+end+'M-3-2H'+end,'var(--rail)',2.2)+swish('M-3-7.4H'+end+'M-3-2.4H'+end,tint,1.5)
 }
 return s+at(106,76,fence(8),1,3)+at(257,78,fence(7),1,-4)
}
function ground(id,seed){
 const r=seq(seed*127+923)
 let s=''
 for(let side=0;side<2;side++){
  let half=''
  half+=path('M0 112Q29 87 92 112T172 120L148 155Q104 141 0 167Z','url(#'+id+'bank)')
  half+=path('M0 183Q36 168 88 177T157 179Q155 195 145 223L0 230Z','url(#'+id+'bank)')
  half+=path('M0 246Q34 216 86 227T139 228L124 265H0Z','url(#'+id+'bank)')
  half+=times(112,j=>{
   const y=77+r()*181,x=r()*(175-y*.14),z=.25+y*.0021+r()*.37
   if(j%3===0)return at(x,y,el(0,0,1.4+3*r(),.92,j%2?'#fff3a944':'#264d383b'),z,r()*20-10)
   return at(x,y,path('M0 0Q-1-9-6-11Q0-10 0 0M0 0Q0-10 5-15Q2-8 1 1M1 0Q6-10 9-8Q4-6 1 0',j%2?'#f7e59c50':'#1f523a40'),z,r()*68-34)
  })
  s+=side?group('translate(400 0) scale(-1 1)',half):half
 }
 return s
}
function meadowBloom(k){
 if(k<2||k===6){
  const [ink,shade,c,lit,high]=k===0?['#b57840','#d28a4e','#f9b567','#ffda94','#fff0c4']:k===1?['#ae5461','#cb606c','#e87d84','#ffb4ac','#ffdbbf']:['#836092','#a476b3','#b995cc','#ddbae5','#ffdef4']
  let head=path('M-11-5Q-12-12-6-13Q-2-17 3-14Q12-15 11-4L6 3H-6Z',lit,ink,.87)
  head+=path('M-9-7Q-8-12-3-11Q3-14 9-8Q7-3 1-1Q-8-1-9-7',shade)
  head+=swish('M-9-8Q-3-14 3-10C11-5-6-4-2-8Q1-10 3-8',high,1.43)
  head+=path('M-13-9Q-7-8-2-4Q4-7 11-9Q11 6 0 5Q-12 4-13-9',c,ink,.92)
  head+=path('M-12-7Q-5-7 1-2L6 3Q-5 4-12-7',lit)+path('M13-8Q9-9 4-4Q1-2-8 0C-1 10 13 4 13-8Z',c,ink,.86)
  head+=path('M-10-2Q-7 2-2 0Q6-4 11-2C10 5-3 8-10-2Z',lit,ink,.74)
  return head+swish('M-9-9Q-7-13-2-13M-9-2Q-4 1 1-1L8-3',high,1.04)+swish('M-4 2Q1 4 5 1',c,1.34)
 }
 if(k===5||k===7)return blooms[k]
 const [n,fill,edge,middle]=k===4?[12,'#ffc051','#dc902d','#9c552f']:k===3?[5,'#8ebfe2','#6796c7','#ffe193']:[9,'#fffced','#e1c796','#ecac4e']
 const a=k===3?7:4.3
 const petals=times(n,j=>at(0,0,path('M0 1Q-'+a+'-6 -'+a+'-11Q-1-18 '+a+'-12Q'+a+'-5 0 1',fill,edge,.72)+swish('M0-3L1-11','#fff9de97',1.45),.96+Math.cos(j*3)*.09,j*360/n))
 return at(0,-4,group('scale(1 .73)',petals)+el(0,0,n===12?6.6:4.5,n===12?5:3.5,middle)+el(-1,-1.8,n===12?4.5:3,1.5,n===12?'#d19146':'#fff1a8')+dot(1.7,-2.4,.84,'#fff0b3'))
}
function verge(seed){
 const r=seq(4127+seed*51)
 let s=''
 for(const side of [0,1]){
  for(let j=0;j<31;j++){
   const t=(j+r())/31,y=128+134*t
   const x=side?241+29*t+5*Math.sin(t*7)+r()*7:163-20*t-4*Math.cos(7*t)-r()*9
   if(side&&y>170&&y<208)continue
   const z=.26+t*.65
   const sign=side?-1:1
   s+=at(x,y,swish('M0 0Q0-10-4-17','var(--petiole)',1.12)+leafDetail(0,-6,sign*(41+r()*29),.66+r()*.35,j)+leafDetail(-2,-10,-sign*47,.7,j+1)+(j%3===0?dot(-4,-16,1.75,'#fff0b2')+dot(2,-11,1.22,'#ffefbf'):''),z,sign*(r()*65-20))
  }
 }
 return s
}
function field(data,id,active){
 const r=seq(132+data.seed),count=countByKind(data),density=data.records.length
 const visible=count.map((n,k)=>Math.min(n,k<2?40:16))
 const pick=(k,index)=>Math.ceil((index+1)*count[k]/visible[k])-1
 let s='<defs><linearGradient id="'+id+'sky" x2="0" y2="1"><stop stop-color="var(--skyblue)"/><stop offset="1" stop-color="var(--fog)"/></linearGradient>'+blooms.map((b,k)=>'<g id="'+id+'f'+k+'">'+meadowBloom(k)+'</g>').join('')+'</defs>'
 s+='<defs><linearGradient id="'+id+'bank" x2=".1" y2="1"><stop stop-color="#365736" stop-opacity=".03"/><stop offset=".67" stop-color="#365736" stop-opacity=".22"/><stop offset="1" stop-color="#365736" stop-opacity="0"/></linearGradient><radialGradient id="'+id+'halo"><stop stop-color="#ffdd88" stop-opacity=".76"/><stop offset="1" stop-color="#ffe6a9" stop-opacity="0"/></radialGradient></defs>'
 s+='<g class="land">'+path('M0 0H400V93H0Z','url(#'+id+'sky)')
 const cloud=path('M0 1Q2-4 11-4Q14-15 25-10Q36-24 48-9Q61-11 63-4Q75-3 76 0Q42 3 0 1','var(--cloud)')
 s+='<g class="sunshine">'+dot(320,28,52,'url(#'+id+'halo)')+'<g class="sky-orb">'+dot(320,28,14,'#ffe19b')+times(8,i=>at(320,28,swish('M0-18v-3','#fff1bd',2),1,i*45))+'</g>'+at(57,34,cloud,.82)+at(235,23,cloud,.46)+at(318,41,cloud,.61)+swish('M149 25q4 0 6 4q2-5 7-5m5-6q4-1 5 2q1-3 5-4','#92866b',1.45)+'</g>'
 s+='<g class="midnight">'+'<g class="sky-orb">'+path('M319 13Q311 34 334 32A15 15 0 1 1 319 13','#ffedbb')+star(329,20,.6)+'</g>'+times(22,j=>'<g class="spark" style="--lag:-'+(r()*4)+'s">'+dot(r()*394,5+r()*44,r()*1.1+.45,'#fff1cc')+'</g>')+star(73,33,.7)+star(218,13,.67)+'</g>'
 s+=path('M0 49Q52 39 131 62T258 58Q327 32 400 53V116H0Z','var(--haze)')+path('M0 76Q83 48 161 63T303 68Q363 49 400 71V280H0Z','var(--soil)')
 s+=path('M0 94Q90 77 185 103T400 90V278H0Z','var(--pasture)')+path('M0 149Q65 138 166 165Q243 188 400 147V278H0Z','var(--floor)')
 s+=path('M0 212Q84 182 182 218Q300 193 400 200V278H0Z','var(--edge)')
 s+=path('M208 68C251 75 168 89 201 104C238 125 237 138 220 164Q204 192 249 266H115Q190 193 181 172C164 130 215 126 187 107C151 84 241 75 203 68Z','var(--light)')
 s+=path('M210 68C246 80 158 90 198 111C238 133 177 154 197 186C215 219 165 240 161 266H129Q186 203 186 173C173 136 221 127 189 110C153 85 236 79 210 68','var(--track)')
 s+=times(74,j=>{let x=r()*400,y=70+r()*16;if(x>165&&x<240)return '';return el(x,y,1.25+r()*1.6,.95,j%2?'#fff4c3ab':'#f8b3a18a')})
 s+=farGarden(id)+ground(id,data.seed)
 if(density>175){
  const rr=seq(data.seed+702),hues=['#ffdca4','#ffa49a','#f3c5ee','#fffbcb','#bfdaf1']
  s+=times(Math.min(210,Math.round((density-175)*.55)),j=>{const x=rr()*144,y=65+rr()*16;return el(j%2?x:400-x,y,1+rr()*1.3,.75+rr()*.7,hues[j%5])})
 }
 if(density>=100)s+=at(159,106,path('M0 0C-12-15-17-2-6 1C-9 7-1 8 0 0M0 0C7-14 18-6 6 1Q9 7 0 0','#ffbc73','#b07843',1)+swish('M0 4V-4M0-3L3-6','#a16643',1.5),.77,-19)
 const speck=seq(9721)
 s+=times(45,j=>{const x=86+speck()*232,y=72+speck()*9;return x>177&&x<241?'':el(x,y,1.16,.83,j%2?'#fff3c8':'#f3aa8c')})
 const brush=seq(74+data.seed*89)
 s+=times(16,j=>{const x=182+brush()*31,y=178+brush()*80;return at(x,y,el(0,0,brush()*3+1,1.18,j%3?'#fff0c977':'#bd816434'),1,brush()*72-36)})
 s+='</g>'
 const zones=[]

 for(let layer=0;layer<4;layer++){
  for(let side=0;side<2;side++){
   const k=[2,4,6,0][layer]+side,n=visible[k],dir=side?-1:1
   let g='',base=[107,156,201,265][layer]
   const max=[172,152,144,side?131:141][layer],sz=[.45,.59,.65,.54][layer]
   for(let j=0;j<21;j++){
    const x=6+r()*max,y=base+3+r()*6-12*Math.cos(x/55)
    const scale=.6+r()*.64
    g+=at(side?400-x:x,y,swish('M0 0Q0-8-4-12M0 0Q2-9 7-11','var(--fern)',1.6),scale)
   }
   const leaves=times(14+layer*4,j=>{
    const x=brush()*max,y=base-14-10*Math.cos(x/53+side*.7)+brush()*26,z=.32+brush()*.5+layer*.09
    const sprout=swish('M0 0Q2-12-3-21','var(--petiole)',1.35)+leafDetail(0,-4,52,1.14,j%3)+leafDetail(0,-9,-62,.95,0)+leafDetail(-2,-16,14,.83,j)
    return at(side?400-x:x,y,sprout,z,brush()*90-45)
   })
   g+=wrap(leaves,n>1?.88:.49)

   if(!n){s+=g;continue}
   const rowCount=n>25?4:n>10?2:1
   let index=0
   for(let row=0;row<rowCount;row++){
    const m=Math.ceil((n-index)/(rowCount-row))
    let line=''
    for(let j=0;j<m;j++){
     // Stagger nearby rows without changing the click targets or the seed at dusk.
     const shift=rowCount>1?(row%2?.17:-.17):0
     const t=(j+.5+shift+(r()-.5)*.59)/m
     const x=8+t*(max-6)
     const y=base-10*Math.cos(x/51+side*.8)-5*Math.sin(x/18+row+layer*.8)
       +[13,21,17,15][layer]*(row-rowCount*.42)+r()*10-2
     const z=sz*(.86+r()*.32)*(n<6?1.42:1)*(k===4?1.11:1)*(layer===3&&n>25?.80+row*.112:1)
     const h=[12,21,25,33][layer]+r()*12+4*Math.sin(j*7+side+row*1.6)
     const lean=(r()-.5)*(layer===3?10:14)
     const X=side?400-x:x
     line+=at(X,y,'<g class="pluck" data-x="'+(X+lean).toFixed(1)+'" data-y="'+(y-h-5*z).toFixed(1)+'">'+shoot(k,h,lean,z,id,pick(k,index++))+'</g>')
    }
    g+=line

   }
   s+='<g class="stalk" data-stalk="'+k+'">'+g+'</g>'
   zones.push(k)
  }
 }
 s+=verge(data.seed)
 s+=times(34,j=>{const x=brush()*145;return at(j%2?x:400-x,263+brush()*8,leafDetail(0,0,brush()*108-54,brush()*.75+.66,j),1)})
 s+=times(55,j=>{const x=brush()*160,y=116+brush()*144;return dot(j%2?x:400-x,y,.48+brush()*.97,'#fff5beaa')})
 s+=el(197,173,40,5,'#96674433')+'<g class="snug">'+at(182,171,backCat(true),.81,4)+group('translate(214 171) scale(-1 1)',at(0,0,backCat(false),.75,5))+'</g>'+at(199,111,heart,.82,-9)
 s+=at(236,201,letterbox(),.97)+leafDetail(232,230,-68,.72,2)+leafDetail(244,231,66,.7,1)
 s+='<g class="shade">'+path('M0 70Q180 77 400 69V265H0Z','#4b417e')+'</g>'
 s+='<g class="midnight" pointer-events="none">'+times(density>=500?30:15,j=>{let x=r()*400,y=80+r()*170;return '<g class="spark" style="--lag:-'+r()*4+'s">'+dot(x,y,3.8,'#fee19c43')+dot(x,y,1.4,'#fffac9')+'</g>'})+'</g>'
 let keys=active?zones.map(k=>{const [x,y]=beds[k];return '<button class="zone garden-control" data-kind="'+k+'" style="left:'+x/4+'%;top:'+y/2.6+'%" aria-label="'+tone[k]+'，'+count[k]+'朵" aria-pressed="false"></button>'}).join(''):''
 if(active)keys+='<button class="post-hit garden-control" data-page="mail" aria-label="打开花园信箱"></button>'
 return '<div class="art'+(active?' meadow':'')+'">'+draw('0 0 400 260',s)+keys+'</div>'
}

function countByKind(d){return tone.map((_,k)=>d.records.filter(v=>v.k===k).length)}
function sprout(m){
  const x=6+m*2.8,h=11-Math.sin(x/93*Math.PI)*3
  const line='M6 11Q47 5 90 11'
  return '<div class="w-sprout">'+draw('0 0 96 18',swish(line,'var(--rim)',2.2)+(m?'<path d="'+line+'" pathLength="30" stroke-dasharray="'+m+' 30" fill="none" stroke="var(--stem)" stroke-width="2.6"/>':'')+blade(x,h,-54,.47,0)+blade(x,h,39,.49,1)+at(x,h-4,path('M0 3Q-6 0 0-5Q6 0 0 3','var(--berry)'),.72))+'</div>'
 }

export {countByKind,artIcon,words,tone,postBox,sprout,field}
export const vineArt=(d,joint,sprouts,attached)=>draw('0 0 380 180',vines(d,joint,sprouts,attached),'w-vine')

export function listenGarden(host,onPick,mail){
 const lowMotion=matchMedia('(prefers-reduced-motion: reduce)')
 const locations=new WeakMap(),reacted=new WeakMap()
 function flowers(art){
  if(!locations.has(art))locations.set(art,[...art.querySelectorAll('.pluck')].map(stem=>({stem,x:+stem.dataset.x,y:+stem.dataset.y,k:+stem.closest('[data-stalk]').dataset.stalk,index:+stem.querySelector('[data-pos]').dataset.pos})))
  return locations.get(art)
 }
 function sway(stem,tap,dir=1){
  if(!stem||lowMotion.matches)return
  const now=performance.now()
  if(!tap&&now<(reacted.get(stem)||0))return
  reacted.set(stem,now+(tap?740:420))
  stem.getAnimations().forEach(anim=>anim.cancel())
  const tilt=tap?[0,-14,11,-5,0]:[0,dir*15,-dir*6,dir*2,0]
  const scale=tap?[1,1.21,1.11,1.045,1]:[1,1.04,1.01,1,1]
  stem.animate(tilt.map((angle,j)=>({transform:'rotate('+angle+'deg) scale('+scale[j]+')',easing:'ease-in-out'})),{duration:tap?780:630})
 }
 function toLocal(art,e){
  const b=art.getBoundingClientRect()
  return {x:(e.clientX-b.left)*400/b.width,y:(e.clientY-b.top)*260/b.height}
 }
 function nearest(art,e){
  const p=toLocal(art,e)
  let best=null,d=e.pointerType==='touch'?21:16
  for(const a of flowers(art)){
   const distance=Math.hypot(a.x-p.x,a.y-p.y)
   if(distance<d){best=a;d=distance}
  }
  return best
 }
 let trail=null,skipUntil=0
 host.addEventListener('pointerdown',e=>{
  const art=e.target.closest('.meadow')
  if(!art||!e.isPrimary)return
  skipUntil=0
  trail={art,start:toLocal(art,e),prev:toLocal(art,e),drag:false,id:e.pointerId}
 })
 host.addEventListener('pointermove',e=>{
  if(!e.isPrimary)return
  const art=trail?.art||e.target.closest('.meadow')
  if(!art)return
  const p=toLocal(art,e),pressed=trail?.id===e.pointerId
  if(pressed&&!trail.drag){
   if(Math.hypot(p.x-trail.start.x,p.y-trail.start.y)<7)return
   trail.drag=true
  }
  const prev=trail?.art===art?trail.prev:p,dx=p.x-prev.x,dy=p.y-prev.y
  if(!pressed)trail={art,id:null}
  trail.prev=p
  for(const a of flowers(art)){
   const t=Math.min(1,Math.max(0,((a.x-prev.x)*dx+(a.y-prev.y)*dy)/(dx*dx+dy*dy||1)))
   if(Math.hypot(a.x-prev.x-t*dx,a.y-prev.y-t*dy)<(pressed?14:10))sway(a.stem,false,dx<0?-1:1)
  }
 })
 function finish(e){
  if(trail?.drag)skipUntil=performance.now()+470
  trail=null
 }
 host.addEventListener('pointerup',finish)
 host.addEventListener('pointercancel',finish)
 host.addEventListener('pointerleave',finish)
 host.addEventListener('pointerout',e=>{
  if(!trail?.id&&e.target.closest('.meadow')&&!e.relatedTarget?.closest?.('.meadow'))trail=null
 })

 host.addEventListener('click',e=>{
   const button=e.target.closest('button')
   if(button?.hasAttribute('data-page'))return mail()
   const art=e.target.closest('.meadow')
   if(!art || (e.detail && performance.now()<skipUntil))return
   if(!e.detail && button)return onPick(+button.dataset.kind)
   const hit=nearest(art,e)
   if(hit){sway(hit.stem,true);onPick(hit.k,hit.index)}
 })
}
