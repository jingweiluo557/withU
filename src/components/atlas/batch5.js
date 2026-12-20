// Hand-drawn flower heads, aligned to the existing garden stems.
// 与 gardenArt.js 的 bud()/artIcon()/shoot() 同坐标系：茎接点 (0,4)，向上到 y≈-18..-20，
// x∈[-15,15]、y∈[-20,5]；每朵都有收口花萼连到 y≈4。
// 专属口型：本批小花一律「五齿筒 + 吐出花柱」，齿深与是否外翻逐朵不同；
// 穗身靠剪影与缺口区分：光滑圆柱 / 阶梯塔 / 疏节细茎 / 弯鞭 / 锯齿绒棒 /
// 弯散花枝 / 高直大花轴 / 单侧偏细尖穗。小花 scale≥.65、点状蕊 r≥1.2。
// 关键脉纹用不透明 #cf8e59 / #9177aa（1.0–1.2），花萼叶用 var(--petiole,#6b8e5a)，
// #fff9e9 只作高光，蓝紫系靠剪影与暖色描边锚点而非色相区分。
export const BATCH = 5
export const SHAPE = '穗状'

// 风信子：深齿、明显外翻的五齿筒铃，花柱吐出筒口（局部原点为铃心）
const HYA_BELL =
  '<path d="M-3 3Q-3.6 -1 -3 -3L3 -3Q3.6 -1 3 3Q0 4.4 -3 3Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.7"/>' +
  '<path d="M-3 -3Q-6 -5 -6 -7Q-3.6 -6 -2 -3Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M-2 -3Q-3.4 -6 -2.6 -7.4Q-0.8 -5.6 -0.6 -3Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M-1 -3Q-1.4 -7 0 -7.6Q1.4 -7 1 -3Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M0.6 -3Q0.8 -5.6 2.6 -7.4Q3.4 -6 2 -3Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M2 -3Q3.6 -6 6 -7Q6 -5 3 -3Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M0 1Q1 -2 1 -5.4" fill="none" stroke="#9a7358" stroke-width="0.67"/>' +
  '<circle cx="1" cy="-5.4" r="1.4" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<circle cx="0" cy="-1" r="1.5" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<path d="M-2.2 2Q-2.6 -1 -2.2 -3M2.2 2Q2.6 -1 2.2 -3" fill="none" stroke="#cf8e59" stroke-width="0.64"/>'

// 风信子最下两枚：开口朝下外翻，露出两根长蕊与花柱
const HYA_DROOP =
  '<path d="M-3 -4Q-3.6 0 -3 2.2L3 2.2Q3.6 0 3 -4Q0 -5 -3 -4Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.7"/>' +
  '<path d="M-3 2.2Q-6 4.2 -6 6Q-3.6 5 -2 2.2Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M-2 2.2Q-3.4 5 -2.6 6.4Q-0.8 4.6 -0.6 2.2Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M-1 2.2Q-1.4 6 0 6.6Q1.4 6 1 2.2Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M0.6 2.2Q0.8 4.6 2.6 6.4Q3.4 5 2 2.2Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M2 2.2Q3.6 5 6 6Q6 4 3 2.2Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M0 -1Q1 4 1 7" fill="none" stroke="#9a7358" stroke-width="0.67"/>' +
  '<circle cx="1" cy="7" r="1.3" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<path d="M-1 -1Q-4 3 -5.4 6.6M1 -1Q4 3 5.4 6.2" fill="none" stroke="#9a7358" stroke-width="0.64"/>' +
  '<circle cx="-5.4" cy="6.6" r="1.3" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<circle cx="5.4" cy="6.2" r="1.3" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<circle cx="0" cy="1" r="1.4" fill="#ffbc72" stroke="#cf8e59" stroke-width="0.58"/>'

