# 更新日志

本文件按 VESPER 的应用版本号整理，不把 SillyTavern 内核版本号与应用版本号混用。

可下载成品：[v2.2.1（Android APK + macOS DMG）](https://github.com/fo-x2/VESPER/releases/tag/v2.2.1) · [历史归档：酒馆 1.0.0（macOS）](https://github.com/fo-x2/VESPER/releases/tag/archive-mac-1.0.0)。
其余历史版本的原始安装包未保留，只有日志记录，不提供伪装的历史下载。

## 2.2.4 — 2026-12-02

### Android

- 修复从酒馆按返回键会退回品牌加载页并卡死：品牌页与酒馆共用同一个 WebView，历史栈里留有 `launch.html`。返回键现在只允许在酒馆自身的 `127.0.0.1` 页面内后退，遇到品牌页历史项直接忽略并进入“再按一次退出”流程；若已经停在品牌页，按返回会重新进入酒馆。
- 控制台增加顶栏入口：全屏按钮旁新增滑块图标，点击直接打开应用控制台；「用户设置」抽屉顶部的入口保留。
- versionCode 14，仅 arm64-v8a。

### macOS

- 本版仅安卓改动，Mac 端保持 2.2.1。

## 2.2.3 — 2026-12-02

### Android

- 修复 2.2.2 顶部按钮“看得到、点不到”的问题：直接给 WebView 设 padding 只移动绘制，不改变 Blink 的布局视口与触摸坐标。改为把 WebView 放进带 insets 的容器，由容器 padding 真正缩小页面视口。
- 顶部按状态栏与摄像头挖孔取最大值，并保留 4dp 间距；全屏时仍保留挖孔 inset，避免摄像头区域盖住按钮。
- versionCode 13，仅 arm64-v8a；2.2.2 的 APK 已撤下。

## 2.2.2 — 2026-12-02

### Android

- 修复 Android 15+ 强制 edge-to-edge 时状态栏/刘海遮挡页面顶部的问题：WebView 按 `systemBars`、`displayCutout` 与 IME insets 设置 padding，顶部按钮可正常点击，底部输入栏避开导航栏，全屏时归零。
- 控制台收进酒馆「用户设置」：新增 `AndroidBridge.openConsole()`，在设置抽屉顶部提供「应用控制台」入口。
- 返回键双击改为退出应用，通知栏按钮由「控制台」改为「酒馆」，启动与重建兜底不再显示控制台。
- versionCode 12，仅 arm64-v8a。

### macOS

- 本版仅安卓改动，Mac 端保持 2.2.1。

## 2.2.1 — 2026-12-02

### Android

- 冷启动直接进入 WebView 内的黑底品牌页，核心就绪后自动进入酒馆。
- 服务未启动、启动较慢或加载失败时自动重试，不再把控制台作为正常启动的必经页面。
- 修复自适应图标读取 `drawable-nodpi` 旧前景资源的问题，实际 APK 内已替换为 VESPER 霓虹图标。
- 黑色启动页与酒馆共用 WebView，避免白底 Compose 启动屏与酒馆页面割裂。
- 保持七套主题、4314 条中文语言项和 ST-Ctrl 移动端优化。
- 仅支持 arm64-v8a；versionCode 11；compileSdk / targetSdk 37，minSdk 26。

### macOS

- 与当前安卓版本对齐发布，保留 Electron 内嵌后端与窗口，不调用外部浏览器。
- 内置七套主题和 4314 条中文语言项。
- 修复打包时核心 `node_modules` 未完整复制的问题。
- 已验证后端可启动并监听本地端口；`@jsquash` 缩略图 wasm 仍有非致命报错，不影响聊天和主题主功能。
- 当前为 ad-hoc 签名、未公证的 Apple Silicon 测试发行包。

## 2.2.0 — 2026-12-02

- 应用更名为「绮夜酒馆 · VESPER」。
- 引入黑底多巴胺霓虹品牌图标。
- 七套主题替换原出厂主题组合：Discord 聊天风、Dracula、Nord、Tokyo Night、Monochrome、Plum、Sage。
- 安卓仅保留 arm64-v8a，versionCode 10。
- 使用 Jetpack WebKit 的启动预热能力。
- 启动文案改为首启准备与进入酒馆，不再直接展示技术控制台。
- 该版本实机验收发现旧图标、白底启动页和落控制台问题，已在 2.2.1 修复。

## 2.1.1 — 2026-12-02

- 修复升级安装后新主题未同步的问题，启动时补齐主题并保留用户自建主题。
- 默认主题为 Discord 聊天风，用户已手动选择的主题不覆盖。
- 冷启动和恢复流程改为自动请求进入酒馆。
- compileSdk / targetSdk 升至 37，minSdk 保持 26。
- 中文语言包扩充到 4314 条。
- 翻译 343 条硬编码提示中的有效文案，并为 52 处可见 HTML 元素补齐 i18n 标记。
- versionCode 9；同时提供 arm64-v8a 与 armeabi-v7a 构建。

## 2.1.0 — 2026-12-01

- v2 双端封装的首轮安卓交付版本。
- 基于 ST-Ctrl 移动端壳与定制 SillyTavern 核心构建。
- 内置中文化资源、主题和应用图标。
- 保留聊天虚拟化、长期记忆与 Android 性能优化。

> 原始 2.1.0 APK 未保存在当前工程中；仓库不提供伪装的“原始历史包”。后续版本变化以本日志为准。

## 2.0.0 — 2026-12-01

- v2 工程首个完整双端封装基线。
- Mac：Electron 主进程内运行后端，内嵌窗口加载酒馆，默认简体中文。
- Android：ST-Ctrl 壳、内置 Node 运行库与 WebView。
- 初版中文包补齐 617 条缺失 i18n 项。
- 初始主题采用五套出厂主题加 Discord 聊天风；2.2.0 起改为当前七套第三方主题组合。

> 原始 2.0.0 安装包未保存在当前工程中，因此本条目是历史记录，不提供下载附件。

## 历史归档：酒馆 1.0.0（旧工程，macOS）— 2026-12-01

- 来自旧工程 tavern-pack 的原始 Mac 成品，应用名「酒馆」，是唯一保留下来的早期安装包。
- SillyTavern 1.19.1 核心 + Electron 内嵌窗口；旧主题体系，早期汉化约 3706 条中文。
- 已核验包内不含 API 凭据，原样归档于 [archive-mac-1.0.0](https://github.com/fo-x2/VESPER/releases/tag/archive-mac-1.0.0)。
- 该包对应旧工程源码，与本仓库 main 分支不一一对应，仅作历史留存；日常使用请下载 v2.2.1。
