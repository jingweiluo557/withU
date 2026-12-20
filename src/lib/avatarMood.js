// Store stable keys, never markup or timers. Unknown future keys stay hidden.
export const avatarMoods=[
  {id:'sleepy',label:'昏昏沉沉中',note:'书翻了两页，梦做了三场。',paper:'#eee9fa',ink:'#76629c'},
  {id:'hero',label:'超级自律中',note:'今天的我，连闹钟都追不上。',paper:'#ffebd2',ink:'#a95a28'},
  {id:'fish',label:'偷偷摸鱼中',note:'嘘，刚游到下一页。',paper:'#ddf2f1',ink:'#36777c'},
  {id:'miss',label:'想你中',note:'有点想你。好吧，是很想你。',paper:'#fbe4e7',ink:'#af5064'},
  {id:'empty',label:'电量告急',note:'还剩一格电，抱一下能充满吗？',paper:'#eaf0d9',ink:'#607343'},
  // Keep the old star key so existing selections become crowns on upgrade.
  {id:'star',label:'偷偷得意中',note:'我已经夸过自己了，轮到你啦。',paper:'#fcf0cf',ink:'#97632d'},
  {id:'teary',label:'委屈巴巴中',note:'事情不大，但需要一个很大的抱抱。',paper:'#e3ecfb',ink:'#496687'},
  {id:'loading',label:'大脑宕机中',note:'人在，脑子暂时不在。\n……你刚刚说啥来着？',paper:'#f1e6f3',ink:'#815c89'},
  {id:'hungry',label:'等待投喂中',note:'本来还可以坚持一下的，直到我想起了吃饭。',paper:'#ffe6d9',ink:'#9d5039'},
  {id:'rest',label:'彻底躺平中',note:'本来想翻个身。\n算了，怪累的。',paper:'#e0efea',ink:'#426e66'},
  {id:'sprout',label:'努力复活中',note:'我起来了！\n……先坐一会儿。',paper:'#eff3cd',ink:'#607132'},
  {id:'snack',label:'偷吃零食中',note:'我没偷吃。\n……嘴边？哪边？',paper:'#f9e4df',ink:'#9d4f45'},
]
export const avatarMood=id=>avatarMoods.find(m=>m.id===id)