// 羽扇豆：蝶形旗瓣与两翼 + 浅齿不外翻的五齿筒 + 吐出花柱
const LUP_FLORET =
  '<path d="M0 -2C-4 -3 -5.4 -7 -3.4 -8.4Q-1 -9 0 -6Q1 -9 3.4 -8.4C5.4 -7 4 -3 0 -2Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.67"/>' +
  '<path d="M0 -2Q-4 -2 -5 0.6Q-3 3 0 1Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M0 -2Q4 -2 5 0.6Q3 3 0 1Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M-2.6 3Q-3 -1 -2.6 -3L2.6 -3Q3 -1 2.6 3Q0 4 -2.6 3Z" fill="#ffe2ac" stroke="#cf8e59" stroke-width="0.7"/>' +
  '<path d="M-2.6 -3L-2 -4.6L-0.8 -3.2L0 -4.8L0.8 -3.2L2 -4.6L2.6 -3Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.61"/>' +
  '<path d="M0 1Q0.8 -2 0.8 -5.4" fill="none" stroke="#9a7358" stroke-width="0.64"/>' +
  '<circle cx="0.8" cy="-5.4" r="1.3" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<circle cx="0" cy="-2" r="1.4" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<path d="M-2 2Q-2.4 -1 -2 -3M2 2Q2.4 -1 2 -3" fill="none" stroke="#cf8e59" stroke-width="0.64"/>'

// 羽扇豆：大掌状裂叶（左），五枚指状裂片自 (-7,0) 放射
const LUP_PALM_L =
  '<path d="M-7 0Q-10 -3 -13.4 -5Q-11.4 -1.6 -7.6 1Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
  '<path d="M-7 0Q-11 -0.6 -13.8 -1Q-10.6 1.6 -7.4 1.2Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
  '<path d="M-7 0Q-10 2 -12.4 3.4Q-9 3 -6.6 1.2Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
  '<path d="M-7 0Q-9 -3.4 -10.4 -6.2Q-8 -3.4 -6.4 -0.8Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
  '<path d="M-7 0Q-8.4 2 -9 3.8Q-6.4 2.6 -6.4 0.8Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
  '<circle cx="-7" cy="0" r="1.3" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.58"/>'

// 羽扇豆：大掌状裂叶（右），与左侧镜像
const LUP_PALM_R =
  '<path d="M7 0Q10 -3 13.4 -5Q11.4 -1.6 7.6 1Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
  '<path d="M7 0Q11 -0.6 13.8 -1Q10.6 1.6 7.4 1.2Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
  '<path d="M7 0Q10 2 12.4 3.4Q9 3 6.6 1.2Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
  '<path d="M7 0Q9 -3.4 10.4 -6.2Q8 -3.4 6.4 -0.8Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
  '<path d="M7 0Q8.4 2 9 3.8Q6.4 2.6 6.4 0.8Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
  '<circle cx="7" cy="0" r="1.3" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.58"/>'

// 薰衣草：浅齿不外翻的五齿短筒 + 吐出花柱，暖色蕊头作夜间锚点
const LAV_BUD =
  '<path d="M-2.4 2.2Q-2.8 -1 -2.4 -2.6L2.4 -2.6Q2.8 -1 2.4 2.2Q0 3 -2.4 2.2Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.67"/>' +
  '<path d="M-2.4 -2.6L-1.8 -4L-0.8 -2.8L0 -4.2L0.8 -2.8L1.8 -4L2.4 -2.6Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.61"/>' +
  '<path d="M0 0.6Q0.6 -2 0.6 -4.4" fill="none" stroke="#9a7358" stroke-width="0.64"/>' +
  '<circle cx="0.6" cy="-4.4" r="1.3" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<path d="M-2 1.6Q-2.2 -1 -2 -2.4M2 1.6Q2.2 -1 2 -2.4" fill="none" stroke="#cf8e59" stroke-width="0.61"/>'

// 薰衣草：一轮轮生（对生苞片 + 短梗 + 两枚小筒），节距疏、留白大
const LAV_WHORL =
  '<path d="M0 -2Q-4.4 -5 -5.2 -2Q-3 0 0 1M0 -2Q4.4 -5 5.2 -2Q3 0 0 1" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
  '<path d="M0 0L-3.2 0M0 0L3.2 -1" fill="none" stroke="#9a7358" stroke-width="0.64"/>' +
  '<g transform="translate(-3.2 0) scale(.75)">' + LAV_BUD + '</g>' +
  '<g transform="translate(3.2 -1) scale(.7)">' + LAV_BUD + '</g>' +
  '<circle cx="0" cy="0" r="1.3" fill="#8dbee1" stroke="#cf8e59" stroke-width="0.58"/>'

