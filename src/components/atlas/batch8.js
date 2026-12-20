// Hand-drawn flower heads, aligned to the existing garden stems.
// 与 gardenArt.js 的 bud()/artIcon()/shoot() 同坐标系：茎接点 (0,4)，花头上探到 y≈-18..-20，
// x∈[-15,15]、y∈[-20,5]；细棕描线 + 柔和填充，底部都有收口或花萼连到 y≈4。
// 八种独立构造：鸟喙佛焰苞 / 单片漏斗 / 兜囊三瓣 / 心形平展 / 带鳞长筒加筒口短裂 /
// 不等大双苞片 / 鱼形唇花 / 平展十瓣加两轮冠丝与竖立三裂柱蕊。瓣片逐枚手绘，不用变换复制。
// 日夜专项：大面积白改暖白，白色只留 r≥1.2 高光；脉纹改不透明描线；花萼随 --petiole 变量。
export const BATCH = 8
export const SHAPE = '异形'

const CALYX_CUP =
  '<path d="M-3 0.4Q-6 3 0 4Q6 3 3 0.4Q0 2 -3 0.4Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.75"/>' +
  '<path d="M-2.4 0.8L-4.4 3M0 1.6V4M2.4 0.8L4.4 3" fill="none" stroke="#9a7358" stroke-width="0.64"/>'

const CALYX_SHEATH =
  '<path d="M-2.2 3Q-3 -3 -1.8 -8Q0 -9 1.8 -8Q3 -3 2.2 3Q0 4.4 -2.2 3Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.75"/>' +
  '<path d="M0 -8V2.6M-2 0.4L-3.4 2.8M2 0.4L3.4 2.8" fill="none" stroke="#9a7358" stroke-width="0.64"/>'

const CALYX_STAR =
  '<path d="M-3 -2Q-6 1 -3.4 2.6Q0 4 3.4 2.6Q6 1 3 -2Q0 -0.4 -3 -2Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.75"/>' +
  '<path d="M-3 -2L-5.4 0.6M0 -0.4V4M3 -2L5.4 0.6" fill="none" stroke="#9a7358" stroke-width="0.64"/>'

