import { Heart, MessageCircleHeart } from 'lucide-react'
import { useQa } from '../../context/QaContext.jsx'
import { navigate } from '../../hooks/useAppRoute.js'
import { QaHeader } from './QaHeader.jsx'
import { QaList } from './QaList.jsx'
import { QaDetail } from './QaDetail.jsx'
import './qa.css'

export function SweetQA({ path, onFeedback, notify }) {
  const { questions, archive } = useQa()
  if (path === '/qa') {
    return <QaList onBack={() => navigate('/')} onFeedback={onFeedback} notify={notify}/>
  }
  const legacy=path.startsWith('/qa/archive/')
  const match=path.match(/^\/qa\/(?:archive\/)?([1-9]\d*)$/)
  const question = match && (legacy?archive:questions).find((item) => item.id === Number(match[1]))
  if (question) {
    return <QaDetail key={path} question={question} onBack={() => navigate('/qa')} onFeedback={onFeedback} notify={notify}/>
  }
  return <div className="qa-page page-enter"><QaHeader detail onBack={() => navigate('/qa')} onFeedback={onFeedback}/><div className="qa-not-found"><MessageCircleHeart size={45} strokeWidth={1.1}/><h2>这个小问号，还没有寄到</h2><p>先去看看，我们已经收藏的那些小问题吧。</p><button className="soft-button" onClick={() => navigate('/qa')}>返回问题列表<Heart size={14}/></button></div></div>
}
