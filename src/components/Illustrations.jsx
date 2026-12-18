import { moodById } from '../lib/diary.js'
import creamMoods from '../assets/moods/cream.webp'
import gingerMoods from '../assets/moods/ginger.webp'
import happyCats from '../assets/moods/happy.webp'

export function TomatoTimer(){
  return <g stroke="#ae5854">
    <path d="M20 11C7 5 1 22 10 31Q14 35 20 33Q28 36 33 28C40 14 28 6 20 11Z" fill="#f39a8b"/>
    <path d="M11 9L18 10L21 5L22 10L29 8L24 13L26 16L20 14L15 16L16 13Z" fill="#98b68a" stroke="#738660"/>
    <path d="M7 22Q21 25 34 22M14 23V26M20 24V28M26 23V26"/>
    <path d="M11 18L13 15" stroke="#fff1de" strokeWidth="3"/>
  </g>
}

// The home card uses just the two cat heads, without the diary's crayon swatches.
export function HappyCat({ variant }) {
  return <svg width="32" height="32" viewBox={variant === 'ginger' ? '1 0 1 1' : '0 0 1 1'}
    role="img" aria-label="开心" overflow="hidden">
    <image href={happyCats} width="2" height="1"/>
  </svg>
}

// Each square in the 4 × 2 sheets contains one illustration, without a text label.
const moodTiles = {
  happy: [0, 0], excited: [1, 0], calm: [2, 0], sad: [3, 0],
  angry: [0, 1], annoyed: [1, 1], tired: [2, 1], bored: [3, 1],
}

export function MoodFace({ mood = 'happy', variant = 'cream', size = 48, className = '' }) {
  const info = moodById(mood)
  const [column, row] = moodTiles[info.id]
  const sheet = variant === 'ginger' ? gingerMoods : creamMoods
  return <svg width={size} height={size} viewBox={`${column} ${row} 1 1`}
    className={`mood-face ${className}`} data-mood={info.id} role="img" aria-label={info.label} overflow="hidden">
    <image href={sheet} width="4" height="2"/>
  </svg>
}

export function CatAvatar({ label, variant = 'cream', size = 54, className = '', asleep=false, garden=false }) {
  const ginger = variant === 'ginger'
  if(garden) return <svg width={size} height={size} viewBox="0 0 80 80" className="cat-avatar garden-cat" role="img" aria-label={label+'的'+(ginger?'橘猫':'奶油猫')+'头像'}>
    <circle cx="40" cy="40" r="39" fill={ginger?'#f8e7ce':'#e9ecd9'}/>
    <g transform={`translate(40 42) rotate(${ginger?5:-5})`} strokeLinejoin="round" strokeLinecap="round">
      <path d="M-25-3Q-26-17-23-26Q-21-29-9-18Q0-20 9-18Q22-30 23-25Q26-20 25-3C34 31-34 30-25-3Z" fill={ginger?'#efbd7e':'#fffbef'} stroke="#92694c" strokeWidth="1.7"/>
      <path d="M-21-21L-13-15L-21-10ZM20-21L14-15L21-10Z" fill="#f3aa96"/>
      {ginger && <path d="M-6-17l1 6m6-7v8m6-7-1 5M-24-3l5 2m43-2-5 2" fill="none" stroke="#d89456" strokeWidth="2.9"/>}
      {[-15,15].map(x=><ellipse key={x} cx={x} cy="7" rx="5" ry="2.8" fill="#f3a396"/>)}
      <g fill="none" stroke="#815840" strokeWidth="1.8">
        <path d={asleep?'M-15 1q4 5 8 0M7 1q4 5 8 0':'M-15 3q4-6 8 0M7 3q4-6 8 0'}/>
        <path d="M-5 8q2 4 5 0 3 4 5 0M-24 3l-7-1m7 6-6 2m55-7 5-2m-6 7 6 1"/>
      </g>
      <path d="M-3 5Q0 4 3 5L0 8Z" fill="#af705b"/>
    </g>
  </svg>
  return <svg width={size} height={size} viewBox="0 0 80 80" className={`cat-avatar ${className}`} role="img" aria-label={(label || (ginger?'他':'我'))+'的'+(ginger?'橘猫':'奶油猫')+'头像'}>
    <circle cx="40" cy="40" r="39" fill={ginger ? '#efdfcf' : '#e9e8dc'}/>
    <path d="M15 46 16 19q1-6 7-1l13 10h12l12-11q6-4 6 3l1 27q1 22-27 23C20 69 12 61 15 46Z" fill={ginger ? '#d8a16d' : '#faf3e4'} stroke="#806754" strokeWidth="1.4"/>
    <path d="m20 24 1 14 10-6m29-8-1 14-9-6" fill="#e7b5a4"/>
    {ginger && <g stroke="#b37e50" fill="none" strokeWidth="3" strokeLinecap="round"><path d="m35 29 1 8m8-9-1 8m-25 9 7 2m32 0 7-2"/></g>}
    <g stroke="#705b4b" strokeWidth="1.7" strokeLinecap="round" fill="none"><path d={asleep?'M26 45q4 5 9 0m12 0q4 5 9 0':'M27 47q4-5 8 0m12 0q4-5 8 0'}/><path d="M40 54v4m-6-1q2 5 6 1 4 4 7-1M20 54l-8-2m8 6-8 1m48-5 8-2m-8 6 8 1"/></g>
    <path d="m36 52 4 4 4-4Z" fill="#ba8b86"/>
    <g fill="#e3a69c" opacity=".7"><ellipse cx="25" cy="53" rx="5" ry="2.5"/><ellipse cx="55" cy="53" rx="5" ry="2.5"/></g>
  </svg>
}

