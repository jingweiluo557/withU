// Hand-drawn flower heads, aligned to the existing garden stems.
// 坐标系与 gardenArt.js 的 bud()/artIcon()/shoot() 一致：(0,4) 接茎，花头上探到 y≈-19..-20，
// x∈[-15,15]、y∈[-20,5]；八枚 head 各有自己的底部收口，连到 y≈4。
// 八种悬垂方式各不相同：总状密串（紫藤）、疏散圆锥（蓝花楹）、单条长链（金链花）、多梗散垂（垂丝海棠）、
// 单朵大喇叭（曼陀罗）、聚伞三分支（凌霄）、伞冠并悬（炮仗花）、伞形球（球兰）——
// 主轴数量、分支角度、组件排列密度逐朵不同，收口花萼也分五种。
// 小花统一「下垂漏斗 + 长蕊」专属口型：筒口是圆滑椭圆、无齿无裂，蕊自口内长长探出，
// 与钟形五齿、穗状五齿筒、杯盏反卷拉开；小花组件 scale 下限 .66。
export const BATCH = 4
export const SHAPE = '垂串'

// 五种收口：五齿萼 / 筒鞘 / 无萼裸梗 / 浅碗萼 / 杯萼，均接 (0,4)，绿用 --petiole 变量
const CALYX_TEETH =
  '<path d="M-5 1L-5.4 -1.6L-3.6 0.4L-2.2 -2L-0.6 0.4L0 -2.2L0.6 0.4L2.2 -2L3.6 0.4L5.4 -1.6L5 1Q0 4 -5 1Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
  '<path d="M-3 1.6Q0 3 3 1.6" fill="none" stroke="#cf8e59" stroke-width="0.58"/>'

const CALYX_SHEATH =
  '<path d="M-3 4Q-3.8 1 -2.4 -1.8Q0 -2.8 2.4 -1.8Q3.8 1 3 4Q0 3 -3 4Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
  '<path d="M-2.4 -1.8Q0 -0.6 2.4 -1.8M-2.8 1Q0 2 2.8 1" fill="none" stroke="#cf8e59" stroke-width="0.58"/>'

const CALYX_NAKED =
  '<path d="M0 4Q-0.8 2 -0.4 0.4M0 4Q0.8 2 0.4 0.4" fill="none" stroke="#9a7358" stroke-width="0.75"/>' +
  '<path d="M-2.6 2.4Q0 3.6 2.6 2.4" fill="none" stroke="#cf8e59" stroke-width="0.7"/>'

const CALYX_BOWL =
  '<path d="M-6 0.6Q-4 3.4 0 4Q4 3.4 6 0.6Q0 2 -6 0.6Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
  '<path d="M-6 0.6L-7 -1.2M6 0.6L7 -1.2" fill="none" stroke="#9a7358" stroke-width="0.58"/>'

const CALYX_CUP =
  '<path d="M-4 1Q-6 4 0 4Q6 4 4 1Q0 2 -4 1Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
  '<path d="M-4 1L-6 3M4 1L6 3" fill="none" stroke="#9a7358" stroke-width="0.58"/>'

// 专属口型：局部 (0,0) 为着生点，漏斗朝下张开、圆滑口沿、三根长蕊探出口外。
// 关键区分性脉纹一律不透明 #cf8e59 / #9177aa，宽 1.0–1.2；#fff9e9 只作 r≥1.2 高光。
// 紫藤：窄紫漏斗
const F_VINE =
  '<path d="M-1.2 0Q-1.8 2.6 -3 4.8Q-3.6 5.8 -3.8 6Q-2 5.6 0 6.2Q2 5.6 3.8 6Q3.6 5.8 3 4.8Q1.8 2.6 1.2 0Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.7"/>' +
  '<ellipse cx="0" cy="5.8" rx="3.6" ry="1.2" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>' +
  '<ellipse cx="0" cy="5.6" rx="1.8" ry="0.9" fill="#9177aa"/>' +
  '<path d="M-0.8 1.4Q-1.4 3 -2 4.6M0.8 1.4Q1.4 3 2 4.6" fill="none" stroke="#9177aa" stroke-width="0.58"/>' +
  '<path d="M-1.4 6Q-2 7.6 -2.2 9M0 6.2V9.4M1.4 6Q2 7.6 2.2 9" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<circle cx="-2.2" cy="9" r="1.4" fill="#ffe2ac"/><circle cx="0" cy="9.4" r="1.4" fill="#fff9e9"/><circle cx="2.2" cy="9" r="1.4" fill="#ffe2ac"/>'

