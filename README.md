# dsh-whale-icon · v1.1.1

用 `/whale-icon` 为 DeepSeek Harness 切换蓝色或黑色鲸鱼，腹部和眼睛可选白色或透明。四种样式的外部背景均透明。

Use `/whale-icon` to switch between blue and black whales with white or transparent details. All four styles have transparent backgrounds.

Windows · macOS · Linux | [中文](#安装和使用) · [English](#installation-and-behavior) | [MIT](LICENSE)

## 命令 / Commands

| 中文 | English | 样式 / Style |
| --- | --- | --- |
| `/whale-icon 状态` | `/whale-icon status` | 状态和帮助 · Status and help |
| `/whale-icon 蓝` | `/whale-icon blue` | 经典蓝，内部填白 · Blue with white details |
| `/whale-icon 黑` | `/whale-icon black` | 原版黑，内部填白 · Black with white details |
| `/whale-icon 蓝透` | `/whale-icon blue-clear` | 经典蓝，内部透明 · Blue with transparent details |
| `/whale-icon 黑透` | `/whale-icon black-clear` | 原版黑，内部透明 · Black with transparent details |
| `/whale-icon 还原` | `/whale-icon restore` | 还原原版 · Restore the original |

![图标样式预览 / Icon previews](media/styles.png)

## GitHub 安装 / Install from GitHub

```sh
dsh plugin --profile desktop add github:dsh-plugin-natural/dsh-whale-icon
```

## 安装和使用

输入 `/whale-icon` 查看状态和帮助。卸载前请先执行 `/whale-icon 还原`。

可使用上方 GitHub 安装命令，或将 dsh-whale-icon 文件夹解压到固定位置，在 DSH 桌面端的插件管理中选择本地目录安装，再完全退出并重新打开 DSH。安装本身不更改图标。插件优先读取 DSH_HOME 或 ~/.dsh 下 desktop-locale.json 的 desktop 字段，未指定中文或英文时使用系统语言，其他语言默认英文。两种语言的命令始终通用。切换语言后重新加载插件可更新命令列表提示。

- Windows x64 / ARM64 使用 DSH 的 Koffi 和 Windows 系统接口。更新桌面、开始菜单、窗口和托盘资源。完全退出后重开以刷新托盘。自定义窗口图标在启动时设置一次，窗口被重建时可重发命令。DSH 更新会整体替换安装目录；若更新后桌面或开始菜单快捷方式仍指向已被清除的样式 ICO，下次启动时插件会据此识别上次样式并自动重写图标资源与快捷方式，同时刷新窗口图标与桌面图标，托盘仍需重开 DSH 刷新。还原使用内置的 DSH 0.3.0 官方资源。安装目录必须可写。
- macOS 使用 NSWorkspace 设置 DeepSeek Harness.app 的 Finder 自定义图标。还原时清除自定义图标，显示应用自带图标。需要可写的应用包，建议先移出磁盘映像。Dock 可能需要重开应用才能刷新。状态显示上次选择，保存在 DSH 数据目录的 dsh-whale-macos.json，清除图标时删除。不会修改应用包内的签名资源。
- Linux 适用于遵循 XDG 规范的桌面环境。更新当前用户的应用菜单和已有的 DSH 桌面启动项。若存在系统启动项则使用同名用户覆盖项，未找到时创建用户启动项。还原会移除本插件生成的未改动覆盖项，已有个人启动项只在自身记录原 Icon 键以便复原。系统目录不会被改写。任务栏、收藏栏和窗口是否采用新图标取决于桌面环境。
- Windows 和 macOS 优先使用 DSH 自带 Koffi。若宿主没有提供它，可在插件目录安装 package.json 声明的可选依赖 koffi 3.1.1。Linux 不需要该模块。
- 没有独立程序、轮询、窗口事件监听和历史备份。启动自愈只依据快捷方式里残留的样式 ICO 路径；若快捷方式也被重置为官方图标，就无从判断上次样式，需再次输入样式命令。

## Installation and behavior

Run `/whale-icon` for status and help. Run `/whale-icon restore` before uninstalling.

Use the GitHub command above or extract the dsh-whale-icon folder to a permanent location. Install the local folder from the desktop plugin manager, then quit and reopen DSH. Installation alone does not switch icons. Both command languages always work. Messages follow desktop-locale.json in DSH_HOME or ~/.dsh, then the system locale, defaulting to English. Reload the plugin to refresh command descriptions after changing languages.

- Windows x64 / ARM64 updates desktop and Start menu shortcuts, window icons and tray resources. Restart DSH to refresh the tray. The plugin applies custom window icons once on startup. Repeat the command if the window is recreated. A DSH update replaces the installation directory wholesale; if a desktop or Start menu shortcut still points at the removed style ICO afterwards, the next startup reads that style from the shortcut and rewrites the icon resources and shortcuts automatically, refreshing the window icon and desktop icon too. The tray still needs a DSH restart. Restore uses the included official DSH 0.3.0 resources. The installation directory must be writable.
- macOS sets a Finder custom icon on DeepSeek Harness.app through NSWorkspace. Restore clears the custom icon to reveal the bundled original. Use a writable installation outside the disk image. The Dock may refresh after relaunch. Status reports the last choice stored in dsh-whale-macos.json under the DSH home directory. Restore removes this preference. Signed application resources are left alone.
- Linux targets XDG launchers in the user application menu and existing DSH desktop shortcuts. System entries are shadowed with a user entry and never rewritten. Restore removes unmodified generated entries. Existing user launchers retain their original Icon key inline for restoration. Taskbar, favorites and window behavior depends on the desktop environment.
- Windows and macOS use Koffi from DSH when available. If missing, install the optional koffi 3.1.1 dependency declared in package.json in the plugin directory. Linux needs no native module.
- No helper program, periodic checks, window event hooks or backup history. Startup self-heal relies only on the style ICO path left in a shortcut; if the shortcut was reset to the official icon as well, the previous style cannot be inferred and you need to repeat the desired command.

## 文件访问与隐私 / File access and privacy

不需要账号、密钥或插件配置。插件运行时不发起网络请求，不读取聊天记录，不执行外部脚本。安装依赖时包管理器可能联网。读取 DSH 语言设置。Windows 版读写安装目录的 resources/icon.png、resources/tray.ico 和样式 ICO，以及当前用户的桌面和开始菜单快捷方式（启动时读取快捷方式里的图标路径，用于恢复被更新清除的样式）。macOS 通过系统 API 设置应用图标。Linux 读取 XDG 桌面目录设置和启动项，在用户数据目录写入图标和启动项。还原只恢复原版显示，不保存历史版本，不清理未使用的图标文件。

No keys, account or configuration required. The plugin makes no network requests at runtime, reads no chats and runs no external scripts. Package installation may download dependencies. The plugin reads the DSH locale. Windows updates resources/icon.png, resources/tray.ico, style ICO files and user shortcuts, and reads shortcut icon paths at startup to restore a style removed by an update. macOS uses the system custom icon API. Linux reads XDG settings and launcher entries and writes icons and launchers under the user profile. Restore resets the appearance without keeping history or deleting unused icons.

## 许可证 / License

本插件采用 [MIT 许可证](LICENSE)。鲸鱼图案改自 DeepSeek Harness，原版图标和托盘资源的来源及版权声明见[第三方声明](THIRD_PARTY_NOTICES.txt)。本项目由社区独立维护，与 DeepSeek 官方无隶属关系。

This community plugin is licensed under the [MIT License](LICENSE). The whale artwork is adapted from DeepSeek Harness. See [third-party notices](THIRD_PARTY_NOTICES.txt) for the original artwork and tray resources. This project is independent of DeepSeek.
