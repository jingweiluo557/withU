import { useSpace } from '../../context/SpaceContext.jsx'
import { moodCatFor } from '../../lib/diary.js'

const tilt = { healthy:-3, awesome:-6, good:4, glutton:0, snacky:6 }

function Face({ rating, coat }) {
  const mouth = <path d="M36 49q3 6 7 0 5 6 8 0"/>
  const sparkle = <path d="M6 22v10m-4-5h8M78 8l1-5m1 9 5-2" stroke="#dfac58"/>
  switch (rating) {
    case 'healthy':
      return <>
        <path d="M24 40q5-8 11-1m16 0q5-7 11 0" strokeWidth="3.1"/>
        {mouth}
        <g stroke="#6f9166" strokeWidth="2.2">
          <path d="M43 21Q42 7 30 6Q29 16 42 16M42 15Q43 3 56 4Q54 14 42 15" fill="#afc58c"/>
          <path d="M51 51q4-9 10-7-1 6-10 7" fill="#8eb783"/>
        </g>
      </>
    case 'awesome':
      return <>
        {[29,57].map(x => <path key={x} transform={'translate('+x+' 38)'}
          d="m0-7 2.1 4.8 5 .6-3.7 3.7.8 5L0 4.8-4.5 7l1-5-3.9-3.6 5-.5Z" fill="#f6c36a" strokeWidth="2"/>)}
        <path d="M36 49Q43 53 51 48Q49 59 43 59T36 49" fill="#ec9d8e"/>
        {sparkle}
      </>
    case 'good':
      return <>
        <path d="M24 38q5 7 11 0m16 0q5 7 11 0" strokeWidth="3"/>
        {mouth}
        <path d="M73 19q-9-10-3-13 4-2 6 3 6-6 8-1 1 5-11 11" stroke="#d28989" fill="#e79a9a" strokeWidth="1.5"/>
      </>
    case 'glutton':
      return <>
        <path d="m24 34 10 5-9 4m36-9-10 5 10 4" strokeWidth="3.1"/>
        <path d="M15 49q-6 13 11 14M72 49q5 14-12 14" strokeWidth="2.5" fill={coat}/>
        <path d="M32 65V55Q26 46 34 44Q43 42 52 44Q59 46 54 55V65Q54 68 50 68H35Q32 68 32 65" stroke="#b67943" fill="#f1b962"/>
        <path d="M36 62V52q-5-6 7-6t7 6v10q-7 3-14 0" stroke="none" fill="#fff0c1"/>
        <path d="M25 64q-4-9 2-10t9 5q1 8-11 5m36 0q4-9-2-10t-9 5q-1 8 11 5" fill={coat} strokeWidth="2"/>
        {sparkle}
      </>
    case 'snacky':
      return <>
        <ellipse cx="29" cy="39" rx="3.3" ry="4.2" fill="#885e46" stroke="none"/>
        <path d="m60 34-9 6 10 1" strokeWidth="3.1"/>
        <path d="M42 51q6 12 10 4 3-5-3-6" fill="#ed958b" strokeWidth="2"/>
        {mouth}
        <g transform="rotate(15 65 58)">
          <path d="M65 48q-2 6 6 5 5 12-7 13-9 0-10-9 1-9 11-9" fill="#e1ae70" stroke="#a57243" strokeWidth="2"/>
          <path d="M59 57h.1M65 61h.1M64 55h.1" strokeWidth="3"/>
        </g>
      </>
  }
}

export function MealCat({ rating, author = 'me' }) {
  const { people } = useSpace()
  const ginger = moodCatFor(people, author) === 'ginger'
  const coat = ginger ? '#efbc82' : '#fff8e8'
  return <svg className="meal-cat" viewBox="0 0 86 74" fill="none" stroke="#885e46"
    strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <g transform={'translate(43 38) rotate('+tilt[rating]+') scale(.97) translate(-43 -38)'}>
      <path d="M12 36Q10 27 13 12Q14 9 18 11L34 21Q43 18 53 20L68 10Q72 8 73 13Q76 25 75 36Q82 46 74 57Q67 67 44 68Q20 68 12 58Q5 48 12 36Z" fill={coat} strokeWidth="2.8"/>
      <path d="M16 34 17 22Q17 17 21 21L30 29Q24 29 16 34M57 28 68 19Q70 18 70 22L71 34Q66 29 57 28" stroke="none" fill="#f6b4a4"/>
      {ginger && <path d="m38 21 1 8m6-9-.5 8m-21 21-8-2m53 1 6-2" stroke="#bf875e" strokeWidth="3.7"/>}
      <path d="m17 47-11-2m12 7-11 2m62-7 11-2m-11 7 10 2" strokeWidth="2.3"/>
      <g fill="#f2aaa2" stroke="none" opacity=".88">
        <ellipse cx="23" cy="49" rx="5.4" ry="3.1"/><ellipse cx="63" cy="49" rx="5.4" ry="3.1"/>
      </g>
      <path d="M40.5 44Q43 42 45.5 44Q45 47 43 47Q41 47 40.5 44Z" fill="#dd877f" stroke="none"/>
      <Face rating={rating} coat={coat}/>
    </g>
  </svg>
}
