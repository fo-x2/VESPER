#!/usr/bin/env bash
# 酒馆安卓打包：合并核心（可选）→ assembleDebug → 产物复制到 android/dist
set -euo pipefail
cd "$(dirname "$0")"

# 复用本机已下载的工具链（SDK34 / NDK29 / CMake3.22 / JDK17 / Gradle8.7 缓存）
export JAVA_HOME="/Users/H/酒馆/tavern-pack/android/toolchain/jdk17/Contents/Home"
export ANDROID_HOME="/Users/H/酒馆/tavern-pack/android/toolchain/android-sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export GRADLE_USER_HOME="/Users/H/酒馆/tavern-pack/android/toolchain/gradle-home"
export PATH="$JAVA_HOME/bin:$PATH"

if [[ "${1:-}" == "--merge-core" ]]; then
    echo "[0/3] 合并中文包 + 主题进核心 zip"
    node ../scripts/merge-android-core.cjs
fi

echo "[1/3] 检查 LFS 原生库是否实体化（核心 zip 为重打包版本，不做 LFS 校验）"
for so in ST-Ctrl/tavern-app/app/src/main/jniLibs/*/libnode.so ST-Ctrl/tavern-app/app/src/main/jniLibs/*/libc++_shared.so; do
    if head -c 40 "$so" | grep -q "git-lfs"; then
        echo "仍是 LFS 指针: $so，请先 git lfs pull"
        exit 1
    fi
done

echo "[2/3] Gradle assembleDebug"
cd ST-Ctrl/tavern-app
./gradlew --no-daemon assembleDebug
cd ../..

echo "[3/3] 复制产物"
mkdir -p dist
find ST-Ctrl/tavern-app/app/build/outputs/apk -name "*.apk" -exec cp {} dist/ \;
ls -lh dist/
