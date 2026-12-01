#!/bin/bash
set -euo pipefail

echo "Updating packages..."
sudo apt update && sudo DEBIAN_FRONTEND=noninteractive apt upgrade -y
sudo apt install -y curl dirmngr apt-transport-https lsb-release ca-certificates git nginx certbot python3-certbot-nginx

echo "Installing Node.js 20..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

echo "Installing PM2..."
sudo npm install -g pm2

echo "Allowing Nginx and SSH through firewall..."
sudo ufw allow OpenSSH || true
sudo ufw allow 'Nginx Full' || true

echo "Preparing app directory..."
sudo mkdir -p /var/www/rebalance
sudo chown -R "$USER:$USER" /var/www/rebalance

echo "Setup complete! Verifying versions:"
node -v
npm -v
pm2 -v
nginx -v
certbot --version

echo ""
echo "Next steps on this new EC2 instance:"
echo "1. Clone your new GitHub repo into /var/www/rebalance"
echo "2. Create /var/www/rebalance/backend/.env with production credentials"
echo "3. Copy nginx_config.conf to /etc/nginx/sites-available/rebalance-api, symlink to sites-enabled, and reload nginx"
echo "4. Run: sudo certbot --nginx -d api.rebalancetherapy.co.in"
echo "5. Start API: cd /var/www/rebalance/backend && npm ci && pm2 start ecosystem.config.cjs && pm2 save && pm2 startup"
