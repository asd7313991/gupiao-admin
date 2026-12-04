#!/usr/bin/env bash
set -Eeuo pipefail

# 可通过环境变量覆盖，默认匹配宝塔当前目录结构。
ADMIN_DIR="${ADMIN_DIR:-/www/wwwroot/gupiao-admin}"
SERVER_DIR="${SERVER_DIR:-${ADMIN_DIR}/server}"
MOBILE_REPO_DIR="${MOBILE_REPO_DIR:-/www/wwwroot/stock-frontend}"
MOBILE_WEB_ROOT="${MOBILE_WEB_ROOT:-/www/wwwroot/stock-mobile}"
MOBILE_REPO_URL="${MOBILE_REPO_URL:-git@github.com:asd7313991/gupiao-stock-frontend.git}"
BRANCH="${BRANCH:-main}"
LOCK_FILE="${LOCK_FILE:-/tmp/gupiao-deploy.lock}"
VERIFICATION_STORAGE_DIR="${VERIFICATION_STORAGE_DIR:-/www/wwwroot/gupiao-verification}"
DEPLOY_MODE="${1:-all}"
CONFIG_BACKUP_DIR=""
DEPLOY_SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

log() { printf '\033[1;34m[%s]\033[0m %s\n' "$(date '+%F %T')" "$*"; }
fail() { printf '\033[1;31m[ERROR]\033[0m %s\n' "$*" >&2; exit 1; }

[[ "$#" -le 1 ]] || fail "用法：$0 [all|react]"
case "$DEPLOY_MODE" in
  all|react) ;;
  *) fail "用法：$0 [all|react]" ;;
esac

on_error() {
  local exit_code=$?
  printf '\033[1;31m[%s] 部署失败（步骤：%s，行：%s，退出码：%s）\033[0m\n' \
    "$(date '+%F %T')" "${BASH_COMMAND}" "${BASH_LINENO[0]:-unknown}" "$exit_code" >&2
  exit "$exit_code"
}
trap on_error ERR

restore_production_configs() {
  [[ -n "$CONFIG_BACKUP_DIR" && -d "$CONFIG_BACKUP_DIR" ]] || return 0
  if [[ -f "$CONFIG_BACKUP_DIR/admin.env" ]]; then
    cp -p "$CONFIG_BACKUP_DIR/admin.env" "$ADMIN_DIR/.env"
  fi
  if [[ -f "$CONFIG_BACKUP_DIR/server.config.yaml" ]]; then
    cp -p "$CONFIG_BACKUP_DIR/server.config.yaml" "$SERVER_DIR/config.yaml"
  fi
  rm -rf -- "$CONFIG_BACKUP_DIR"
  CONFIG_BACKUP_DIR=""
}
trap restore_production_configs EXIT

command -v git >/dev/null || fail "未安装 git"
command -v rsync >/dev/null || fail "未安装 rsync，请执行：apt install -y rsync 或 yum install -y rsync"
command -v flock >/dev/null || fail "系统缺少 flock"
if [[ "$DEPLOY_MODE" == all ]]; then
  command -v docker >/dev/null || fail "未安装 docker"
  command -v curl >/dev/null || fail "未安装 curl"
elif ! command -v node >/dev/null || ! command -v npm >/dev/null; then
  command -v docker >/dev/null || fail "未安装 docker（移动端构建需要 Node.js 或 Docker）"
fi

exec 9>"$LOCK_FILE"
flock -n 9 || fail "已有部署任务正在运行"

# 宝塔通常以 www 创建目录，而部署命令由 root 执行，需要显式信任仓库目录。
git config --global --add safe.directory "$MOBILE_REPO_DIR"
if [[ "$DEPLOY_MODE" == all ]]; then
  git config --global --add safe.directory "$ADMIN_DIR"
  git config --global --add safe.directory "$SERVER_DIR"
fi

update_repo() {
  local directory=$1
  local name=$2
  local clean_excludes=()
  if [[ "$directory" == "$SERVER_DIR" ]]; then
    clean_excludes=(-e static/branding/)
  fi
  [[ -d "$directory/.git" ]] || fail "$name 不是 Git 仓库：$directory"
  log "强制同步 $name（本地未提交改动将被覆盖）"
  git -C "$directory" fetch origin "$BRANCH:refs/remotes/origin/$BRANCH"
  git -C "$directory" reset --hard
  git -C "$directory" clean -fd "${clean_excludes[@]}"
  git -C "$directory" checkout -f -B "$BRANCH" "origin/$BRANCH"
  git -C "$directory" reset --hard "origin/$BRANCH"
  git -C "$directory" clean -fd "${clean_excludes[@]}"
  log "$name 当前版本：$(git -C "$directory" rev-parse --short HEAD)"
}

build_mobile_on_host() {
  sh "$DEPLOY_SCRIPT_DIR/build-mobile.sh" "$MOBILE_REPO_DIR" host
}

build_mobile_in_docker() {
  local build_command
  if [[ -f "$MOBILE_REPO_DIR/pnpm-lock.yaml" ]]; then
    build_command='corepack enable && corepack prepare pnpm@10.17.1 --activate && '
  else
    build_command=''
  fi
  build_command+='sh /deploy-build-mobile.sh /app docker-node22-alpine'
  docker run --rm \
    --volume "$MOBILE_REPO_DIR:/app" \
    --volume "$DEPLOY_SCRIPT_DIR/build-mobile.sh:/deploy-build-mobile.sh:ro" \
    --env "FORCE_MOBILE_INSTALL=${FORCE_MOBILE_INSTALL:-0}" \
    --workdir /app \
    node:22-alpine \
    sh -c "$build_command"
}

