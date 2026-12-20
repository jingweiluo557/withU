// Hand-drawn flower heads, aligned to the existing garden stems.
// 与 gardenArt.js 的 bud()/artIcon()/shoot() 同坐标系：茎接点 (0,4)，花头上探到 y≈-20，
// x∈[-15,15]、y∈[-20,5]；细棕描线 + 柔和填充，底端都有收口或花萼连到 y≈4。
// 本批专属口型「细筒 + 反卷瓣」：六枚宽圆/窄反卷裂片、末端回卷弧、渐粗喇叭筒与横向环纹，
// 不使用任何 translate/scale 小花组件；与钟形五齿、垂串漏斗长蕊、穗状五齿筒在裂片数、
// 回卷方向与筒形上均不同。关键脉纹为不透明 #cf8e59/#9177aa，白瓣用暖白，花萼随 --petiole 变量。
export const BATCH = 3
export const SHAPE = '杯盏'
export const FLOWERS = [
  // 郁金香：三枚外瓣合抱成杯，中央另立一枚尖内瓣
  {name:'郁金香', verse: '把一句喜欢拢成杯',
   head:'<path d="M-3 1Q-5 4 0 4Q5 4 3 1Q0 2 -3 1Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
        '<path d="M0 0C-6 -3 -11 -9 -9 -17C-8 -20 -5 -19 -3 -14Q-1 -6 0 0Z" fill="#f598a3" stroke="#be737b" stroke-width="0.75"/>' +
        '<path d="M0 0C6 -3 11 -9 9 -17C8 -20 5 -19 3 -14Q1 -6 0 0Z" fill="#f598a3" stroke="#be737b" stroke-width="0.75"/>' +
        '<path d="M-8 -11Q-9 -3 0 1Q9 -3 8 -11Q4 -14 0 -13Q-4 -14 -8 -11Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.78"/>' +
        '<path d="M-3 -12Q-3 -18 0 -20Q3 -18 3 -12Q0 -9 -3 -12Z" fill="#ffe2ac" stroke="#cf8e59" stroke-width="0.7"/>' +
        '<path d="M0 -1V-10M-5 -8Q-3 -6 -2 -3M5 -8Q3 -6 2 -3" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
        '<ellipse cx="-5" cy="-6" rx="2.2" ry="1.3" fill="#f598a3"/><ellipse cx="5" cy="-6" rx="2.2" ry="1.3" fill="#f598a3"/>' +
        '<circle cx="0" cy="-12" r="1.2" fill="#ffbf49"/>'},

  // 番红花：细长筒托起六枚宽圆裂片（圆头 C 弧），三分支橙柱头长喇叭高出杯心
  {name:'番红花', verse: '一起等雪融化',
   head:'<path d="M-2 1Q-4 4 0 4Q4 4 2 1Q0 2 -2 1Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
        '<path d="M-2 1Q-3 -6 -4 -11Q0 -13 4 -11Q3 -6 2 1Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.75"/>' +
        '<path d="M-2 0V-9M2 0V-9" fill="none" stroke="#9177aa" stroke-width="0.64"/>' +
        '<path d="M-1 -11C-6 -12 -11 -14 -11 -17C-11 -20 -7 -20 -5 -17C-3 -14 -1 -12 0 -11Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.7"/>' +
        '<path d="M-2 -11C-4 -14 -7 -17 -6 -19C-5 -20 -2 -19 -1 -16Q0 -13 0 -11Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.7"/>' +
        '<path d="M2 -11C4 -14 7 -17 6 -19C5 -20 2 -19 1 -16Q0 -13 0 -11Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.7"/>' +
        '<path d="M1 -11C6 -12 11 -14 11 -17C11 -20 7 -20 5 -17C3 -14 1 -12 0 -11Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.7"/>' +
        '<path d="M0 -11C-4 -10 -8 -8 -8 -6C-8 -4 -4 -5 -2 -7Q-1 -9 0 -11Z" fill="#ffe2ac" stroke="#cf8e59" stroke-width="0.7"/>' +
        '<path d="M0 -11C4 -10 8 -8 8 -6C8 -4 4 -5 2 -7Q1 -9 0 -11Z" fill="#ffe2ac" stroke="#cf8e59" stroke-width="0.7"/>' +
        '<path d="M0 -11Q-6 -13 -9 -16M0 -11Q6 -13 9 -16M0 -11Q-3 -15 -4 -18M0 -11Q3 -15 4 -18" fill="none" stroke="#9177aa" stroke-width="0.64"/>' +
        '<path d="M0 -11Q-3 -13 -4 -13M0 -11V-13M0 -11Q3 -13 4 -13" fill="none" stroke="#cf8e59" stroke-width="0.7"/>' +
        '<path d="M-5.4 -19.6Q-3.6 -16 -3.4 -13L-4.6 -13Q-5.6 -16 -5.4 -19.6Z" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.64"/>' +
        '<path d="M-1.2 -20L1.2 -20Q1 -15 0.9 -13L-0.9 -13Q-1 -15 -1.2 -20Z" fill="#ffbc72" stroke="#cf8e59" stroke-width="0.64"/>' +
        '<path d="M5.4 -19.6Q3.6 -16 3.4 -13L4.6 -13Q5.6 -16 5.4 -19.6Z" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.64"/>' +
        '<circle cx="0" cy="-11" r="1.3" fill="#ffe29d"/>'},

  // 银莲花：六枚宽圆瓣平摊成浅碟（暖白主体），中心一圈深色蕊环与黄蕊点
  {name:'银莲花', verse: '浅浅一碟盛着晴天',
   head:'<path d="M-2 1Q-4 4 0 4Q4 4 2 1Q0 2 -2 1Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
        '<path d="M0 1V-8" fill="none" stroke="#9a7358" stroke-width="0.75"/>' +
        '<path d="M0 -9C-6 -14 -12 -16 -14 -14C-14 -10 -8 -8 -1 -8Z" fill="#ffe2ac" stroke="#9177aa" stroke-width="0.75"/>' +
        '<path d="M0 -9C6 -14 12 -16 14 -14C14 -10 8 -8 1 -8Z" fill="#ffe2ac" stroke="#9177aa" stroke-width="0.75"/>' +
        '<path d="M0 -9C-4 -16 -7 -20 -4 -20C-1 -19 1 -14 1 -9Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.7"/>' +
        '<path d="M0 -9C3 -16 6 -20 3 -20C0 -18 -1 -14 -1 -9Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.7"/>' +
        '<path d="M-1 -8C-7 -10 -12 -8 -12 -5C-10 -3 -4 -5 0 -8Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.75"/>' +
        '<path d="M1 -8C7 -10 12 -8 12 -5C10 -3 4 -5 0 -8Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.75"/>' +
        '<path d="M0 -9Q-6 -12 -11 -13M0 -9Q6 -12 11 -13M0 -9Q-3 -15 -4 -18M0 -9Q3 -15 4 -18" fill="none" stroke="#9177aa" stroke-width="0.64"/>' +
        '<ellipse cx="-9" cy="-11" rx="2" ry="1.2" fill="#ffc2b0"/><ellipse cx="9" cy="-11" rx="2" ry="1.2" fill="#ffc2b0"/>' +
        '<ellipse cx="0" cy="-9" rx="5" ry="2.8" fill="#9177aa" stroke="#cf8e59" stroke-width="0.7"/>' +
        '<ellipse cx="0" cy="-9" rx="3.4" ry="1.6" fill="#9a7358"/>' +
        '<circle cx="-2.4" cy="-9" r="1.2" fill="#ffe29d"/><circle cx="0" cy="-9.6" r="1.2" fill="#ffbf49"/><circle cx="2.4" cy="-9" r="1.2" fill="#ffe29d"/>' +
        '<circle cx="0" cy="-8.2" r="1.2" fill="#fff9e9"/>'},

  // 嚏根草：弯梗低垂、杯口朝下，五枚宽圆暖白萼片布满不透明小斑点
  {name:'嚏根草', verse: '冬天也有好消息',
   head:'<path d="M-2 1Q-5 4 0 4Q4 4 2 1Q0 2 -2 1Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
        '<path d="M0 4Q-2 -3 -1 -8Q0 -11 0 -12" fill="none" stroke="#9a7358" stroke-width="0.81"/>' +
        '<path d="M0 3Q-5 0 -6 -3Q-2 -2 0 3" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.64"/>' +
        '<path d="M0 -12C-6 -16 -10 -20 -6 -20C-2 -20 0 -16 1 -12Z" fill="#ffe2ac" stroke="#9a7358" stroke-width="0.75"/>' +
        '<path d="M0 -12C4 -17 8 -20 5 -20C2 -19 -1 -16 -1 -12Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.7"/>' +
        '<path d="M0 -12C-9 -14 -14 -18 -13 -14C-12 -10 -5 -10 0 -12Z" fill="#ffe2ac" stroke="#9a7358" stroke-width="0.75"/>' +
        '<path d="M0 -12C9 -14 13 -18 12 -13C11 -9 5 -10 0 -12Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.7"/>' +
        '<path d="M-6 -11Q-4 -5 0 -5Q4 -5 6 -11Q0 -9 -6 -11Z" fill="#ffe2ac" stroke="#9a7358" stroke-width="0.75"/>' +
        '<path d="M0 -12Q-5 -15 -9 -18M0 -12Q4 -16 5 -18M0 -12Q-7 -13 -11 -15M0 -12Q7 -13 10 -15" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
        '<circle cx="-7" cy="-16" r="1.2" fill="#be737b"/><circle cx="-4" cy="-18.5" r="1.2" fill="#cf8e59"/>' +
        '<circle cx="4" cy="-17" r="1.2" fill="#be737b"/><circle cx="9" cy="-15" r="1.2" fill="#cf8e59"/>' +
        '<circle cx="-10" cy="-14" r="1.2" fill="#be737b"/><circle cx="3" cy="-7" r="1.2" fill="#be737b"/>' +
        '<path d="M-3 -12Q0 -9 3 -12Q0 -14 -3 -12Z" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.64"/>' +
        '<circle cx="-1.5" cy="-11.5" r="1.2" fill="#ffbf49"/><circle cx="1.5" cy="-11.5" r="1.2" fill="#ffbf49"/>'},

  // 秋水仙：基部向杯口渐粗的喇叭筒 + 三道环纹，六枚窄裂片末端回卷成反卷星，
  // 三长三短交错蕊、横卧短椭圆花药；暖色不透明描线作夜间锚点
  {name:'秋水仙', verse: '晚一点，也会等你',
   head:'<path d="M-1.5 2Q-2 4 0 4Q2 4 1.5 2Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.64"/>' +
        '<path d="M-1.5 3Q-2 -2 -3.5 -6Q-4.5 -9 -5.5 -10Q0 -11.5 5.5 -10Q4.5 -9 3.5 -6Q2 -2 1.5 3Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.75"/>' +
        '<path d="M-2 -2Q0 -0.8 2 -2M-3 -5Q0 -3.8 3 -5M-4.3 -8Q0 -6.8 4.3 -8" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
        '<path d="M-5.5 -10Q0 -8 5.5 -10" fill="none" stroke="#cf8e59" stroke-width="0.7"/>' +
        '<path d="M-4 -10C-7 -13 -10 -17 -12 -19C-13 -20 -14 -19 -13 -17C-12 -16 -11 -17 -10 -15C-8 -12 -6 -11 -3 -10Z" fill="#b6a8e5" stroke="#cf8e59" stroke-width="0.7"/>' +
        '<path d="M4 -10C7 -13 10 -17 12 -19C13 -20 14 -19 13 -17C12 -16 11 -17 10 -15C8 -12 6 -11 3 -10Z" fill="#b6a8e5" stroke="#cf8e59" stroke-width="0.7"/>' +
        '<path d="M-2 -10C-3 -14 -5 -18 -6 -20C-7 -20 -8 -18 -7 -17C-6 -16 -5 -17 -4 -15C-3 -12 -2 -11 -1 -10Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.7"/>' +
        '<path d="M2 -10C3 -14 5 -18 6 -20C7 -20 8 -18 7 -17C6 -16 5 -17 4 -15C3 -12 2 -11 1 -10Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.7"/>' +
        '<path d="M0 -10C-4 -10 -7 -8 -9 -6C-10 -5 -9 -4 -8 -5C-7 -6 -7 -7 -5 -8C-3 -9 -2 -9 0 -10Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.7"/>' +
        '<path d="M0 -10C4 -10 7 -8 9 -6C10 -5 9 -4 8 -5C7 -6 7 -7 5 -8C3 -9 2 -9 0 -10Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.7"/>' +
        '<path d="M-3 -10Q-8 -14 -12 -18M3 -10Q8 -14 12 -18M-1 -10Q-4 -15 -6 -18M1 -10Q4 -15 6 -18" fill="none" stroke="#cf8e59" stroke-width="0.61"/>' +
        '<path d="M-1 -10Q-4 -14 -7 -18M0 -10Q0 -15 0 -19M1 -10Q4 -14 7 -18M-2 -10Q-3 -12 -4 -14M2 -10Q3 -12 4 -14M0 -10Q-1 -12 -1 -15" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
        '<ellipse cx="-7" cy="-18" rx="1.6" ry="0.9" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.58"/>' +
        '<ellipse cx="0" cy="-19" rx="1.6" ry="0.9" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
        '<ellipse cx="7" cy="-18" rx="1.6" ry="0.9" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.58"/>' +
        '<ellipse cx="-4" cy="-14" rx="1.4" ry="0.9" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
        '<ellipse cx="4" cy="-14" rx="1.4" ry="0.9" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.58"/>' +
        '<ellipse cx="-1" cy="-15" rx="1.4" ry="0.9" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
        '<circle cx="0" cy="-10" r="1.3" fill="#fff9e9"/>'},

  // 桔梗：五棱气球状未开杯，顶端只裂开一枚五角星小口
  {name:'桔梗', verse: '心里有个长久的约定',
   head:'<path d="M-3 1Q-5 4 0 4Q5 4 3 1Q0 2 -3 1Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
        '<path d="M-3 0L-6 -4M3 0L6 -4M0 1V3" fill="none" stroke="#9a7358" stroke-width="0.61"/>' +
        '<path d="M-3 0C-9 -3 -11 -10 -9 -16Q-5 -20 0 -18Q5 -20 9 -16C11 -10 9 -3 3 0Q0 2 -3 0Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.81"/>' +
        '<path d="M-3 0Q-7 -8 -6 -15M3 0Q7 -8 6 -15M0 1V-16" fill="none" stroke="#9177aa" stroke-width="0.64"/>' +
        '<ellipse cx="-6" cy="-8" rx="2.2" ry="3" fill="#e7cdea"/><ellipse cx="6" cy="-8" rx="2.2" ry="3" fill="#e7cdea"/>' +
        '<path d="M-5 -16L-3 -19L-1 -16.5L0 -20L1 -16.5L3 -19L5 -16Q0 -14 -5 -16Z" fill="#ffe2ac" stroke="#9177aa" stroke-width="0.75"/>' +
        '<circle cx="0" cy="-16.5" r="1.2" fill="#ffe29d"/>' +
        '<path d="M-4 -4Q0 -6 4 -4" fill="none" stroke="#9177aa" stroke-width="0.64"/>'},

  // 白头翁：弯梗悬半垂钟杯，外围绒毛萼与放射细毛，钟口吐三根黄蕊
  {name:'白头翁', verse: '想和你一起白头',
   head:'<path d="M-2 1Q-4 4 0 4Q4 4 2 1Q0 2 -2 1Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
        '<path d="M0 4Q-1 -5 1 -12Q2 -14 1 -15" fill="none" stroke="#9a7358" stroke-width="0.81"/>' +
        '<path d="M-7 -11Q-11 -5 -6 -2Q-3 0 0 -3Q3 0 6 -2Q11 -5 7 -11Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
        '<path d="M-8 -13L-12 -15M-9 -9L-13 -9M-6 -3L-9 -1M8 -13L12 -15M9 -9L13 -9M6 -3L9 -1" fill="none" stroke="#9a7358" stroke-width="0.58"/>' +
        '<path d="M-7 -15Q-10 -10 -8 -7L-6 -3L-3 -6L0 -2L3 -6L6 -4L8 -9Q7 -15 2 -18Q-3 -19 -7 -15Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.81"/>' +
        '<path d="M-4 -16Q-6 -12 -4 -8M0 -17Q-1 -12 0 -7M4 -16Q6 -12 5 -9" fill="none" stroke="#9177aa" stroke-width="0.64"/>' +
        '<path d="M-8 -16L-12 -18M-9 -12L-13 -13M8 -16L12 -18M9 -12L13 -13M-4 -18L-5 -20M1 -19L2 -20M5 -17L7 -20" fill="none" stroke="#cf8e59" stroke-width="0.58"/>' +
        '<ellipse cx="-6" cy="-12" rx="1.8" ry="1.2" fill="#e7cdea"/>' +
        '<path d="M-3 -6Q-4 -2 -3 0M0 -5Q0 -1 1 1M3 -6Q4 -2 5 0" fill="none" stroke="#cf8e59" stroke-width="0.61"/>' +
        '<circle cx="-3" cy="0" r="1.2" fill="#ffbf49"/><circle cx="1" cy="1" r="1.2" fill="#ffe29d"/><circle cx="5" cy="0" r="1.2" fill="#ffbf49"/>'},

  // 仙客来：钩状下垂花梗悬住花冠，五枚裂瓣强烈向上反卷，冠口朝下
  {name:'仙客来', verse: '耳朵只听你的小秘密',
   head:'<path d="M-2 2Q-4 4 0 4Q4 4 2 2Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.64"/>' +
        '<path d="M0 3Q-5 1 -6 -2Q-1 -1 0 3" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.61"/>' +
        '<path d="M0 4Q-1 -6 4 -16Q6 -20 3 -19Q0 -18 0 -14" fill="none" stroke="#9a7358" stroke-width="0.81"/>' +
        '<path d="M-2 -12Q-4 -15 0 -15Q4 -15 2 -12Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.64"/>' +
        '<path d="M-2 -10C-8 -8 -13 -10 -12 -15C-11 -19 -8 -20 -7 -17C-6 -13 -4 -11 -1 -11Z" fill="#f598a3" stroke="#be737b" stroke-width="0.75"/>' +
        '<path d="M2 -10C8 -8 13 -10 12 -15C11 -19 8 -20 7 -17C6 -13 4 -11 1 -11Z" fill="#f598a3" stroke="#be737b" stroke-width="0.75"/>' +
        '<path d="M-2 -11C-5 -12 -7 -17 -5 -20C-2 -19 0 -15 0 -11Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.7"/>' +
        '<path d="M2 -11C5 -12 7 -17 5 -20C2 -19 0 -15 0 -11Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.7"/>' +
        '<path d="M-3 -10Q-6 -6 0 -5Q6 -6 3 -10Q0 -12 -3 -10Z" fill="#ffe2ac" stroke="#be737b" stroke-width="0.7"/>' +
        '<path d="M-1 -11Q-6 -11 -9 -14M1 -11Q6 -11 9 -14M0 -12Q-2 -16 -3 -18M0 -12Q2 -16 3 -18" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
        '<ellipse cx="-9" cy="-15" rx="1.8" ry="1.2" fill="#ffc2b0"/><ellipse cx="9" cy="-15" rx="1.8" ry="1.2" fill="#ffc2b0"/>' +
        '<ellipse cx="0" cy="-9.5" rx="3.4" ry="2" fill="#9a7358" stroke="#be737b" stroke-width="0.64"/>' +
        '<circle cx="0" cy="-9.5" r="1.2" fill="#ffe29d"/>'},
]