// 蓝花楹：宽蓝漏斗，暖色不透明描边作夜间锚点，靠疏锥剪影而非色相区分
const F_JACARANDA =
  '<path d="M-1.4 0Q-2.2 3 -4 5.6Q-4.8 6.8 -5 7Q-2.6 6.4 0 7.2Q2.6 6.4 5 7Q4.8 6.8 4 5.6Q2.2 3 1.4 0Z" fill="#8dbee1" stroke="#cf8e59" stroke-width="0.7"/>' +
  '<ellipse cx="0" cy="6.8" rx="4.8" ry="1.6" fill="#b6a8e5" stroke="#cf8e59" stroke-width="0.7"/>' +
  '<ellipse cx="0" cy="6.6" rx="2.2" ry="1" fill="#9177aa"/>' +
  '<path d="M-1 1.6Q-1.8 3.6 -2.8 5.4M1 1.6Q1.8 3.6 2.8 5.4" fill="none" stroke="#9177aa" stroke-width="0.58"/>' +
  '<path d="M-1.8 7Q-2.6 9 -2.8 10.4M0 7.2V11M1.8 7Q2.6 9 2.8 10.4" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<circle cx="-2.8" cy="10.4" r="1.4" fill="#ffe2ac"/><circle cx="0" cy="11" r="1.5" fill="#fff9e9"/><circle cx="2.8" cy="10.4" r="1.4" fill="#ffe2ac"/>'

// 金链花：窄金漏斗
const F_LABURNUM =
  '<path d="M-1.1 0Q-1.8 2.4 -2.8 4.6Q-3.4 5.6 -3.6 5.8Q-1.8 5.4 0 6Q1.8 5.4 3.6 5.8Q3.4 5.6 2.8 4.6Q1.8 2.4 1.1 0Z" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.7"/>' +
  '<ellipse cx="0" cy="5.6" rx="3.4" ry="1.2" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<ellipse cx="0" cy="5.4" rx="1.7" ry="0.9" fill="#cf8e59"/>' +
  '<path d="M-0.8 1.2Q-1.4 2.8 -1.9 4.4M0.8 1.2Q1.4 2.8 1.9 4.4" fill="none" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<path d="M-1.3 5.8Q-1.9 7.4 -2.1 8.8M0 6V9.2M1.3 5.8Q1.9 7.4 2.1 8.8" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<circle cx="-2.1" cy="8.8" r="1.4" fill="#ffe2ac"/><circle cx="0" cy="9.2" r="1.4" fill="#fff9e9"/><circle cx="2.1" cy="8.8" r="1.4" fill="#ffe2ac"/>'

