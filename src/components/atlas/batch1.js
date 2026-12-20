// Hand-drawn flower heads, aligned to the existing garden stems.
// 坐标系与 gardenArt.js 的 bud()/artIcon()/shoot() 一致：(0,4) 接茎，顶到 y≈-18..-20，
// x∈[-15,15]、y∈[-20,5]；钟形批统一「外张五齿」钟口，底端都有收口/花萼连到 y≈4。
// 日夜：关键脉纹一律不透明 #cf8e59/#9177aa（宽 1.0–1.2），花萼随 --petiole、叶随 --fern，
// 暖白 #ffe2ac 作主体、#fff9e9 只作 r≥1.2 高光；蓝紫系靠剪影区分，风铃草加 #cf8e59 暖描边锚点。
export const BATCH = 1
export const SHAPE = '钟形'

// 沙参：一枚轮生小垂铃，钟口五枚明显外张尖齿（局部原点为着生点）
const CHAIN_BELL =
  '<path d="M0 0Q-4 1 -4 5L-5 7Q0 5 5 7L4 5Q4 1 0 0Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.7"/>' +
  '<path d="M-5 6L-9 10Q-6 9 -3 7Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>' +
  '<path d="M-3 7L-5 13Q-1 11 -1 8Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>' +
  '<path d="M-1 8L0 14Q2 12 2 8Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>' +
  '<path d="M2 8L5 13Q6 10 3 7Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>' +
  '<path d="M3 7L9 10Q7 9 5 6Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>' +
  '<path d="M-3 2Q0 4 3 2" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<circle cx="-2" cy="3" r="1.3" fill="#ffc2b0"/><circle cx="2" cy="3" r="1.3" fill="#fff9e9"/>' +
  '<path d="M0 6V10" fill="none" stroke="#9a7358" stroke-width="0.58"/>' +
  '<circle cx="0" cy="10" r="1.3" fill="#ffe29d"/>'

// 沙参：每节一对披针形小苞片（局部原点为节）
const BRACT_PAIR =
  '<path d="M0 0Q-3 -1 -5 -4Q-1 -3 0 0Z" fill="var(--fern,#a2b878)" stroke="#9a7358" stroke-width="0.58"/>' +
  '<path d="M0 0Q3 -1 5 -4Q1 -3 0 0Z" fill="var(--fern,#a2b878)" stroke="#9a7358" stroke-width="0.58"/>'

// 蓝铃花：共用外张五齿钟口；三枚钟身各自转向（偏左 / 偏右 / 正下垂），不用 rotate
const BLUE_TEETH =
  '<path d="M-5 6L-9 10Q-6 9 -3 7Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>' +
  '<path d="M-3 7L-5 12Q-1 10 -1 7Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>' +
  '<path d="M-1 7L0 13Q2 11 2 7Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>' +
  '<path d="M2 7L5 12Q6 9 3 7Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>' +
  '<path d="M3 7L9 10Q7 8 5 6Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>'
const BLUE_STYLE =
  '<path d="M0 6V10" fill="none" stroke="#9a7358" stroke-width="0.58"/><circle cx="0" cy="10" r="1.3" fill="#ffe29d"/>'
const BLUE_TURN_A =
  '<path d="M0 0Q-5 1 -5 5Q-6 7 -3 7Q0 6 3 7Q4 4 3 1Q2 0 0 0Z" fill="#8dbee1" stroke="#9177aa" stroke-width="0.7"/>' +
  '<path d="M-3 3Q-4 5 -2 6" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<circle cx="0" cy="4" r="1.2" fill="#fff9e9"/>'
const BLUE_TURN_B =
  '<path d="M0 0Q-3 1 -3 5Q0 8 5 7Q6 3 3 1Q1 0 0 0Z" fill="#8dbee1" stroke="#9177aa" stroke-width="0.7"/>' +
  '<path d="M1 3Q3 5 2 6" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<circle cx="1" cy="4" r="1.2" fill="#ffc2b0"/>'
const BLUE_TURN_C =
  '<path d="M0 0Q-5 1 -5 6Q0 8 5 6Q5 2 0 0Z" fill="#8dbee1" stroke="#9177aa" stroke-width="0.7"/>' +
  '<path d="M-2 2Q-3 5 -2 6M2 2Q3 5 2 6" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<circle cx="-1.5" cy="4" r="1.3" fill="#fff9e9"/><circle cx="2" cy="4" r="1.3" fill="#ffe29d"/>'

