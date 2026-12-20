import { memo, useId } from 'react'

// The outer groups anchor each cat in the tilted envelope. The inner groups
// move independently so following the pointer never replaces the resting pose.
export const HomeLetterArt = memo(function HomeLetterArt() {
  const id = useId()
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 270" width="400" height="270" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id={`${id}-env`} x2=".24" y2="1">
        <stop stopColor="#f4dac0"/><stop offset="1" stopColor="#e6bc9c"/>
      </linearGradient>
      <linearGradient id={`${id}-front`} x2=".3" y2="1">
        <stop stopColor="#ffe9d0"/><stop offset="1" stopColor="#f0cfb1"/>
      </linearGradient>
      <linearGradient id={`${id}-fold`} x2=".4" y2="1">
        <stop stopColor="#e8c3a0"/><stop offset="1" stopColor="#b88161"/>
      </linearGradient>
      <linearGradient id={`${id}-ginger`} x2="0" y2="1">
        <stop stopColor="#ebb174"/><stop offset="1" stopColor="#e39b60"/>
      </linearGradient>
      <linearGradient id={`${id}-seal`} x2=".42" y2="1">
        <stop stopColor="#eeaaa0"/><stop offset="1" stopColor="#ce7674"/>
      </linearGradient>
      <radialGradient id={`${id}-shadow`}>
        <stop stopColor="#ab7150" stopOpacity=".26"/><stop offset="1" stopColor="#b48965" stopOpacity="0"/>
      </radialGradient>
      <path id={`${id}-heart`} d="M0 -5 C-6 -14 -19 -7 -11 3 Q-8 7 0 12 Q9 6 12 1 C17 -9 5 -13 0 -5Z"/>
      <path id={`${id}-star`} d="M0 -9 Q1 -1.2 7 0 Q1 1 0 9 Q-1.2 1 -7 0 Q-1 -1 0 -9Z"/>
      <g id={`${id}-daisy`}>
        <path d="M-4 -6 C-7 -18 6 -18 5 -6 C13 -14 22 -2 8 2 C20 8 10 19 3 8 C3 21 -10 17 -6 6 C-17 13 -21 -2 -8 -2 C-19 -10 -10 -16 -4 -6Z" fill="#fffaf0" stroke="#d8bda1" strokeWidth="1"/>
        <circle r="4.3" fill="#ebbc6a"/><path d="M-2 -1 Q-1 -2 0 -2" stroke="#ffe6a1" strokeWidth="1.5"/>
      </g>
      <g id={`${id}-bloom`}>
        <path d="M-6 -8 C-11 -27 11 -28 8 -9 C25 -19 30 5 11 5 C27 20 2 29 1 12 C-9 33 -28 12 -12 5 C-32 3 -20 -20 -6 -8Z" fill="currentColor" stroke="#bd7873" strokeOpacity=".46"/>
        <path d="M0 -10 L0 -6 M9 -3 L6 -2 M6 8 L4 5 M-7 7 L-5 4 M-10 -3 L-6 -2" stroke="#bc6967" opacity=".58" strokeWidth="1.5"/>
        <circle r="6.1" fill="#f5d289"/><circle r="1.4" cx="-1" cy="-2" fill="#ffebad"/>
      </g>
      <g id={`${id}-face`} stroke="#765040" strokeWidth="1.8">
        <g fill="#e88f85" stroke="none" opacity=".7">
          <ellipse cx="-22" cy="6" rx="6.5" ry="3.7"/><ellipse cx="22" cy="6" rx="6.5" ry="3.7"/>
        </g>
        <path d="M-2 4 Q0 3 2 4 L0 6Z" fill="#a96d59" strokeWidth="1.2"/>
        <path d="M0 6 C0 10 -4 11 -5.5 8 M0 6 C0 10 4 11 5.5 8" strokeWidth="1.45"/>
      </g>
      <g id={`${id}-pupils`} fill="#694638" stroke="none">
          <ellipse cx="-14" cy="0" rx="2" ry="3.1"/><ellipse cx="14" cy="0" rx="2" ry="3.1"/>
          <path stroke="#fff6e5" strokeWidth="1.25" d="M-14.5 -1h.1 M13.5 -1h.1"/>
      </g>
      <path id={`${id}-happy`} stroke="#765040" strokeWidth="1.9" d="M-18 1 Q-14 -4 -10 0 M10 0 Q14 -4 18 1"/>
      <path id={`${id}-whiskers`} stroke="#765040" d="M-30 4 l-9 -2 M-30 8 l-8 2" strokeWidth="1.15" opacity=".8"/>
      <g id={`${id}-paw`}>
        <ellipse cy="3" rx="9" ry="7" fill="#915942" opacity=".18"/>
        <path d="M-9 -2 C-8 -12 8 -12 9 -2 C11 10 -10 11 -9 -2Z" fill="#fff7e6" stroke="#ae8061" strokeWidth="1.25"/>
        <path d="M-3 6 l.2 -4 M3 6 l.2 -4" stroke="#c29372" strokeWidth="1.15"/>
      </g>
    </defs>
    <ellipse fill={`url(#${id}-shadow)`} cx="202" cy="231" rx="145" ry="14"/>
    <g transform="translate(349 47) rotate(11)" stroke="#c9ae92">
      <path d="M-28 -34 h56 v68 h-56Z" fill="#fff9e9" strokeWidth="2.4" strokeDasharray="2 3" strokeLinecap="butt"/>
      <rect x="-24" y="-30" width="48" height="60" rx=".6" strokeWidth=".9"/>
      <g textAnchor="middle" stroke="none" fill="#a48169">
        <text y="-17" fontFamily="Arial,sans-serif" fontSize="7" letterSpacing="1.4">FOR YOU</text>
        <text y="22" fontFamily="Georgia,serif" fontStyle="italic" fontSize="10">with love</text>
      </g>
      <use href={`#${id}-heart`} fill="#e5a29a" transform="translate(0 -1) scale(.77)" stroke="none"/>
      <path d="M-6 -3 q0 -2 3 -2" stroke="#ffdfc8" strokeWidth="1.8"/>
      <path d="M-14 -2 l-3 -1 M-14 3 l-3 1 M14 -2 l3 -1 M14 3 l3 1" stroke="#c9a27b"/>
    </g>
    <g transform="translate(284 48) rotate(-10)" stroke="#b49476" opacity=".48" strokeWidth="1.1">
      <circle r="16"/><circle r="13"/>
      <g fill="#b49476" stroke="none"><ellipse cy="3" rx="5" ry="3.7"/><ellipse cx="-6" cy="-2" rx="1.6" ry="2.2"/><ellipse cx="-1" cy="-5" rx="1.7" ry="2.4"/><ellipse cx="4" cy="-3.5" rx="1.7" ry="2.4"/></g>
      <path d="M17 -5 c10 -6 18 7 32 1 M17 0 c10 -6 18 7 32 1 M17 5 c10 -6 18 7 32 1"/>
    </g>
    <g transform="translate(92 42) rotate(-15)">
      <path d="M0 -11 L3 -4 L11 -3 L5 2 L6 10 L0 6 L-7 10 L-6 2 L-11 -4 L-3 -4Z" fill="#edcf88" stroke="#dbb570" strokeWidth=".9"/>
      <path d="M-4 -2 l3 -.4 l1 -3" stroke="#fff1bd" strokeWidth="1.4"/>
    </g>
    <g fill="#d6a15c">
      <use href={`#${id}-star`} x="58" y="69" className="wu-glint"/>
      <use href={`#${id}-star`} x="114" y="25" className="wu-glint wu-late"/>
      <use href={`#${id}-star`} x="364" y="162" className="wu-glint wu-late"/>
      <circle cx="70" cy="45" r="1.65"/><circle cx="373" cy="146" r="1.6"/><circle cx="42" cy="82" r="1.4"/>
    </g>
    <g className="wu-greenery">
      <path d="M105 186 Q72 161 58 116 M88 163 Q81 125 88 94 M93 172 Q93 158 121 139" stroke="#929d74" strokeWidth="1.8"/>
      <path d="M77 153 Q27 135 33 93 Q67 102 77 153" fill="#b2be91"/>
      <path d="M84 146 Q61 106 89 84 Q108 111 84 146" fill="#9eaf80"/>
      <path d="M90 164 Q84 127 122 120 Q121 154 90 164" fill="#b8c59a"/>
      <path d="M76 152 Q56 129 47 114 M84 144 Q89 124 87 106 M90 163 Q100 144 111 136" stroke="#859567" strokeWidth="1.3"/>
      <path d="M89 165 Q69 156 46 156 M89 165 Q76 155 73 137" stroke="#849468" strokeWidth="1.4"/>
      <use href={`#${id}-daisy`} transform="translate(43 146) rotate(25) scale(.73)"/>
      <use href={`#${id}-daisy`} transform="translate(75 136) scale(.51)"/>
    </g>
    <g className="wu-flowers">
      <path d="M283 196 Q312 162 315 105 M292 183 Q301 159 344 143 M306 152 Q312 130 349 111" stroke="#849267" strokeWidth="2"/>
      <path d="M310 149 Q311 121 341 117 Q335 141 310 149 M306 168 Q333 147 350 169 Q326 180 306 168 M302 162 Q301 129 281 126 Q277 154 302 162" fill="#a6b687"/>
      <path d="M310 148 l18 -19 M309 168 q13 -4 25 -1" stroke="#859869" strokeWidth="1.3"/>
      <use href={`#${id}-bloom`} transform="translate(316 102) rotate(12) scale(1.08)" color="#df9394"/>
      <use href={`#${id}-bloom`} transform="translate(347 138) rotate(-15) scale(.69)" color="#efb1a1"/>
      <use href={`#${id}-daisy`} transform="translate(349 107) scale(.5)"/>
    </g>
    <g transform="translate(64 211) rotate(-8)">
      <ellipse cx="2" cy="17" rx="35" ry="5.6" fill="#b88b68" opacity=".16"/>
      <path d="M21 -11 C43 -16 35 10 18 7" stroke="#b49273" strokeWidth="6"/>
      <path d="M21 -11 C43 -16 35 10 18 7" stroke="#fff4df" strokeWidth="3.2"/>
      <path d="M-23 -15 Q-21 13 -9 15 Q0 18 10 15 Q21 11 23 -15" fill="#fff8e9" stroke="#b5977b" strokeWidth="1.35"/>
      <path d="M-20 -9 Q-18 10 -7 14" stroke="#efddc5" strokeWidth="3"/>
      <ellipse cy="-15" rx="23" ry="6.3" fill="#fdf2de" stroke="#b5977b" strokeWidth="1.35"/>
      <ellipse cy="-14" rx="20" ry="4.5" fill="#c99771"/>
      <path d="M-16 -14 q4 -3 13 -3" stroke="#ebc7a0" strokeWidth="1.6"/>
      <use href={`#${id}-heart`} transform="translate(1 2) scale(.43)" fill="#d99289"/>
      <g stroke="#b28b69" strokeWidth="1.75">
        <path className="wu-steam" d="M-7 -23 C-18 -32 4 -36 -7 -46"/>
        <path className="wu-steam wu-steam2" d="M7 -22 C-4 -31 17 -35 7 -45"/>
      </g>
    </g>
    <g transform="rotate(-5.6 200 165)">
      <path d="M95 129 L194 45 Q200 40 207 45 L305 129 V230 Q305 233 301 233 H99 Q95 233 95 229Z" fill={`url(#${id}-fold)`} stroke="#b88968" strokeWidth="1.45"/>
      <path d="M103 128 L197 50 Q200 47 204 50 L298 128" stroke="#ffe2bc" strokeDasharray="2 3" opacity=".8"/>
      <g transform="rotate(2 200 120)">
        <rect x="117" y="57" width="168" height="137" rx="2" fill="#945c42" opacity=".12"/>
        <rect x="115" y="54" width="169" height="138" rx="2" fill="#fffaf0" stroke="#dcc4a8" strokeWidth="1.15"/>
        <path d="M124 79H275 M124 94H275 M124 109H275 M124 124H275 M124 139H275 M124 154H275" stroke="#eaddca" strokeWidth=".88"/>
        <text x="200" y="75" fontFamily="Georgia,serif" fontStyle="italic" textAnchor="middle" fontSize="11.1" fill="#98775f">my favorite place is next to you.</text>
      </g>
      <g transform="translate(164 137)">
        <g className="wu-curious"><g className="wu-left">
          <path d="M-32 -10 Q-36 -29 -32 -43 Q-30 -48 -25 -45 L-10 -31 Q0 -34 12 -30 L29 -43 Q34 -46 34 -38 L32 -12 C45 8 29 30 3 31 C-27 33 -46 13 -32 -10Z" fill="#fff5e3" stroke="#aa7d60" strokeWidth="1.7"/>
          <path d="M-28 -38 Q-30 -35 -27 -22 L-17 -29Z M28 -36 L18 -28 L27 -21Z" fill="#efb2a3"/>
          <path d="M-33 13 Q-19 29 13 25 Q-6 36 -24 25Z" fill="#efdbc3"/>
          <g className="wu-muzzle">
            <use href={`#${id}-face`}/>
            <g className="wu-look"><use className="wu-eyes" href={`#${id}-pupils`}/></g>
            <use className="wu-smile" href={`#${id}-happy`}/>
          </g>
          <use href={`#${id}-whiskers`}/>
          <g transform="translate(-25 -23) rotate(-26)" stroke="#b9746c" strokeWidth="1.2" fill="#e79c94">
            <path d="M0 0 Q-13 -13 -11 -1 Q-12 11 0 1 Q12 11 11 -1 Q12 -12 0 0Z"/>
            <path d="M-5 -1 l4 1 M5 -1 l-4 1"/><circle r="3" fill="#f2b1a4"/>
          </g>
        </g></g>
      </g>
      <g transform="translate(238 135)">
        <g className="wu-curious"><g className="wu-right">
          <path d="M-32 -12 Q-36 -27 -33 -42 Q-32 -48 -27 -45 L-10 -31 Q0 -33 11 -30 L27 -43 Q33 -47 33 -40 L32 -12 C46 10 28 31 1 31 C-27 32 -46 11 -32 -12Z" fill={`url(#${id}-ginger)`} stroke="#a57451" strokeWidth="1.7"/>
          <path d="M-28 -38 Q-29 -33 -26 -22 L-17 -29Z M28 -36 L18 -28 L27 -21Z" fill="#f4b29a"/>
          <path d="M-11 -30 Q-8 -12 -6 -16 Q-4 -18 -6 -31 M-2 -31 Q-1 -10 2 -14 Q5 -17 4 -31 M9 -30 Q8 -15 11 -17 L15 -31 M-35 -6 Q-17 -3 -35 0 M35 -5 Q17 -2 35 1" fill="#bf7946"/>
          <path d="M-26 20 Q-27 9 -15 6 C-8 5 -9 -2 0 -2 C7 -2 7 6 17 7 Q28 9 26 21 Q14 32 -5 30 Q-20 28 -26 20" fill="#fff0d6"/>
          <g className="wu-muzzle">
            <use href={`#${id}-face`}/>
            <g className="wu-look"><use className="wu-eyes" href={`#${id}-pupils`}/></g>
            <use className="wu-smile" href={`#${id}-happy`}/>
          </g>
          <use href={`#${id}-whiskers`} transform="scale(-1 1)"/>
        </g></g>
      </g>
      <g transform="translate(201 88) scale(.87)">
        <g className="wu-float"><use href={`#${id}-heart`} fill="#df8987"/><path d="M-8 -4 Q-7 -6 -5 -6" stroke="#ffe1ca" strokeWidth="1.9"/></g>
      </g>
      <path d="M95 128 L203 187 L305 128 V230 Q305 233 301 233 H99 Q95 233 95 229Z" fill={`url(#${id}-env)`} stroke="#b68766" strokeWidth="1.4"/>
      <path d="M98 132 L175 175 M303 132 L227 175" stroke="#ffe5c6" strokeWidth="1.6"/>
      <path d="M97 231 L190 165 Q200 157 210 165 L303 231 Q301 233 298 233 H101Z" fill={`url(#${id}-front)`} stroke="#bd9270" strokeWidth="1.35"/>
      <path d="M108 228 L191 170 Q200 163 209 170 L292 228Z" stroke="#cf9f79" strokeWidth=".88" strokeDasharray="3 3" opacity=".75"/>
      <path d="M106 211 l9 6 M104 216 l7 5 M290 214 l8 -6" stroke="#b4805b" strokeWidth="1.2"/>
      <use href={`#${id}-paw`} transform="translate(144 155) rotate(23)"/>
      <use href={`#${id}-paw`} transform="translate(257 154) rotate(-22)"/>
      <g transform="translate(200 183)">
        <g className="wu-beat">
          <use href={`#${id}-heart`} fill="#b57557" opacity=".29" transform="translate(0 2.5) scale(1.53)"/>
          <use href={`#${id}-heart`} fill={`url(#${id}-seal)`} stroke="#bf7268" strokeWidth=".8" transform="scale(1.5)"/>
          <use href={`#${id}-heart`} stroke="#ffdbbd" strokeWidth=".9" strokeDasharray="1.6 2.6" transform="scale(1.19)"/>
          <path d="M-11 -7 q2 -2 4 -1" stroke="#ffe3ce" strokeWidth="2"/>
        </g>
      </g>
    </g>
    <g transform="translate(332 215) rotate(13)">
      <use href={`#${id}-heart`} fill="#edb0a6" transform="scale(1.02)"/>
      <path d="M13 -12 l3 -5 M18 -7 l6 -1" stroke="#ce9380" strokeWidth="1.6"/>
    </g>
    <g transform="translate(277 249) rotate(-3.3)">
      <path d="M-63 5 Q-13 3 56 5 Q15 6 -61 8" stroke="#edc7aa" strokeWidth="2" opacity=".65"/>
      <text fill="#92725d" fontSize="13" letterSpacing="1" fontFamily="KaiTi,STKaiti,Kaiti SC,serif" textAnchor="middle">最好的地方，是你身旁 ♡</text>
    </g>
  </svg>
})