export function Flower({ className = '' }) {
  return <svg className={className} viewBox="0 0 60 95" fill="none" aria-hidden="true"><path d="M29 91q7-32 1-60M31 65Q8 66 14 49q15 0 17 16m0 12q24-7 21-21-19 2-21 21" stroke="#899b75" strokeWidth="2" fill="#b4bda0"/><path d="M29 28C7 40 1 16 19 14 14-7 39-3 38 13c21-6 27 16 8 20-7 20-27 14-17-5Z" fill="#e6a4a8"/><circle cx="31" cy="22" r="7" fill="#f4db9e"/></svg>
}

export function LetterScene() {
  return <svg className="letter-scene" viewBox="0 0 440 300" fill="none" aria-label="两只小猫藏在写满爱意的信封里，旁边放着小花与咖啡" role="img">
    <defs><pattern id="paper-lines" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 19h20" stroke="#e6d5c4" strokeWidth=".6"/></pattern><filter id="soft-shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="7" stdDeviation="6" floodColor="#947258" floodOpacity=".12"/></filter></defs>
    <ellipse cx="228" cy="267" rx="140" ry="14" fill="#d4bda7" opacity=".12"/>
    <g stroke="#c7956e" strokeWidth="1.5" strokeLinecap="round"><path d="m54 103 4-8 4 8m-8-4h8M359 53l3-6 3 6m-6-3h6m26 94 4-9 4 9m-8-5h8"/><path d="m93 47 3 6 7 1-5 5 1 7-6-3-6 3 2-7-5-5 7-1Z" fill="#ead7aa" stroke="none"/></g>
    <path d="M68 191Q22 155 35 111q21 17 19 42-3-28 14-40 15 24 1 51 14-17 25-13-1 29-26 40Z" fill="#c0c5a6"/>
    <path d="m67 193-18-56m13 39 12-30" stroke="#8e9a79" strokeWidth="1.5"/>
    <g transform="translate(302 145) rotate(12)"><path d="M29 53q16-36 2-80m3 64q17-20 36-19M34 22Q14 11 7-10" stroke="#8d9f7c" strokeWidth="2"/><path d="M32 40q-21-2-20-19 20 0 20 19m9-15q21 5 25-13-21-2-25 13" fill="#b4bea0"/>
      <g fill="#dba5a4"><path d="M30-20c-24 7-23-16-9-18-4-21 20-21 23-7 19-11 30 11 12 20 9 19-14 28-21 11Z"/><path d="M66 14c-16 4-18-11-8-15-3-12 12-16 17-6 13-6 19 9 8 15 3 12-12 16-17 6Z"/></g><circle cx="35" cy="-30" r="7" fill="#eed29d"/><circle cx="70" cy="4" r="4" fill="#eed29d"/>
    </g>
    <g filter="url(#soft-shadow)" transform="rotate(-7 220 180)">
      <path d="m109 136 111-82 116 82-7 124H115Z" fill="#d8b598" stroke="#ba967b" strokeWidth="1.2"/>
      <path d="m132 72 175 7-5 145-177-8Z" fill="#fffaf0" stroke="#e6d8c5"/>
      <path d="m143 94 149 6-4 99-150-7Z" fill="url(#paper-lines)"/>
      <text x="168" y="108" fill="#a38570" fontFamily="Georgia, serif" fontStyle="italic" fontSize="14" transform="rotate(5 168 108)">my favorite place</text>
      <text x="178" y="130" fill="#a38570" fontFamily="Georgia, serif" fontStyle="italic" fontSize="14" transform="rotate(5 178 130)">is next to you.</text>
      <g transform="translate(141 120) rotate(4)"><path d="m0 37 3-42 22 21q12-4 25 0L68 0l4 42q1 30-36 29C11 71-5 59 0 37Z" fill="#f8eddc" stroke="#9f8771" strokeWidth="1.5"/><path d="m9 8 1 19 11-7m39-10-2 18-9-7" fill="#e7b9aa"/><path d="M17 40q5-5 10 0m19-1q5-5 10 0m-22 9 5 4 5-4m-5 4v5m-7-1q3 5 7 1 5 4 8-1" stroke="#7f6c5b" strokeWidth="1.7" strokeLinecap="round"/><ellipse cx="14" cy="48" rx="6" ry="3" fill="#e5b4a9"/><ellipse cx="59" cy="47" rx="6" ry="3" fill="#e5b4a9"/></g>
      <g transform="translate(216 117) rotate(9)"><path d="m0 37 3-42 22 21q12-4 25 0L68 0l4 42q1 30-36 29C11 71-5 59 0 37Z" fill="#d6a172" stroke="#a47e5e" strokeWidth="1.5"/><path d="m9 8 1 19 11-7m39-10-2 18-9-7" fill="#dfb09a"/><path d="m31 17 1 10m10-10-1 10M17 40q5-5 10 0m19-1q5-5 10 0m-22 9 5 4 5-4m-5 4v5m-7-1q3 5 7 1 5 4 8-1" stroke="#805f47" strokeWidth="1.7" strokeLinecap="round"/><ellipse cx="14" cy="48" rx="6" ry="3" fill="#dfaa95"/><ellipse cx="59" cy="47" rx="6" ry="3" fill="#dfaa95"/></g>
      <path d="m109 137 111 64 116-64-7 123H115Z" fill="#e5c7aa" stroke="#bf9e81" strokeWidth="1.3"/>
      <path d="m115 260 93-77q11-8 22 0l99 77" fill="#ead0b5" stroke="#c5a68c" strokeWidth="1.2"/>
      <path d="M220 218s-24-12-20-24c4-10 17-7 20 0 4-7 17-10 20 0 4 12-20 24-20 24Z" fill="#d29391"/>
      <path d="m125 239 10 7m-8-12 13 9" stroke="#b2947b" strokeWidth="1.2"/>
    </g>
    <g transform="translate(51 222) rotate(-13)"><ellipse cx="23" cy="34" rx="35" ry="7" fill="#d9c9b6" opacity=".45"/><path d="M43 7c22-9 24 23 3 19" stroke="#bbab92" strokeWidth="4"/><path d="M1 3h46l-4 25q-18 14-37-1Z" fill="#f8f0df" stroke="#bbab92" strokeWidth="1.5"/><ellipse cx="24" cy="4" rx="23" ry="6" fill="#ddc2a5" stroke="#bbab92" strokeWidth="1.4"/><path d="M15-8c-7-9 6-12 1-20m15 20c-7-9 6-12 1-20" stroke="#c6b9a3" strokeWidth="1.4" strokeLinecap="round"/><path d="m19 14 5 5 5-5" stroke="#c79590" strokeWidth="2"/></g>
    <path d="M352 247c-9-12-24 1-14 10l14 10 14-12c8-12-9-19-14-8Z" fill="#e8b9b5"/>
    <path d="m365 216 4 7m-7-3 10-1" stroke="#b49378" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
}
