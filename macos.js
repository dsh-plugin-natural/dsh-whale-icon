import fs from 'node:fs'
import {join,dirname,basename} from 'node:path'
import {asset,native,styles} from './common.js'
import {home} from './i18n.js'

export function workspace(k){
  const objc=k.load('/usr/lib/libobjc.A.dylib')
  const appKit=k.load('/System/Library/Frameworks/AppKit.framework/AppKit')
  const ptr='void *'
  const cls=objc.func('void *objc_getClass(const char *)')
  const sel=objc.func('void *sel_registerName(const char *)')
  const send=(ret,...args)=>objc.func('objc_msgSend',ret,[ptr,ptr,...args])
  const get=send(ptr),str=send(ptr,'str'),init=send(ptr,ptr),release=send('void')
  const set=send('int8_t',ptr,ptr,'uintptr_t')
  const ns=value=>str(cls('NSString'),sel('stringWithUTF8String:'),value)
  return (app,path)=>{
    const pool=get(cls('NSAutoreleasePool'),sel('new'))
    let image=null
    try{
      const ws=get(cls('NSWorkspace'),sel('sharedWorkspace'))
      if(!appKit||!ws)throw Error('native')
      if(path){
        image=init(get(cls('NSImage'),sel('alloc')),sel('initWithContentsOfFile:'),ns(path))
        if(!image)throw Error('image')
      }
      if(!set(ws,sel('setIcon:forFile:options:'),image,ns(app),0))throw Error('macFail')
    }finally{
      if(image)release(image,sel('release'))
      if(pool)release(pool,sel('drain'))
    }
  }
}
export function macos(exe,connect=workspace,state=join(home(),'dsh-whale-macos.json')){
  const bin=dirname(exe),contents=dirname(bin),app=dirname(contents)
  if(basename(bin)!=='MacOS'||basename(contents)!=='Contents'||!/^DeepSeek Harness\.app$/i.test(basename(app))||!fs.existsSync(join(contents,'Info.plist')))throw Error('invalid')
  function identify(){
    try{const v=JSON.parse(fs.readFileSync(state,'utf8'));if(v.app===app&&styles.includes(v.id))return v.id}catch{}
    return 'original'
  }
  let setIcon
  return {identify,last:true,change(id){
    if(!styles.includes(id))throw Error('invalid')
    const st=fs.lstatSync(state,{throwIfNoEntry:false})
    if(st&&!st.isFile())throw Error('unsafe')
    setIcon??=connect===workspace?workspace(native(join(contents,'Resources'))):connect()
    setIcon(app,id==='original'?null:asset(id,'png'))
    try{
      if(id==='original')fs.rmSync(state,{force:true})
      else {fs.mkdirSync(dirname(state),{recursive:true});fs.writeFileSync(state,JSON.stringify({app,id}))}
    }catch{return ['mac','state']}
    return ['mac']
  }}
}
