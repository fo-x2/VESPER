#!/usr/bin/env bash
# 酒馆 Mac 打包：electron-builder 出 .app → 补复制核心 node_modules（builder 默认过滤）→ 重打 DMG
set -euo pipefail
cd "$(dirname "$0")"
CORE="../core"
APP="dist/mac-arm64/绮夜酒馆.app"
RES="$APP/Contents/Resources/tavern"

echo "[1/4] electron-builder 生成 .app"
./node_modules/.bin/electron-builder --mac --arm64 --dir

echo "[2/4] 复制核心 node_modules"
rsync -a --delete "$CORE/node_modules/" "$RES/node_modules/"

echo "[3/4] 校验包内容"
test -f "$RES/server.js"
test -d "$RES/node_modules/express"
test -f "$RES/public/locales/zh-cn.json"
test -f "$RES/default/content/themes/Discord 聊天风.json"
echo "    node_modules 包数: $(ls "$RES/node_modules" | wc -l)"

echo "[4/4] 生成 DMG"
./node_modules/.bin/electron-builder --prepackaged "$APP" --mac dmg --arm64

echo "完成："
du -sh "$APP"
ls -lh dist/*.dmg
