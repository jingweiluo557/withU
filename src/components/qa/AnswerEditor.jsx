import { Check, Heart } from 'lucide-react'
import { useState } from 'react'
import { Sheet } from '../Sheet.jsx'
import { ANSWER_MAX_LENGTH } from '../../lib/qa.js'

export function AnswerEditor({ question, onSave, onClose }) {
  const [text, setText] = useState(question.answers.me?.text || '')
  const [error, setError] = useState('')
  function save(event) {
    event.preventDefault()
    if (!text.trim()) {
      setError('把想说的写下来吧，一句话也很好。')
      return
    }
    onSave(text.trim())
  }

  return <Sheet title={question.answers.me ? '修改答案' : '写下你的答案'} subtitle={`第 ${question.id} 个问题 · 你的每一句话，我都想认真听。`} onClose={onClose} className="qa-answer-editor">
    <p className="qa-editor-question"><span>Q.</span>{question.question}</p>
    <form onSubmit={save}>
      <label htmlFor="qa-answer" className="sr-only">我的答案</label>
      <textarea id="qa-answer" value={text} rows={5} maxLength={ANSWER_MAX_LENGTH}
        onChange={(event) => { setText(event.target.value); setError('') }}
        placeholder="不用想很久，写下此刻心里最真实的那一句……" aria-describedby={error ? 'qa-answer-error' : 'qa-answer-hint'} aria-invalid={!!error}/>
      <div className="qa-editor-meta"><span id="qa-answer-hint"><Heart size={11}/>只想说给你听</span><span>{text.length} / {ANSWER_MAX_LENGTH}</span></div>
      {error && <p className="form-error" id="qa-answer-error" role="alert">{error}</p>}
      <button className="primary-button" type="submit"><Check size={16}/>保存答案</button>
      <button className="cancel-button" type="button" onClick={onClose}>取消</button>
    </form>
  </Sheet>
}