// 毛地黄：一律朝右下斜垂的指套钟，五齿钟口；r=1.4 不同色斑点成为主视觉
const THIMBLE =
  '<path d="M0 0Q-4 1 -5 5L-5 7Q0 10 6 8Q7 4 3 1Q1 0 0 0Z" fill="#f598a3" stroke="#be737b" stroke-width="0.7"/>' +
  '<path d="M-5 7L-9 11Q-6 10 -3 7Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.58"/>' +
  '<path d="M-3 8L-4 12Q-1 11 0 8Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.58"/>' +
  '<path d="M0 8L1 13Q3 11 3 8Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.58"/>' +
  '<path d="M3 8L7 12Q7 9 5 7Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.58"/>' +
  '<path d="M5 7L9 10Q8 8 6 7Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.58"/>' +
  '<path d="M-2 2Q-3 5 -2 7M2 2Q4 5 3 7" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<circle cx="-2" cy="4" r="1.4" fill="#fff9e9"/>' +
  '<circle cx="2" cy="5" r="1.4" fill="#ffbf49"/>' +
  '<circle cx="0" cy="8" r="1.4" fill="#cf8e59"/>' +
  '<circle cx="4" cy="8" r="1.4" fill="#9177aa"/>' +
  '<circle cx="-3" cy="7" r="1.4" fill="#ffe29d"/>' +
  '<path d="M-4 9Q0 12 5 9" fill="none" stroke="#be737b" stroke-width="0.58"/>'