// 垂丝海棠：粉色宽漏斗
const F_HALL =
  '<path d="M-1.3 0Q-2 2.8 -3.6 5.2Q-4.4 6.4 -4.6 6.6Q-2.4 6 0 6.8Q2.4 6 4.6 6.6Q4.4 6.4 3.6 5.2Q2 2.8 1.3 0Z" fill="#f598a3" stroke="#be737b" stroke-width="0.7"/>' +
  '<ellipse cx="0" cy="6.4" rx="4.4" ry="1.5" fill="#ffc2b0" stroke="#be737b" stroke-width="0.64"/>' +
  '<ellipse cx="0" cy="6.2" rx="2" ry="1" fill="#be737b"/>' +
  '<path d="M-0.9 1.4Q-1.6 3.2 -2.6 5M0.9 1.4Q1.6 3.2 2.6 5" fill="none" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<path d="M-1.6 6.6Q-2.4 8.4 -2.6 9.8M0 6.8V10.4M1.6 6.6Q2.4 8.4 2.6 9.8" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<circle cx="-2.6" cy="9.8" r="1.4" fill="#ffe2ac"/><circle cx="0" cy="10.4" r="1.5" fill="#fff9e9"/><circle cx="2.6" cy="9.8" r="1.4" fill="#ffe2ac"/>'

// 凌霄：橙色大漏斗
const F_CAMPSIS =
  '<path d="M-1.5 0Q-2.4 3.2 -4.2 6Q-5 7.2 -5.2 7.4Q-2.6 6.8 0 7.6Q2.6 6.8 5.2 7.4Q5 7.2 4.2 6Q2.4 3.2 1.5 0Z" fill="#ffbc72" stroke="#cf8e59" stroke-width="0.7"/>' +
  '<ellipse cx="0" cy="7.2" rx="5" ry="1.7" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.7"/>' +
  '<ellipse cx="0" cy="7" rx="2.4" ry="1.1" fill="#cf8e59"/>' +
  '<path d="M-1 1.8Q-1.8 4 -3 5.8M1 1.8Q1.8 4 3 5.8" fill="none" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<path d="M-2 7.4Q-2.8 9.4 -3 11M0 7.6V11.6M2 7.4Q2.8 9.4 3 11" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<circle cx="-3" cy="11" r="1.4" fill="#ffe2ac"/><circle cx="0" cy="11.6" r="1.5" fill="#fff9e9"/><circle cx="3" cy="11" r="1.4" fill="#ffe2ac"/>'

// 炮仗花：窄橙金漏斗
const F_FIRE =
  '<path d="M-1 0Q-1.6 2.4 -2.6 4.8Q-3.2 5.8 -3.4 6Q-1.8 5.6 0 6.2Q1.8 5.6 3.4 6Q3.2 5.8 2.6 4.8Q1.6 2.4 1 0Z" fill="#f4be7e" stroke="#cf8e59" stroke-width="0.7"/>' +
  '<ellipse cx="0" cy="5.8" rx="3.2" ry="1.2" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<ellipse cx="0" cy="5.6" rx="1.6" ry="0.9" fill="#cf8e59"/>' +
  '<path d="M-0.7 1.2Q-1.3 3 -1.8 4.6M0.7 1.2Q1.3 3 1.8 4.6" fill="none" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<path d="M-1.2 6Q-1.8 7.6 -2 9M0 6.2V9.4M1.2 6Q1.8 7.6 2 9" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<circle cx="-2" cy="9" r="1.4" fill="#ffe2ac"/><circle cx="0" cy="9.4" r="1.4" fill="#fff9e9"/><circle cx="2" cy="9" r="1.4" fill="#ffe2ac"/>'

// 球兰：蜡质漏斗，中心与口沿全是 ≥1.2 半径的色块，无 r=0.7 细点；#fff9e9 仅 r≥1.4 高光
const F_HOYA =
  '<path d="M-1.6 0Q-2.4 3 -4.4 5.6Q-5.2 6.8 -5.2 7Q-2.6 6.4 0 7.2Q2.6 6.4 5.2 7Q5.2 6.8 4.4 5.6Q2.4 3 1.6 0Z" fill="#e7cdea" stroke="#be737b" stroke-width="0.7"/>' +
  '<ellipse cx="0" cy="6.8" rx="5" ry="1.8" fill="#ffe2ac" stroke="#be737b" stroke-width="0.7"/>' +
  '<circle cx="0" cy="6.6" r="1.8" fill="#ffc2b0" stroke="#be737b" stroke-width="0.64"/>' +
  '<circle cx="-2.6" cy="5.4" r="1.3" fill="#ffe2ac"/><circle cx="2.6" cy="5.4" r="1.3" fill="#ffe2ac"/>' +
  '<path d="M-1 2Q-1.6 4 -2.6 5.4M1 2Q1.6 4 2.6 5.4" fill="none" stroke="#9177aa" stroke-width="0.58"/>' +
  '<path d="M-2 7Q-2.8 9 -3 10.6M0 7.2V11M2 7Q2.8 9 3 10.6" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<circle cx="-3" cy="10.6" r="1.4" fill="#fff9e9"/><circle cx="0" cy="11" r="1.5" fill="#fff9e9"/><circle cx="3" cy="10.6" r="1.4" fill="#fff9e9"/>'

