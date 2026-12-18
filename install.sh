#!/bin/bash
# Installs Matador Advise on this Ubuntu VM as http://advise.<domain>/
# Usage:  sudo bash install.sh muhammad.edu
set -e
DOMAIN="${1:-muhammad.edu}"
SITE="advise.$DOMAIN"
DIR=/var/www/advise
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$DIR"
cp "$HERE"/index.html "$HERE"/style.css "$HERE"/data.js "$HERE"/logic.js "$HERE"/ui.js "$DIR"/
chown -R www-data:www-data "$DIR"
chmod -R a+rX "$DIR"

cat > /etc/apache2/sites-available/advise.conf <<CONF
<VirtualHost *:80>
    ServerName $SITE
    DocumentRoot $DIR
    <Directory $DIR>
        Options -Indexes
        AllowOverride None
        Require all granted
    </Directory>
    ErrorLog \${APACHE_LOG_DIR}/advise_error.log
    CustomLog \${APACHE_LOG_DIR}/advise_access.log combined
</VirtualHost>
CONF

a2ensite advise.conf >/dev/null
apache2ctl configtest
systemctl reload apache2
echo "Installed. Test with:  curl -s -H 'Host: $SITE' http://127.0.0.1/ | grep -o '<title>.*</title>'"
