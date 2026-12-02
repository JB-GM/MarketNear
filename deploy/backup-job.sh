#!/bin/sh
set -eu
umask 077
was_active=no
if systemctl is-active --quiet marketnear; then was_active=yes; fi
resume() {
    if [ "$was_active" = yes ]; then systemctl start marketnear; fi
}
trap resume EXIT HUP INT TERM
if [ "$was_active" = yes ]; then systemctl stop marketnear; fi
/usr/bin/node /opt/marketnear/current/deploy/backup.mjs --action backup --env /etc/marketnear/marketnear.env --out /var/backups/marketnear
