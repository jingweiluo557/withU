import {Bookmark} from '../PostDesk.jsx'
import { useSpace, Avatar } from '../../context/SpaceContext.jsx'
import { useState } from 'react'
import { Bell, ChevronLeft, ChevronRight, Heart, List, LockKeyhole, PenLine } from 'lucide-react'
import { useQa } from '../../context/QaContext.jsx'
import { formatAnswerTime, unlockHint } from '../../lib/qa.js'
import { appLink, followAppLink } from '../../hooks/useAppRoute.js'
import { QaHeader } from './QaHeader.jsx'
import { AnswerEditor } from './AnswerEditor.jsx'
import { WaitingLetter } from './QaIllustrations.jsx'

function AnswerBlock({ question, author, onEdit, notify }) {
  const room=useSpace()
  const person=room.people[author]
  const answer = question.answers[author]
  const isMe = author === 'me'

  return <section className={`qa-answer-card ${isMe ? 'qa-my-answer' : 'qa-partner-answer'} ${answer ? 'has-answer' : 'no-answer'}`} aria-label={person.label+"的回答"}>
    <div className="qa-author-row">
      <Avatar owner={author} size={34}/>
      <div className="qa-author-name"><span>{person.name}</span><small>({person.label})</small></div>
      {!question.legacy && <button className="qa-outline-button" onClick={isMe ? onEdit : () => room.cloud?room.nudge('在甜蜜小问答第 '+question.id+' 题等你哦',notify,{kind:'question',questionId:question.id}):notify('已戳一戳'+person.label+'～')}>
        {isMe ? <PenLine size={11}/> : <Bell size={11}/>}{isMe ? (answer ? '修改答案' : '写下答案') : '戳一下'+person.label}
      </button>}
    </div>
    {answer ? <div className="qa-answer-content"><time dateTime={answer.updatedAt}>{formatAnswerTime(answer.updatedAt)}</time><p>{answer.text}</p><Bookmark kind="问答" id={question.date+'-'+author} date={question.date} label={question.question}/></div>
      : <div className="qa-empty-answer"><div><p>{question.legacy?'没有留下回答':isMe?'这一题，想听听你的答案。':person.label+'还没有回答问题哦'}</p></div><WaitingLetter/></div>}
  </section>
}

export function QaDetail({ question, onBack, onFeedback, notify }) {
  const {days}=useSpace()
  const { questions, saveAnswer } = useQa()
  const [editing, setEditing] = useState(false)
  const previous = questions.find((item) => item.id === question.id - 1)
  const next = questions.find((item) => item.id === question.id + 1)
  return <div className="qa-page qa-detail-page page-enter">
    <QaHeader onBack={onBack} onFeedback={onFeedback} detail/>
    <div className="qa-detail-body">
      <section className="qa-question-paper">
        <div className="qa-paper-heading"><span className="section-eyebrow">A LITTLE QUESTION FOR YOU</span><span className="qa-paper-date">{question.legacy?'以前的回答':question.date.replaceAll('-', '.')}</span></div>
        <span className="qa-paper-number" aria-hidden="true">{String(question.id).padStart(2, '0')}</span>
        <h2>{question.question}</h2>
        <div className="qa-question-meta"><span># 第{question.id}个问题</span><span><Heart size={11}/>在一起{days}天</span></div>
      </section>
      <div className="qa-heart-divider" aria-hidden="true"><span/><Heart size={12} fill="currentColor"/><span/></div>

      {question.unlocked ? <div className="qa-answers">
        <AnswerBlock question={question} author="partner" notify={notify}/>
        <AnswerBlock question={question} author="me" onEdit={() => setEditing(true)} notify={notify}/>
      </div> : <section className="qa-locked-card"><span className="qa-lock-circle"><LockKeyhole size={28} strokeWidth={1.3}/></span><h3>这份小问答，还没拆开呢</h3><p>{unlockHint(question.date)}</p><small>在 {question.date} 00:00，等一个新的小话题。</small><button className="soft-button" onClick={onBack}>先看看其他问题<ChevronRight size={14}/></button></section>}

      {question.legacy?<p className="qa-legacy">旧版问答 · 已归档</p>:<nav className="qa-question-navigation" aria-label="切换问题">
        {previous ? <a href={appLink(`/qa/${previous.id}`)} onClick={followAppLink}><ChevronLeft size={16}/><span><small>上一题</small>第 {previous.id} 个小问号</span></a> : <span className="qa-nav-unavailable">故事从这里开始 ♡</span>}
        {next ? <a href={appLink(`/qa/${next.id}`)} onClick={followAppLink}><span><small>下一题</small>第 {next.id} 个小问号</span><ChevronRight size={16}/></a> : <span className="qa-nav-unavailable">下一份心动，明天见<Heart size={12}/></span>}
      </nav>}
      <button className="qa-back-to-list" onClick={onBack}><List size={14}/>返回全部问题</button>
    </div>

    {editing && question.unlocked && <AnswerEditor question={question} onClose={() => setEditing(false)} onSave={async (text) => {
      if(await saveAnswer(question.id, text)===false)return
      setEditing(false)
      notify('答案已收好，又靠近你一点点 ♡')
    }}/>}
  </div>
}
