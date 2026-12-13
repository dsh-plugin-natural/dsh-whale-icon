import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'

export const home=()=>process.env.DSH_HOME?.trim()||join(homedir(),'.dsh')
export function locale(){
  let id
  try{id=JSON.parse(readFileSync(join(home(),'desktop-locale.json'),'utf8').replace(/^\uFEFF/,'')).desktop}catch{}
  if(!/^(zh|en)([-_]|$)/i.test(id||''))id=process.env.LC_ALL||process.env.LC_MESSAGES||process.env.LANG||Intl.DateTimeFormat().resolvedOptions().locale
  return /^zh/i.test(id)?'zh':'en'
}
const messages={
  description:['鲸鱼图标 · 切换样式或还原原版','Whale icons · Change style or restore the original'],
  hint:['蓝、黑、蓝透、黑透、还原','blue, black, blue-clear, black-clear, restore'],
  usage:['可用命令：/whale-icon 蓝、/whale-icon 黑、/whale-icon 蓝透、/whale-icon 黑透、/whale-icon 还原。前两种内部填白，后两种内部透明。','Use /whale-icon blue, /whale-icon black, /whale-icon blue-clear, /whale-icon black-clear or /whale-icon restore. The clear styles have transparent interiors.'],
  blue:['经典蓝 · 内部填白','Blue · white details'],black:['原版黑 · 内部填白','Black · white details'],
  'blue-clear':['经典蓝 · 内部透明','Blue · transparent details'],'black-clear':['原版黑 · 内部透明','Black · transparent details'],
  original:['官方原版','Original'],unknown:['其他样式','Other style'],
  status:['当前样式','Current style'],last:['上次选择','Last selection'],applied:['已应用','Applied'],
  refreshed:['窗口图标已更新。','Window icon updated.'],missing:['未找到可更新的窗口，请打开窗口后重发命令。','No matching window. Run the command again with the window open.'],
  win:['完全退出并重开 DSH 以刷新托盘。','Quit and reopen DSH to refresh the tray.'],
  mac:['已设置 Finder 应用图标。Dock 可能需要重开应用后才会刷新。','Finder icon updated. The Dock may need an app restart to refresh.'],
  linux:['已更新桌面启动项。任务栏和收藏栏的显示取决于桌面环境。','Launcher updated. Taskbar and favorites depend on the desktop environment.'],
  abort:['操作已取消。','Cancelled.'],invalid:['未识别到受支持的 DSH 桌面安装。','No supported DSH desktop installation found.'],
  custom:['快捷方式包含自定义目标或参数，已停止。','Stopped to preserve a custom shortcut target or arguments.'],
  unsafe:['目标不是普通文件，未修改。','Refusing to modify a non-regular file.'],
  verify:['文件校验失败。','File verification failed.'],rollback:['已撤销本次写入。','Changes rolled back.'],
  partial:['未能撤销以下文件的改动','Could not roll back these files'],
  native:['无法加载 Koffi 原生模块，请检查 DSH 版本和 CPU 架构。','Koffi could not load. Check the DSH build and CPU architecture.'],
  image:['无法载入图标。','Could not load the icon.'],failed:['图标操作失败','Icon operation failed'],
  permission:['没有写入权限，或安装位置为只读。','Write access denied or installation is read-only.'],
  macFail:['macOS 拒绝设置图标。请检查应用包是否可写。','macOS rejected the icon change. Check write access to the application.'],
  modified:['启动项已被其他程序修改，停止操作以保留更改。','Launcher changed outside this plugin. Stopped to preserve edits.'],
  state:['无法记录当前选择。','Could not save the current selection.'],
  init:['启动时未能设置窗口图标','Could not set the window icon at startup']
}
export const t=(key,lang=locale())=>messages[key]?.[lang==='zh'?0:1]??key
export function errorText(e,lang){
  if(['EACCES','EROFS','EPERM'].includes(e.code))return t('permission',lang)
  return Object.hasOwn(messages,e.message)?t(e.message,lang):t('failed',lang)+' · '+e.message
}
