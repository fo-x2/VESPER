// 扫描前端 JS 里未走 i18n 的硬编码英文 UI 文案（toastr / 弹窗 / confirm 等）
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../android/core-staging/public/scripts');
const results = new Map(); // text -> [file:line]

// 面向用户的调用：toastr 四类、Popup 文本、confirm/alert、showLoader 等
const CALL_RE = /\b(toastr\.(?:success|error|warning|info)|showPopup|callPopup|callGenericPopup|confirmPopup|showConfirm|alert|showLoader|hideLoader|setProgress|showNotification|showMessage)\s*\(/g;

function walk(d) {
    for (const f of fs.readdirSync(d)) {
        if (f === 'node_modules' || f === 'lib') continue;
        const p = path.join(d, f);
        const s = fs.statSync(p);
        if (s.isDirectory()) { walk(p); continue; }
        if (!/\.js$/.test(f)) continue;
        const t = fs.readFileSync(p, 'utf8');
        for (const m of t.matchAll(CALL_RE)) {
            // 取调用后第一个字符串字面量
            const rest = t.slice(m.index + m[0].length, m.index + m[0].length + 2000);
            const sm = rest.match(/^\s*(?:\w+\s*,\s*)?(`([^`]+)`|'((?:[^'\\]|\\.)+)'|"((?:[^"\\]|\\.)+)")/);
            if (!sm) continue;
            const text = sm[2] ?? sm[3] ?? sm[4];
            const literal = sm[1]; // 含引号的原始字面量，供精确替换
            if (!text) continue;
            // 纯插值或无实义文本不翻
            if (/^\$\{[^}]*\}$/.test(text.trim())) continue;
            // 已是中文/含 i18n 标记的跳过
            if (/[一-鿿]/.test(text)) continue;
            if (!/[a-zA-Z]{3}/.test(text)) continue;
            if (/^(https?:|\/|\.|[\w-]+\.(?:png|jpg|svg|json|js|css)$)/.test(text.trim())) continue;
            const line = t.slice(0, m.index).split('\n').length;
            const key = literal;
            if (!results.has(key)) results.set(key, []);
            results.get(key).push(`${path.relative(root, p)}:${line}`);
        }
    }
}
walk(root);
const entries = [...results.entries()].sort((a, b) => a[0].localeCompare(b[0]));
fs.writeFileSync('/tmp/v2-hardcoded-android.json', JSON.stringify(entries.map(([text, loc]) => ({ text, loc })), null, 1));
console.log('硬编码英文 UI 文案（去重）:', entries.length);
entries.slice(0, 25).forEach(([t, l]) => console.log('-', JSON.stringify(t.length > 90 ? t.slice(0, 90) + '…' : t), ' @', l[0]));
