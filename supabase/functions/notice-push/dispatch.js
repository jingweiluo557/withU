// Only trusted push services, even if a database row was populated outside the RPC.
function validEndpoint(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.port && !url.username && !url.password &&
      /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(url.hostname)
  } catch { return false }
}

export async function dispatch(db, send) {
  const {data, error} = await db.rpc('claim_notice_pushes')
  if (error) throw Error('claim failed')
  await Promise.all(data.map(async row => {
    let result = 'expired'
    if (validEndpoint(row.subscription?.endpoint)) {
      try {
        // No message body or question text leaves the server: title is built in the worker.
        const body = JSON.stringify({type:'notice', id:row.notice_id, kind:row.kind,
          questionId:row.question_id ?? undefined, name:row.sender_name})
        await send(row.subscription, body)
        result = 'sent'
      } catch (error) {
        result = [404,410].includes(error?.statusCode) ? 'expired' : 'retry'
      }
    }
    const done = await db.rpc('finish_notice_push',{device_id:row.device_id,claim_id:row.claim_id,result})
    if (done.error) throw Error('delivery acknowledgement failed')
  }))
  return data.length
}
