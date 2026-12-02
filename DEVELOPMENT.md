# 开发记录（v2）

基于 SillyTavern 1.19.1（release，82b64a4）从零搭建，与旧工程 `tavern-pack/` 完全独立。

## 目录

```
v2/
├── core/                  双端共用的 SillyTavern 核心（git clone release）
│   ├── public/locales/zh-cn.json          中文语言包（3645 → 4262 条，补译 617 条）
│   └── default/content/themes/            6 套出厂主题
├── mac/                   Mac Electron 壳
│   ├── main.js            主进程：内嵌运行后端 + 内嵌窗口 + 中文注入 + 崩溃日志
│   ├── build-mac.sh       一键打包脚本
│   ├── assets/            图标源图与 icon.icns
│   └── dist/              打包产物（.app / .dmg）
├── android/               安卓 ST-Ctrl 壳
│   ├── ST-Ctrl/           壳层工程（含 LFS 原生库）
│   └── core-staging/      核心 zip 的解压维护副本
└── scripts/               工具脚本
    ├── scan-i18n.cjs          扫描前端英文残留（对比中文包）
    ├── i18n-patch-1..6.json   逐条人工补译分片
    ├── merge-i18n.cjs         合并翻译进 zh-cn.json（--apply 生效）
    └── merge-android-core.cjs 把中文包 + 主题合并进安卓核心 zip
```

## 汉化做法

不是打第三方汉化补丁，而是把上游中文包缺失的英文字段逐条补译：

1. `node scripts/scan-i18n.cjs` 扫描 `public/**/*.html` 的 `data-i18n` 与
   `public/scripts/**/*.js` 的 `` t`...` `` / `translate(...)` 动态键，
   对比 `zh-cn.json` 得出缺失清单（本次 604 条）。
2. 人工逐条翻译写入 `scripts/i18n-patch-*.json`，术语与既有中文包保持一致
   （备选回复 / 用户设定 / 世界书 / 推理 / 连接管理器……），
   保留 `${...}` 插值、`{{char}}` 宏、HTML 标签原样不动。
3. `node scripts/merge-i18n.cjs --apply` 合并；同时写入 HTML 实体解码版本
   与嵌套模板求值后的完整键，保证运行时能命中。

## 主题（6 套）

Azure、Cappuccino、Celestial Macaron、Dark Lite、Dark V 1.0（出厂自带 5 套）
+ **Discord 聊天风**（由 nyxkrage/st-discord-inspired 源码构建，⭐43
https://github.com/nyxkrage/st-discord-inspired）。

主题放在 `core/default/content/themes/`，并在 `default/content/index.json`
登记为 `type: "theme"`；`default/content/settings.json` 的
`power_user.theme` 设为 `Discord 聊天风`（仅影响全新数据目录的首启，
已有用户设置不会被覆盖）。

## Mac 端

- Electron 41，主进程内 `import` 酒馆后端（官方 `src/electron` 同款思路），
  窗口内嵌打开 `http://127.0.0.1:8000`，不拉起系统浏览器。
- 首次加载写入 `localStorage.language = zh-cn`。
- 主进程日志：`~/Library/Logs/tavern-mac/main.log`；后端启动失败会弹窗并附日志路径。
- 数据目录：`~/Library/Application Support/SillyTavern`（全局模式，与原版数据互通）。

### 重新打包

```bash
cd v2/mac
npm install
./build-mac.sh        # 出 .app → 补 node_modules → 出 DMG
```

### 两个必须注意的坑

1. **electron-builder 不会复制 `extraResources` 里的 `node_modules`**，
   必须像 `build-mac.sh` 那样在打包后 rsync 补进去，否则 .app 必崩。
2. **不要加 `app.requestSingleInstanceLock()`**：本机实测它直接返回 false，
   应用启动即静默退出（exit 0、无日志），排查了很久。

调试端口避让：`TAVERN_PORT=8126 "dist/mac-arm64/绮夜酒馆.app/Contents/MacOS/绮夜酒馆"`。

### 已知非致命问题

`@jsquash` 的 wasm 在 Electron 内 fetch 失败，导致缩略图生成报错，
不影响聊天、主题、角色卡等主功能。

## 安卓端

ST-Ctrl（⭐80，AGPL-3.0，https://github.com/wancDDY/ST-Ctrl）：
内置 Node v24 运行时 + WebView，官方要求 SDK 34 / NDK 29 / CMake 3.22 / JDK 17。

