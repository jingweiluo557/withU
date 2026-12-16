// Day 30 is the latest question in this local demo. Future releases can append
// questions with unlocked: false without changing the page components.
const questions = [
  '还记得第一次见到对方时，心里冒出的第一个念头吗？',
  '用三个词形容另一半，你会选哪三个呢？',
  '你最喜欢我们一起度过的哪个普通日子？',
  '如果可以和对方交换一天生活，你最想体验什么？',
  '有什么小习惯，是认识对方之后才慢慢养成的？',
  '你心目中最舒服的约会，是什么样子的？',
  '另一半做过的哪件小事，让你偷偷开心了很久？',
  '如果一起养一只小动物，你想给它取什么名字？',
  '有哪一道菜，是你想学会做给对方吃的？',
  '说一件只有我们两个人才懂的有趣小事吧～',
  '如果把我们的故事拍成电影，你想给它取什么名字？',
  '你觉得另一半最像哪个季节？为什么呢？',
  '最近一次觉得“有你真好”，是在什么时候？',
  '如果有一个不用赶时间的周末，你想和对方怎么度过？',
  '你最想和另一半一起去哪个城市走走？',
  '在你需要安慰时，希望对方怎么陪在你身边？',
  '如果给未来一年的我们写一句话，你会写什么？',
  '另一半的哪一个表情，会让你忍不住笑出来？',
  '想送给对方一份不用花钱的礼物，你会送什么？',
  '我们的哪一次聊天，让你觉得彼此又靠近了一点？',
  '我们有什么样的共同点？',
  '目前有想要在一起实现的事情吗？',
  '如果另一半惹你生气了，你想要对方怎么哄你呢？',
  '有什么心里话想告诉另一半呢？',
  '如果选一种最奇葩的食物给对方吃，你会选什么？',
  '如果给另一半设置专属的手机铃声，你会选什么声音？',
  '今天什么时候想到另一半了呢？',
  '分享一首最近歌单中的单曲循环～',
  '想象一下，如果你们还没见过面，你希望第一次相遇发生在哪里？',
  '考验细心的时刻到啦！另一半脸上的痣在哪里呢～',
]

const sharedAnswers = {
  21: ['都喜欢热乎乎的面包，也喜欢慢慢散步。', '对好吃的东西很认真，对喜欢的人也是。'],
  22: ['攒一个小假期，牵着你的手去海边看日落。', '一起布置一个有阳光、有猫的小家。'],
  23: ['先给我一个抱抱，再慢慢把话说清楚就好。', '一杯热可可，再加一句“我在听”。'],
  24: ['平凡的日子里有你，就已经很值得期待了。', '有时候不太会表达，但每天都比昨天更喜欢你。'],
  25: ['香菜味的冰淇淋！不过我会先替你尝一口。', '折耳根奶茶，勇气一人一半。'],
  26: ['你笑出声的那一小段录音。', '你轻轻说“我到啦”的声音。'],
  27: ['早餐看到最后一片吐司时，想给你留着。', '下班路上看到一只打哈欠的小橘猫，突然很想你。'],
  28: ['最近一直在听《小情歌》，走路也会不自觉哼起来。', '《晴天》。想和你分享耳机的另一边。'],
  29: ['一家有猫的小书店，你刚好坐在靠窗的位置。', '下着小雨的咖啡馆，我们刚好分享最后一个空位。'],
}

function questionDate(id) {
  const date = new Date(2026, 10, 15 + id)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** @type {Array<{id:number,question:string,date:string,unlocked:boolean,answers:{me:{text:string,updatedAt:string}|null,partner:{text:string,updatedAt:string}|null}}>} */
export const initialQaQuestions = questions.map((question, index) => {
  const id = index + 1
  const date = questionDate(id)
  const answers = sharedAnswers[id]
  return {
    id,
    question,
    date,
    unlocked: true,
    answers: {
      me: id === 30
        ? { text: '脖子上～', updatedAt: '2026-12-15T15:35:49+08:00' }
        : answers ? { text: answers[0], updatedAt: `${date}T20:15:00+08:00` } : null,
      partner: answers ? { text: answers[1], updatedAt: `${date}T21:08:00+08:00` } : null,
    },
  }
})
