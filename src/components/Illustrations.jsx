import { moodById } from '../lib/diary.js'

export function TomatoTimer(){
  return <g stroke="#ae5854">
    <path d="M20 11C7 5 1 22 10 31Q14 35 20 33Q28 36 33 28C40 14 28 6 20 11Z" fill="#f39a8b"/>
    <path d="M11 9L18 10L21 5L22 10L29 8L24 13L26 16L20 14L15 16L16 13Z" fill="#98b68a" stroke="#738660"/>
    <path d="M7 22Q21 25 34 22M14 23V26M20 24V28M26 23V26"/>
    <path d="M11 18L13 15" stroke="#fff1de" strokeWidth="3"/>
  </g>
}

export function MoodFace({ mood = 'happy', size = 48, className = '' }) {
  const info = moodById(mood)
  return <svg width={size} height={size} viewBox="0 0 100 100" className={`mood-face ${className}`} role="img" aria-label={info.label}>
    <path d="M22 6 33 7 43 5 54 7 66 5 76 8 87 11 91 21 93 32 91 43 94 54 91 65 92 76 87 87 75 91 65 92 54 91 43 94 32 91 22 92 12 87 7 76 8 65 5 54 7 43 6 32 9 21 12 12Z" fill={info.color} />
    <g fill="none" stroke="#59483f" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      {mood === 'happy' && <><ellipse cx="34" cy="42" rx="3" ry="4" fill="#59483f" stroke="none"/><path d="m64 34-7 6 8 1M27 60q24 31 48-9Z"/><path d="M30 62q21 6 42-8" strokeWidth="2"/></>}
      {mood === 'excited' && <><path d="m29 37 3-6 3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5Zm36 0 3-6 3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5Z" fill="#59483f" strokeWidth="1"/><path d="M39 60q11 18 23 0"/><path d="M82 18c-4-10-12-2-7 5l7 6 7-8c4-8-5-11-7-3Z" fill="#dc8d9e" stroke="none"/></>}
      {mood === 'calm' && <><path d="M24 42q8 6 16 0m20 0q8 6 16 0M36 64q14 7 28 0"/><path d="m50 49-1 5" strokeWidth="3"/></>}
      {mood === 'sad' && <><path d="m27 34 8-5m30 0 8 5M38 67q12-13 24 0"/><ellipse cx="33" cy="46" rx="2.3" ry="3" fill="#59483f"/><ellipse cx="67" cy="46" rx="2.3" ry="3" fill="#59483f"/><path d="M25 52q-8 11 0 12 7 0 0-12m49 0q-8 11 0 12 7 0 0-12" fill="#d6eafd" stroke="#658baa" strokeWidth="2"/></>}
      {mood === 'angry' && <><path d="m25 32 15 6m20 0 15-6M35 67q15-21 30 0"/><circle cx="33" cy="46" r="2.5" fill="#59483f"/><circle cx="67" cy="46" r="2.5" fill="#59483f"/><path d="m16 17 5 1 1-6m-8 11 5-1 2 5" strokeWidth="2"/></>}
      {mood === 'annoyed' && <><path d="m24 37 13 5-13 5m51-10-13 5 13 5M34 67q16-13 32 0"/><path d="M77 9c-17-5-8 18 5 9s-14-18-12-5 21 8 12-2-21 5-9 11" stroke="#98785f" strokeWidth="2"/></>}
      {mood === 'tired' && <><path d="m26 41 11-4m26 0 11 4M43 68l16-5"/><ellipse cx="32" cy="49" rx="7" ry="3" strokeWidth="2"/><ellipse cx="68" cy="49" rx="7" ry="3" strokeWidth="2"/><path d="m14 17 8 0-8 8h8m6-6h6l-6 6h6" stroke="#a8a19a" strokeWidth="2"/></>}
      {mood === 'bored' && <><path d="m23 34 17 3m20-3 17 3M39 66q10-4 22 0"/><circle cx="32" cy="47" r="2.5" fill="#59483f"/><circle cx="68" cy="47" r="2.5" fill="#59483f"/></>}
    </g>
    {['happy', 'excited', 'calm'].includes(mood) && <g fill="#e18e8b" opacity=".44"><ellipse cx="23" cy="53" rx="6" ry="3"/><ellipse cx="77" cy="53" rx="6" ry="3"/></g>}
  </svg>
}

export function CatAvatar({ label, variant = 'cream', size = 54, className = '', asleep=false }) {
  const ginger = variant === 'ginger'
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
