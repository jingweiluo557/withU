import { useState } from 'react'
import { BookHeart, CalendarDays, Check, ChevronLeft, ChevronRight, Flower2, Heart, Pencil, Settings2 } from 'lucide-react'
import { useDaily } from '../../context/DailyContext.jsx'
import { useSpace } from '../../context/SpaceContext.jsx'
import { dateKey, dayLabel, monthDays, monthLabel, parseDate } from '../../lib/diary.js'
import { shiftDate } from '../../lib/daily.js'
import { periodDayType, periodSummary, careFor, periodEnd } from '../../lib/cycle.js'
import { Sheet } from '../Sheet.jsx'
import { navigate } from '../../hooks/useAppRoute.js'
import { DailyHeader } from './DailyShared.jsx'
import { CycleJournal } from './CycleJournal.jsx'
import { CycleDial } from './CycleDial.jsx'
import './cycle.css'

function Calendar({period,date,today,onDate}) {
  const [month,setMonth]=useState(parseDate(date))
  const move=n=>setMonth(new Date(month.getFullYear(),month.getMonth()+n,1))
  return <section className="dr-card dr-period-calendar">
    <div className="dr-period-month">
      <button className="icon-button" onClick={()=>move(-1)} aria-label="上个月"><ChevronLeft size={17}/></button>
      <h3>{monthLabel(month)}</h3>
      <button className="icon-button" onClick={()=>move(1)} aria-label="下个月"><ChevronRight size={17}/></button>
    </div>
    <div className="dr-period-days">
      {['一','二','三','四','五','六','日'].map(day=><span className="dr-period-weekday" key={day}>{day}</span>)}
      {monthDays(month).map((day,i)=>{
        if(!day) return <span key={i}/>
        const type=periodDayType(period,day,today), note=period.notes?.[day]
        return <button key={day} disabled={day>today} onClick={()=>onDate(day)}
          className={[type,day===date?'selected':'',day===today?'current':''].join(' ')}
          aria-label={day+(type==='recorded'?'，经期记录':type==='predicted'?'，预计经期':'')+(note?'，有小记':'')}
          aria-pressed={day===date}><span>{parseDate(day).getDate()}</span>{note && <i/>}</button>
      })}
    </div>
    <div className="dr-period-legend"><span><i/>已记录</span><span><i/>预计经期</span><span>• 有小记</span>
      <button onClick={()=>{setMonth(parseDate(today));onDate(today)}}>回今天</button>
    </div>
  </section>
}

function Settings({period,onClose,notify}) {
  const {setPeriodSettings}=useDaily()
  const [length,setLength]=useState(period.cycleDays)
  const [duration,setDuration]=useState(period.durationDays)
  const [manual,setManual]=useState(!!period.manual)
  const [error,setError]=useState('')
  return <Sheet title="周期设置" subtitle="未记录结束日时，按经期天数估计。实际记录优先。" onClose={onClose}>
    <form className="dr-form" onSubmit={async e=>{
      e.preventDefault()
      if(+duration>=+length) return setError('经期需要短于整个周期。')
      if(await setPeriodSettings(+length,+duration,manual)){onClose();notify('周期设置已更新')}
    }}>
      <div className="dr-form-row">
        <label>周期天数<input type="number" min={7} max={90} value={length} onChange={e=>{setLength(e.target.value);setManual(true)}} required/></label>
        <label>经期天数<input type="number" min={1} max={20} value={duration} onChange={e=>setDuration(e.target.value)} required/></label>
      </div>
      <button type="button" className="cj-auto" aria-pressed={!manual} onClick={()=>setManual(!manual)}>
        {!manual && <Check size={14}/>}参考最近的周期长度{manual?'（已关闭）':''}
      </button>
      <p className="local-hint">至少有 3 个完整间隔后，取最近最多 6 次的中位数。记录不足或波动较大时，使用设置的天数。</p>
      {error && <p role="alert">{error}</p>}
      <button className="primary-button">保存周期设置</button>
    </form>
  </Sheet>
}