prepare_mobile() {
  if [[ ! -d "$MOBILE_REPO_DIR/.git" ]]; then
    if [[ -e "$MOBILE_REPO_DIR" ]]; then
      log "移动端源码目录不是 Git 仓库，删除后重新克隆：$MOBILE_REPO_DIR"
      rm -rf -- "$MOBILE_REPO_DIR"
    fi
    log "首次克隆移动端仓库"
    git clone --branch "$BRANCH" --single-branch "$MOBILE_REPO_URL" "$MOBILE_REPO_DIR"
  else
    update_repo "$MOBILE_REPO_DIR" "移动端前端"
  fi

  log "安装移动端依赖并执行生产构建"
  [[ -f "$DEPLOY_SCRIPT_DIR/build-mobile.sh" ]] || fail "缺少 scripts/build-mobile.sh，请同步完整的部署脚本"
  log "移动端源码所在磁盘剩余空间"
  df -h "$MOBILE_REPO_DIR"
  if command -v node >/dev/null && command -v npm >/dev/null; then
    log "使用服务器 Node.js 构建移动端"
    build_mobile_on_host
  else
    log "服务器未安装 Node.js，使用 node:22-alpine 容器构建移动端"
    build_mobile_in_docker
  fi
  [[ -f "$MOBILE_REPO_DIR/dist/index.html" ]] || fail "移动端构建产物缺少 index.html"
}

publish_mobile() {
  log "发布移动端静态文件到 $MOBILE_WEB_ROOT"
  install -d -m 755 "$MOBILE_WEB_ROOT"
  rsync -rt --delete --chmod=D755,F644 \
    --exclude='.well-known/' \
    --exclude='.user.ini' \
    --exclude='.htaccess' \
    --exclude='404.html' \
    --exclude='*.zip' \
    "$MOBILE_REPO_DIR/dist/" "$MOBILE_WEB_ROOT/"
}

if [[ "$DEPLOY_MODE" == react ]]; then
  prepare_mobile
  publish_mobile
  log "移动端独立部署完成，发布目录：$MOBILE_WEB_ROOT"
  exit 0
fi

[[ -d "$ADMIN_DIR" ]] || fail "后台目录不存在：$ADMIN_DIR"
[[ -d "$SERVER_DIR" ]] || fail "后端目录不存在：$SERVER_DIR"
install -d -m 700 "$VERIFICATION_STORAGE_DIR"
export VERIFICATION_STORAGE_DIR

CONFIG_BACKUP_DIR="$(mktemp -d /tmp/gupiao-config.XXXXXX)"
[[ -f "$ADMIN_DIR/.env" ]] && cp -p "$ADMIN_DIR/.env" "$CONFIG_BACKUP_DIR/admin.env"
[[ -f "$SERVER_DIR/config.yaml" ]] && cp -p "$SERVER_DIR/config.yaml" "$CONFIG_BACKUP_DIR/server.config.yaml"
log "已备份服务器生产配置（.env、server/config.yaml）"
log "认证材料持久化目录：$VERIFICATION_STORAGE_DIR"

update_repo "$ADMIN_DIR" "后台管理前端"
update_repo "$SERVER_DIR" "Go 后端"
restore_production_configs
log "已恢复服务器生产配置"

if [[ ! -f "$SERVER_DIR/Dockerfile" ]]; then
  log "后端仓库缺少 Dockerfile，自动生成"
  cat >"$SERVER_DIR/Dockerfile" <<'DOCKERFILE'
FROM golang:1.25-alpine

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY . .

EXPOSE 8080
CMD ["go", "run", "main.go", "--dev"]
DOCKERFILE
fi

required_backend_files=(
  "$SERVER_DIR/api/app/v1/open/mobile/router.go"
  "$SERVER_DIR/api/app/v1/open/mobile/auth.go"
  "$SERVER_DIR/api/app/v1/open/mobile/market.go"
  "$SERVER_DIR/api/auth/customer.go"
  "$SERVER_DIR/api/middleware/customer_jwt.go"
)
for required_file in "${required_backend_files[@]}"; do
  [[ -f "$required_file" ]] || fail "后端远端仓库缺少移动 API 文件，请先提交并推送：$required_file"
done

prepare_mobile

log "构建并重启 Go 后端与后台生产容器"
cd "$ADMIN_DIR"
log "串行构建后端镜像，避免与后台前端构建争抢磁盘"
docker compose --profile production build server
log "串行构建后台前端镜像（沿用 Docker 构建缓存）"
docker compose --profile production build production
docker compose --profile production up -d --force-recreate server production

log "等待后端健康检查"
healthy=0
for _ in $(seq 1 60); do
  if curl --silent --fail --max-time 3 "http://127.0.0.1:8081/api/v1/open/health" >/dev/null; then
    healthy=1
    break
  fi
  sleep 2
done
[[ "$healthy" -eq 1 ]] || {
  docker compose logs --tail=100 server >&2
  fail "后端在 120 秒内未通过健康检查"
}

log "检查核心移动 API"
curl --silent --fail --max-time 10 "http://127.0.0.1:8081/api/v1/open/mobile/securities?page=1&pageSize=1" >/dev/null || {
  docker compose logs --tail=100 server >&2
  fail "证券移动 API 不可用，请确认后端移动 API 已提交并推送"
}
curl --silent --fail --max-time 10 "http://127.0.0.1:8081/api/v1/open/mobile/indices" >/dev/null || {
  docker compose logs --tail=100 server >&2
  fail "指数移动 API 不可用，请确认后端移动 API 已提交并推送"
}

publish_mobile

log "检查服务状态"
docker compose ps

log "部署完成"
log "后台管理：由 production 容器提供（宿主机 8080）"
log "移动端目录：$MOBILE_WEB_ROOT"
