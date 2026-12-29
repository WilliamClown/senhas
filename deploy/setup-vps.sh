#!/usr/bin/env bash
set -euo pipefail

APP_DIR=/opt/cofre-senhas
APP_USER=cofre

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Rode como root: bash deploy/setup-vps.sh"
  exit 1
fi

id "$APP_USER" >/dev/null 2>&1 || useradd --system --home "$APP_DIR" --shell /usr/sbin/nologin "$APP_USER"
mkdir -p "$APP_DIR/data"
if [[ ! -f "$APP_DIR/data/cofre.env" ]]; then
  TOKEN="$(openssl rand -hex 16)"
  printf 'COFRE_SETUP_TOKEN=%s\n' "$TOKEN" > "$APP_DIR/data/cofre.env"
  chmod 600 "$APP_DIR/data/cofre.env"
  echo "Código de criação do cofre: $TOKEN"
  echo "Guarde esse código. Ele só aparece nesta instalação."
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 22+ precisa estar instalado."
  exit 1
fi

cd "$APP_DIR"
npm ci
npm run build
chown -R "$APP_USER:$APP_USER" "$APP_DIR"
chmod 750 "$APP_DIR"
chmod 700 "$APP_DIR/data"
chmod 600 "$APP_DIR/data/cofre.env" || true
chmod 600 "$APP_DIR/data"/cofre.sqlite* 2>/dev/null || true

install -m 644 "$APP_DIR/deploy/cofre-senhas.service" /etc/systemd/system/cofre-senhas.service

if ! grep -q "senhas.gbainfo.com.br" /etc/caddy/Caddyfile; then
  cat "$APP_DIR/deploy/Caddyfile.snippet" >> /etc/caddy/Caddyfile
fi

caddy validate --config /etc/caddy/Caddyfile
systemctl daemon-reload
systemctl enable --now cofre-senhas.service
systemctl reload caddy
systemctl --no-pager --full status cofre-senhas.service
echo "Cofre publicado. Crie o registro A senhas -> 189.24.10.250 no Registro.br se ainda não existir."