// 蛇鞭菊：深齿、五齿全外张的筒花 + 高挑花柱
const LIA_TUBE =
  '<path d="M-2.6 3Q-3 -1 -2.4 -3.4L2.4 -3.4Q3 -1 2.6 3Q0 4 -2.6 3Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.7"/>' +
  '<path d="M-2.4 -3.4Q-5 -6 -6 -7.4Q-2.6 -6.4 -1.2 -3.4Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M-1.2 -3.4Q-2.6 -7 -1.4 -8.4Q0.2 -6 -0.2 -3.4Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M-0.2 -3.4Q0 -7.4 0.8 -8.4Q2 -6.6 1.2 -3.4Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M1.2 -3.4Q2.4 -6.4 4.4 -8Q4.6 -5.6 2.4 -3.4Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M2.4 -3.4Q4.6 -5 6 -6.6Q5.4 -3.8 2.6 -3.4Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.64"/>' +
  '<path d="M0 1Q1 -4 1 -9.2" fill="none" stroke="#9a7358" stroke-width="0.7"/>' +
  '<circle cx="1" cy="-9.2" r="1.4" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<circle cx="0" cy="-2" r="1.3" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<path d="M-2 2Q-2.4 -1 -2 -3.2M2 2Q2.4 -1 2 -3.2" fill="none" stroke="#cf8e59" stroke-width="0.64"/>'

// 毛蕊花：五枚深裂平展瓣（全外翻）+ 短花柱
const MUL_FLOWER =
  '<path d="M0 -4.6Q-2.2 -6.6 0 -7.6Q2.2 -6.6 2.2 -4.4Q5 -5.6 6 -2.6Q7 0 3.6 1Q3.8 4 0 3.6Q-3.8 4 -3.6 1Q-7 0 -6 -2.6Q-5 -5.6 -2.2 -4.4Q-2.2 -6.6 0 -4.6Z" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.7"/>' +
  '<path d="M0 -4V-2M3.2 -2L1.6 -0.8M2.2 2L1 1M-2.2 2L-1 1M-3.2 -2L-1.6 -0.8" fill="none" stroke="#cf8e59" stroke-width="0.61"/>' +
  '<circle cx="0" cy="-0.8" r="1.8" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<path d="M0 -0.8Q1 -4 1 -7.6" fill="none" stroke="#9a7358" stroke-width="0.67"/>' +
  '<circle cx="1" cy="-7.6" r="1.3" fill="#fff9e9" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<circle cx="-1.8" cy="-1.6" r="1.3" fill="#f4be7e"/><circle cx="1.8" cy="0" r="1.3" fill="#ffbc72"/>'

// 一枝黄花：金色小头状花，五枚浅齿圆冠 + 吐出花柱（无密集细芒）
const GOLD_HEAD =
  '<path d="M0 -3.6Q-1.6 -5 0 -6Q1.6 -5 1.6 -3.4Q4 -4.4 4.6 -1.8Q5 0.6 2.4 1Q2.6 3.8 0 3.4Q-2.6 3.8 -2.4 1Q-5 0.6 -4.6 -1.8Q-4 -4.4 -1.6 -3.4Q-1.6 -5 0 -3.6Z" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.67"/>' +
  '<circle cx="0" cy="0" r="1.7" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.61"/>' +
  '<path d="M0 0.6Q0.6 -2 0.6 -5.4" fill="none" stroke="#9a7358" stroke-width="0.64"/>' +
  '<circle cx="0.6" cy="-5.4" r="1.3" fill="#fff9e9" stroke="#cf8e59" stroke-width="0.58"/>'

