// Store stable keys, never markup or timers. Unknown future keys stay hidden.
export const avatarMoods=[
  {id:'sleepy',label:'昏昏沉沉中',note:'书翻了两页，梦做了三场。',paper:'#eee9fa',ink:'#76629c'},
  {id:'hero',label:'超级自律中',note:'今天的我，连闹钟都追不上。',paper:'#ffebd2',ink:'#a95a28'},
  {id:'fish',label:'偷偷摸鱼中',note:'嘘，刚游到下一页。',paper:'#ddf2f1',ink:'#36777c'},
  {id:'miss',label:'想你中',note:'有点想你。好吧，是很想你。',paper:'#fbe4e7',ink:'#af5064'},
  {id:'empty',label:'电量告急',note:'还剩一格电，抱一下能充满吗？',paper:'#eaf0d9',ink:'#607343'},
  {id:'star',label:'闪闪发光',note:'今天也有好好喜欢自己。',paper:'#fcf0cf',ink:'#97632d'},
]
export const avatarMood=id=>avatarMoods.find(m=>m.id===id)
