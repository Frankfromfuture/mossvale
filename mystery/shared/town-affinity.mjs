// A reply uses the speaker's score before the interaction grants any points.
export function affinityTier(points=0){
  return points<=30?0:points<=60?1:points<=80?2:3
}

export function askForItem(points,item,first){
  return [
    first||'方便的话，能帮我带一份'+item+'吗？',
    '你要是顺路，帮我捎点'+item+'吧。',
    '我正缺'+item+'呢，帮我留意一下？',
    '跟你我就直说啦，缺的那份'+item+'，拜托你了。'
  ][affinityTier(points)]
}