// 蜀葵：五枚宽圆深裂大瓣 + 筒口五浅齿 + 明显蕊柱
const HOL_FLOWER =
  '<path d="M-3.4 -2Q-6.6 -8.6 0 -9.4Q6.6 -8.6 3.4 -2Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.7"/>' +
  '<path d="M2.6 -3Q8.6 -6.4 9 -0.8Q6 3.4 2.4 0.8Z" fill="#f598a3" stroke="#be737b" stroke-width="0.7"/>' +
  '<path d="M2.4 0.8Q7.4 3 5 7.6Q0.6 8.4 -1 2.8Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.7"/>' +
  '<path d="M-2.4 0.8Q-7.4 3 -5 7.6Q-0.6 8.4 1 2.8Z" fill="#f598a3" stroke="#be737b" stroke-width="0.7"/>' +
  '<path d="M-2.6 -3Q-8.6 -6.4 -9 -0.8Q-6 3.4 -2.4 0.8Z" fill="#ffc2b0" stroke="#be737b" stroke-width="0.7"/>' +
  '<path d="M-3.4 -1Q-3.6 2 -2.6 3.4L2.6 3.4Q3.6 2 3.4 -1Q0 -2 -3.4 -1Z" fill="#ffe2ac" stroke="#be737b" stroke-width="0.67"/>' +
  '<path d="M-3.4 -1L-2.6 -3.4L-1.2 -1.6L0 -3.8L1.2 -1.6L2.6 -3.4L3.4 -1Z" fill="#ffe29d" stroke="#be737b" stroke-width="0.61"/>' +
  '<circle cx="0" cy="0.6" r="2.2" fill="#ffe29d" stroke="#be737b" stroke-width="0.64"/>' +
  '<path d="M0 0.6Q1.4 3 0.6 5.4" fill="none" stroke="#9a7358" stroke-width="0.7"/>' +
  '<circle cx="0.6" cy="5.4" r="1.4" fill="#fff9e9" stroke="#be737b" stroke-width="0.58"/>' +
  '<circle cx="-1.8" cy="0.4" r="1.3" fill="#ffbf49"/><circle cx="1.8" cy="1" r="1.3" fill="#ffbf49"/>' +
  '<path d="M-4 -7Q0 -9.6 4 -7M4.6 -3Q8 -1 6.6 1.8M-4.6 -3Q-8 -1 -6.6 1.8" fill="none" stroke="#be737b" stroke-width="0.64"/>'

// 穗花婆婆纳：五枚不等浅齿（不外翻）+ 两根长蕊伸出穗身轮廓
const VER_FLORET =
  '<path d="M-3 2.6Q-3.4 -1 -2.8 -3L2.8 -3Q3.4 -1 3 2.6Q0 3.6 -3 2.6Z" fill="#8dbee1" stroke="#9177aa" stroke-width="0.7"/>' +
  '<path d="M-2.8 -3L-3.6 -5.6L-1.4 -3.4L0 -6.4L1.2 -3.4L3.2 -5.2L2.8 -3Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.61"/>' +
  '<circle cx="0" cy="-1" r="1.5" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.64"/>' +
  '<path d="M0 -1Q4 -3 8.4 -4.4M0 -1Q4.6 1.4 8.8 3.4" fill="none" stroke="#9a7358" stroke-width="0.67"/>' +
  '<circle cx="8.4" cy="-4.4" r="1.4" fill="#ffbf49" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<circle cx="8.8" cy="3.4" r="1.4" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
  '<path d="M-2.4 2Q-2.8 -1 -2.4 -2.8" fill="none" stroke="#cf8e59" stroke-width="0.64"/>'

