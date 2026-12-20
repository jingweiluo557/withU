import {useEffect,useMemo,useRef,useState} from 'react'
import {atlasArtIcon,kindName} from '../lib/flowerAtlas.js'
import {stamp} from '../lib/garden.js'
import {weeklyLetters} from '../lib/weeklyLetter.js'
import {artIcon} from './gardenArt.js'
import './weeklyLetter.css'

// flowerAtlas.js deliberately has no head for the original eight kinds; gardenArt.js
// owns those drawings. Compensating here (the caller) avoids a circular import.
const bloomArt = (k,w=40) => k<8?artIcon(k,w):atlasArtIcon(k,w)

// Only these two local generators produce trusted SVG strings; flower names and
// letter lines always go through React text nodes.
function Art({html,cls}){
  return <span className={cls} dangerouslySetInnerHTML={{__html:html}}/>
}

const short = day => stamp(day).replace(' 月 ','/').replace(' 日','')
const year = day=>new Date(day*86400000).getUTCFullYear()
const rangeText = l => year(l.first)+' 年 '+short(l.first)+' — '+(year(l.first)===year(l.last)?'':year(l.last)+' 年 ')+short(l.last)
function hoursText(value){
  const m=Math.max(0,Math.floor(Number(value)||0))
  const h=Math.floor(m/60),r=m%60
  return h ? h+' 小时'+(r?' '+r+' 分钟':'') : r+' 分钟'
}

function Postmark({letter,preview}){
  return <span className="wl-postmark" data-preview={preview?'true':undefined} aria-hidden="true">
    <span className="wl-postmark-inner">
      <small>每周</small><b>{short(letter.first)}</b><span>— {short(letter.last)}</span>
    </span>
  </span>
}

function EmptyState(){
  return <div className="wl-empty">
    <svg className="wl-empty-art" viewBox="0 0 64 46" aria-hidden="true" fill="none">
      <path d="M32 34Q30 25 33 17" stroke="var(--wl-plant)" strokeWidth="1.6" strokeLinecap="round"/>
      <path d="M32 27Q24 24 25 17Q31 17 32 27ZM32 23Q39 19 38 12Q33 13 32 23Z"
        fill="var(--wl-sage)" stroke="var(--wl-plant)" strokeWidth="1.2" strokeLinejoin="round"/>
      <path d="M9 40H55" stroke="var(--wl-rim)" strokeWidth="1.5" strokeDasharray="2 5" strokeLinecap="round"/>
    </svg>
    <h3>还没有每周来信</h3>
    <p>有记录的一周结束后，这里才会留下一封信。<br/>空着的周不会写成信。</p>
  </div>
}

function WeeklySheet({letter,names}){
  const blooms=Array.isArray(letter.blooms)?letter.blooms:[]
  // The illustration exists only while a letter is open, and only for real blooms.
  // A primitive key keeps the 5s book refresh from recomputing identical SVG strings.
  const bloomKey=blooms.map(b=>b?.k).join(',')
  const kinds=useMemo(()=>{
    const seen=new Set(),out=[]
    for(const raw of bloomKey?bloomKey.split(','):[]){
      const k=Number(raw)
      if(!raw||!Number.isFinite(k)||seen.has(k))continue
      seen.add(k);out.push(k)
    }
    return out
  },[bloomKey])
  const featured=letter.moment?.k
  const picks=featured==null?[]:[featured,...kinds.filter(k=>k!==featured)].slice(0,4)
  const minutes=Array.isArray(letter.minutes)?letter.minutes:[0,0,0]
  const lines=Array.isArray(letter.lines)?letter.lines:[]
  const preview=letter.complete===false
  return <article className="wl-sheet" data-preview={preview?'true':undefined}>
    <div className="wl-sheet-head">
      <Postmark letter={letter} preview={preview}/>
      <div className="wl-sheet-addr">
        <p className="wl-meta">To us,</p>
        <p className="wl-range">{rangeText(letter)}</p>
        {preview && <span className="wl-flag">还没结束</span>}
      </div>
    </div>

    <div className="wl-letter-body">
      {lines.map((line,i)=><p key={i} className={line.startsWith('它的花语是')?'wl-verse':undefined}>{line.startsWith('它的花语是')?line.slice('它的花语是「'.length,-2):line}</p>)}
    </div>

    {picks.length>0?<>
      <div className="wl-blooms" aria-hidden="true">
        {picks.map((k,i)=><Art key={k+'-'+i} html={bloomArt(k,40)} cls="wl-bloom"/>)}
      </div>
      <p className="wl-bloom-note">{picks.map(kindName).join(' · ')}</p>
    </>:null}

    <div className="wl-times">
      <p className="wl-times-title">这一周的时间</p>
      {[0,1].map(i=><div className="wl-time-row" key={i}>
        <span className="wl-who">{names[i]}</span><b>{hoursText(minutes[i])}</b>
      </div>)}
      <div className="wl-time-row wl-joint">
        <span className="wl-who">一起专注</span><b>{hoursText(minutes[2])}</b>
      </div>
      <p className="wl-times-note">各自时长包含一起的部分</p>
    </div>
    <p className="wl-sheet-foot">{preview?'这周还没结束，信先写到这里。':'一封信，寄给这一周。'}</p>
  </article>
}

