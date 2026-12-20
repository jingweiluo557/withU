import './yCharm.css'

// A purely decorative brooch. The activity pin and online dot stay on the right.
export function YCharm({activity,asleep}){
  const mood=asleep?'moon':activity?.paused||activity?.kind==='break'?'rest':activity?.kind||'day'
  return <svg className="y-charm" viewBox="0 0 60 60" data-mood={mood}
    fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 16C-8 39 9 62 32 61Q40 61 45 57" stroke="#fff9db" strokeWidth="3.2"/>
    <path d="M3 16C-8 39 9 62 32 61Q40 61 45 57M-1 33Q0 51 19 56" stroke="#d5a052" strokeWidth="1.1"/>
    <g stroke="#be8445" strokeWidth=".85" fill="#ffe5a0">
      <path className="yc-garland" d="M5 12Q-3 10-4 4Q4 3 5 12ZM6 11Q4 3 11-2Q14 6 6 11ZM4 16Q-2 22-7 16Q-2 11 4 16Z"/>
      <path d="M10 56Q3 58 0 51Q7 50 10 56Z"/>
      <circle cx="15" cy="58" r="2.2" fill="#fff5dc"/>
      <circle cx="22" cy="60" r="1.3"/>
    </g>
    <g className="yc-stone" stroke="var(--yc-edge)" strokeWidth="1.2">
      <path d="M6 3Q7 10 14 12Q7 14 5 21Q4 14-3 12Q4 10 6 3Z" fill="var(--yc-gem)"/>
      <path d="M5 10L3 12" stroke="#fffde2" strokeWidth="1.6"/>
    </g>
    <g className="yc-pendant"><g className="yc-drop">
      <path d="M0 24L-4 28V34" stroke="#b97b41" strokeWidth="1.2"/>
      <circle cx="-4" cy="30" r="1.45" fill="#fff5de" stroke="#c99050"/>
      {mood==='moon'?<path d="M-2 33A5 5 0 1 0 0 41Q-6 41-2 33Z" fill="#ffe7a2" stroke="#bd884f"/>:
       mood==='training'?<path d="M-3 33L-9 40H-5L-6 45L1 37H-4Z" fill="#ffc357" stroke="#b97437"/>:
       <path d="M-4 33Q-12 43-4 44Q4 43-4 33Z" stroke="var(--yc-edge)" fill="var(--yc-gem)"/>}
      {mood!=='moon'&&mood!=='training'&&<path d="M-5 38L-6 40" stroke="#fff" strokeWidth="1.4"/>}
    </g></g>
    <path className="yc-star" d="M19-12L21-6L26-4L21-2L19 4L17-2L12-4L17-6Z" fill="#efbd63" stroke="#fff1c9" strokeWidth=".65"/>
  </svg>
}