// 两枚未开蕾（局部原点为蕾心，绿萼同样随 --petiole 变量）
const BUD_PINK =
  '<ellipse cx="0" cy="0" rx="1.8" ry="2.6" fill="#f598a3" stroke="#be737b" stroke-width="0.64"/>' +
  '<path d="M-2 2Q0 4 2 2Q0 1 -2 2Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>'

const BUD_WARM =
  '<ellipse cx="0" cy="0" rx="1.6" ry="2.2" fill="#ffbc72" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<path d="M-1.8 2Q0 3.4 1.8 2Q0 1 -1.8 2Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>'

export const FLOWERS = [
  {
    name: '紫藤',
    verse: '走过同一架花影',
    // 总状密串：一根上举粗主轴 + 八条近水平短梗左右交错，八枚窄漏斗越近轴尖越小，顶端一枚蕾
    head:
      '<path d="M0 4Q-2.4 -4 -1 -11Q-1 -16 0 -19" fill="none" stroke="#9a7358" stroke-width="0.87"/>' +
      '<path d="M-1 -17Q-3 -17.6 -4.8 -17M-1 -15.2Q1.4 -15.8 3.6 -15M-1 -13.4Q-3.4 -14 -5.2 -13.2M-1 -11.6Q1.6 -12.2 3.8 -11.4M-1 -9.8Q-3.6 -10.4 -5.4 -9.6M-1 -8Q1.6 -8.6 3.8 -7.8M-1 -6.2Q-3.4 -6.8 -5.2 -6M-1 -4.4Q1.6 -5 3.6 -4.2" fill="none" stroke="#9a7358" stroke-width="0.58"/>' +
      '<path d="M-2 -12Q-4 -12.6 -4 -10.4Q-2.6 -11 -2 -12M0 -7Q2 -7.8 2 -5.8Q0.6 -6.6 0 -7" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<ellipse cx="0" cy="-18.6" rx="1.6" ry="1.4" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>' +
      '<g transform="translate(-4.8 -17) scale(.66)">' + F_VINE + '</g>' +
      '<g transform="translate(3.6 -15) scale(.68)">' + F_VINE + '</g>' +
      '<g transform="translate(-5.2 -13.2) scale(.7)">' + F_VINE + '</g>' +
      '<g transform="translate(3.8 -11.4) scale(.72)">' + F_VINE + '</g>' +
      '<g transform="translate(-5.4 -9.6) scale(.74)">' + F_VINE + '</g>' +
      '<g transform="translate(3.8 -7.8) scale(.76)">' + F_VINE + '</g>' +
      '<g transform="translate(-5.2 -6) scale(.78)">' + F_VINE + '</g>' +
      '<g transform="translate(3.6 -4.2) scale(.8)">' + F_VINE + '</g>' +
      CALYX_TEETH,
  },
  {
    name: '蓝花楹',
    verse: '蓝色花雨落在肩头',
    // 疏散圆锥：短主轴在 (0,-9) 分出七条上扬侧枝，角度宽、间距大，只挂七枚宽漏斗
    head:
      '<path d="M0 4Q-3 -2 0 -9" fill="none" stroke="#9a7358" stroke-width="0.81"/>' +
      '<path d="M0 -9Q-6 -11 -10 -13M0 -9Q-4 -14 -6 -18M0 -9Q0 -14 0 -19M0 -9Q4 -14 6 -18M0 -9Q6 -11 10 -13M0 -9Q-5 -8 -7 -7M0 -9Q5 -8 7 -7" fill="none" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M-5 -11Q-7 -10 -6 -8Q-4 -9 -5 -11M5 -11Q7 -10 6 -8Q4 -9 5 -11" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<ellipse cx="0" cy="-18.4" rx="1.6" ry="1.4" fill="#b6a8e5" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<g transform="translate(-10 -13) scale(.85)">' + F_JACARANDA + '</g>' +
      '<g transform="translate(-6 -18) scale(.8)">' + F_JACARANDA + '</g>' +
      '<g transform="translate(0 -19) scale(.8)">' + F_JACARANDA + '</g>' +
      '<g transform="translate(6 -18) scale(.8)">' + F_JACARANDA + '</g>' +
      '<g transform="translate(10 -13) scale(.85)">' + F_JACARANDA + '</g>' +
      '<g transform="translate(-7 -7) scale(.9)">' + F_JACARANDA + '</g>' +
      '<g transform="translate(7 -7) scale(.9)">' + F_JACARANDA + '</g>' +
      CALYX_SHEATH,
  },
  {
    name: '金链花',
    verse: '攒一串金色的日子',
    // 单条长链：顶端弯钩只垂下一条链，四层严格对生短梗、无第二条侧轴，链尾收一枚小蕾
    head:
      '<path d="M0 4Q-3 -5 0 -14Q2 -19 4 -17" fill="none" stroke="#9a7358" stroke-width="0.81"/>' +
      '<path d="M4 -17Q5 -10 3 -3" fill="none" stroke="#cf8e59" stroke-width="0.7"/>' +
      '<path d="M4 -15Q1 -15.6 -2 -15M4 -15Q6 -15.6 8.5 -15M4 -11.5Q1 -12 -2 -11.5M4 -11.5Q6 -12 8.5 -11.5M4 -8Q1 -8.6 -2 -8M4 -8Q6 -8.6 8.5 -8M3.6 -4.5Q0.8 -5 -2 -4.5M3.6 -4.5Q5.6 -5 8.2 -4.5" fill="none" stroke="#9a7358" stroke-width="0.58"/>' +
      '<path d="M1 -13Q-1 -13 -1 -11Q0.6 -11.6 1 -13M1 -6.4Q-1 -6.4 -1 -4.4Q0.6 -5 1 -6.4" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<g transform="translate(-2 -15) scale(.7)">' + F_LABURNUM + '</g>' +
      '<g transform="translate(8.5 -15) scale(.7)">' + F_LABURNUM + '</g>' +
      '<g transform="translate(-2 -11.5) scale(.72)">' + F_LABURNUM + '</g>' +
      '<g transform="translate(8.5 -11.5) scale(.72)">' + F_LABURNUM + '</g>' +
      '<g transform="translate(-2 -8) scale(.75)">' + F_LABURNUM + '</g>' +
      '<g transform="translate(8.5 -8) scale(.75)">' + F_LABURNUM + '</g>' +
      '<g transform="translate(-2 -4.5) scale(.78)">' + F_LABURNUM + '</g>' +
      '<g transform="translate(8.2 -4.5) scale(.78)">' + F_LABURNUM + '</g>' +
      '<ellipse cx="3" cy="-2" rx="1.5" ry="1.5" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
      CALYX_NAKED,
  },
  {
    name: '垂丝海棠',
    verse: '春天在你眉梢',
    // 多梗散垂：短共梗到 (0,-14) 后分出六根角度各异的细长垂梗，只悬四朵两蕾，疏而极散
    head:
      '<path d="M0 4Q-1.4 -5 0 -14" fill="none" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M0 -14Q-5 -19 -10.5 -12M0 -14Q-3 -19 -4 -8M0 -14Q5 -19 10.5 -12M0 -14Q3 -19 4 -7M0 -14Q-8 -18 -13 -15M0 -14Q8 -18 13 -15" fill="none" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M-3 -15Q-6 -14 -5 -12Q-3 -13 -3 -15M3 -15Q6 -14 5 -12Q3 -13 3 -15" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<g transform="translate(-10.5 -12) scale(.8)">' + F_HALL + '</g>' +
      '<g transform="translate(10.5 -12) scale(.8)">' + F_HALL + '</g>' +
      '<g transform="translate(-4 -8) scale(.9)">' + F_HALL + '</g>' +
      '<g transform="translate(4 -7) scale(.9)">' + F_HALL + '</g>' +
      '<g transform="translate(-13 -15) scale(.8)">' + BUD_PINK + '</g>' +
      '<g transform="translate(13 -15) scale(.8)">' + BUD_PINK + '</g>' +
      CALYX_BOWL,
  },
  {
    name: '曼陀罗',
    verse: '月下留一盏灯',
    // 单朵大喇叭：一根弯钩梗只悬一枚大喇叭，圆滑无齿口沿、五根长蕊，无任何重复小花组件
    head:
      '<path d="M0 4Q5 -3 6 -10Q6 -15 2 -17" fill="none" stroke="#9a7358" stroke-width="0.81"/>' +
      '<path d="M-2 -17Q2 -14 6 -17Q4 -19 2 -17Q0 -19 -2 -17Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M-1 -6Q-4 -4 -4 -1Q-2 -3 -1 -6M5 -6Q8 -4 8 -1Q6 -3 5 -6" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<path d="M0 -17Q-1 -12 -4 -6Q-6 -3 -7 -2Q2 0 10 -2Q9 -3 7 -6Q4 -12 4 -17Z" fill="#ffe2ac" stroke="#9a7358" stroke-width="0.81"/>' +
      '<ellipse cx="1.5" cy="-2" rx="9" ry="2.6" fill="#e7cdea" stroke="#9177aa" stroke-width="0.75"/>' +
      '<ellipse cx="1.5" cy="-2.6" rx="4.6" ry="1.5" fill="#b6a8e5"/>' +
      '<path d="M0 -15Q-1 -10 -3 -5M2 -15Q2 -10 1 -6M4 -15Q5 -10 6 -5" fill="none" stroke="#9177aa" stroke-width="0.7"/>' +
      '<path d="M-3 -2Q-4 0 -4.6 2M0 -2Q0 0 -0.4 2.4M1.5 -2Q1.5 0 1.6 2.6M3 -2Q3.6 0 4.2 2M6 -2Q7 0 7.6 1.6" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<circle cx="-4.6" cy="2" r="1.4" fill="#fff9e9"/><circle cx="-0.4" cy="2.4" r="1.4" fill="#ffe2ac"/><circle cx="1.6" cy="2.6" r="1.5" fill="#fff9e9"/><circle cx="4.2" cy="2" r="1.4" fill="#ffe2ac"/><circle cx="7.6" cy="1.6" r="1.4" fill="#fff9e9"/>' +
      CALYX_TEETH,
  },
  {
    name: '凌霄',
    verse: '陪你爬到更高的地方',
    // 聚伞三分支：主轴在 (0,-12) 一次分三岔，三枚大漏斗宽距悬垂、另两枚蕾，留白最大
    head:
      '<path d="M0 4Q1.6 -4 0 -12" fill="none" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M0 -12Q-5 -13 -9 -12M0 -12Q0 -15 0 -16M0 -12Q5 -13 9 -12M-3 -12Q-5 -16 -5 -18M3 -12Q5 -16 5 -18" fill="none" stroke="#9a7358" stroke-width="0.64"/>' +
      '<path d="M-3 -11Q-5 -10 -4 -8Q-2 -9 -3 -11M3 -11Q5 -10 4 -8Q2 -9 3 -11" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<g transform="translate(-5 -18) scale(.85)">' + BUD_WARM + '</g>' +
      '<g transform="translate(5 -18) scale(.85)">' + BUD_WARM + '</g>' +
      '<g transform="translate(-9 -12) scale(.9)">' + F_CAMPSIS + '</g>' +
      '<g transform="translate(0 -16) scale(.95)">' + F_CAMPSIS + '</g>' +
      '<g transform="translate(9 -12) scale(.9)">' + F_CAMPSIS + '</g>' +
      CALYX_CUP,
  },
  {
    name: '炮仗花',
    verse: '今天也值得庆祝',
    // 伞冠并悬：一道横向伞冠下垂五条近乎平行的竖梗，五枚窄漏斗等距成束垂下
    head:
      '<path d="M0 4Q-1.4 -5 0 -16" fill="none" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M0 -16Q-6 -19 -10 -16.5M0 -16Q6 -19 10 -16.5" fill="none" stroke="#9a7358" stroke-width="0.7"/>' +
      '<path d="M-10 -16.5Q-7 -15 -4.5 -15.5M0 -16Q-2 -15 -4.5 -15.5M0 -16Q2 -15 4.5 -15.5M10 -16.5Q7 -15 4.5 -15.5" fill="none" stroke="#9a7358" stroke-width="0.58"/>' +
      '<path d="M-10 -16.5V-12M-4.5 -15.5V-11.5M0 -16V-11M4.5 -15.5V-11.5M10 -16.5V-12" fill="none" stroke="#cf8e59" stroke-width="0.7"/>' +
      '<path d="M-6 -17Q-8 -15 -6 -13.6Q-4 -15 -6 -17M6 -17Q8 -15 6 -13.6Q4 -15 6 -17" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<g transform="translate(-10 -12) scale(.78)">' + F_FIRE + '</g>' +
      '<g transform="translate(-4.5 -11.5) scale(.85)">' + F_FIRE + '</g>' +
      '<g transform="translate(0 -11) scale(.9)">' + F_FIRE + '</g>' +
      '<g transform="translate(4.5 -11.5) scale(.85)">' + F_FIRE + '</g>' +
      '<g transform="translate(10 -12) scale(.78)">' + F_FIRE + '</g>' +
      CALYX_SHEATH,
  },
  {
    name: '球兰',
    verse: '牵手就是团圆',
    // 伞形球：一根短梗顶端散出六条伞辐，六枚大蜡漏斗沿圆弧排成下垂小球，靠悬垂形态而非密集小星
    head:
      '<path d="M0 4Q2.4 -4 0 -12Q-1 -16 0 -18" fill="none" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M0 -18Q-4 -17 -7 -14M0 -18Q4 -17 7 -14M0 -18Q-6 -14 -8 -8M0 -18Q6 -14 8 -8M0 -18Q-2 -13 -2 -9M0 -18Q2 -13 2 -9" fill="none" stroke="#9a7358" stroke-width="0.64"/>' +
      '<circle cx="0" cy="-18" r="1.6" fill="#ffe2ac" stroke="#be737b" stroke-width="0.64"/>' +
      '<g transform="translate(-7 -14) scale(.9)">' + F_HOYA + '</g>' +
      '<g transform="translate(0 -16) scale(.9)">' + F_HOYA + '</g>' +
      '<g transform="translate(7 -14) scale(.9)">' + F_HOYA + '</g>' +
      '<g transform="translate(-8 -8) scale(.9)">' + F_HOYA + '</g>' +
      '<g transform="translate(0 -8) scale(.9)">' + F_HOYA + '</g>' +
      '<g transform="translate(8 -8) scale(.9)">' + F_HOYA + '</g>' +
      CALYX_NAKED,
  },
]
