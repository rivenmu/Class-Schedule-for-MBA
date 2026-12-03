#!/usr/bin/env bash
# 开卷手册发布: 本地单文件 + 同名 PDF -> 服务器 web/accounting_study/handbook/
# 用法: bash scripts/publish_handbook.sh [html路径]
# 默认取 ../会计期末考试资料/开卷考试极速快查手册.html
# 页面里的「导出 PDF」直链同目录的 PDF，漏发就 404，所以 HTML 和 PDF 一起发布。
set -euo pipefail
cd "$(dirname "$0")/.."
SRC="${1:-../会计期末考试资料/开卷考试极速快查手册.html}"
PDF="${SRC%.html}.pdf"
HOST="${MBA_HOST:-10.0.0.2}"
DIR=/opt/mba-deploy/web/accounting_study/handbook
if [ ! -f "$SRC" ]; then echo "找不到手册: $SRC" >&2; exit 1; fi
if [ ! -f "$PDF" ]; then echo "找不到手册 PDF（页面「导出 PDF」会 404）: $PDF" >&2; exit 1; fi
ssh "$HOST" "mkdir -p $DIR"
scp "$SRC" "$HOST:$DIR/.index.html.tmp"
scp "$PDF" "$HOST:$DIR/.handbook.pdf.tmp"
# 源文件在 SMB 挂载上都是 700，scp 会原样带过去，nginx 读不到就是 403，落地后统一 644。
ssh "$HOST" "mv $DIR/.index.html.tmp $DIR/index.html && mv $DIR/.handbook.pdf.tmp '$DIR/$(basename "$PDF")' && chmod 644 $DIR/index.html '$DIR/$(basename "$PDF")'"
echo "手册已发布: https://mba.rivenmu.cn:20001/accounting_study/handbook/ （含 $(basename "$PDF")）"
