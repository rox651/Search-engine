#!/bin/sh
# Logical backup loop: pg_dump (custom format) every BACKUP_INTERVAL_SECONDS,
# delete dumps older than BACKUP_RETENTION_DAYS.
# Restore: pg_restore -h db -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists <file>.dump
set -eu

: "${BACKUP_INTERVAL_SECONDS:=86400}"
: "${BACKUP_RETENTION_DAYS:=7}"
export PGPASSWORD="$POSTGRES_PASSWORD"

mkdir -p /backups

while true; do
  file="/backups/${POSTGRES_DB}_$(date +%Y%m%d_%H%M%S).dump"

  # Write to .partial first so a failed dump never looks like a valid backup.
  if pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -f "$file.partial"; then
    mv "$file.partial" "$file"
    echo "backup ok: $file ($(du -h "$file" | cut -f1))"
  else
    rm -f "$file.partial"
    echo "backup FAILED at $(date)" >&2
  fi

  find /backups -name '*.dump' -mtime +"$BACKUP_RETENTION_DAYS" -delete
  sleep "$BACKUP_INTERVAL_SECONDS"
done
