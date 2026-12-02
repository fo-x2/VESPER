#!/usr/bin/env python3
"""用 core-staging 中修改过的文件重建 ST-Ctrl 核心 zip（保留 node_modules 与后端定制）。"""
import zipfile, os, sys

BASE = '/Users/H/酒馆/v2/android'
ZIP = BASE + '/ST-Ctrl/tavern-app/app/src/main/assets/core/tavern-core.zip'
STAGING = BASE + '/core-staging'
BAK = BASE + '/backups/tavern-core.zip.before-v2fix'

# 收集 staging 文件（相对路径 -> 本地路径）
staged = {}
for root, dirs, files in os.walk(STAGING):
    for f in files:
        if f == '.DS_Store':
            continue
        full = os.path.join(root, f)
        rel = os.path.relpath(full, STAGING).replace(os.sep, '/')
        staged[rel] = full
print('staging 文件数:', len(staged))

if not os.path.exists(BAK):
    os.makedirs(os.path.dirname(BAK), exist_ok=True)
    import shutil
    shutil.copy2(ZIP, BAK)
    print('原始 zip 已备份到', BAK)

tmp = ZIP + '.tmp'
replaced = added = 0
with zipfile.ZipFile(ZIP) as zin, zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as zout:
    existing = set()
    for info in zin.infolist():
        name = info.filename
        existing.add(name)
        # staging 接管的目录中已被删除的文件，也要从 zip 剔除（出厂旧主题等）
        managed = name.startswith(('default/content/themes/', 'data/default-user/', 'public/', 'default/content/index.json'))
        if managed and name not in staged and not name.endswith('/'):
            print('剔除:', name)
            continue
        if name in staged:
            # 用 staging 的版本替换，文件名带 UTF-8 标志
            data = open(staged[name], 'rb').read()
            ni = zipfile.ZipInfo(name, date_time=info.date_time)
            ni.compress_type = zipfile.ZIP_DEFLATED
            ni.flag_bits |= 0x800
            zout.writestr(ni, data)
            replaced += 1
        else:
            zout.writestr(info, zin.read(name))
    for name, full in staged.items():
        if name not in existing:
            ni = zipfile.ZipInfo(name)
            ni.compress_type = zipfile.ZIP_DEFLATED
            ni.flag_bits |= 0x800
            zout.writestr(ni, open(full, 'rb').read())
            added += 1
os.replace(tmp, ZIP)
print('替换:', replaced, '新增:', added)
print('zip 大小: %.1f MB' % (os.path.getsize(ZIP) / 1048576))
