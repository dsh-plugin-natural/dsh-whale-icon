import {basename,dirname} from 'node:path'
import {windows,controller as winController} from './windows.js'
import {macos} from './macos.js'
import {linux} from './linux.js'
import {styles} from './common.js'
import {locale,t,errorText} from './i18n.js'

export const name='dsh-whale-icon'
export const inject=['commands']
const aliases=new Map(Object.entries({'蓝':'blue','黑':'black','蓝透':'blue-clear','黑透':'black-clear','还原':'original',restore:'original'}))
export function handlerFor(driver,language=locale){
  return ({rawInput='',signal})=>{
    const lang=language(),msg=k=>t(k,lang),sep=lang==='zh'?'：':': '
    try{
      if(signal?.aborted)throw Error('abort')
      const arg=rawInput.trim().toLowerCase()
      if(!arg||['help','status','帮助','状态'].includes(arg)){
        return {kind:'success',text:msg(driver.last?'last':'status')+sep+msg(driver.identify()||'unknown')+'\n'+msg('usage')}
      }
      const id=aliases.get(arg)||arg
      if(!styles.includes(id))return {kind:'error',text:msg('usage')}
      const notes=driver.change(id)
      return {kind:'success',text:msg('applied')+sep+msg(id)+'\n'+notes.map(msg).join(lang==='zh'?'':' ')}
    }catch(e){
      const rollback=e.rollback?.length?msg('partial')+sep+e.rollback.join(', '):e.rollback?msg('rollback'):''
      return {kind:'error',text:[errorText(e,lang),rollback].filter(Boolean).join('\n')}
    }
  }
}
export function controller(dir,win,pid){
  const driver=winController(dir,win,pid)
  return {...driver,handler:handlerFor(driver)}
}
function desktop(){
  const pattern=process.platform==='linux'?/^(deepseek[ -]?harness|dsh-desktop)$/i:/^deepseek[ -]?harness(?:\.exe)?$/i
  const exe=[process.execPath,process.env.DSH_DESKTOP_NODE_EXECUTABLE].find(p=>p&&pattern.test(basename(p)))
  if(!exe)throw Error('invalid')
  if(process.platform==='darwin')return macos(exe)
  if(process.platform==='linux')return {identify:()=>linux(exe).identify(),change:id=>linux(exe).change(id)}
  if(process.platform==='win32')return winController(dirname(exe),windows(dirname(exe)),process.ppid)
  throw Error('invalid')
}
export function apply(ctx){
  ctx.effect(function*(){
    let driver,handler
    try{driver=desktop();handler=handlerFor(driver)}
    catch(e){handler=()=>({kind:'error',text:errorText(e,locale())})}
    yield ctx.commands.register({definitionId:'dsh-whale-icon',name:'whale-icon',description:t('description'),input:{hint:t('hint')},handler})
    try{driver?.refresh?.()}catch(e){ctx.logger?.warn?.(t('init')+' · '+errorText(e,locale()))}
  },'dsh-whale-icon')
}
