import {bloom,ring,core,path,silk,spoon,spear} from './petals.js'
export const BATCH=7
export const SHAPE='层瓣'
const blush=['#feb8c4','#ffd5cf','#ffe3d8'],red=['#db646c','#ef7e76','#e87c84']
const tiers=[
  bloom(ring(7,silk,['#dd7090','#ec819e'])+ring(6,silk,blush,.82,29)+ring(5,silk,['#f498a5','#ffadb6'],.52,15)+core(2,'#ffdf88')),
  path('M-13-10Q-14-15-9-13Q-9-19-3-16Q0-20 4-15Q10-18 10-12Q15-14 14-9Q11 1 0 2Q-11 1-13-10Z','#f19caa')+
    path('M-10-9Q-10-14-4-11Q0-16 3-12Q11-14 10-8Q9-3 0-2Q-7-2-10-9Z','#ffdbce')+
    path('M-12-8Q-7-11-4-7Q0-10 4-6Q8-11 12-8Q10 3 0 3Q-11 2-12-8Z','#ffbac2'),
  bloom(ring(6,silk,red,1,14)+ring(5,silk,['#ef8580','#f69689'],.69)+ring(8,spear,['#ffce66'],.33)+core(2,'#ffde75'),.86,21),
  path('M-2 4L-8-4H8L2 4Z','var(--petiole,#829756)')+
    path('M-5-3L-14-12L-10-12L-11-16L-7-15L-6-19L-3-16L0-20L3-17L6-19L7-15L11-16L10-13L14-12L6-3Z','#f48690')+
    path('M-4-2L-10-11L-6-9L-5-14L-1-10L3-15L4-10L9-11L4-2Z','#ffc1b8'),
  bloom(ring(12,spear,['#9c72ac','#b08bbd'])+ring(10,spear,['#cc9fc7','#e6b7d3'],.79,17)+ring(7,spear,['#ffced3'],.5)+core(2,'#ffb968')),
  bloom(ring(11,spoon,['#fb884e','#ffa675'])+ring(9,spoon,['#ffcd78','#ffb469'],.73,16)+core(4,'#aa603d')+ring(6,spoon,['#ffe075'],.27)),
  bloom(ring(5,'M0 0C-9-3-7-12-2-13Q6-14 3-8Q1-6 0 0Z',['#fffdf4','#ffefce'])+ring(5,spoon,['#ffd06a'],.46,12)+core(2,'#ffad47'),.88,17),
  path('M-14 1Q-7-5 13 0Q4 6-14 1Z','#8cab77')+
    path('M0 0Q-11-6-10-14Q-4-11-3-9Q-2-16 0-19Q4-15 4-9L11-14Q9-3 0 0Z','#e99dbf')+
    path('M0 1Q-12 0-15-9Q-8-9-4-5L-1-12Q3-10 4-5Q9-9 15-9Q11 0 0 1Z','#ffd0d9'),
]
export const FLOWERS=[
  {name:'牡丹',verse:'盛大的喜欢给你',head:tiers[0]},
  {name:'芍药',verse:'把舍不得留到明天',head:tiers[1]},
  {name:'山茶',verse:'天冷也要抱紧你',head:tiers[2]},
  {name:'康乃馨',verse:'谢谢你惦记着我',head:tiers[3]},
  {name:'大丽花',verse:'每一面我都喜欢',head:tiers[4]},
  {name:'百日草',verse:'好多天还像第一天',head:tiers[5]},
  {name:'鸡蛋花',verse:'夏天有你和海风',head:tiers[6]},
  {name:'睡莲',verse:'水波轻轻，心也静',head:tiers[7]},
]
