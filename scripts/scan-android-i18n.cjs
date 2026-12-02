// 扫描安卓 ST-Ctrl 核心（1.19.0 + ST-Ctrl 补丁）前端的 i18n 缺失键与硬编码英文
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../android/core-staging');
const zh = JSON.parse(fs.readFileSync(path.join(root, 'public/locales/zh-cn.json'), 'utf8'));

const htmlKeys = new Set(), jsKeys = new Set();
function walk(d, ext, cb) {
    for (const f of fs.readdirSync(d)) {
        if (f === 'node_modules' || f === 'lib') continue;
        const p = path.join(d, f);
        const s = fs.statSync(p);
        if (s.isDirectory()) { walk(p, ext, cb); continue; }
        if (!ext.test(f)) continue;
        cb(fs.readFileSync(p, 'utf8'), p);
    }
}
walk(path.join(root, 'public'), /\.html$/, (t) => {
    for (const m of t.matchAll(/data-i18n="([^"]+)"/g)) {
        for (const part of m[1].split(/;(?![a-zA-Z#0-9]+;)/)) {
            const k = part.replace(/^\[[^\]]+\]/, '').trim();
            if (k) htmlKeys.add(k);
        }
    }
});
walk(path.join(root, 'public/scripts'), /\.js$/, (t) => {
    for (const m of t.matchAll(/[^\w]t`([^`]+)`/g)) jsKeys.add(m[1]);
    for (const m of t.matchAll(/translate\(\s*'([^']+)'/g)) jsKeys.add(m[1]);
    for (const m of t.matchAll(/translate\(\s*"([^"]+)"/g)) jsKeys.add(m[1]);
    for (const m of t.matchAll(/translate\(\s*`([^`]+)`/g)) jsKeys.add(m[1]);
});
function isJunk(k) {
    if (/function\s+\w+\(|=>|console\.|require\(|import\s|export\s/.test(k)) return true;
    if (!/[A-Za-z]/.test(k)) return true;
    return false;
}
const missing = new Set();
for (const k of [...htmlKeys, ...jsKeys]) {
    if (isJunk(k)) continue;
    if (!(k in zh)) missing.add(k);
}
const arr = [...missing].sort();
fs.writeFileSync('/tmp/v2-android-missing.json', JSON.stringify(arr, null, 1));
console.log('安卓前端缺失键:', arr.length);
console.log(arr.slice(0, 40).join(' | '));
