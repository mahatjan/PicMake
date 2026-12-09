#!/usr/bin/env bash
# 把 dist/ 上传到腾讯云 COS 存储桶的 dist/ 前缀下（静态站点部署）。
#
# 用法：
#   bash scripts/deploy-cos.sh            # 构建 + 上传
#   bash scripts/deploy-cos.sh --no-build # 只上传现有 dist/
#
# 必需环境变量：
#   BUCKET_ALIAS  coscli 里配置好的桶别名（见下方「依赖」）
#   REGION        存储桶地域，如 ap-guangzhou
#
# 可选环境变量：
#   COSCLI       coscli 可执行文件名或路径，默认 coscli
#   DIST_DIR     构建产物目录，默认 dist
#   COS_PREFIX   部署到桶内的前缀，默认 dist；设为空字符串表示桶根目录
#
# 依赖：coscli 已安装并在 PATH 中，且 ~/.cos.yaml 已配置密钥与桶别名。
#   coscli config set --secret_id <id> --secret_key <key>
#   coscli config add -b <bucket>-<appid> -r <region> -a <alias>
#
# 注意：密钥只放在 ~/.cos.yaml（仓库外），不要写进本脚本或任何仓库内文件。

set -euo pipefail

# 切到仓库根目录，保证从任意位置调用都能找到 dist/
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

COSCLI="${COSCLI:-coscli}"
DIST_DIR="${DIST_DIR:-dist}"
# 部署到桶的哪个前缀；默认 dist，设为空字符串则传到桶根目录
COS_PREFIX="${COS_PREFIX-dist}"
# 桶别名与地域不写默认值：避免把私有存储桶信息带进公开仓库
BUCKET_ALIAS="${BUCKET_ALIAS:?请设置 BUCKET_ALIAS 环境变量（coscli 里配置的桶别名）}"
REGION="${REGION:?请设置 REGION 环境变量（存储桶地域，如 ap-guangzhou）}"

if ! command -v "$COSCLI" >/dev/null 2>&1; then
  echo "找不到 coscli，请先安装并加入 PATH（见 https://cloud.tencent.com/document/product/436/63144）" >&2
  exit 1
fi

if [[ "${1:-}" != "--no-build" ]]; then
  echo "==> 构建"
  pnpm build
fi

if [[ ! -f "$DIST_DIR/index.html" ]]; then
  echo "$DIST_DIR/index.html 不存在，先构建或检查构建输出" >&2
  exit 1
fi

DEST="cos://${BUCKET_ALIAS}/${COS_PREFIX}"
# DEST 末尾必须带斜杠：下面两处把它直接和文件名拼接（如 "${DEST}index.html"），
# 不补斜杠的话 COS_PREFIX=dist 会拼成 cos://img/distindex.html，文件落错位置。
[[ -n "$DEST" && "$DEST" != */ ]] && DEST="${DEST}/"

echo "==> 目标：$DEST"

# 分三步上传，每步用不同的 Cache-Control。
# 注意：coscli 的 --include/--exclude 按「完整路径」做正则匹配，Windows 下分隔符是
# 反斜杠，所以只写 "assets/" 匹配不到，必须写成不含斜杠的 "assets"。
# 另外 cp 不支持 --force（那是 sync 的参数）。

# 1) 带哈希的静态资源：文件名带内容哈希，可长期强缓存
echo "==> [1/3] 上传带哈希的静态资源（immutable 强缓存）"
"$COSCLI" cp "$DIST_DIR/" "$DEST" -r \
  --include "assets" \
  --meta "Cache-Control:public, max-age=31536000, immutable"

# 2) 其余文件（favicon 等）：普通缓存
echo "==> [2/3] 上传其余文件"
"$COSCLI" cp "$DIST_DIR/" "$DEST" -r \
  --exclude "assets" \
  --meta "Cache-Control:public, max-age=3600"

# 3) 入口文件：index.html 必须放最后，且单独上传。
#    否则它会先在第 2 步被当作「其余文件」上传成 max-age=3600，
#    导致发版后浏览器仍用旧入口、新的哈希资源永远加载不到。
echo "==> [3/3] 上传入口文件（no-cache）"
"$COSCLI" cp "$DIST_DIR/index.html" "${DEST}index.html" \
  --meta "Cache-Control:no-cache, no-store, must-revalidate"

echo "==> 校验入口缓存头"
"$COSCLI" stat "${DEST}index.html" | grep -i "cache-control" || true

# 不打印完整访问地址：桶名与地域属于私有信息，公开仓库的 CI 日志里会泄露
echo "==> 完成。已上传到 ${DEST}"
