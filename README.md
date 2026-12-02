# 绮夜酒馆 · VESPER

SillyTavern 的一体化桌面与安卓封装。保留官方酒馆核心，补齐简体中文界面，内置七套主题，并将后端启动与页面加载收进应用内部。

## 当前版本

### Android 2.2.1

- 仅支持 `arm64-v8a`，Android 8.0（API 26）及以上，目标 API 37。
- Node.js 以 `libnode.so` 原生库内置，无需安装 Termux 或另行配置 Node。
- 冷启动进入黑底品牌页，核心就绪后自动切换酒馆；控制台不再作为启动必经页面。
- 七套主题：Discord 聊天风、Dracula、Nord、Tokyo Night、Monochrome、Plum、Sage。
- 中文语言包共 4314 条，并补充硬编码提示和未标 i18n 的可见字段。
- 保留 ST-Ctrl 的聊天虚拟化、长期记忆与 Android 优化。
- 首次安装仍需释放核心文件；后续启动仍需初始化 Node/V8 和本地服务，不等同于 Rust 重写的零等待启动。

APK 在 Releases 中提供。当前 APK 使用 debug 签名，适合直接安装测试，不是应用商店发布签名版本。

### macOS 2.2.1

- Apple Silicon（arm64）成品 DMG 在 Releases 中提供。
- Electron 主进程内运行 SillyTavern 1.19.1 核心，内嵌窗口加载页面，不调用外部浏览器。
- 内置当前七套主题与 4314 条中文语言项。
- 用户数据位于 `~/Library/Application Support/SillyTavern`，不随应用安装包分发。
- 当前为 ad-hoc 签名、未公证测试包；`@jsquash` 缩略图 wasm 存在已知非致命报错。

## 下载

- 最新：[v2.2.1](https://github.com/fo-x2/VESPER/releases/tag/v2.2.1) — Android APK（arm64-v8a）+ macOS DMG（Apple Silicon）。
- 历史归档：[酒馆 1.0.0（macOS）](https://github.com/fo-x2/VESPER/releases/tag/archive-mac-1.0.0) — 旧工程原始成品，仅作留存。

完整版本记录见 [CHANGELOG.md](CHANGELOG.md)，构建细节见 [DEVELOPMENT.md](DEVELOPMENT.md)。原始历史 APK 若未保存在工程中，只保留版本日志，不用新版本文件冒充旧版本下载。

## 目录

```text
core/                 修改后的 SillyTavern 核心（不含 node_modules 和用户数据）
mac/                  Electron 壳及 Mac 构建脚本
android/ST-Ctrl/      修改后的 ST-Ctrl 安卓工程
android/core-staging/ 安卓核心资源的可维护副本
scripts/              汉化扫描、翻译合并、核心重打等脚本
assets/               VESPER 图标源图
```

## Android 构建

要求：macOS 或 Linux、JDK 17、Android SDK、NDK 29、CMake 3.22、Git LFS。

```bash
git lfs install
git clone https://github.com/fo-x2/VESPER.git
cd VESPER
git lfs pull
cd android
./build-android.sh
```

构建脚本会读取本机的 `JAVA_HOME`、`ANDROID_HOME` 与 Gradle 配置。请按本机环境调整脚本中的工具链路径。产物由 Gradle 输出到 `android/ST-Ctrl/tavern-app/app/build/outputs/apk/`。

安卓核心使用 ST-Ctrl 深度定制的 SillyTavern 1.19.0，不应直接用 `core/` 中的 1.19.1 后端覆盖，否则会丢失移动端补丁。核心资源修改后运行：

```bash
python3 scripts/repack-android-core.py
```

## 依赖与大文件

- `node_modules/`、Gradle 构建缓存、安装包、旧备份及用户数据不纳入 Git。
- `*.so` 和 `*.zip` 使用 Git LFS，包括 arm64 Node 运行库与安卓核心包。
- APK 只作为 Release 附件发布。
- 仓库不包含 API 密钥、聊天记录、个人角色卡或本机登录凭据。

## 上游与许可

本项目包含并修改以下上游作品，相关版权与许可文件保留在对应目录：

- [SillyTavern](https://github.com/SillyTavern/SillyTavern)：AGPL-3.0。
- [ST-Ctrl](https://github.com/wancDDY/ST-Ctrl)：安卓壳与移动端运行时集成。
- [st-discord-inspired](https://github.com/nyxkrage/st-discord-inspired)：Discord 聊天风主题。
- 其余第三方主题来源：https://platberlitz.github.io/themes.html 。

对 SillyTavern 与 ST-Ctrl 的修改以相同许可证开放。使用、修改和再分发时请遵守各上游许可证及第三方素材条款。