function EditDates({record,today,helping,onClose,notify}) {
  const {savePeriod,cycle}=useDaily()
  const [start,setStart]=useState(record.start)
  const [end,setEnd]=useState(record.estimated?'':record.end||'')
  const [error,setError]=useState('')
  async function submit(action){
    const latest=cycle.period.records.find(r=>r.id===record.id)
    if(!latest || latest.start!==record.start || latest.end!==record.end || latest.estimated!==record.estimated)
      return setError('对方已经更新了日期，请重新打开后再调整。')
    const result=await savePeriod({action,id:record.id,start,end:end||null})
    if(result.error) return setError(result.error)
    if(result.ok){onClose();notify('经期记录已更新')}
  }
  return <Sheet title="调整经期日期" subtitle="结束日填最后一天。估计的日期需手动确认，小记会留在原来的日期。" onClose={onClose}>
    <form className="dr-form" onSubmit={e=>{e.preventDefault();submit('edit')}}>
      <label>开始日期<input type="date" max={today} required value={start} onChange={e=>setStart(e.target.value)}/></label>
      <label>结束日期<input type="date" min={start} max={today} value={end} onChange={e=>setEnd(e.target.value)}/></label>
      {error && <p role="alert">{error}</p>}
      <button className="primary-button">保存日期</button>
      {!helping && <button type="button" className="cancel-button" onClick={()=>{
        if(window.confirm('删除这次经期记录？当天的小记会保留。')) submit('remove')
      }}>删除这次记录</button>}
    </form>
  </Sheet>
}

function Reading() {
  return <details className="cycle-reading">
    <summary>怎样看周期环与身体变化</summary>
    <p>月经第一天算第 1 天。未填结束日时按设置估计，补记后以实际日期为准。月经期也属于卵泡期的早段，图中分开显示。</p>
    <p>用预计下次来潮前约 10–16 天标出可能的排卵时段。仅供参考，不能确认排卵日、用于避孕或诊断。周期波动明显时不标出排卵时段。</p>
    <p>白带通常透明或偏白。如果颜色、气味或质地异常，或有瘙痒、疼痛，请就医。经量显著增多、反复影响日常生活也建议咨询医生。疼痛剧烈或明显加重时及时就医。</p>
    <p>资料来自英国 NHS 和克利夫兰诊所</p>
    {[
      ['周期与排卵','https://www.nhs.uk/conditions/periods/fertility-in-the-menstrual-cycle/'],
      ['卵泡期','https://my.clevelandclinic.org/health/body/23953-follicular-phase'],
      ['经期不适','https://www.nhs.uk/symptoms/period-pain/'],
      ['经前变化','https://www.nhs.uk/conditions/pre-menstrual-syndrome/'],
      ['白带','https://www.nhs.uk/symptoms/vaginal-discharge/'],
      ['推迟','https://www.nhs.uk/symptoms/missed-or-late-periods/'],
    ].map(([name,url])=><a key={name} href={url} target="_blank" rel="noreferrer">{name}</a>)}
  </details>
}

