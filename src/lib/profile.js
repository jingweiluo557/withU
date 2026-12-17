export function partnerLabel(gender) {
  return gender==='female'?'他':gender==='male'?'她':'对方'
}

const emptyPeriod={records:[],cycleDays:28,durationDays:5,lastStart:null}

export function periodView(data,gender) {
  const mine=gender==='female'
  return {
    editable:mine,
    title:gender==='male'?'她的生理期':'生理期记录',
    period:gender==='male'?data.partnerPeriod || emptyPeriod:data.period,
    needsProfile:!gender,
  }
}
