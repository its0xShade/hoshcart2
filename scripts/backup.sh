#!/usr/bin/env bash
# Encrypted daily backup of PostgreSQL + vault key reminder.
# Usage: BACKUP_PASSPHRASE='...' ./scripts/backup.sh
set -euo pipefail

cd "$(dirname "$0")/.."
BACKUP_DIR="${BACKUP_DIR:-.backups}"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

if [[ -z "${BACKUP_PASSPHRASE:-}" ]]; then
  echo "BACKUP_PASSPHRASE is required for encrypted backups" >&2
  exit 1
fi

DUMP_FILE="$BACKUP_DIR/hoshcard-$STAMP.sql.gz"
docker compose exec -T db pg_dump -U "${POSTGRES_USER:-hoshcard}" "${POSTGRES_DB:-hoshcard}" | gzip -9 > "$DUMP_FILE"
gpg --batch --yes --symmetric --cipher-algo AES256 --passphrase "$BACKUP_PASSPHRASE" -o "$DUMP_FILE.gpg" "$DUMP_FILE"
rm -f "$DUMP_FILE"

# Keep the last 14 encrypted backups
ls -1t "$BACKUP_DIR"/hoshcard-*.sql.gz.gpg 2>/dev/null | tail -n +15 | xargs -r rm -f

echo "Backup written: $DUMP_FILE.gpg"
echo "Reminder: keep VAULT_KEY and .env backed up separately — without them the encrypted vault cannot be restored."
