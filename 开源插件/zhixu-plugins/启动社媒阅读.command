#!/bin/sh
cd "$(dirname "$0")" || exit 1
if ! command -v python3 >/dev/null; then
  echo '请使用 Python 3.11 或更新版本，或打开 offline.html 粘贴正文。'
  exit 1
fi
exec python3 -ISB reader/service.py
