#!/bin/bash
# Adds "advise" to your BIND zone and reloads BIND.
# Usage:  sudo bash setup-dns.sh muhammad.edu 10.166.161.61 [/var/cache/bind/db.muhammad.edu]
# Makes a backup first and restores it automatically if the zone check fails.
set -e
DOMAIN="${1:-muhammad.edu}"
IP="${2:-10.166.161.61}"
ZONE="${3:-/var/cache/bind/db.$DOMAIN}"

if [ ! -f "$ZONE" ]; then
  echo "Zone file $ZONE not found. Pass its path as the 3rd argument."
  echo "Find it with: grep -A3 '$DOMAIN' /etc/bind/named.conf.local   (relative paths live in /var/cache/bind/)"
  exit 1
fi

BACKUP="$ZONE.bak.$(date +%s)"
cp "$ZONE" "$BACKUP"
echo "Backup saved: $BACKUP"

if grep -qE '^advise[[:space:]]' "$ZONE"; then
  echo "An 'advise' record already exists:"; grep -E '^advise[[:space:]]' "$ZONE"
else
  printf '\nadvise  IN  A  %s\n' "$IP" >> "$ZONE"
  echo "Added: advise  IN  A  $IP"
fi

# Raise the SOA serial: the number on the line marked "serial", or else the first 8-10 digit number in the file.
python3 - "$ZONE" <<'PY'
import re, sys
p = sys.argv[1]; s = open(p).read()
m = re.search(r'(\d{6,10})(\s*;\s*serial)', s, re.I) or re.search(r'(?<![\d.])(\d{8,10})(?![\d.])', s)
if not m:
    sys.exit("Could not find the SOA serial number. Raise it by hand.")
old = m.group(1); new = str(int(old) + 1)
s = s[:m.start(1)] + new + s[m.end(1):]
open(p, 'w').write(s)
print(f"Serial raised: {old} -> {new}")
PY

if named-checkzone "$DOMAIN" "$ZONE"; then
  rndc reload
  sleep 1
  echo; host "advise.$DOMAIN" 127.0.0.1 || true
else
  echo "Zone check FAILED. Restoring the backup."
  cp "$BACKUP" "$ZONE"
  exit 1
fi
