#!/usr/bin/env bash
set -e
cd /home/ailolabs/apps/beranibicara
echo "==> Pulling latest changes (beranibicara)..."
git pull origin main
echo "==> Installing root dependencies..."
npm install --omit=dev
echo "==> Installing server dependencies..."
cd server && npm install --omit=dev && cd ..
echo "==> Installing client dependencies and building..."
cd client && npm install && npm run build && cd ..
echo "==> Restarting pm2 process..."
pm2 restart beranibicara
echo "==> Done. Recent logs:"
pm2 logs beranibicara --lines 15 --nostream
