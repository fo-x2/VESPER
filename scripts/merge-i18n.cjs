// 合并翻译分片 → 校验覆盖 → 写入 zh-cn.json
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../core');
const missing = JSON.parse(fs.readFileSync('/tmp/v2-missing-all.json', 'utf8'));
const patch = {};
for (let i = 1; i <= 6; i++) {
    const file = path.join(__dirname, `i18n-patch-${i}.json`);
    let obj;
    try {
        obj = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (e) {
        console.error(`分片 ${i} JSON 解析失败:`, e.message);
        process.exit(1);
    }
    Object.assign(patch, obj);
    console.log(`分片 ${i}: ${Object.keys(obj).length} 条`);
}
const uncovered = missing.filter(k => !(k in patch));
console.log('清单总数:', missing.length, ' 已覆盖:', missing.length - uncovered.length);
if (uncovered.length) {
    console.log('未覆盖键:');
    uncovered.forEach(k => console.log(' -', JSON.stringify(k)));
}
const extra = Object.keys(patch).filter(k => !missing.includes(k));
if (extra.length) {
    console.log('分片中多出的键（不在清单）:');
    extra.forEach(k => console.log(' +', JSON.stringify(k)));
}
if (process.argv.includes('--apply')) {
    const zhPath = path.join(root, 'public/locales/zh-cn.json');
    const zh = JSON.parse(fs.readFileSync(zhPath, 'utf8'));
    // HTML 实体解码版本（运行时键为解码后文本）
    const decode = s => s.replace(/&quot;/g, '"').replace(/&#10;/g, '\n').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    // 嵌套模板求值后的完整键（中英文内嵌各一版）
    const nested = {
        'For more information on the new macro engine, visit the <br /><a href="https://docs.sillytavern.app/usage/core-concepts/macros/">Macro Documentation</a>.':
            '关于新宏引擎的更多信息，请访问 <br /><a href="https://docs.sillytavern.app/usage/core-concepts/macros/">宏文档</a>。',
        'For more information on the new macro engine, visit the <br /><a href="https://docs.sillytavern.app/usage/core-concepts/macros/">宏文档</a>.':
            '关于新宏引擎的更多信息，请访问 <br /><a href="https://docs.sillytavern.app/usage/core-concepts/macros/">宏文档</a>。',
        'You can enable the engine any time under:<br />User Settings → Experimental Macro Engine':
            '你可以随时在以下位置启用该引擎：<br />用户设置 → 实验性宏引擎',
        'You can enable the engine any time under:<br />用户设置 → 实验性宏引擎':
            '你可以随时在以下位置启用该引擎：<br />用户设置 → 实验性宏引擎',
        'and lock that to the chat': '并将其绑定到聊天',
    };
    let added = 0;
    for (const [k, v] of Object.entries({ ...patch, ...nested })) {
        if (!(k in zh)) { zh[k] = v; added++; }
        const dk = decode(k);
        if (dk !== k && !(dk in zh)) { zh[dk] = v; added++; }
    }
    fs.writeFileSync(zhPath, JSON.stringify(zh, null, 4) + '\n');
    console.log(`已写入 zh-cn.json，新增 ${added} 条，总计 ${Object.keys(zh).length} 条`);
}