```bash
git lfs install
git clone https://github.com/wancDDY/ST-Ctrl.git
cd ST-Ctrl && git lfs pull        # 必须实体化 5 个 LFS 文件
node scripts/merge-android-core.cjs   # 合并中文包 + 6 主题进 tavern-core.zip
cd tavern-app && ./gradlew assembleDebug
```

环境变量（本机复用旧工具链，避免重复下载）：

```bash
export JAVA_HOME="/Users/H/酒馆/tavern-pack/android/toolchain/jdk17/Contents/Home"
export ANDROID_HOME="/Users/H/酒馆/tavern-pack/android/toolchain/android-sdk"
export GRADLE_USER_HOME="/Users/H/酒馆/tavern-pack/android/toolchain/gradle-home"
```

一键构建：`cd v2/android && ./build-android.sh`（加 `--merge-core` 先重建核心 zip）。
产物：`android/dist/酒馆-2.1.1-arm64-v8a-debug.apk`（221M，绝大多数手机）与
`酒馆-2.1.1-armeabi-v7a-debug.apk`（220M，老 32 位设备），要求 Android 8.0+。

### 安卓端踩过的坑

1. 仓库未提交 `gradle.properties`，必须补 `android.useAndroidX=true`。
2. `jniLibs` 与 CMake 输出都带 `libc++_shared.so`，需 `packaging.jniLibs.pickFirsts`。
3. 重打核心 zip 用 Python `zipfile`：系统 `zip` 不给中文文件名设 UTF-8 标志，
   安卓端解压会变乱码文件名。
4. 原始核心备份 `.orig` 绝不能留在 `assets/` 里，否则原样打进 APK（白白 +80M）。

## 历史产物记录（不作为当前下载）

| 平台 | 当时文件 |
| --- | --- |
| Mac | `mac/dist/mac-arm64/酒馆.app`、`mac/dist/酒馆-2.1.1-arm64.dmg` |
| 安卓 | `android/dist/酒馆-2.1.1-arm64-v8a-debug.apk`、`android/dist/酒馆-2.0.0-armeabi-v7a-debug.apk` |

这些旧文件后来未保留在工程中，不能据此提供历史下载。当前可下载成品以 GitHub Releases 为准；完整变化见 `CHANGELOG.md`。

---

## v2.1.1 修复（按首轮试用反馈）

用户反馈四点：安卓主题只有预设、启动要手点才进酒馆、SDK 不是 37、翻译不全（创建角色流程有英文）。

1. **主题**：根因不是文件缺失，而是播种机制——官方 `content-manager` 只在内容日志未记录时复制，
   老用户升级拿不到新主题，且已有 `settings.json` 不会改默认外观。
   修复：`src/endpoints/content-manager.js` 的 `checkForNewContent` 增加启动同步——
   把 `default/content/themes` 下六套主题补进每个账户的 `themes/`（已存在则不动），
   并把仍是出厂 `Default` 的外观设为 `Discord 聊天风`（用户自己换过主题就不覆盖）。
   同时核心 zip 预置 `data/default-user/themes` 六主题与默认 `settings.json`。
2. **直进酒馆**：`MainActivity.kt` 的 `resumeToLastScreen` 原来刻意回控制台等用户点击，
   改为直接 `requestEnterTavern()`；冷启动/启动中/停止中等分支都补上自动进入请求，
   服务就绪后由既有的 `pendingEnterTavern` 观察器自动打开页面。控制台仍可按返回键进入。
3. **SDK 37**：`compileSdk = 37`、`targetSdk = 37`（`minSdk` 保持 26），
   `gradle.properties` 加 `android.suppressUnsupportedCompileSdk=37`，
   SDK 组件安装 `platforms;android-37.0` + `build-tools;36.0.0`（新版平台命名为 37.0，不是 37）。
4. **翻译补全**：第一阶段只补了 i18n 缺失键，覆盖不了两类英文：
   - 硬编码提示：`scan-hardcoded.cjs` 扫出 343 条不走 i18n 的 toastr/Popup/confirm 文案，
     逐条翻译后直接替换源码字面量（`hardcoded-zh-1/2.json` + `apply-hardcoded.cjs`），
     Mac 340 处、安卓 339 处生效，JS 语法校验通过。
   - 没标 `data-i18n` 的可见元素：`apply-html-i18n.cjs` 给 52 处元素补标并写入中文包
     （温度、频率惩罚、文件名、插入深度等；模型 ID 与品牌名保留原文）。
   - 补齐 `Description`、`First Message`、`Character Name` 等 26 个基础字段。
   中文包现 4314 条；`index.html` 头部注入默认语言 `zh-cn`（仅当用户未选过语言）。
