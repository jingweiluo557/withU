import { ArrowLeft, MessageSquare } from 'lucide-react'

export function QaHeader({ onBack, onFeedback, detail = false }) {
  return <header className="qa-header">
    <button className="icon-button" onClick={onBack} aria-label={detail ? '返回问题列表' : '返回首页'}><ArrowLeft size={19}/></button>
    <div className="qa-header-title">
      <h1><span>with u</span><i>·</i>甜蜜小问答</h1>
    </div>
    <button className="feedback-button" onClick={onFeedback}><MessageSquare size={13}/>反馈</button>
  </header>
}
