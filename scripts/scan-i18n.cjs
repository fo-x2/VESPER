// 扫描前端 HTML/JS 的 i18n 键，对比 zh-cn 语言包找缺失
// 修正点：HTML data-i18n 的分号分隔需先保护 &...; 实体；过滤明显是代码片段的误报
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../core');
const zh = JSON.parse(fs.readFileSync(path.join(root, 'public/locales/zh-cn.json'), 'utf8'));

const htmlKeys = new Set();
const jsKeys = new Set();

function protectEntities(t) {
    return t.replace(/&[a-zA-Z#0-9]+;/g, m => encodeURIComponent(m));
}
function restoreEntities(t) {
    return t.replace(/%[0-9A-Fa-f]{2}%[0-9A-Fa-f]{2}%[0-9A-Fa-f]{2}|%[0-9A-Fa-f]{2}/g, m => {
        try { return decodeURIComponent(m); } catch { return m; }
    });
}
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
        const protected_ = protectEntities(m[1]);
        for (const part of protected_.split(';')) {
            const k = restoreEntities(part).replace(/^\[[^\]]+\]/, '').trim();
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

// 过滤误报：代码片段、纯符号
function isJunk(k) {
    if (/function\s+\w+\(|=>|console\.|block\.attr|require\(|import\s|export\s/.test(k)) return true;
    if (/^\+.*\+$/.test(k)) return true;
    if (!/[a-zA-Z]{2}/.test(k)) return true;
    return false;
}

const missingHtml = [...htmlKeys].filter(k => !(k in zh) && !isJunk(k));
const missingJs = [...jsKeys].filter(k => !(k in zh) && !isJunk(k));
const all = [...new Set([...missingHtml, ...missingJs])];
fs.writeFileSync('/tmp/v2-missing-all.json', JSON.stringify(all, null, 1));
console.log('HTML 缺失:', missingHtml.length, ' JS 缺失:', missingJs.length, ' 合并:', all.length);
