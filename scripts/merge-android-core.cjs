// 把 v2 核心的中文语言包与 6 套主题合并进 ST-Ctrl 安卓核心，并重打 tavern-core.zip
// 用法：node scripts/merge-android-core.cjs
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const v2 = path.resolve(__dirname, '..');
const staging = path.join(v2, 'android/core-staging');
const zipPath = path.join(v2, 'android/ST-Ctrl/tavern-app/app/src/main/assets/core/tavern-core.zip');

// 1. 解压 ST-Ctrl 自带核心
fs.rmSync(staging, { recursive: true, force: true });
fs.mkdirSync(staging, { recursive: true });
execFileSync('unzip', ['-q', zipPath, '-d', staging]);
console.log('核心已解压，顶层条目:', fs.readdirSync(staging).slice(0, 12).join(', '));

// zip 内可能有一层根目录，定位含 public/locales 的目录
function findCoreRoot(dir) {
    if (fs.existsSync(path.join(dir, 'public/locales/zh-cn.json'))) return dir;
    for (const f of fs.readdirSync(dir)) {
        const p = path.join(dir, f);
        if (fs.statSync(p).isDirectory()) {
            const r = findCoreRoot(p);
            if (r) return r;
        }
    }
    return null;
}
const coreRoot = findCoreRoot(staging);
if (!coreRoot) throw new Error('未找到核心根目录');
console.log('核心根:', path.relative(staging, coreRoot) || '.');

// 2. 合并中文语言包：以 ST-Ctrl 版为底，v2 翻译优先
const v2zh = JSON.parse(fs.readFileSync(path.join(v2, 'core/public/locales/zh-cn.json'), 'utf8'));
const zhPath = path.join(coreRoot, 'public/locales/zh-cn.json');
const base = JSON.parse(fs.readFileSync(zhPath, 'utf8'));
const merged = { ...base, ...v2zh };
fs.writeFileSync(zhPath, JSON.stringify(merged, null, 4) + '\n');
console.log(`语言包：ST-Ctrl ${Object.keys(base).length} + v2 ${Object.keys(v2zh).length} → ${Object.keys(merged).length}`);

// 3. 安装 6 套主题
const srcThemes = path.join(v2, 'core/default/content/themes');
const dstThemes = path.join(coreRoot, 'default/content/themes');
fs.mkdirSync(dstThemes, { recursive: true });
const themes = fs.readdirSync(srcThemes).filter(f => f.endsWith('.json'));
for (const f of themes) fs.copyFileSync(path.join(srcThemes, f), path.join(dstThemes, f));
console.log('主题已复制:', themes.join(', '));

// 4. 登记 index.json
const idxPath = path.join(coreRoot, 'default/content/index.json');
const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
let added = 0;
for (const f of themes) {
    const filename = `themes/${f}`;
    if (!idx.some(x => x.filename === filename)) {
        idx.push({ filename, type: 'theme' });
        added++;
    }
}
fs.writeFileSync(idxPath, JSON.stringify(idx, null, 4) + '\n');
console.log('index.json 新增主题登记:', added);

// 5. 默认主题
const settingsPath = path.join(coreRoot, 'default/content/settings.json');
const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
settings.power_user = settings.power_user || {};
settings.power_user.theme = 'Discord 聊天风';
fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 4) + '\n');
console.log('默认主题: Discord 聊天风');

// 6. 重打 zip（保持原有根目录层级）
// 用 Python zipfile：非 ASCII 文件名会显式设置 UTF-8 标志位，
// 避免系统 zip 不写标志导致安卓端解压出乱码文件名
// 原始备份放 assets 之外，避免被打进 APK
const backupDir = path.join(v2, 'android/backups');
fs.mkdirSync(backupDir, { recursive: true });
const backup = path.join(backupDir, 'tavern-core.zip.orig');
if (!fs.existsSync(backup)) fs.copyFileSync(zipPath, backup);
fs.rmSync(zipPath);
execFileSync('python3', ['-c', `
import os, zipfile
root = ${JSON.stringify(staging)}
out = ${JSON.stringify(zipPath)}
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for dirpath, dirnames, filenames in os.walk(root):
        for name in filenames:
            p = os.path.join(dirpath, name)
            z.write(p, os.path.relpath(p, root))
`]);
console.log('已重打 tavern-core.zip:', (fs.statSync(zipPath).size / 1024 / 1024).toFixed(1), 'MB');