export function WeeklyLetter({book,onBack}){
  const [selectedId,setSelectedId]=useState(null)
  // weeklyLetters only reads letters/current/today (+ now, via dayIndex). Key the
  // memo on those references/primitives instead of the book object, which useBook
  // replaces every 5 seconds. A same-day now seed is enough for dayIndex.
  const sourceLetters=book?.letters,current=book?.current,today=book?.today
  const bookRef=useRef(book)
  bookRef.current=book
  const nowSeed=useMemo(()=>book?.now,[today])
  const weekly=useMemo(()=>weeklyLetters(bookRef.current,nowSeed),[sourceLetters,current,today,nowSeed])
  const letters=useMemo(()=>Array.isArray(weekly?.letters)?weekly.letters:[],[weekly])
  const preview=weekly?.preview||null
  const names=useMemo(()=>Array.isArray(book?.names)?book.names:['我','对方','一起'],[book?.names])
  const entries=useMemo(()=>[
    ...(preview?[{letter:preview,key:'preview:'+preview.id,preview:true}]:[]),
    ...letters.map(l=>({letter:l,key:'letter:'+l.id,preview:l.complete===false})),
  ],[preview,letters])
  const quiet=weekly?.empty===true || !entries.some(e=>e.letter.hasRecords)
  const selected=entries.find(e=>e.key===selectedId)||null

  const scrollY=useRef(0),lastKey=useRef(null),opened=useRef(false),selectedNode=useRef(null)
  function open(key){
    scrollY.current=window.scrollY||0
    lastKey.current=key
    opened.current=true
    setSelectedId(key)
    window.scrollTo(0,0)
  }
  function backToList(){setSelectedId(null)}
  function goBack(){selected?backToList():onBack?.()}
  useEffect(()=>{
    if(selectedId!==null||!opened.current)return
    if(scrollY.current)window.scrollTo(0,scrollY.current)
    const node=selectedNode.current
    if(node){
      node.scrollIntoView?.({block:'nearest'})
      node.focus?.({preventScroll:true})
    }
  },[selectedId])
  // A correction can remove the open letter from entries; clear the stale id so
  // the restore effect above runs and the list stays reachable.
  useEffect(()=>{
    if(selectedId!==null && !selected)setSelectedId(null)
  },[selectedId,selected])

  return <section className="wl-page" aria-label="每周来信">
    <header className="wl-head">
      <button type="button" className="wl-back" onClick={goBack}
        aria-label={selected?'返回来信列表':'返回'}>
        ‹ {selected?'来信列表':'返回'}
      </button>
      <div className="wl-title"><h2>每周来信</h2><p className="wl-sub">我们的花园信笺</p></div>
    </header>

    {selected?<WeeklySheet letter={selected.letter} names={names}/>:<div className="wl-list">
      <p className="wl-intro">每周一收好上周的信，补记后会随之更新。</p>
      {quiet && <EmptyState/>}
      {entries.map(e=>{
        const l=e.letter,mark=lastKey.current===e.key
        return <button type="button" key={e.key} className="wl-item"
          data-preview={e.preview?'true':undefined}
          data-selected={mark?'true':undefined}
          aria-current={mark?'true':undefined}
          ref={mark?selectedNode:null}
          onClick={()=>open(e.key)}>
          <Postmark letter={l} preview={e.preview}/>
          <span className="wl-item-body">
            {e.preview?<span className="wl-flag">还没结束</span>:<span className="wl-item-tag">已寄出</span>}
            <b className="wl-item-title">{rangeText(l)}</b>
            <small className="wl-item-note">{l.total>0?'开了 '+l.total+' 朵花':e.preview?'本周的花还在长':'这周没有开过花'}</small>
          </span>
        </button>
      })}
    </div>}
  </section>
}
