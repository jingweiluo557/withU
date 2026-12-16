import { Check, LockKeyhole } from 'lucide-react'

export function QaStatus({ status }) {
  return <span className={`qa-status qa-status-${status}`} aria-hidden="true">
    {status === 'complete' ? <Check size={14} strokeWidth={1.8}/>
      : status === 'locked' ? <LockKeyhole size={12}/>
        : status === 'waiting' ? <svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor" opacity=".55"/></svg> : null}
  </span>
}

export function QuestionLetters() {
  return <svg className="qa-letters" viewBox="0 0 155 145" fill="none" aria-hidden="true">
    <path d="m30 104 11 10m-15-4 12-2m91-83 3 7m-6-3 9-1" stroke="#bea185" strokeWidth="1.4" strokeLinecap="round"/>
    <path d="M29 42q-10-26 16-28l64 2q18 1 17 20l-2 43q0 20-19 18l-37-2-20 16 4-19-13-6q-9-7-10-20Z" transform="rotate(-9 78 62)" fill="#ecd7d0" stroke="#d6b3ac" strokeWidth="1.1"/>
    <path d="M74 103q-17-2-16-17l2-32q1-17 17-15l46 4q17 1 15 18l-3 34q-1 15-18 13l-8-1 5 14-21-16Z" fill="#f5e8db" stroke="#d7bea7" strokeWidth="1.1"/>
    <path d="M94 65c-6-12-21-3-14 8l14 13 16-13c9-13-10-21-16-8Z" fill="#c59496"/>
    <path d="M52 44c0-11 18-11 17 0-1 7-8 5-8 13m-1 8h.1" stroke="#bb8e86" strokeWidth="3.3" strokeLinecap="round"/>
    <path d="m127 117 3 7 8 1-6 5 1 7-7-4-6 3 2-7-5-5 7-1Z" fill="#d9c59f"/>
    <path d="M18 72c-3-6-11-2-7 4l7 6 7-7c3-6-5-10-7-3Z" fill="#d8b7b3"/>
    <path d="M47 126q16 12 32 5" stroke="#d2b9a5" strokeWidth="1.2" strokeDasharray="3 4" strokeLinecap="round"/>
  </svg>
}

export function WaitingLetter() {
  return <svg viewBox="0 0 76 62" fill="none" className="qa-waiting-letter" aria-hidden="true">
    <path d="m10 21 46-7 7 32-47 8Z" fill="#f1e3d6" stroke="#d5bba6" strokeWidth="1"/>
    <path d="m10 21 27 13 19-20M16 54l17-24m30 16L42 28" stroke="#d5bba6" strokeWidth="1"/>
    <path d="M39 35c-5-9-15-1-8 5l8 5 8-7c5-8-6-11-8-3Z" fill="#d7b2ae"/>
    <path d="m63 9 3-5m1 8 6-1M5 43l-4-2" stroke="#ceb89e" strokeWidth="1.4" strokeLinecap="round"/>
  </svg>
}
