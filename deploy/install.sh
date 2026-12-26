#!/usr/bin/env bash
# Ubuntu serverga Docker'siz o'rnatish. Paketni /opt/qasrgo ga ochib, shu yerdan ishga tushiring: sudo bash deploy/install.sh
set -euo pipefail
cd "$(dirname "$0")/.."
apt-get update -qq && apt-get install -y -qq python3-venv nginx
python3 -m venv venv && ./venv/bin/pip install -q -r requirements.txt
[ -f .env ] || sed "s/bu-yerga-uzun-tasodifiy-satr-yozing/$(head -c 32 /dev/urandom | base64 | tr -dc A-Za-z0-9)/" .env.example > .env
cp deploy/qasrgo.service /etc/systemd/system/qasrgo.service
systemctl daemon-reload && systemctl enable --now qasrgo
echo "Tayyor: http://SERVER_IP:8000 — nginx uchun deploy/nginx.conf ga qarang."