export const FLOWERS = [
  {
    name: '鹤望兰',
    verse: '想和你远走高飞',
    // 横向鸟喙状佛焰苞 + 三枚上冲橙色尖萼 + 一枚向右的蓝色箭形花瓣
    head:
      CALYX_SHEATH +
      '<path d="M-12 -8Q-8 -12 -1 -11Q7 -10 14 -15Q12 -8 3 -6Q-5 -5 -12 -8Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.81"/>' +
      '<path d="M-10 -8.4Q-3 -9.6 5 -8.4Q10 -9.6 12.4 -13" fill="none" stroke="#9177aa" stroke-width="0.64"/>' +
      '<path d="M-7 -11Q-8 -15 -5 -19Q-3 -16 -3 -11Z" fill="#ffbc72" stroke="#cf8e59" stroke-width="0.7"/>' +
      '<path d="M-3 -11Q-3 -16 0 -20Q3 -16 3 -11Z" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.75"/>' +
      '<path d="M3 -11Q5 -16 8 -18Q9 -14 7 -10Z" fill="#ffbc72" stroke="#cf8e59" stroke-width="0.7"/>' +
      '<path d="M-5 -17L-4 -13M0 -18V-13M6 -16L6.4 -12" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M-6 -9Q1 -10 7 -9L4 -12L12 -8L4 -4L7 -7Q0 -6 -6 -7Z" fill="#8dbee1" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M-4 -8.4L9 -8.2" fill="none" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<circle cx="-9.6" cy="-8.6" r="1.3" fill="#fff9e9" stroke="#9177aa" stroke-width="0.64"/>' +
      '<circle cx="0" cy="-18.4" r="1.2" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>',
  },
  {
    name: '马蹄莲',
    verse: '一封没写完的情书',
    // 单片漏斗状暖白佛焰苞（翻卷口沿）+ 中央直立黄色肉穗
    head:
      '<path d="M-2 3Q-6 -4 -10 -14Q-12 -19 -7 -19Q0 -16 7 -19Q12 -19 10 -14Q6 -4 2 3Z" fill="#ffe2ac" stroke="#9a7358" stroke-width="0.81"/>' +
      '<path d="M-10 -14Q-6 -17 -3 -17Q0 -15 3 -17Q7 -17 10 -14" fill="none" stroke="#cf8e59" stroke-width="0.7"/>' +
      '<path d="M-2 2Q-5 -6 -8 -14M2 2Q5 -6 8 -14M0 2V-6" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M-4 -3Q0 -7 4 -3Q0 -1 -4 -3Z" fill="#ffe29d" stroke="#9a7358" stroke-width="0.7"/>' +
      '<path d="M-1.8 -6Q-2.8 -12 -1.4 -16Q0 -18 1.4 -16Q2.8 -12 1.8 -6Z" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.75"/>' +
      '<path d="M-1.2 -9H1.2M-1.2 -12H1.2M-1 -14.6H1" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="0" cy="-16.6" r="1.2" fill="#fff9e9" stroke="#cf8e59" stroke-width="0.64"/>' +
      CALYX_CUP,
  },
  {
    name: '兜兰',
    verse: '替你收好小愿望',
    // 中央兜状唇囊 + 左右平展翼瓣 + 上方背萼，囊口一圈暖黄边
    head:
      '<path d="M0 -12Q-5 -15 -5 -19Q0 -20 5 -19Q5 -15 0 -12Z" fill="#ffe2ac" stroke="#cf8e59" stroke-width="0.75"/>' +
      '<path d="M0 -18.6V-12.6M-3 -17.6L-1.6 -14M3 -17.6L1.6 -14" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="-2" cy="-16.4" r="1.2" fill="#f4be7e" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="2" cy="-16.4" r="1.2" fill="#f4be7e" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M-1 -11Q-7 -14 -13 -11Q-12 -7 -6 -8Q-2 -9 -1 -11Z" fill="#f4be7e" stroke="#cf8e59" stroke-width="0.75"/>' +
      '<path d="M1 -11Q7 -14 13 -11Q12 -7 6 -8Q2 -9 1 -11Z" fill="#f4be7e" stroke="#cf8e59" stroke-width="0.75"/>' +
      '<path d="M-2 -10.6L-11 -10.4M2 -10.6L11 -10.4" fill="none" stroke="#9a7358" stroke-width="0.64"/>' +
      '<circle cx="-8" cy="-10" r="1.2" fill="#ffbc72" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="-5" cy="-9.2" r="1.2" fill="#ffbc72" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="8" cy="-10" r="1.2" fill="#ffbc72" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="5" cy="-9.2" r="1.2" fill="#ffbc72" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M-2 -10Q0 -13 2 -10Q0 -8 -2 -10Z" fill="#ffbf49" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M-4 -9Q-6 -4 -3 -1Q0 1 3 -1Q6 -4 4 -9Q0 -7 -4 -9Z" fill="#ffbc72" stroke="#cf8e59" stroke-width="0.81"/>' +
      '<path d="M-3 -6Q-3.6 -3 -1 -2M3 -6Q3.6 -3 1 -2" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<ellipse cx="0" cy="-9" rx="4" ry="1.7" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.75"/>' +
      '<circle cx="-1.8" cy="-3.6" r="1.2" fill="#ffc2b0" stroke="#be737b" stroke-width="0.64"/>' +
      '<circle cx="1.8" cy="-3.4" r="1.2" fill="#ffc2b0" stroke="#be737b" stroke-width="0.64"/>' +
      '<path d="M-1.4 1V-1M1.4 1V-1" fill="none" stroke="#9a7358" stroke-width="0.64"/>' +
      CALYX_STAR,
  },
  {
    name: '红掌',
    verse: '掌心的温暖给你',
    // 心形平展佛焰苞（顶端凹缺）+ 一根斜立带横纹的肉穗
    head:
      '<path d="M0 1Q-5 -3 -12 -9Q-14 -14 -9 -17Q-5 -19 -2 -15L0 -12L2 -15Q5 -19 9 -17Q14 -14 12 -9Q5 -3 0 1Z" fill="#f598a3" stroke="#be737b" stroke-width="0.81"/>' +
      '<path d="M0 -1Q-6 -7 -9 -13M0 -1Q6 -7 9 -13M0 -1V-11" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M-11 -10Q-8 -14 -5 -15M11 -10Q8 -14 5 -15" fill="none" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<path d="M0 -3Q-5 -8 -7 -12Q-3 -14 -1 -10Q0 -8 1 -10Q3 -14 7 -12Q5 -8 0 -3Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.7"/>' +
      '<path d="M-2 -7Q0 -12 2 -17Q3 -19 4.6 -17.6Q3.4 -12 1 -6Z" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.75"/>' +
      '<path d="M0 -11L2.4 -10.4M0.8 -13.6L3.2 -13M1.6 -16L3.8 -15.4" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="3.2" cy="-18.2" r="1.2" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M0 3Q-1 -3 0 -7" fill="none" stroke="#9a7358" stroke-width="0.7"/>' +
      CALYX_CUP,
  },
  {
    name: '昙花',
    verse: '一瞬也值得等候',
    // 带鳞片长筒是主剪影（y=4 到 y=-13）；两轮瓣压成筒口一圈七枚内抱短裂 + 五枚喉齿，
    // 不外张、不铺满 360 度；筒身另有三道环纹与八枚鳞片，与其他批光筒和五齿外张口分开
    head:
      '<path d="M-1.8 -13Q-2 -16.6 -0.6 -18.6Q1 -16.6 0.4 -13Z" fill="#e7cdea" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M0.4 -13.2Q1.4 -16.8 3.4 -18Q4.6 -15 1.8 -12.8Z" fill="#ffe2ac" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M1.6 -12.8Q4.4 -15.2 6.2 -16.4Q6.6 -13.4 2.6 -11.9Z" fill="#e7cdea" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M2.4 -12Q5.8 -12.6 7.6 -12.4Q5.8 -10.4 2.6 -10.9Z" fill="#ffe2ac" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M-0.4 -13.2Q-1.4 -16.8 -3.4 -18Q-4.6 -15 -1.8 -12.8Z" fill="#ffe2ac" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M-1.6 -12.8Q-4.4 -15.2 -6.2 -16.4Q-6.6 -13.4 -2.6 -11.9Z" fill="#e7cdea" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M-2.4 -12Q-5.8 -12.6 -7.6 -12.4Q-5.8 -10.4 -2.6 -10.9Z" fill="#ffe2ac" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M-2.6 3Q-3 -4 -2.8 -13Q0 -14.4 2.8 -13Q3 -4 2.6 3Q0 4.4 -2.6 3Z" fill="#ffe2ac" stroke="#9a7358" stroke-width="0.81"/>' +
      '<path d="M-1.2 3Q-1.4 -4 -1.4 -13M1.2 3Q1.4 -4 1.4 -13" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M-2.7 -9Q0 -10.4 2.7 -9M-2.7 -5Q0 -6.4 2.7 -5M-2.6 -1Q0 -2.4 2.6 -1" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M-2.8 -11L-5.2 -12.6L-2.8 -12.8ZM2.8 -11L5.2 -12.6L2.8 -12.8ZM-2.8 -7L-5.4 -8.6L-2.8 -8.8ZM2.8 -7L5.4 -8.6L2.8 -8.8Z" fill="#e7cdea" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M-2.7 -3L-5.2 -4.6L-2.7 -4.8ZM2.7 -3L5.2 -4.6L2.7 -4.8ZM-2.6 1L-4.8 -0.4L-2.6 -0.6ZM2.6 1L4.8 -0.4L2.6 -0.6Z" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<ellipse cx="0" cy="-13" rx="3" ry="1.5" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.7"/>' +
      '<path d="M-2 -13.2L-1.6 -15.2L-0.8 -13.2ZM-0.6 -13.4L0 -15.6L0.6 -13.4ZM0.8 -13.2L1.6 -15.2L2 -13.2Z" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M-0.6 -13.4Q-1.2 -16 -1 -18M0.2 -13.4Q1 -16.6 1.6 -18.6M1 -13Q3 -15 4.4 -16.4" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="-1" cy="-18" r="1.2" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="1.6" cy="-18.6" r="1.2" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="4.4" cy="-16.4" r="1.2" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="0" cy="-6" r="1.3" fill="#fff9e9" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="-1.6" cy="-1.6" r="1.2" fill="#fff9e9" stroke="#cf8e59" stroke-width="0.64"/>' +
      CALYX_STAR,
  },
  {
    name: '珙桐',
    verse: '飞远了也记得回家',
    // 两枚不等大的暖白苞片（左上大、右下小）+ 中央深色头状花与花药
    head:
      '<path d="M0 4Q-1.4 -3 1 -10" fill="none" stroke="#9a7358" stroke-width="0.81"/>' +
      '<path d="M1 -14Q-5 -20 -13 -19Q-10 -13 -3 -11Q0 -11 1 -14Z" fill="#ffe2ac" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M1 -14Q-4 -16.6 -11 -18M-1 -12.4Q-5 -14 -8 -15.6" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M3 -12Q8 -12 12 -7Q8 -6 4 -9Q2 -10 3 -12Z" fill="#e7cdea" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M4 -10Q8 -9.4 10.6 -7.4" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<ellipse cx="1" cy="-13" rx="3.2" ry="3.4" fill="#b6a8e5" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M-1.6 -15Q1 -13 -1.2 -10.6M3.4 -15Q1 -13 3.4 -11" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M1 -16.4V-18.4M4.2 -13L6.4 -13M-2.2 -13L-4.4 -13M1 -9.6L1 -7.6" fill="none" stroke="#9a7358" stroke-width="0.64"/>' +
      '<circle cx="-0.6" cy="-15" r="1.2" fill="#ffe29d" stroke="#9a7358" stroke-width="0.64"/>' +
      '<circle cx="2.6" cy="-11.4" r="1.2" fill="#fff9e9" stroke="#9a7358" stroke-width="0.64"/>' +
      '<circle cx="1" cy="-18.4" r="1.2" fill="#fff9e9" stroke="#9a7358" stroke-width="0.64"/>' +
      '<circle cx="6.4" cy="-13" r="1.2" fill="#ffe29d" stroke="#9a7358" stroke-width="0.64"/>' +
      '<circle cx="-4.4" cy="-13" r="1.2" fill="#ffe29d" stroke="#9a7358" stroke-width="0.64"/>' +
      CALYX_CUP,
  },
  {
    name: '金鱼吊兰',
    verse: '小金鱼游来送个吻',
    // 横向肿胀鱼形唇花：尾鳍、背鳍、小口与眼，腹下一枚绿色花萼
    head:
      '<path d="M-6 -10Q-11 -16 -14 -15Q-12 -10 -14 -6Q-10 -6 -6 -8Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.75"/>' +
      '<path d="M-6 -10Q-4 -16 3 -16Q10 -16 11 -11Q10 -5 3 -4Q-3 -4 -6 -10Z" fill="#ffbc72" stroke="#cf8e59" stroke-width="0.81"/>' +
      '<path d="M-2 -15Q0 -20 4 -19Q6 -18 6 -15Z" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.75"/>' +
      '<path d="M-4 -15.4Q-1 -18.4 2 -18.6" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M11 -12Q14 -12 14 -10Q12 -9 10 -10Z" fill="#f598a3" stroke="#be737b" stroke-width="0.75"/>' +
      '<path d="M2 -4Q6 -2 8 -5Q5 -7 2 -4Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.7"/>' +
      '<path d="M-2 -14Q0 -11 -2 -7M2 -15Q4 -11 2 -5M6 -15Q8 -11 6 -7" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M-4 -7Q2 -4.6 8 -7" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="7" cy="-12.6" r="1.4" fill="#fff9e9" stroke="#9a7358" stroke-width="0.7"/>' +
      '<circle cx="7.4" cy="-12.6" r="1.2" fill="#8dbee1" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M9.4 -9.6Q10.6 -10 11.4 -9.4" fill="none" stroke="#be737b" stroke-width="0.64"/>' +
      '<path d="M-3 -4Q-6 0 -3 2Q0 4 3 2Q6 0 3 -4Q0 -2 -3 -4Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M-3 1L-6 3M0 2V4M3 1L6 3M0 -2V2" fill="none" stroke="#9a7358" stroke-width="0.64"/>',
  },
  {
    name: '西番莲',
    verse: '绕了一圈又牵到你',
    // 十片平展宽瓣上叠两轮长短分明的冠丝（6 长 + 6 短，径向空档 2.6 单位），
    // 中央竖立花柱顶端三裂、三枚花药横卧，整体读作柱而非盘
    head:
      '<path d="M-2.2 -9Q-3.4 -15 0 -19.5Q3.4 -15 2.2 -9Z" fill="#ffe2ac" stroke="#9177aa" stroke-width="0.75"/>' +
      '<path d="M-1.8 -10.3Q0.8 -15.9 6.2 -17.5Q6.3 -11.9 1.8 -7.7Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.75"/>' +
      '<path d="M-0.7 -11.1Q4.7 -14.1 10 -12.2Q6.8 -7.6 0.7 -6.9Z" fill="#ffe2ac" stroke="#9177aa" stroke-width="0.75"/>' +
      '<path d="M0.7 -11.1Q6.8 -10.4 10 -5.8Q4.7 -3.9 -0.7 -6.9Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.75"/>' +
      '<path d="M1.8 -10.3Q6.3 -6.1 6.2 -0.5Q0.8 -2.1 -1.8 -7.7Z" fill="#ffe2ac" stroke="#9177aa" stroke-width="0.75"/>' +
      '<path d="M2.2 -9Q3.4 -3 0 1.5Q-3.4 -3 -2.2 -9Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.75"/>' +
      '<path d="M1.8 -7.7Q-0.8 -2.1 -6.2 -0.5Q-6.3 -6.1 -1.8 -10.3Z" fill="#ffe2ac" stroke="#9177aa" stroke-width="0.75"/>' +
      '<path d="M0.7 -6.9Q-4.7 -3.9 -10 -5.8Q-6.8 -10.4 -0.7 -11.1Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.75"/>' +
      '<path d="M-0.7 -6.9Q-6.8 -7.6 -10 -12.2Q-4.7 -14.1 0.7 -11.1Z" fill="#ffe2ac" stroke="#9177aa" stroke-width="0.75"/>' +
      '<path d="M-1.8 -7.7Q-6.3 -11.9 -6.2 -17.5Q-0.8 -15.9 1.8 -10.3Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.75"/>' +
      '<path d="M0 -10V-17M3.2 -11L6 -15M4.6 -9.6L8.6 -11.8M3.2 -7L6 -3.8M0 -6V-2.4M-3.2 -7L-6 -3.8M-4.6 -9.6L-8.6 -11.8M-3.2 -11L-6 -15" fill="none" stroke="#9177aa" stroke-width="0.7"/>' +
      '<path d="M3 -14.2L5.2 -18M6 -9H10.4M3 -3.8L5.2 0M-3 -3.8L-5.2 0M-6 -9H-10.4M-3 -14.2L-5.2 -18" fill="none" stroke="#9177aa" stroke-width="0.7"/>' +
      '<path d="M0.9 -10.6L1.7 -11.9M1.8 -9H3.4M0.9 -7.4L1.7 -6.1M-0.9 -7.4L-1.7 -6.1M-1.8 -9H-3.4M-0.9 -10.6L-1.7 -11.9" fill="none" stroke="#cf8e59" stroke-width="0.7"/>' +
      '<path d="M0 -5.8V-2.6" fill="none" stroke="#9a7358" stroke-width="0.7"/>' +
      '<ellipse cx="0" cy="-8" rx="2.6" ry="1.8" fill="#ffe2ac" stroke="#9177aa" stroke-width="0.75"/>' +
      '<path d="M-1.4 -7Q-1.8 -11 -1.2 -15Q0 -16 1.2 -15Q1.8 -11 1.4 -7Z" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.75"/>' +
      '<path d="M-1 -15Q-4 -16.6 -3.4 -18.6Q-1 -18.4 -0.4 -15.6Z" fill="#ffbc72" stroke="#cf8e59" stroke-width="0.7"/>' +
      '<path d="M1 -15Q4 -16.6 3.4 -18.6Q1 -18.4 0.4 -15.6Z" fill="#ffbc72" stroke="#cf8e59" stroke-width="0.7"/>' +
      '<path d="M-1.2 -15.4Q0 -19.6 1.2 -15.4Q0 -16.6 -1.2 -15.4Z" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.7"/>' +
      '<ellipse cx="-3.4" cy="-9.6" rx="1.6" ry="1.3" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.7"/>' +
      '<ellipse cx="3.4" cy="-9.6" rx="1.6" ry="1.3" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.7"/>' +
      '<ellipse cx="0" cy="-5.6" rx="1.6" ry="1.3" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.7"/>' +
      '<circle cx="0" cy="-12" r="1.2" fill="#fff9e9" stroke="#cf8e59" stroke-width="0.64"/>' +
      CALYX_CUP,
  },
]
