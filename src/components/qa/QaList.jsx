import { cloud } from '../../services/supabase.js'
import { Heart, Info, LockKeyhole, MessageCircleHeart } from 'lucide-react'
import { useQa } from '../../context/QaContext.jsx'
import { getQuestionStatus, QA_STATUS } from '../../lib/qa.js'
import { dayLabel } from '../../lib/diary.js'
import { appLink, followAppLink } from '../../hooks/useAppRoute.js'
import { QaHeader } from './QaHeader.jsx'
import { QaStatus, QuestionLetters } from './QaIllustrations.jsx'

export function QaList({ onBack, onFeedback, notify }) {
  const { questions } = useQa()
  const sorted = [...questions].sort((a, b) => b.id - a.id)
  const myAnswers = questions.filter((question) => question.answers.me).length
  const sharedAnswers = questions.filter((question) => getQuestionStatus(question) === 'complete').length

  return <div className="qa-page qa-list-page page-enter">
    <QaHeader onBack={onBack} onFeedback={onFeedback}/>
    <section className="qa-intro">
      <span className="section-eyebrow">ONE QUESTION, A LITTLE CLOSER</span>
      <h2>每天一问，<br/>更靠近你一点<span>。</span></h2>
      <QuestionLetters/>
    </section>

    <button className="qa-unlock-rule" onClick={() => notify(cloud?'两个人可以分别回答，答案仅空间成员可见。':'每天 00:00 解锁新的问题。回答后可以随时修改，答案只保存在此浏览器。')} aria-label="查看问答解锁规则">
      <span>{cloud?'一起回答，随时都能修改哦～':'晚上12点整，将解锁新的问题呦～'}</span><Info size={14}/>
    </button>

    <section className="qa-collection" aria-label="每日问题列表">
      <div className="qa-collection-heading"><div><MessageCircleHeart size={16}/><h3>写给你的，三十个小问号</h3></div><span>01 — 30</span></div>
      <div className="qa-answer-count"><span><b>{myAnswers}</b> 份我的回答</span><span>·</span><span><b>{sharedAnswers}</b> 次双向心动<Heart size={10}/></span></div>
      <div className="qa-question-list">
        {sorted.map((question, index) => {
          const status = getQuestionStatus(question)
          const answerCount = Number(!!question.answers.me) + Number(!!question.answers.partner)
          return <a key={question.id} href={appLink(`/qa/${question.id}`)} onClick={followAppLink}
            className={`qa-question-row ${index === 0 ? 'qa-latest-question' : ''}`}
            data-question-id={question.id} data-status={status}
            aria-label={`第${question.id}个问题：${question.question}，${QA_STATUS[status]}`}>
            <span className="qa-question-number">{String(question.id).padStart(2, '0')}{index === 0 && <small>最新</small>}</span>
            <div className="qa-question-preview"><p>{question.question}</p><span>{dayLabel(question.date)}<i/> {status === 'locked' ? '等待解锁' : `${answerCount}/2 份回答`}</span></div>
            <QaStatus status={status}/>
          </a>
        })}
      </div>
    </section>

    {!cloud && <div className="qa-tomorrow"><span className="qa-tomorrow-icon"><LockKeyhole size={17}/></span><div><h3>下一题，留给明天的我们。</h3></div></div>}
    <p className="qa-footnote"><span>{cloud?'答案仅空间成员可见。':'答案仅保存在此浏览器。'}</span></p>
  </div>
}
