import fs from 'node:fs'
import {asset,styles,native,commit} from './common.js'
import {join} from 'node:path'
import {existsSync} from 'node:fs'

export function windows(dir) {
  if(process.platform!=='win32'||!['x64','arm64'].includes(process.arch)) throw Error('invalid')
  const k=native(join(dir,'resources'))
  const ole=k.load('ole32.dll'),shell=k.load('shell32.dll'),user=k.load('user32.dll')
  const init=ole.func('int CoInitializeEx(void *, uint32_t)'), done=ole.func('void CoUninitialize()')
  const create=ole.func('int CoCreateInstance(void *,void *,uint32_t,void *,_Out_ void **)')
  const notify=shell.func('void SHChangeNotify(int, uint32_t, str16, void *)')
  const assoc=shell.func('void SHChangeNotify(int, uint32_t, void *, void *)')
  const folder=shell.func('int SHGetFolderPathW(void *,int,void *,uint32_t,void *)')
  const check=r=>{if(r<0)throw Error('Windows HRESULT 0x'+(r>>>0).toString(16))}
  const cls=Buffer.from('0114020000000000c000000000000046','hex')
  const iid=Buffer.from('f914020000000000c000000000000046','hex')
  const ipf=Buffer.from('0b01000000000000c000000000000046','hex')
  const ptr='void *',cache=new Map()
  function method(obj,slot,types,...args){
    const signature=types.join(',')
    if(!cache.has(signature))cache.set(signature,k.proto('int',[ptr,...types]))
    const table=k.decode(obj,ptr), fn=k.decode(table,slot*8,ptr)
    return k.call(fn,cache.get(signature),obj,...args)
  }
  const string=b=>b.toString('utf16le').split('\0')[0]
  function links(){
    return [16,2].map(id=>{const b=Buffer.alloc(520);check(folder(null,id,null,0,b));return join(string(b),'DeepSeek Harness.lnk')})
  }
  function shortcut(file,update){
    const hr=init(null,2)
    if(hr!==-2147417850)check(hr)
    const link=[null],persist=[null]
    try{
      check(create(cls,null,1,iid,link))
      const l=link[0]
      check(method(l,0,[ptr,'_Out_ void **'],ipf,persist))
      if(existsSync(file))check(method(persist[0],5,['str16','uint32_t'],file,0))
      if(update){
        check(method(l,20,['str16'],update.target))
        check(method(l,9,['str16'],dir))
        check(method(l,17,['str16','int'],update.icon,0))
        check(method(persist[0],6,['str16','int'],file,1))
        notify(0x2000,0x1005,file,null)
      }
      const path=Buffer.alloc(65536),args=Buffer.alloc(65536),icon=Buffer.alloc(65536),idx=Buffer.alloc(4)
      check(method(l,3,[ptr,'int',ptr,'uint32_t'],path,32768,null,4))
      check(method(l,10,[ptr,'int'],args,32768))
      check(method(l,16,[ptr,'int',ptr],icon,32768,idx))
      return {target:string(path),args:string(args),icon:string(icon),index:idx.readInt32LE()}
    }finally{
      if(persist[0])method(persist[0],2,[])
      if(link[0])method(link[0],2,[])
      if(hr>=0)done()
    }
  }
  const find=user.func('void *FindWindowExW(void *,void *,str16,void *)')
  const owner=user.func('uint32_t GetWindowThreadProcessId(void *,_Out_ uint32_t *)')
  // DSH constructs its main window hidden before starting the plugin host.
  const getOwner=user.func('void *GetWindow(void *,uint32_t)')
  const getLong=user.func('int32_t GetWindowLongW(void *,int)')
  const send=user.func('intptr_t SendMessageTimeoutW(void *,uint32_t,uintptr_t,void *,uint32_t,uint32_t,_Out_ void **)')
  const load=user.func('void *LoadImageW(void *,str16,uint32_t,int,int,uint32_t)')
  const images=new Map()
  function refresh(pid,path){
    let h=null,count=0
    for(let i=0;i<256;i++){
      h=find(null,h,'Chrome_WidgetWin_1',null)
      if(!h)break
      const id=[0];owner(h,id)
      if(id[0]!==pid||getOwner(h,4)||(getLong(h,-20)&0x80))continue
      for(const size of [1,0]){
        let icon=null
        if(path){
          const key=path+size
          if(!images.has(key)){const n=size?48:24,v=load(null,path,1,n,n,16);if(!v)throw Error('image');images.set(key,v)}
          icon=images.get(key)
        }
        const cur=[null]
        if(!send(h,127,size,null,2,300,cur))continue
        if(cur[0]!==icon)send(h,128,size,icon,2,300,[null])
        if(size && send(h,127,size,null,2,300,cur)&&cur[0]===icon)count++
      }
    }
    return count
  }
  return {links,shortcut,refresh,reload:()=>assoc(0x08000000,0,null,null)}
}