export const FLOWERS = [
  {
    name: '风信子',
    verse: '春天寄来的回音',
    // 光滑粗短圆柱穗：只留一道纵向层缝；5 枚较大反卷铃螺旋错位，最下 2 枚开口朝下
    head:
      '<path d="M0 4Q-1 -6 0 -17.6" fill="none" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M-5 1Q-6.6 -7 -5.6 -16Q0 -19 5.6 -16Q6.6 -7 5 1Q0 4 -5 1Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.75"/>' +
      '<path d="M0 -17.4Q-0.8 -8 0 -0.6" fill="none" stroke="#cf8e59" stroke-width="0.67"/>' +
      '<path d="M-4 0Q-6 4 0 4Q6 4 4 0Q0 2 -4 0Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
      '<path d="M-4 0Q-9 -2 -11 -5Q-6 -3 -3 1M4 0Q9 -2 11 -5Q6 -3 3 1" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<ellipse cx="0" cy="-18" rx="1.6" ry="1.6" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.64"/>' +
      '<g transform="translate(-3.2 -12.8) scale(.78)">' + HYA_BELL + '</g>' +
      '<g transform="translate(3 -10.6) scale(.8)">' + HYA_BELL + '</g>' +
      '<g transform="translate(-3 -8.4) scale(.8)">' + HYA_BELL + '</g>' +
      '<g transform="translate(3.2 -6.2) scale(.78)">' + HYA_BELL + '</g>' +
      '<g transform="translate(-2.6 -4) scale(.75)">' + HYA_BELL + '</g>' +
      '<g transform="translate(-4.8 -2.8) scale(.75)">' + HYA_DROOP + '</g>' +
      '<g transform="translate(4.8 -2.6) scale(.75)">' + HYA_DROOP + '</g>',
  },
  {
    name: '羽扇豆',
    verse: '一路都有好风景',
    // 逐层跳宽的阶梯塔（四道明确缺口）+ 占比很大的两片掌状裂叶
    head:
      '<path d="M0 4V-19" fill="none" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M0 -19L1.6 -19L1.8 -14.5L3.6 -14.5L3.8 -9.6L6.4 -9.6L6.6 -4.4L9 -4.4L8.4 1Q0 4 -8.4 1L-9 -4.4L-6.6 -4.4L-6.4 -9.6L-3.8 -9.6L-3.6 -14.5L-1.8 -14.5L-1.6 -19Z" fill="#ffe2ac" stroke="#cf8e59" stroke-width="0.75"/>' +
      '<path d="M-1.8 -14.5Q0 -13 1.8 -14.5M-3.8 -9.6Q0 -8 3.8 -9.6M-6.6 -4.4Q0 -2.6 6.6 -4.4" fill="none" stroke="#cf8e59" stroke-width="0.67"/>' +
      '<path d="M-3 0Q-6 4 0 4Q6 4 3 0Q0 2 -3 0Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
      '<path d="M0 4Q-4 2 -7 0M0 4Q4 2 7 0" fill="none" stroke="#9a7358" stroke-width="0.64"/>' +
      LUP_PALM_L + LUP_PALM_R +
      '<ellipse cx="0" cy="-18" rx="1.4" ry="1.6" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.64"/>' +
      '<g transform="translate(-2.2 -13.4) scale(.66)">' + LUP_FLORET + '</g>' +
      '<g transform="translate(2.2 -13.4) scale(.66)">' + LUP_FLORET + '</g>' +
      '<g transform="translate(-4.6 -8.4) scale(.7)">' + LUP_FLORET + '</g>' +
      '<g transform="translate(0 -8.4) scale(.7)">' + LUP_FLORET + '</g>' +
      '<g transform="translate(4.6 -8.4) scale(.7)">' + LUP_FLORET + '</g>' +
      '<g transform="translate(-6.6 -3.2) scale(.72)">' + LUP_FLORET + '</g>' +
      '<g transform="translate(-2.2 -3.2) scale(.72)">' + LUP_FLORET + '</g>' +
      '<g transform="translate(2.2 -3.2) scale(.72)">' + LUP_FLORET + '</g>' +
      '<g transform="translate(6.6 -3.2) scale(.72)">' + LUP_FLORET + '</g>',
  },
  {
    name: '薰衣草',
    verse: '想把晚安留给你',
    // 细长疏穗：五节轮生、节距大留白多，顶端两片小旗与暖色蕊头作夜间锚点
    head:
      '<path d="M0 4Q-2 -6 1 -18" fill="none" stroke="#9a7358" stroke-width="0.78"/>' +
      '<path d="M0 4Q-1 -6 1 -17" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M-3 1Q-5 4 0 4Q5 4 3 1Q0 2 -3 1Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
      '<path d="M-3 1Q-8 0 -10 -3Q-6 -2 -2 1M3 1Q8 0 10 -3Q6 -2 2 1" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<g transform="translate(-0.4 -14.2) scale(.9)">' + LAV_WHORL + '</g>' +
      '<g transform="translate(-1 -10.8) scale(1)">' + LAV_WHORL + '</g>' +
      '<g transform="translate(-0.6 -7.4) scale(1.05)">' + LAV_WHORL + '</g>' +
      '<g transform="translate(0 -4) scale(1)">' + LAV_WHORL + '</g>' +
      '<g transform="translate(0.6 -0.6) scale(.9)">' + LAV_WHORL + '</g>' +
      '<path d="M1 -16V-18" fill="none" stroke="#9a7358" stroke-width="0.58"/>' +
      '<path d="M1 -18Q-1.6 -19.6 -3 -18.4Q-1 -16.4 1 -17Z" fill="#e7cdea" stroke="#cf8e59" stroke-width="0.67"/>' +
      '<path d="M1 -18Q3.6 -19.6 5 -18.8Q3 -16.4 1 -17Z" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.64"/>' +
      '<ellipse cx="1" cy="-18" rx="1.3" ry="1.4" fill="#ffe29d" stroke="#ffbf49" stroke-width="0.67"/>',
  },
  {
    name: '蛇鞭菊',
    verse: '并肩向远处走',
    // 细鞭状弯穗：深齿外张筒花 7 枚自顶向下渐小，鞭梢一枚未开苞
    head:
      '<path d="M0 4Q3 -6 -2 -13Q-4 -16 -2 -19" fill="none" stroke="#9a7358" stroke-width="0.81"/>' +
      '<path d="M0 4Q2 -6 -2 -12" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M-3 1Q-6 4 0 4Q6 4 3 1Q0 2 -3 1Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
      '<path d="M-3 1Q-8 0 -10 -3Q-6 -2 -2 1M3 1Q8 0 10 -3Q6 -2 2 1" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<path d="M-4 -11Q-6 -13 -7 -12Q-5 -10 -3 -10M4 -7Q6 -9 7 -8Q5 -6 3 -6M-3 -3Q-5 -5 -6 -4Q-4 -2 -2 -2" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<ellipse cx="-2.6" cy="-18" rx="1.3" ry="1.5" fill="#e7cdea" stroke="#9177aa" stroke-width="0.58"/>' +
      '<g transform="translate(-3.2 -11.5) scale(.72)">' + LIA_TUBE + '</g>' +
      '<g transform="translate(-0.6 -12) scale(.7)">' + LIA_TUBE + '</g>' +
      '<g transform="translate(-4 -8.8) scale(.78)">' + LIA_TUBE + '</g>' +
      '<g transform="translate(0.4 -8.4) scale(.72)">' + LIA_TUBE + '</g>' +
      '<g transform="translate(-2 -5.2) scale(.75)">' + LIA_TUBE + '</g>' +
      '<g transform="translate(2.8 -4.6) scale(.7)">' + LIA_TUBE + '</g>' +
      '<g transform="translate(0.6 -1.2) scale(.66)">' + LIA_TUBE + '</g>',
  },
  {
    name: '毛蕊花',
    verse: '给寻常日子镀层金',
    // 边缘明确锯齿的绒毛棒 + 锯齿尖绒簇，5 枚大五裂花错列，中心一道锯齿脉
    head:
      '<path d="M0 4Q0 -8 0 -18" fill="none" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M-4 -1L-7 -3L-4.6 -5L-7.4 -7L-5 -9L-7.6 -11L-5 -13L-6.8 -15L-3.8 -17Q0 -19.4 3.8 -17L6.8 -15L5 -13L7.6 -11L5 -9L7.4 -7L4.6 -5L7 -3L4 -1Q0 3 -4 -1Z" fill="#ffe2ac" stroke="#cf8e59" stroke-width="0.78"/>' +
      '<path d="M0 -16L-1.2 -12L0.8 -8L-1 -4L0 -1" fill="none" stroke="#cf8e59" stroke-width="0.67"/>' +
      '<circle cx="-7.4" cy="-7" r="1.3" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<circle cx="-7.6" cy="-11" r="1.3" fill="#f4be7e" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<circle cx="-6.8" cy="-15" r="1.3" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<circle cx="7.4" cy="-7" r="1.3" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<circle cx="7.6" cy="-11" r="1.3" fill="#f4be7e" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<circle cx="6.8" cy="-15" r="1.3" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<path d="M-4 0Q-7 4 0 4Q7 4 4 0Q0 2 -4 0Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
      '<path d="M-4 0Q-9 -1 -11 -4Q-7 -2 -3 1M4 0Q9 -1 11 -4Q7 -2 3 1" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<g transform="translate(0 -13) scale(.68)">' + MUL_FLOWER + '</g>' +
      '<g transform="translate(-3.6 -9.2) scale(.72)">' + MUL_FLOWER + '</g>' +
      '<g transform="translate(3.6 -8.4) scale(.72)">' + MUL_FLOWER + '</g>' +
      '<g transform="translate(-3.4 -4.6) scale(.74)">' + MUL_FLOWER + '</g>' +
      '<g transform="translate(3.4 -3.6) scale(.74)">' + MUL_FLOWER + '</g>',
  },
  {
    name: '一枝黄花',
    verse: '把阳光分你一半',
    // 向外弯散的金色花枝：主茎分出五条弓形小枝，枝上缀五齿小头状花
    head:
      '<path d="M0 4Q-1 -6 0 -16" fill="none" stroke="#9a7358" stroke-width="0.81"/>' +
      '<path d="M0 -2Q-6 -3 -10 -8M0 -5Q6 -6 10 -11M0 -9Q-5 -11 -8 -16M0 -12Q4 -14 7 -18M0 -14Q1 -17 1 -19" fill="none" stroke="#9a7358" stroke-width="0.7"/>' +
      '<path d="M-6 -5Q-8 -6 -8 -9M6 -8Q8 -9 8 -12" fill="none" stroke="#9a7358" stroke-width="0.58"/>' +
      '<path d="M-3 1Q-7 0 -10 -2Q-6 1 -2 3M3 1Q7 0 10 -2Q6 1 2 3" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<path d="M-3 0Q-6 4 0 4Q6 4 3 0Q0 2 -3 0Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
      '<g transform="translate(-6 -4.5) scale(.75)">' + GOLD_HEAD + '</g>' +
      '<g transform="translate(-9.4 -7.6) scale(.8)">' + GOLD_HEAD + '</g>' +
      '<g transform="translate(-8 -9.6) scale(.68)">' + GOLD_HEAD + '</g>' +
      '<g transform="translate(6 -7.4) scale(.75)">' + GOLD_HEAD + '</g>' +
      '<g transform="translate(9.4 -10.6) scale(.8)">' + GOLD_HEAD + '</g>' +
      '<g transform="translate(8 -12.4) scale(.68)">' + GOLD_HEAD + '</g>' +
      '<g transform="translate(-4.6 -12) scale(.75)">' + GOLD_HEAD + '</g>' +
      '<g transform="translate(-7.6 -14.8) scale(.7)">' + GOLD_HEAD + '</g>' +
      '<g transform="translate(4.2 -14) scale(.75)">' + GOLD_HEAD + '</g>' +
      '<g transform="translate(1 -15) scale(.68)">' + GOLD_HEAD + '</g>' +
      '<ellipse cx="-10.6" cy="-9" rx="1.3" ry="1.6" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>' +
      '<ellipse cx="10.4" cy="-12.6" rx="1.3" ry="1.6" fill="#ffe29d" stroke="#cf8e59" stroke-width="0.58"/>',
  },
  {
    name: '蜀葵',
    verse: '年年开在老地方',
    // 高直双线主轴：沿轴错列三朵大单花与短花梗，顶端几枚圆蕾
    head:
      '<path d="M-1 4Q-1.6 -8 -1 -19" fill="none" stroke="#9a7358" stroke-width="0.87"/>' +
      '<path d="M1 4Q1.6 -8 1 -19" fill="none" stroke="#cf8e59" stroke-width="0.64"/>' +
      '<path d="M-1 -5Q-6 -4 -8 -1Q-4 0 -1 -3M1 -11Q6 -10 8 -7Q4 -6 1 -9" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<path d="M-1 -3Q-2 -3 -3 -3.4M1 -9Q2 -9 3 -8.4M-1 -14Q-2 -14 -2.8 -12.4" fill="none" stroke="#9a7358" stroke-width="0.58"/>' +
      '<path d="M-3 0Q-6 4 0 4Q6 4 3 0Q0 2 -3 0Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
      '<g transform="translate(-2.8 -12.4) scale(.66)">' + HOL_FLOWER + '</g>' +
      '<g transform="translate(3 -8.4) scale(.7)">' + HOL_FLOWER + '</g>' +
      '<g transform="translate(-3 -3.4) scale(.7)">' + HOL_FLOWER + '</g>' +
      '<path d="M0 -16Q-2 -18 0 -19Q2 -18 0 -16Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<ellipse cx="1" cy="-17.8" rx="1.6" ry="1.7" fill="#f598a3" stroke="#be737b" stroke-width="0.58"/>' +
      '<ellipse cx="-1.6" cy="-18.2" rx="1.3" ry="1.3" fill="#ffc2b0" stroke="#be737b" stroke-width="0.58"/>' +
      '<ellipse cx="3.4" cy="-17.2" rx="1.3" ry="1.4" fill="#ffc2b0" stroke="#be737b" stroke-width="0.58"/>',
  },
  {
    name: '穗花婆婆纳',
    verse: '小小的事也记得',
    // 单侧偏向的细尖穗：穗身与轴一起右倾，6 朵浅齿蓝小花的两根长蕊伸出轮廓外
    head:
      '<path d="M0 4Q-2 -4 4 -19" fill="none" stroke="#9a7358" stroke-width="0.75"/>' +
      '<path d="M4 -19.4Q0.6 -15 -0.4 -9Q-1.6 -4 -2.4 0Q0 3 2.4 1Q4.4 -3 5.6 -9Q7.4 -15 4 -19.4Z" fill="#e7cdea" stroke="#9177aa" stroke-width="0.7"/>' +
      '<path d="M-2.4 -3Q-4.4 -5 -5.4 -3.6Q-3.4 -1.6 -2 -1.4M6 -6Q7.6 -8 8.6 -6.8Q6.8 -4.6 5.4 -4.6" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<path d="M-3 0Q-5 4 0 4Q5 4 3 0Q0 2 -3 0Z" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.7"/>' +
      '<path d="M-3 0Q-8 -1 -10 -4Q-6 -2 -2 1M3 0Q8 -1 10 -4Q6 -2 2 1" fill="var(--petiole,#6b8e5a)" stroke="#9a7358" stroke-width="0.58"/>' +
      '<ellipse cx="4" cy="-18.2" rx="1.3" ry="1.3" fill="#b6a8e5" stroke="#9177aa" stroke-width="0.58"/>' +
      '<g transform="translate(3.4 -15.2) scale(.7)">' + VER_FLORET + '</g>' +
      '<g transform="translate(1.8 -12) scale(.72)">' + VER_FLORET + '</g>' +
      '<g transform="translate(3.4 -8.6) scale(.74)">' + VER_FLORET + '</g>' +
      '<g transform="translate(2 -5.2) scale(.72)">' + VER_FLORET + '</g>' +
      '<g transform="translate(3.6 -2.2) scale(.7)">' + VER_FLORET + '</g>' +
      '<g transform="translate(1 -0.2) scale(.66)">' + VER_FLORET + '</g>' +
      '<path d="M3.4 -13.2Q5.6 -15.6 8.4 -15.4" fill="none" stroke="#cf8e59" stroke-width="0.7"/>',
  },
]
