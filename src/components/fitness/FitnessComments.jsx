import { useState } from 'react'
import { MessageCircle, Send } from 'lucide-react'
import { useFitness } from '../../context/FitnessContext.jsx'
import { Avatar, useSpace } from '../../context/SpaceContext.jsx'
import { Sheet } from '../Sheet.jsx'
import { trainingTitle } from '../../lib/fitness.js'

const timestamp = new Intl.DateTimeFormat('zh-CN', {
  year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false,
})

export function FitnessComments({ record, comments }) {
  const { people } = useSpace()
  const { addComment } = useFitness()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)

  async function send(event) {
    event.preventDefault()
    if (pending || !draft.trim()) return
    setPending(true)
    setError(false)
    try {
      if (await addComment(record, draft)) {
        setOpen(false)
        setDraft('')
      } else setError(true)
    } catch { setError(true) }
    finally { setPending(false) }
  }

  return <div className="ft-comments">
    {comments.map(comment => <div className="ft-reply" key={comment.id}>
      <Avatar owner={comment.author} size={25}/>
      <div>
        <strong>{people[comment.author].name}</strong>
        <time dateTime={comment.time}>{timestamp.format(new Date(comment.time))}</time>
        <p>{comment.text}</p>
      </div>
    </div>)}
    <button className="ft-reply-button" onClick={() => { setOpen(true); setError(false) }}>
      <MessageCircle size={14}/>{comments.length ? '评论 · ' + comments.length : '写评论'}
    </button>
    {open && <Sheet title="给训练小记留言" onClose={() => setOpen(false)}>
      <form className="dr-form ft-reply-form" onSubmit={send}>
        <p>{people[record.user].name} · {record.date} · {trainingTitle(record)}</p>
        <textarea aria-label="训练评论" rows={4} placeholder="说点鼓励的话吧…" maxLength={300}
          disabled={pending} value={draft} onChange={event => setDraft(event.target.value)}/>
        {error && <p role="alert" className="form-error">未能发表，请检查连接后重试。</p>}
        <button className="primary-button" disabled={pending || !draft.trim()}>
          <Send size={15}/>{pending ? '正在发送…' : '发表评论'}
        </button>
      </form>
    </Sheet>}
  </div>
}