const read=f=>fs.readFileSync(f)
const same=(a,b)=>a.toLowerCase()===b.toLowerCase()
const old=['DSH-WindowIcon.exe','DSH-WindowIcon-v2.exe','DSH-WindowIcon-Black-v2.exe','DSH-WindowIcon-BlueClear.exe','DSH-WindowIcon-BlackClear.exe']
const custom=styles.filter(id=>id!=='original')
export function controller(dir,win,pid){
  const target=join(dir,'DeepSeek Harness.exe'),res=join(dir,'resources'),png=join(res,'icon.png'),ico=join(res,'tray.ico')
  if(!fs.existsSync(join(res,'app.asar'))||![target,png,ico].every(f=>fs.existsSync(f)&&fs.lstatSync(f).isFile()))throw Error('invalid')
  const iconFor=id=>id==='original'?target:join(res,'DSH-Whale-'+id+'.ico')
  function identify(){
    const a=read(png),b=read(ico)
    return styles.find(id=>a.equals(read(asset(id,'png')))&&b.equals(read(asset(id,'ico'))))
  }
  let active=identify()
  const allowed=s=>!s.args&&[target,...old.map(n=>join(res,n))].some(t=>same(s.target,t))
  function refreshWindow(){
    if(!active)return 0
    return win.refresh(pid,active==='original'?null:asset(active,'ico'))
  }
  // A DSH update replaces the installation directory wholesale: the style ICO
  // under resources/ vanishes while shortcuts keep pointing at it. That dangling
  // icon path is the only surviving record of the style the user had chosen.
  function dangling(){
    for(const f of win.links()){
      try{
        if(!fs.existsSync(f)||!fs.lstatSync(f).isFile())continue
        const s=win.shortcut(f)
        if(!allowed(s))continue
        const id=custom.find(id=>same(s.icon,iconFor(id)))
        if(id&&!fs.existsSync(s.icon))return id
      }catch{}
    }
  }
  function apply(id,strict){
    if(!styles.includes(id))throw Error('invalid')
    const icon=iconFor(id),data=read(asset(id,'ico'))
    const files=new Map([[png,read(asset(id,'png'))],[ico,data]])
    if(id!=='original')files.set(icon,data)
    const links=win.links(),tasks=[]
    let stale=false
    for(const f of links){
      if(fs.existsSync(f)){
        if(!fs.lstatSync(f).isFile()){if(strict)throw Error('unsafe');continue}
        const s=win.shortcut(f)
        if(!allowed(s)){if(strict)throw Error('custom');continue}
        if(same(s.target,target)&&same(s.icon,icon)&&s.index===0){
          // The shortcut already names the style icon. Re-save it when that icon
          // was (re)written after the shortcut, so Explorer drops any cached
          // missing-icon state and picks the restored icon up.
          const mtime=fs.statSync(icon,{throwIfNoEntry:false})?.mtimeMs
          if(id==='original'||(mtime&&fs.lstatSync(f).mtimeMs>=mtime))continue
          stale=true
        }
      }
      tasks.push(remember=>{
        remember(f);win.shortcut(f,{target,icon})
        const s=win.shortcut(f)
        if(!same(s.target,target)||!same(s.icon,icon)||s.index!==0)throw Error('verify')
      })
    }
    commit(files,tasks)
    active=id
    if(stale)try{win.reload?.()}catch{}
    let n=0
    try{n=refreshWindow()}catch{}
    return n
  }
  function refresh(){
    if(active&&active!=='original')return apply(active,false)
    const id=dangling()
    if(!id)return 0
    return apply(id,false)
  }
  function change(id){
    const n=apply(id,true)
    return [n?'refreshed':'missing','win']
  }
  return {change,refresh,identify}
}
