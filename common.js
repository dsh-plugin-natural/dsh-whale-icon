import fs from 'node:fs'
import {basename,dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
export const styles=['blue','black','blue-clear','black-clear','original']
export const asset=(id,ext)=>fileURLToPath(new URL('./assets/'+id+'.'+ext,import.meta.url))
export function native(resources){
  const req=createRequire(import.meta.url)
  for(const key of [join(resources,'app.asar.unpacked/dsh/node_modules/koffi'),join(resources,'app.asar/dsh/node_modules/koffi'),'koffi']){
    try{return req(key)}catch{}
  }
  throw Error('native')
}
export function commit(files,extra=[]){
  const undo=new Map()
  function remember(f){
    const st=fs.lstatSync(f,{throwIfNoEntry:false})
    if(st&&!st.isFile())throw Error('unsafe')
    undo.set(f,st?fs.readFileSync(f):null)
  }
  try{
    for(const [f,bytes] of files){
      remember(f)
      if(bytes===null){
        if(undo.get(f)!==null)fs.unlinkSync(f)
      }else{
        if(undo.get(f)?.equals(bytes)){undo.delete(f);continue}
        fs.mkdirSync(dirname(f),{recursive:true})
        fs.writeFileSync(f,bytes)
        if(!fs.readFileSync(f).equals(bytes))throw Error('verify')
      }
    }
    for(const task of extra)task(remember)
  }catch(e){
    const errors=[]
    for(const [f,old] of [...undo].reverse())try{
      if(old===null)fs.rmSync(f,{force:true})
      else if(!fs.existsSync(f)||!fs.readFileSync(f).equals(old))fs.writeFileSync(f,old)
    }catch{errors.push(basename(f))}
    if(undo.size)e.rollback=errors
    throw e
  }
}
