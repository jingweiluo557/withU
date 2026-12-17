import {usePartnerLabel} from '../../context/SpaceContext.jsx'
import { ChevronRight, Heart, Info, LockKeyhole, MessageCircleHeart } from 'lucide-react'
import { useQa } from '../../context/QaContext.jsx'
import { getQuestionStatus, QA_STATUS } from '../../lib/qa.js'
import { dayLabel } from '../../lib/diary.js'
import { appLink, followAppLink } from '../../hooks/useAppRoute.js'
import { QaHeader } from './QaHeader.jsx'
import { QaStatus, QuestionLetters } from './QaIllustrations.jsx'

function PastQuestions({items}) {
  return <div className="qa-question-list">{[...items].reverse().map(q=>{
    const status=getQuestionStatus(q)
    return <a key={q.id} href={appLink('/qa/'+(q.legacy?'archive/':'')+q.id)} onClick={followAppLink}
      className="qa-question-row" data-question-id={q.id} data-status={status}>
      <span className="qa-question-number">{String(q.id).padStart(2,'0')}</span>
      <div className="qa-question-preview"><p>{q.question}</p><span>{q.legacy?'旧版记录':dayLabel(q.date)}<i/>{QA_STATUS[status]}</span></div>
      <QaStatus status={status}/>
    </a>
  })}</div>
}

export function QaList({ onBack,onFeedback,notify }) {
  const pronoun=usePartnerLabel()
  const {questions,archive}=useQa()
  const today=questions.at(-1)
  const shared=questions.filter(q=>q.answers.me && q.answers.partner).length
  return <div className="qa-page qa-list-page page-enter">
    <QaHeader onBack={onBack} onFeedback={onFeedback}/>
    <section className="qa-intro">
      <span className="section-eyebrow">ONE QUESTION, A LITTLE CLOSER</span>
      <h2>每天一问，<br/>更靠近你一点<span>。</span></h2>
      <QuestionLetters/>
    </section>
    {today ? <>
      <a className="qa-today" href={appLink('/qa/'+today.id)} onClick={followAppLink}
        data-question-id={today.id} data-status={getQuestionStatus(today)}>
        <div><span><MessageCircleHeart size={16}/>今日一问 · 第 {today.id} 天</span><time>{dayLabel(today.date)}</time></div>
        <h3>{today.question}</h3>
        <div><span><QaStatus status={getQuestionStatus(today)}/>{today.answers.me?'我已回答':'等我回答'} · {today.answers.partner?pronoun+'已回答':'等'+pronoun+'回答'}</span>
          <b>{today.answers.me?'查看答案':'去回答'}<ChevronRight size={14}/></b></div>
      </a>
      <button className="qa-unlock-rule" onClick={()=>notify('配对当天是第 1 天。北京时间每天 00:00 更新，错过的问题可以补答。')} aria-label="查看问答解锁规则">
        北京时间 00:00，下一题准时送达 <Info size={14}/>
      </button>
      {questions.length>1 && <section className="qa-collection">
        <div className="qa-collection-heading"><div><Heart size={14}/><h3>往日问答</h3></div><span>已一起回答 {shared} 题</span></div>
        <PastQuestions items={questions.slice(0,-1)}/>
      </section>}
    </>:<section className="qa-await"><LockKeyhole size={25}/><h3>等两个人到齐，开启第一问</h3>
      <p>在首页分享邀请码，{pronoun}加入后就能一起回答。</p>
      <button className="soft-button" onClick={onBack}>回首页邀请</button></section>}
    {archive.length>0 && <details className="qa-collection qa-archive">
      <summary>以前的回答 · {archive.length} 题</summary><PastQuestions items={archive}/>
    </details>}
  </div>
}
