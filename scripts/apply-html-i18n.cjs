// 给 index.html 中未走 i18n 的可见英文元素补 data-i18n，并把译文写入 zh-cn.json
// 用法: node apply-html-i18n.cjs <core根目录>   （core 根需含 public/index.html 与 public/locales/zh-cn.json）
const fs = require('fs');
const path = require('path');
const root = path.resolve(process.argv[2]);
const map = JSON.parse(fs.readFileSync(path.join(__dirname, 'html-text-zh.json'), 'utf8'));
const htmlPath = path.join(root, 'public/index.html');
const zhPath = path.join(root, 'public/locales/zh-cn.json');
const zh = JSON.parse(fs.readFileSync(zhPath, 'utf8'));

let html = fs.readFileSync(htmlPath, 'utf8');
let touched = 0;
const re = /<(button|span|label|h4|h3|a|div|option|b)([^>]*)>([^<>]{2,60})<\/\1>/g;
html = html.replace(re, (whole, tag, attrs, textRaw) => {
    const text = textRaw.trim();
    if (attrs.includes('data-i18n')) return whole;
    if (!(text in map)) return whole;
    touched++;
    return `<${tag}${attrs} data-i18n="${text}">${textRaw}</${tag}>`;
});
fs.writeFileSync(htmlPath, html);

let added = 0;
for (const [k, v] of Object.entries(map)) {
    if (!(k in zh)) { zh[k] = v; added++; }
}
fs.writeFileSync(zhPath, JSON.stringify(zh, null, 2));
console.log(root, '→ HTML 元素补标:', touched, '语言包新增:', added, '总键数:', Object.keys(zh).length);
