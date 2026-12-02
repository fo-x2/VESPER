// 把硬编码英文 UI 文案替换为中文（直接改源码字面量，保留插值与引号风格）
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../android/core-staging/public/scripts');
const list = JSON.parse(fs.readFileSync('/tmp/v2-hardcoded.json', 'utf8'));
const map = {};
for (const f of ['hardcoded-zh-1.json', 'hardcoded-zh-2.json']) {
    Object.assign(map, JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8')));
}

let replaced = 0, skipped = [];
for (const item of list) {
    const literal = item.text;              // 含引号的原始字面量
    const quote = literal[0];
    const inner = literal.slice(1, -1);
    const zh = map[inner];
    if (!zh) { skipped.push(inner); continue; }
    // 按引号风格做必要转义
    let out = zh;
    if (quote === "'") out = out.replace(/'/g, "\\'");
    if (quote === '"') out = out.replace(/"/g, '\\"');
    const newLiteral = quote + out + quote;
    for (const loc of item.loc) {
        const file = loc.split(':')[0];
        const p = path.join(root, file);
        const src = fs.readFileSync(p, 'utf8');
        if (!src.includes(literal)) { console.log('未定位到字面量:', file, inner.slice(0, 50)); continue; }
        const updated = src.split(literal).join(newLiteral);
        fs.writeFileSync(p, updated);
        replaced++;
    }
}
console.log('替换文件处数:', replaced);
console.log('未覆盖（无译文，多为纯插值/截断）:', skipped.length);
skipped.forEach(s => console.log(' -', JSON.stringify(s.length > 80 ? s.slice(0, 80) + '…' : s)));
