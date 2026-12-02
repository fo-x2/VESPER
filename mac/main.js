// 酒馆 Mac 桌面壳：在 Electron 主进程内运行 SillyTavern 后端，用内嵌窗口打开界面。
// 设计要点：
//  - 不拉起系统浏览器（CLI 强制 browserLaunchEnabled=false）
//  - 主进程日志落盘 + 崩溃弹窗，避免“闪退无信息”
//  - 首次加载写入 localStorage.language=zh-cn，界面默认简体中文
//  - Electron 内置 Node 的 OpenSSL 可能缺少 SHAKE 摘要，回退到 sha256（仅影响 webpack 缓存目录名）
import { app, BrowserWindow, dialog } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ---------- 日志 ----------
let logStream = null;
function initLog() {
    try {
        const dir = app.getPath('logs');
        fs.mkdirSync(dir, { recursive: true });
        logStream = fs.createWriteStream(path.join(dir, 'main.log'), { flags: 'a' });
    } catch { /* 日志不可用时仅输出到 stdout */ }
}
function log(...args) {
    const line = `[${new Date().toISOString()}] ${args.map(a => (a instanceof Error ? (a.stack || a.message) : String(a))).join(' ')}`;
    console.log(line);
    logStream?.write(line + '\n');
}

// ---------- SHAKE 摘要回退 ----------
const _createHash = crypto.createHash;
crypto.createHash = (algorithm, options) => {
    if (algorithm === 'shake256' || algorithm === 'shake128') {
        return _createHash.call(crypto, 'sha256');
    }
    return _createHash.call(crypto, algorithm, options);
};

// ---------- 路径 ----------
const tavernRoot = app.isPackaged
    ? path.join(process.resourcesPath, 'tavern')
    : path.resolve(__dirname, '../core');

let mainWindow = null;
let serverUrl = null;
let quitting = false;

function showFatal(title, err) {
    log(title, err);
    try {
        dialog.showErrorBox(title, `${err?.message || err}\n\n日志：${path.join(app.getPath('logs'), 'main.log')}`);
    } catch { /* ignore */ }
}

function createWindow() {
    if (!serverUrl) return;
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 840,
        minWidth: 960,
        minHeight: 640,
        title: '绮夜酒馆',
        backgroundColor: '#1a1626',
        autoHideMenuBar: true,
        webPreferences: { spellcheck: false },
    });
    mainWindow.loadURL(serverUrl);
    mainWindow.webContents.on('did-fail-load', (_e, code, desc) => log('页面加载失败', code, desc));
    mainWindow.webContents.on('did-finish-load', async () => {
        try {
            const lang = await mainWindow.webContents.executeJavaScript("localStorage.getItem('language')");
            if (!lang) {
                await mainWindow.webContents.executeJavaScript("localStorage.setItem('language', 'zh-cn')");
                mainWindow.webContents.reload();
            }
        } catch (err) { log('语言偏好写入失败', err); }
    });
    mainWindow.on('closed', () => { mainWindow = null; });
}

async function startBackend() {
    if (!fs.existsSync(path.join(tavernRoot, 'server.js'))) {
        throw new Error(`酒馆核心目录无效：${tavernRoot}`);
    }
    process.chdir(tavernRoot);
    process.argv.push('--browserLaunchEnabled=false');
    if (process.env.TAVERN_PORT) {
        process.argv.push('--port', String(process.env.TAVERN_PORT));
    }
    const { serverEvents, EVENT_NAMES } = await import(path.join(tavernRoot, 'src', 'server-events.js'));
    serverEvents.addListener(EVENT_NAMES.SERVER_STARTED, ({ url }) => {
        serverUrl = url.toString();
        log('后端已启动', serverUrl);
        createWindow();
    });
    await import(path.join(tavernRoot, 'src', 'server-global.js'));
}

app.whenReady().then(() => {
    initLog();
    log('===== 应用启动 =====', `packaged=${app.isPackaged}`, `electron=${process.versions.electron}`, `node=${process.versions.node}`);
    process.on('uncaughtException', err => showFatal('酒馆发生未捕获的错误', err));
    process.on('unhandledRejection', err => log('未处理的 Promise 拒绝', err));
    startBackend().catch(err => showFatal('酒馆后端启动失败', err));
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
}).catch(err => showFatal('酒馆初始化失败', err));

app.on('window-all-closed', () => {
    // 单窗口应用：关窗即退出并关闭后端
    if (!quitting) { quitting = true; app.quit(); }
});