5. **老设备生效**：`assets/core/asset_revision.txt` 49 → 50，升级安装会重新解压核心；
   应用版本 `versionCode 9 / 2.1.1`。

注意：安卓核心保留 ST-Ctrl 1.19.0 深度定制（聊天虚拟化、长期记忆、Android 优化），
不要把 v2/core 的 1.19.1 后端直接换进去；两端依赖 package.json 完全一致，仅前端文案各自维护。
重打核心 zip 用 `scripts/repack-android-core.py`（staging 覆盖原 zip，备份在 `android/backups/`）。

---

## v2.2.0 绮夜酒馆（仅交付安卓）

- **命名与图标**：应用更名「绮夜酒馆 · VESPER」，黑底多巴胺霓虹图标（对话气泡＋戏剧面具＋星芒），
  源图 `assets/vesper-icon.png`；安卓自适应图标/圆形图标/单色/通知图标全套替换，启动页品牌同步。
- **主题**：出厂五套（Azure/Cappuccino/Celestial Macaron/Dark Lite/Dark V 1.0）从 `default/content` 移除，
  换成第三方六套 Dracula、Nord、Tokyo Night、Monochrome、Plum、Sage（来源 https://platberlitz.github.io/themes.html ），
  加自建 Discord 聊天风共七套，默认 Discord。
  注意：`repack-android-core.py` 已支持把 staging 中删除的文件从 zip 剔除，否则旧主题会残留。
- **一体化体验**：冷启动自动起服务并直进页面（2.1.1 已改），启动页不再出现"解压核心/核心服务"等技术文案，
  只显示品牌与"首次准备中，之后打开即用 / 正在进入酒馆…"；
  `TavernApplication.warmUpWebView` 改用 Jetpack WebKit 1.16 的 `startUpWebView` 后台预热引擎。
  底层仍是官方核心 + 本地 Node 进程（功能 100% 一致的必要条件），但对用户不可见。
- **仅 arm64-v8a**：`splits.abi.include` 移除 armeabi-v7a；SDK 37 不变；`versionCode 10`；核心修订号 51。
- Mac 端本轮不打包（核心源码已同步新主题，需要时跑 `mac/build-mac.sh`，productName 已改绮夜酒馆）。


---

## v2.2.1 修复

- 冷启动改为 WebView 内的黑底品牌页，核心就绪后自动进入酒馆。
- 修复 `drawable-nodpi` 旧前景资源优先级导致的旧 CTRL 图标残留。
- 加载慢或失败时自动重试，不再把控制台作为正常启动必经页面。
- Android versionCode 11，仅 arm64-v8a。
- Mac 版本同步为 2.2.1，并重新生成完整 DMG。

公开版本日志见仓库根目录 `CHANGELOG.md`。

---

## 本地发布工作流（本机路径）

发布仓库工作副本已从会话工作区搬到本机：`/Users/H/酒馆/VESPER`（origin 已配好，LFS hooks 已装）。
git-lfs 便携版在 `/Users/H/酒馆/tools/git-lfs-3.6.1/`，git 操作前必须先加进 PATH，否则 LFS filter 报错：

```bash
export PATH="/Users/H/酒馆/tools/git-lfs-3.6.1:$PATH"
cd /Users/H/酒馆/VESPER
```

- 提交身份：仓库局部 `user.name=fo-x2`；凭据走 macOS 钥匙串（`credential.helper=osxkeychain`）。
- 网络：GitHub 直连不稳时走本机 Clash 代理 `export https_proxy=http://127.0.0.1:7897 http_proxy=http://127.0.0.1:7897`。
  若代理也不通，先检查 Clash 节点选择是否停在「剩余流量」等提示占位节点上，切到真实节点即可。
- 同步源码：从 `/Users/H/酒馆/v2` rsync 对应目录进仓库（排除 `.git`、`node_modules`、`dist`、`backups`、`build`、缓存与用户数据），再 `git add` / `commit` / `push origin main`。
- 安装包不进 Git，只作 Release 附件：用 `git credential fill`（stdin `protocol=https` / `host=github.com`）取 token，
  `curl -H "Authorization: Bearer $TOKEN" --data-binary @文件 "https://uploads.github.com/repos/fo-x2/VESPER/releases/<release_id>/assets?name=<资产名>"` 上传。
- 现有 Release：v2.2.1（id 465859310，APK + Mac DMG）、archive-mac-1.0.0（id 465869156，旧 Mac 归档，非 latest）。
- 历史安卓 APK（2.0.0–2.2.0）原始文件未保留，只记日志，不重建冒充。
