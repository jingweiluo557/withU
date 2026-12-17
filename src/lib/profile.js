export function partnerLabel(gender) {
  return gender==='female'?'他':gender==='male'?'她':'对方'
}

export function periodView(data, gender, partner) {
  const helping = gender === 'male'
  // Local demo profiles share a single calendar. Cloud calendars are member-owned.
  const key = helping && data.partnerPeriod ? 'partnerPeriod' : 'period'
  const canHelp = !data.partnerPeriod || (partner?.gender === 'female' && !!partner.user_id)
  return {
    key, helping,
    editable: gender === 'female' || (helping && canHelp),
    title: helping ? '她的生理期' : '生理期记录',
    period: data[key],
    needsProfile: !gender,
  }
}
