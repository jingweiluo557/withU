import {memo,useCallback,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {
  KIND_NAMES,KIND_VERSES,KIND_COUNT,
  kindName,kindVerse,atlasArtLarge,kindShape,
} from '../lib/flowerAtlas.js'
import {stamp} from '../lib/garden.js'
import {artIcon} from './gardenArt.js'
import {clockText} from '../lib/sleep.js'
import './flowerAtlas.css'

// Derived once: '全部' + the shape groups actually present in the 72 kinds.
const SHAPES=['全部',...new Set(Array.from({length:KIND_COUNT},(_,k)=>kindShape(k)))]
// Explicit labels when useBook() has no names; never invent a joint grower.
const GROWER_FALLBACK=['我','对方','一起']

const SMALL_ART=Array.from({length:KIND_COUNT},(_,k)=>artIcon(k,44))

// Only SVG strings returned by flowerAtlas.js helpers are injected.
function AtlasArt({k,large,locked}){
  // L5: the large string is rebuilt only when a detail plate is opened/moved.
  const big=useMemo(()=>large?(k<8?artIcon(k,96):atlasArtLarge(k)):null,[large,k])
  const html=large?big:SMALL_ART[k]
  return <span className={'atlas-art'+(large?' atlas-art-large':' atlas-art-small')+(locked?' atlas-locked':'')}>
    <span className="atlas-art-base" dangerouslySetInnerHTML={{__html:html}}/>
  </span>
}

function growersOf(types,names){
  // M1: map only the types that really appeared, then join. {2} alone reads
  // '一起'; {0,2} lists both names, never a fabricated joint bloom.
  return [...types].sort((a,b)=>a-b)
    .map(t=>t===2?'一起':(names?.[t]||GROWER_FALLBACK[t]||''))
    .filter(Boolean).join(' / ')
}

const AtlasCard=memo(function AtlasCard({entry,picked,onOpen}){
  const e=entry
  return <button type="button"
    className={'atlas-card'+(e.count?'':' atlas-locked')+(picked===e.k?' atlas-picked':'')}
    aria-label={KIND_NAMES[e.k]+(e.count?'，累计 '+e.count+' 朵':'，尚未遇见')}
    aria-current={picked===e.k?'true':undefined}
    onClick={()=>onOpen(e.k)}>
    <AtlasArt k={e.k} locked={!e.count}/>
    <span className="atlas-name">{KIND_NAMES[e.k]}</span>
    {e.count>0&&<span className="atlas-tally">{e.count} 朵</span>}
  </button>
})

export function FlowerAtlas({book,onBack}){
  const [query,setQuery]=useState('')
  const [shape,setShape]=useState('全部')
  const [selected,setSelected]=useState(null)
  const [picked,setPicked]=useState(null)
  const scrollRef=useRef(null)
  const listTop=useRef(0)

  const letters=book?.letters
  const current=book?.current
  const names=book?.names

  // M6: narrow the inputs to records-bearing references instead of `book`,
  // which useBook() swaps every 5s on its `now` tick. 月度 is excluded here.
  const source=useMemo(()=>{
    const periods=[...(letters||[]).filter(l=>l?.category==='花期'),current].filter(Boolean)
    // A `now`-independent signature of the real blooms; identical between
    // refreshes means the 72 row objects keep their identity.
    const key=periods.map((d,pi)=>(d.records||[]).map((r,n)=>Number.isFinite(r?.at)
      ?r.at+'|'+r.k+'|'+r.day+'|'+r.type
      :pi+'|'+n+'|'+r?.k+'|'+r?.day).join(';')).join('//')
    return {periods,key}
  },[letters,current])
  const periodsRef=useRef(source.periods)
  periodsRef.current=source.periods

  // Real blooms only: 花期 letters + current. Dedupe by at|k|day, the same
  // definition of "one bloom" as 包1, so counts match the letter total.
  const summary=useMemo(()=>{
    const rows=Array.from({length:KIND_COUNT},(_,k)=>({k,count:0,day:null,at:null,types:new Set()}))
    const periods=periodsRef.current
    const seen=new Set()
    for(let pi=0;pi<periods.length;pi++){
      const recs=periods[pi].records||[]
      for(let n=0;n<recs.length;n++){
        const r=recs[n]
        if(!r||!Number.isInteger(r.k)||r.k<0||r.k>=KIND_COUNT)continue
        const key=Number.isFinite(r.at)
          ?r.at+'|'+r.k+'|'+r.day
          :pi+'|'+n+'|'+r.k+'|'+r.day
        if(seen.has(key))continue
        seen.add(key)
        const e=rows[r.k]
        e.count++
        if(e.day==null||r.day<e.day||(r.day===e.day&&(e.at==null||r.at<e.at))){
          e.day=r.day
          e.at=r.at
        }
        e.types.add(r.type)
      }
    }
    return rows
  },[source.key])

  const unlocked=useMemo(()=>summary.reduce((n,e)=>n+(e.count>0?1:0),0),[summary])

  // 已开优先：朵数降序、初开日期升序、k 升序，全程确定性。
  const ordered=useMemo(()=>summary.slice().sort((a,b)=>
    Number(b.count>0)-Number(a.count>0)
    || b.count-a.count
    || (a.day??Infinity)-(b.day??Infinity)
    || a.k-b.k),[summary])

  const visible=useMemo(()=>{
    const q=query.trim().toLowerCase()
    return ordered.filter(e=>{
      if(shape!=='全部'&&kindShape(e.k)!==shape)return false
      if(!q)return true
      return KIND_NAMES[e.k].toLowerCase().includes(q)
        || KIND_VERSES[e.k].toLowerCase().includes(q)
        || kindShape(e.k).toLowerCase().includes(q)
    })
  },[ordered,query,shape])

  useLayoutEffect(()=>{
    const node=scrollRef.current
    if(!node)return
    node.scrollTop=selected==null?listTop.current:0
    const target=selected==null?node.querySelector('.atlas-picked'):node.querySelector('.atlas-to-list')
    target?.focus({preventScroll:true})
  },[selected])

  const open=useCallback(k=>{
    listTop.current=scrollRef.current?.scrollTop??0
    setPicked(k)
    setSelected(k)
  },[])
  function toList(){setSelected(null)}
  const active=selected==null?null:summary[selected]
  const growers=active?growersOf(active.types,names):''
  const locked=active?active.count===0:true
  const plain=!query.trim()&&shape==='全部'

  return <div className="atlas-page">
    <div className="atlas-top">
      <button type="button" className="atlas-back" onClick={onBack}>‹ 返回</button>
      <div className="atlas-title"><h2>花卉图鉴</h2><small>我们的植物册</small></div>
      <div className="atlas-progress" role="status" aria-label={'收藏进度 已解锁 '+unlocked+' / '+KIND_COUNT}>
        <span>已解锁 <b>{unlocked}</b> / {KIND_COUNT}</span>
        <i className="atlas-rule" style={{'--atlas-fill':(unlocked/KIND_COUNT*100)+'%'}}/>
      </div>
    </div>

    <div className="atlas-sheet">
      <div className="atlas-scroll" ref={scrollRef}>
        {selected==null?<>
          <div className="atlas-tools">
            <input className="atlas-search" type="search" value={query}
              onChange={e=>setQuery(e.target.value)}
              onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur()}}}
              placeholder="找花名 / 花语 / 轮廓" aria-label="按名字、花语或轮廓组查找"
              enterKeyHint="search" inputMode="search" autoComplete="off" autoCapitalize="off" spellCheck={false}/>
            <div className="atlas-shapes" role="group" aria-label="轮廓组切换">
              {SHAPES.map(s=><button type="button" key={s} className="atlas-chip"
                aria-pressed={shape===s} onClick={()=>setShape(s)}>{s}</button>)}
            </div>
          </div>
          {plain&&unlocked===0&&<p className="atlas-hint">还没有一朵花开过。独自专注或一起专注，每攒满 30 分钟就会开一朵花。</p>}
          {plain&&unlocked===KIND_COUNT&&<p className="atlas-hint">{KIND_COUNT} 种都收齐了，这本册子写满了我们的日子。</p>}
          {visible.length===0?<p className="atlas-hint">这一页没找到，换个名字或轮廓组再看看。</p>:
            <div className="atlas-grid">
              {visible.map(e=><AtlasCard key={e.k} entry={e} picked={picked} onOpen={open}/>)}
            </div>}
        </>:<div className="atlas-detail">
          <div className="atlas-detail-nav">
            <button type="button" className="atlas-to-list" onClick={toList}>‹ 回到图鉴</button>
            <span className="atlas-group">{kindShape(selected)}</span>
          </div>
          <div className="atlas-plate">
            <AtlasArt k={selected} large locked={locked}/>
            <span className="atlas-no">No. {String(selected+1).padStart(2,'0')}</span>
          </div>
          <h3 className="atlas-detail-name">{kindName(selected)}</h3>
          <p className="atlas-verse">{kindVerse(selected)}</p>
          {locked?<p className="atlas-unmet">还没遇见这一朵。花语先留着，等它开。</p>:
            <dl className="atlas-facts">
              <div><dt>初开日期</dt><dd>{active.day==null?'—':new Date(active.day*86400000).getUTCFullYear()+' 年 '+stamp(active.day)}</dd></div>
              <div><dt>首次绽放</dt><dd>{clockText(active.at)}</dd></div>
              <div><dt>累计朵数</dt><dd>{active.count} 朵</dd></div>
              <div><dt>由谁种出</dt><dd>{growers}</dd></div>
            </dl>}
        </div>}
      </div>
    </div>
  </div>
}