export const FLOWERS = [
  {
    name: '风铃草',
    verse: '风一吹，就想起你',
    // 上举钟：窄底收口，钟口五枚外张尖瓣，喉心三根细蕊；#cf8e59 暖描边作夜间锚点
    head:
      '<path d="M-3 1Q-7 -7 -11 -13L-14 -19Q-11 -19 -9 -15L-7 -19Q-4 -19 -2 -15L0 -20Q3 -19 4 -15L7 -19Q10 -19 9 -15L13 -18Q14 -16 11 -13Q7 -7 3 1Z" fill="#b6a8e5" stroke="#cf8e59" stroke-width="0.81"/>' +
      '<path d="M-9 -13Q-6 -7 0 -6Q6 -7 9 -13Q4 -10 0 -10Q-4 -10 -9 -13Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>' +
      '<ellipse cx="0" cy="-14" rx="8" ry="2.6" fill="#ffe2ac" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<path d="M-4 -13Q-5 -16 -4 -18M0 -12Q1 -16 0 -19M4 -13Q5 -16 4 -18" fill="none" stroke="#9a7358" stroke-width="0.58"/>' +
      '<circle cx="-4" cy="-18" r="1.2" fill="#ffe29d"/><circle cx="0" cy="-19" r="1.3" fill="#ffbf49"/><circle cx="4" cy="-18" r="1.2" fill="#ffe29d"/>' +
      '<path d="M-3 0Q-6 -7 -8 -13M0 0V-11M3 0Q6 -7 8 -13" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="-5" cy="-8" r="1.7" fill="#ffc2b0"/><circle cx="5.5" cy="-9" r="1.5" fill="#fff9e9"/>' +
      '<path d="M-4 -1Q-6 4 0 4Q6 4 4 -1Q0 1 -4 -1Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
      '<path d="M-4 -1L-6 2M4 -1L6 2" fill="none" stroke="#9a7358" stroke-width="0.64"/>',
  },
  {
    name: '钓钟柳',
    verse: '慢慢说，我在听',
    // 细长直筒：筒身几乎等宽，筒口五枚外张尖齿，喉心一点黄与一根短蕊
    head:
      '<path d="M-2 3Q-5 -5 -5 -14Q0 -12 5 -14Q5 -5 2 3Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.75"/>' +
      '<path d="M-5 -14L-9 -20Q-6 -18 -3 -13Z" fill="#f598a3" stroke="#be737b" stroke-width="0.64"/>' +
      '<path d="M-3 -13L-5 -20Q-1 -17 -1 -12Z" fill="#f598a3" stroke="#be737b" stroke-width="0.64"/>' +
      '<path d="M-1 -12L0 -20Q3 -17 2 -12Z" fill="#f598a3" stroke="#be737b" stroke-width="0.64"/>' +
      '<path d="M2 -12L5 -19Q7 -16 4 -13Z" fill="#f598a3" stroke="#be737b" stroke-width="0.64"/>' +
      '<path d="M4 -13L9 -19Q8 -15 5 -14Z" fill="#f598a3" stroke="#be737b" stroke-width="0.64"/>' +
      '<ellipse cx="0" cy="-13.5" rx="4.4" ry="2" fill="#ffe2ac" stroke="#be737b" stroke-width="0.58"/>' +
      '<path d="M-2 -13Q-3 -16 -2 -18M0 -12V-19M2 -13Q3 -16 2 -18" fill="none" stroke="#9a7358" stroke-width="0.58"/>' +
      '<circle cx="-2" cy="-18" r="1.2" fill="#ffe29d"/><circle cx="0" cy="-19" r="1.3" fill="#ffbf49"/><circle cx="2" cy="-18" r="1.2" fill="#fff9e9"/>' +
      '<path d="M-2 2Q-3 -5 -3 -12M0 2V-12M2 2Q3 -5 3 -12" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="-2.6" cy="-6" r="1.3" fill="#ffc2b0"/><circle cx="2.8" cy="-9" r="1.3" fill="#ffe29d"/>' +
      '<path d="M-4 0Q-6 4 0 4Q6 4 4 0Q0 2 -4 0Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
      '<path d="M-3.5 0L-5 3M3.5 0L5 3" fill="none" stroke="#9a7358" stroke-width="0.64"/>',
  },
  {
    name: '龙胆',
    verse: '安静也能很勇敢',
    // 五枚尖角几乎合拢（前褶片为第五齿），筒身不透明纵条纹与浅色褶隙
    head:
      '<path d="M-3 2Q-7 -6 -8 -14Q0 -12 8 -14Q7 -6 3 2Z" fill="#8dbee1" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M-8 -14Q-9 -18 -9 -20Q-5 -18 -4 -14Z" fill="#8dbee1" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M-4 -14Q-5 -18 -3 -20Q0 -18 0 -14Z" fill="#8dbee1" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M0 -14Q1 -19 3 -20Q5 -17 4 -14Z" fill="#8dbee1" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M4 -14Q6 -18 8 -19Q9 -16 8 -14Z" fill="#8dbee1" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M-3 -13Q0 -11 3 -13Q0 -9 -3 -13Z" fill="#ffe2ac" stroke="#9a7358" stroke-width="0.58"/>' +
      '<path d="M-5 -2Q-7 -8 -7 -13M-2 0Q-2 -7 -2 -13M1 0Q2 -7 2 -13M4 -1Q6 -7 6 -13" fill="none" stroke="#cf8e59" stroke-width="0.7"/>' +
      '<circle cx="-5.5" cy="-7" r="1.2" fill="#fff9e9"/><circle cx="4.5" cy="-6" r="1.2" fill="#ffe29d"/><circle cx="0" cy="-4" r="1.2" fill="#ffbf49"/>' +
      '<path d="M-4 -12L-1 -9L2 -10L4 -12Z" fill="#e7cdea" stroke="#9a7358" stroke-width="0.58"/>' +
      '<path d="M-4 -1Q-7 4 0 4Q7 4 4 -1Q0 1 -4 -1Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>',
  },
  {
    name: '沙参',
    verse: '三声铃，三次想你',
    // 成对轮生：主轴 3 节、每节同高度左右各一枚五齿铃 + 一对披针形苞片，顶端未裂卵形蕾收口
    head:
      '<path d="M0 4Q-1 -6 0 -18" fill="none" stroke="#9a7358" stroke-width="0.81"/>' +
      '<path d="M0 4Q-4 1 -5 -2Q-1 0 0 4M0 4Q4 1 5 -3Q1 0 0 4" fill="var(--fern,#a2b878)" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M0 -16Q-3 -17 -6 -16M0 -16Q3 -17 6 -16M0 -12Q-3 -13 -6 -12M0 -12Q3 -13 6 -12M0 -8Q-3 -9 -6.5 -8M0 -8Q3 -9 6.5 -8" fill="none" stroke="#9a7358" stroke-width="0.58"/>' +
      '<path d="M-3 -16H3M-3 -12H3M-3.5 -8H3.5" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<g transform="translate(0 -16)">' + BRACT_PAIR + '</g>' +
      '<g transform="translate(0 -12)">' + BRACT_PAIR + '</g>' +
      '<g transform="translate(0 -8)">' + BRACT_PAIR + '</g>' +
      '<path d="M0 -20Q3 -19 2.2 -16Q0 -14 -2.2 -16Q-3 -19 0 -20Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.64"/>' +
      '<path d="M0 -20V-15M-2 -16Q0 -14 2 -16" fill="none" stroke="#9177aa" stroke-width="0.58"/>' +
      '<circle cx="0" cy="-17" r="1.3" fill="#fff9e9"/>' +
      '<g transform="translate(-6 -16) scale(.7)">' + CHAIN_BELL + '</g>' +
      '<g transform="translate(6 -16) scale(.7)">' + CHAIN_BELL + '</g>' +
      '<g transform="translate(-6 -12) scale(.8)">' + CHAIN_BELL + '</g>' +
      '<g transform="translate(6 -12) scale(.8)">' + CHAIN_BELL + '</g>' +
      '<g transform="translate(-6.5 -8) scale(.9)">' + CHAIN_BELL + '</g>' +
      '<g transform="translate(6.5 -8) scale(.9)">' + CHAIN_BELL + '</g>',
  },
  {
    name: '贝母',
    verse: '暮色里等你回家',
    // 单枚方肩垂钟：弯钩花梗悬下，交叉网格纹，五齿外张钟口吐出三根蕊
    head:
      '<path d="M0 4Q-2 -6 -4 -14Q-5 -18 -2 -19" fill="none" stroke="#9a7358" stroke-width="0.81"/>' +
      '<path d="M-1 -6Q-6 -8 -7 -12Q-2 -11 -1 -6" fill="var(--fern,#a2b878)" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M-6 -17Q-2 -20 2 -17Q-2 -19 -6 -17Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M-2 -18Q-8 -17 -9 -11L-9 -7Q0 -4 6 -7L6 -11Q5 -17 -2 -18Z" fill="#ffe2ac" stroke="#cf8e59" stroke-width="0.81"/>' +
      '<path d="M-9 -7L-12 -2Q-8 -3 -6 -6Z" fill="#ffe2ac" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<path d="M-6 -6L-7 0Q-3 -2 -2 -6Z" fill="#ffe2ac" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<path d="M-2 -6L-1 1Q2 -2 2 -6Z" fill="#ffe2ac" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<path d="M2 -6L6 0Q7 -3 5 -6Z" fill="#ffe2ac" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<path d="M5 -6L11 -3Q9 -5 6 -7Z" fill="#ffe2ac" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<path d="M-7 -16L-1 -7M-3 -17L4 -8M1 -17L5 -11M-8 -11L-5 -6M-6 -16L-9 -12" fill="none" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<path d="M3 -16L-4 -7M-1 -17L-8 -10M5 -14L0 -6M6 -11L3 -6" fill="none" stroke="#9a7358" stroke-width="0.58"/>' +
      '<circle cx="-4" cy="-12" r="1.4" fill="#f4be7e"/><circle cx="1" cy="-12" r="1.5" fill="#fff9e9"/><circle cx="-2" cy="-9" r="1.3" fill="#ffbc72"/>' +
      '<path d="M-8 -7Q-2 -4 5 -7Q-2 -9 -8 -7Z" fill="#f4be7e" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<path d="M-5 -7L-5 -2M-1 -6L-1 -1M3 -7L3 -2" fill="none" stroke="#9a7358" stroke-width="0.58"/>' +
      '<circle cx="-5" cy="-2" r="1.2" fill="#ffbf49"/><circle cx="-1" cy="-1" r="1.2" fill="#ffe29d"/><circle cx="3" cy="-2" r="1.2" fill="#ffbf49"/>',
  },
  {
    name: '蓝铃花',
    verse: '低头也藏不住欢喜',
    // 单侧强弓形轴，三枚铃 .65/1/1.4 且钟身逐枚转向，共用外张五齿、各吐一根长蕊
    head:
      '<path d="M0 4Q-2 -8 3 -16Q6 -20 10 -19" fill="none" stroke="#9a7358" stroke-width="0.81"/>' +
      '<path d="M0 4Q-5 -2 -5 -9Q-1 -5 0 4M0 4Q4 -1 6 -7Q2 -3 0 4" fill="var(--fern,#a2b878)" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M0 -6Q1 -10 1 -14M3 -14Q5 -16 6 -16M7 -17Q8 -18 9 -18" fill="none" stroke="#9a7358" stroke-width="0.58"/>' +
      '<g transform="translate(9 -18) scale(.65)">' + BLUE_TURN_A + BLUE_TEETH + BLUE_STYLE + '</g>' +
      '<g transform="translate(6 -16) scale(1)">' + BLUE_TURN_B + BLUE_TEETH + BLUE_STYLE + '</g>' +
      '<g transform="translate(1 -14) scale(1.4)">' + BLUE_TURN_C + BLUE_TEETH + BLUE_STYLE + '</g>' +
      '<ellipse cx="10" cy="-19" rx="1.8" ry="1.4" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>',
  },
  {
    name: '倒挂金钟',
    verse: '为你跳一支小舞',
    // 长萼筒 + 四片后掠尖萼 + 五齿下垂裙瓣，四根长蕊垂到裙口以下
    head:
      '<path d="M0 4Q-3 -8 -1 -16Q-1 -19 1 -20" fill="none" stroke="#9a7358" stroke-width="0.81"/>' +
      '<path d="M0 4Q-4 2 -5 -2Q-1 0 0 4" fill="var(--fern,#a2b878)" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M-3 -12Q-9 -15 -11 -19Q-6 -16 -2 -12Z" fill="#f598a3" stroke="#be737b" stroke-width="0.7"/>' +
      '<path d="M3 -12Q9 -15 11 -19Q6 -16 2 -12Z" fill="#f598a3" stroke="#be737b" stroke-width="0.7"/>' +
      '<path d="M-2 -12Q-6 -13 -7 -16Q-3 -14 -1 -12Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.64"/>' +
      '<path d="M2 -12Q6 -13 7 -16Q3 -14 1 -12Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.64"/>' +
      '<path d="M-1 -19Q-4 -16 -3 -12Q0 -11 3 -12Q3 -16 1 -19Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.75"/>' +
      '<path d="M-2 -17Q-2 -14 -2 -13M2 -17Q2 -14 2 -13" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M-5 -12Q-8 -6 -4 -3Q0 -2 0 -7Q1 -2 5 -3Q8 -6 5 -12Q0 -9 -5 -12Z" fill="#9177aa" stroke="#9177aa" stroke-width="0.75"/>' +
      '<path d="M-5 -8L-8 -2Q-5 -3 -3 -6Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.58"/>' +
      '<path d="M-3 -6L-4 0Q-1 -2 -1 -5Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.58"/>' +
      '<path d="M-1 -5L0 1Q2 -2 2 -5Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.58"/>' +
      '<path d="M2 -5L5 0Q6 -3 4 -6Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.58"/>' +
      '<path d="M4 -6L8 -2Q7 -5 5 -8Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.58"/>' +
      '<path d="M-3 -10Q-5 -6 -2 -4Q0 -3 0 -8Q1 -4 3 -5Q5 -8 3 -10Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>' +
      '<path d="M-3 -5Q-5 0 -4 3M-1 -4Q-2 1 -1 4M1 -4Q3 1 2 4M3 -5Q5 0 5 3" fill="none" stroke="#be737b" stroke-width="0.64"/>' +
      '<circle cx="-4" cy="3" r="1.3" fill="#ffe2ac" stroke="#9a7358" stroke-width="0.58"/>' +
      '<circle cx="-1" cy="4" r="1.3" fill="#fff9e9" stroke="#9a7358" stroke-width="0.58"/>' +
      '<circle cx="2" cy="4" r="1.3" fill="#ffe29d" stroke="#9a7358" stroke-width="0.58"/>' +
      '<circle cx="5" cy="3" r="1.3" fill="#ffbf49" stroke="#9a7358" stroke-width="0.58"/>',
  },
  {
    name: '毛地黄',
    verse: '每一点都是心动',
    // 一串指套同朝右侧斜垂：偏斜轴上四枚同向长筒，r=1.4 不同色斑点为主视觉
    head:
      '<path d="M0 4Q-2 -6 -3 -18" fill="none" stroke="#9a7358" stroke-width="0.81"/>' +
      '<path d="M0 4Q-6 1 -7 -3Q-2 -1 0 4M0 4Q5 1 7 -3Q2 -1 0 4" fill="var(--fern,#a2b878)" stroke="#9a7358" stroke-width="0.64"/>' +
      '<circle cx="-3" cy="-18.5" r="1.4" fill="#ffc2b0" stroke="#be737b" stroke-width="0.58"/>' +
      '<path d="M-3 -16H-2M-2 -13H-1M-1 -10H0M0 -8H1" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<g transform="translate(-2 -16) scale(.7)">' + THIMBLE + '</g>' +
      '<g transform="translate(-1 -13) scale(.8)">' + THIMBLE + '</g>' +
      '<g transform="translate(0 -10) scale(.9)">' + THIMBLE + '</g>' +
      '<g transform="translate(1 -8) scale(1)">' + THIMBLE + '</g>',
  },
]
