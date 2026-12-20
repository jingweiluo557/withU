import {bloom,ring,core,path,slim,spoon,spear} from './petals.js'
export const BATCH=6
export const SHAPE='放射'
const cream=['#fffdf5','#ffefcd','#fffefa'], pink=['#f799ad','#fdb6bb','#ef899d']
const star='M0 0Q-5-6-4-12L-1-11L0-14L2-11L4-12Q4-5 0 0Z'
const rays=[
  bloom(ring(15,slim,['#f58856','#f99b70'])+ring(12,slim,['#ffc481','#ffd48a'],.74,12)+core(3.9,'#9c5839')),
  bloom(ring(8,'M0 1Q-5-3-5-10L-3-12L-1-11L1-13L3-11L5-12Q6-4 0 1Z',pink)+core(3,'#ffcb57'),.84,12),
  bloom(ring(9,star,['#8399dd','#9caff2','#8997d7'],.92,9,'#5c60ae')+ring(7,spear,['#6767ba'],.6)+core(2.7,'#474273')),
  bloom(ring(14,slim,cream,.86,18)+core(4,'#fac255'),.89,5),
  path('M0 3Q0-7 7-9M0-1Q-1-5-9-3','none','var(--petiole,#728d62)',1.3)+
    '<g transform="translate(6 -11) scale(.62)">'+ring(10,spoon,cream)+core(4,'#ffc848')+'</g>'+
    '<g transform="translate(-7 -5) scale(.47)">'+ring(9,slim,cream)+core(4,'#eaae4f')+'</g>',
  path('M-4-9Q-11-6-14 0Q-10 1-5-5Q-9 4-5 4L-1-5Q-1 4 2 4L3-6Q7 4 10 1L6-6Q11 0 14-2Q8-12-4-9Z','#db84a6')+
    path('M-7-8Q-5-18 1-17Q6-16 7-8Q0-4-7-8Z','#ce7138')+path('M-3-12L-4-15M0-13V-17M4-12L5-14','none','#ffce67',1.6),
  bloom(ring(9,spoon,['#edeaff','#cebce9','#faf5fe'])+core(4,'#7c70ad')+core(2.6,'#484878'),.74,-12),
  bloom(ring(13,star,['#fac343','#ffe26e'],.91)+ring(12,slim,['#ffde53','#ffc24f'],.76,14)+ring(8,spear,['#ffeb82'],.46)+core(2,'#ee9d34')),
]
export const FLOWERS=[
  {name:'非洲菊',verse:'笑起来就像晴天',head:rays[0]},
  {name:'波斯菊',verse:'和你吹一阵晚风',head:rays[1]},
  {name:'矢车菊',verse:'一眼认出你的蓝',head:rays[2]},
  {name:'雏菊',verse:'藏不住的小欢喜',head:rays[3]},
  {name:'玛格丽特',verse:'数到最后还是你',head:rays[4]},
  {name:'松果菊',verse:'累了就靠一靠',head:rays[5]},
  {name:'蓝目菊',verse:'眼里有一片海',head:rays[6]},
  {name:'蒲公英',verse:'想去的地方一起去',head:rays[7]},
]
