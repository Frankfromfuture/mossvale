// Gold and wood share the same transaction as the placement. Rearranging costs zero.
export function shortage(s,fee,wood){
  const coins=fee-s.wallet,logs=wood-(s.bag.wood||0)
  const missing=[coins>0&&coins+' 金币',logs>0&&logs+' 木材'].filter(Boolean)
  return missing.length?'还差 '+missing.join('、'):''
}
export function saveBuild(ui,fee,wood,apply,undo){
  const {life,s}=ui
  if(!life.change(wood?{wood}:{},{},-fee)){
    ui.app.toast(shortage(s,fee,wood))
    return false
  }
  apply()
  if(ui.app.save())return true
  undo()
  s.wallet+=fee
  if(wood)life.add('wood',wood)
  ui.app.toast('存档空间不足，本次布置已撤销。')
  return false
}