export function Period({date,onDate,onBack,onFeedback,notify,perspective='both'}) {
  const {cycle:view,startPeriod,endPeriod}=useDaily()
  const {saving,people}=useSpace()
  const {period,editable,helping:accountHelps,title,needsProfile}=view
  const [reader,setReader]=useState('me')
  const shared=perspective==='both'
  const preview=(shared?reader:perspective)==='partner'
  // Reading the other side changes the guidance only, never the account or calendar.
  const helping=preview?!accountHelps:accountHelps
  const canWriteNote=!preview && !accountHelps
  const today=dateKey(new Date())
  const [calendar,setCalendar]=useState(false)
  const [drafts,setDrafts]=useState({})
  const [dialog,setDialog]=useState(null)
  const status=periodSummary(period,date)
  const note=period.notes?.[date] || {}
  const care=careFor(status,note,helping)
  const records=period.records.slice().sort((a,b)=>b.start.localeCompare(a.start))
  const canStart=!records.length || date>periodEnd(records[0],period)
  const canEnd=records.some(r=>!r.end && r.start<=date)
  const close=()=>setDialog(null)
  async function record(action) {
    if(action===endPeriod && status.latest && status.day>period.durationDays &&
      !window.confirm('从 '+dayLabel(status.latest.start)+' 到所选日期共 '+status.day+' 天，确认记为这次经期吗？')) return
    if(action===startPeriod && canEnd &&
      !window.confirm('上次结束日期尚未确认。保留估计日期，并开始新一次记录吗？')) return
    const result=await action(date)
    if(result.error) notify(result.error)
    else if(result.ok) notify('经期日期已记下')
  }
  return <div className="dr-page page-enter cycle-page">
    <DailyHeader title={title} onBack={onBack} onFeedback={onFeedback}/>
    <div className="dr-page-body">
      {!editable ? <section className="dr-card">
        <p>{needsProfile?'请先到「我们」完善个人资料。':'她加入空间并在资料中选择女生后，就可以一起记录了。'}</p>
        {needsProfile && <button className="soft-button" onClick={()=>navigate('/us')}>去完善资料</button>}
      </section> : <>
        <nav className="cycle-tabs" aria-label="生理期视图">
          <button aria-pressed={!calendar} onClick={()=>setCalendar(false)}><BookHeart size={16}/>每日小记</button>
          <button aria-pressed={calendar} onClick={()=>setCalendar(true)}><CalendarDays size={16}/>周期日历</button>
        </nav>
        <section className="dr-period-hero">
          <div className="cycle-toolbar">
            <div className="cycle-date">
              <button aria-label="前一天" onClick={()=>onDate(shiftDate(date,-1))}><ChevronLeft size={16}/></button>
              <button onClick={()=>onDate(today)}>{dayLabel(date)}{date===today?' · 今天':' · 回今天'}</button>
              <button aria-label="后一天" disabled={date>=today} onClick={()=>onDate(shiftDate(date,1))}><ChevronRight size={16}/></button>
            </div>
            {shared && <div className="cycle-reader" role="group" aria-label="生理期视角">
              <button aria-pressed={!preview} onClick={()=>setReader('me')}>你看</button>
              <button aria-pressed={preview} onClick={()=>setReader('partner')}>{people.partner.label}看</button>
            </div>}
          </div>
          <CycleDial status={status} large={calendar} helping={helping}/>
          {!calendar && <p className="cycle-why">{care.why}</p>}
        </section>
        {calendar && <Calendar key={date} date={date} today={today} period={period} onDate={onDate}/>}
        <div className="cycle-actions">
          {(calendar || canStart) && <button onClick={()=>record(startPeriod)} disabled={!canStart||saving||date>today}>
            <Flower2 size={15}/>记录{date===today?'今天':dayLabel(date)}来了
          </button>}
          {(calendar || canEnd) && <button onClick={()=>record(endPeriod)} disabled={!canEnd||saving||date>today}><Check size={15}/>记录结束</button>}
          {calendar && period.notes?.[date] && <button onClick={()=>setCalendar(false)}>看小记</button>}
        </div>
        {!calendar && <>
          <CycleJournal key={date+reader} readOnly={!canWriteNote} draft={drafts[date]} setDraft={value=>setDrafts(prev=>({...prev,[date]:value}))} date={date} today={today} note={note} helping={helping} notify={notify}/>
          <section className="cycle-care">
            <h3><Heart size={14}/>{date===today?'今天':'这天'}{helping?'可以怎么陪她':'怎么照顾自己'}</h3>
            <p>{care.advice}</p>
          </section>
        </>}
        <div className="dr-period-setting">
          <div><span>周期 {status.length} 天 · 经期 {period.durationDays} 天</span>
            <p>{status.automatic?'参考最近 '+status.count+' 个间隔':'按设置估算'} · 不能用于避孕</p>
          </div>
          <button onClick={()=>setDialog('settings')} aria-label="调整生理期周期"><Settings2 size={18}/></button>
        </div>
        <Reading/>
        {records.length>0 && <section className="dr-card">
          <h3>经期记录</h3>
          <div className="dr-period-history">{records.map(r=><div key={r.id} className={r.end&&!r.estimated?'wu-confirmed':'wu-predicted'}>
            <Flower2 size={17}/>
            <p>{r.start.replaceAll('-','.')} — {r.end&&!r.estimated?r.end.replaceAll('-','.'):
              ((!r.end && today<=periodEnd(r,period)?'记录中 · ':'')+'预计至 '+dayLabel(periodEnd(r,period)))}</p>
            <button onClick={()=>setDialog(r)} aria-label={'调整日期 '+r.start}><Pencil size={15}/></button>
          </div>)}</div>
        </section>}
        {dialog==='settings' && <Settings period={period} onClose={close} notify={notify}/>}
        {dialog?.id && <EditDates record={dialog} today={today} helping={accountHelps} onClose={close} notify={notify}/>}
      </>}
    </div>
  </div>
}
