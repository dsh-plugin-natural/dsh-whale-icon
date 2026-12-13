import fs from 'node:fs'
import {join,basename,isAbsolute} from 'node:path'
import {homedir} from 'node:os'
import {createHash} from 'node:crypto'
import {asset,commit,styles} from './common.js'
const mark='X-DSH-Whale-Style'
const hash=s=>createHash('sha256').update(s).digest('hex')
const read=f=>fs.readFileSync(f,'utf8')
const esc=s=>s.replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll('\r','\\r')
const quote=s=>'"'+esc(s.replace(/["`$\\]/g,'\\$&').replaceAll('%','%%'))+'"'
function section(text){
  return text.match(/^\[Desktop Entry\][^\n]*\n(?:[^\[\n][^\n]*\n|\n|[^\[\n][^\n]*$)*/m)?.[0]||''
}
function field(body,key){
  return body.split(/\r?\n/).find(line=>line.startsWith(key+'='))?.slice(key.length+1)
}
function matches(body,exe){
  const command=field(body,'Exec')||''
  const target=command.match(/^(?:"([^"]+)"|([^\s]+))/)
  const path=target?.[1]||target?.[2]||''
  return field(body,'Type')==='Application'&&(path===exe||command===quote(exe)+' %U'||(/^deepseek[ -]?harness$/i.test(basename(path))&&/^DeepSeek Harness$/i.test(field(body,'Name')||'')))
}
function entry(file){
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())return ''
  return section(read(file))
}
function locate(folder,exe){
  if(!fs.existsSync(folder)||!fs.statSync(folder).isDirectory())return
  for(const name of fs.readdirSync(folder).filter(n=>n.endsWith('.desktop')).sort()){
    const file=join(folder,name)
    try{if(matches(entry(file),exe))return file}catch(e){if(!['ENOENT','EACCES','EPERM'].includes(e.code))throw e}
  }
}
function desktopDir(root,env){
  const config=env.XDG_CONFIG_HOME||join(root,'.config')
  try{
    const p=read(join(config,'user-dirs.dirs')).match(/^XDG_DESKTOP_DIR="([^"]+)"$/m)?.[1]?.replace(/^\$HOME(?=\/)/,()=>root)
    if(p&&isAbsolute(p)&&p!==root)return p
  }catch{}
  return join(root,'Desktop')
}
export function linux(exe,env=process.env,root=homedir()){
  const binary=env.APPIMAGE||exe
  if(!isAbsolute(binary)||/[\r\n]/.test(binary)||!fs.existsSync(binary))throw Error('invalid')
  const data=isAbsolute(env.XDG_DATA_HOME||'')?env.XDG_DATA_HOME:join(root,'.local/share')
  const apps=join(data,'applications'),desktop=desktopDir(root,env)
  const dirs=(env.XDG_DATA_DIRS||'/usr/local/share:/usr/share').split(':').filter(isAbsolute)
  let system
  for(const d of dirs){system=locate(join(d,'applications'),binary);if(system)break}
  const user=locate(apps,binary)
  const item=user||join(apps,system?basename(system):'deepseek-harness.desktop')
  const identify=()=>{const value=field(entry(item),mark);return styles.includes(value)?value:'original'}
  function change(id){
    if(!styles.includes(id))throw Error('invalid')
    const edits=new Map()
    const icon=join(data,'icons','dsh-whale',id+'.png')
    if(id!=='original')edits.set(icon,fs.readFileSync(asset(id,'png')))
    function edit(file){
      if(!file||edits.has(file))return
      const exists=fs.existsSync(file)
      if(!exists&&id==='original')return
      const original=exists?read(file):system?read(system):'[Desktop Entry]\nType=Application\nName=DeepSeek Harness\nExec='+quote(binary)+' %U\nTerminal=false\nCategories=Development;\n'
      let body=section(original)
      if(!body||exists&&!matches(body,binary))throw Error('modified')
      const nl=body.includes('\r\n')?'\r\n':'\n'
      const mode=field(body,'X-DSH-Whale-Mode')
      const clean=body.replace(/^X-DSH-Whale-(Style|Mode|Hash|IconKey)=.*\r?\n?/gm,'')
      if(mode==='existing'&&!styles.slice(0,4).some(style=>field(body,'Icon')===esc(join(data,'icons','dsh-whale',style+'.png'))))throw Error('modified')
      const previous=field(body,'X-DSH-Whale-IconKey')
      const prior=previous===undefined?field(body,'Icon'):previous.slice(1)
      const generated=!exists||mode==='generated'
      if(mode==='generated'&&field(body,'X-DSH-Whale-Hash')!==hash(original.replace(/^X-DSH-Whale-Hash=.*\r?\n?/gm,'')))throw Error('modified')
      if(id==='original'&&!mode)return
      if(id==='original'&&generated){edits.set(file,null);return}
      const key=id==='original'?prior:esc(icon)
      const found=field(clean,'Icon')!==undefined
      let next=clean.replace(/^Icon=.*\r?\n?/m,()=>key?'Icon='+key+nl:'')
      if(!next.endsWith('\n'))next+=nl
      if(key&&!found)next+='Icon='+key+nl
      if(id!=='original'){
        next+=mark+'='+id+nl+'X-DSH-Whale-Mode='+(generated?'generated':'existing')+nl
        if(!generated)next+='X-DSH-Whale-IconKey=:'+ (prior||'')+nl
        if(generated)next+='X-DSH-Whale-Hash='+hash(original.replace(body,()=>next))+nl
      }
      edits.set(file,Buffer.from(original.replace(body,()=>next)))
    }
    edit(item)
    edit(locate(desktop,binary))
    commit(edits)
    return ['linux']
  }
  return {identify,change}
}
