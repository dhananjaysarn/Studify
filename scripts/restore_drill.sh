#!/usr/bin/env bash
# Backup -> destroy -> restore, on THROWAWAY databases only. Never point this at real data.
set -euo pipefail
: "${DATABASE_URL:?}" "${MONGODB_URI:?}" "${PRIVATE_MEDIA_ROOT:?}" "${BACKUP_DIR:?}"
local_only='^(postgresql|mongodb)://([^@/]*@)?(localhost|127\.0\.0\.1)([:/]|$)'
for url in "$DATABASE_URL" "$MONGODB_URI"; do
  [[ "$url" =~ $local_only ]] || { echo "REFUSED: the drill destroys data and only runs against localhost."; exit 1; }
done
cd "$(dirname "$0")/../backend"
db="${DATABASE_URL%%\?*}"
users() { psql "$db" -Atc 'SELECT COUNT(*) FROM auth_user'; }
mongo() { python -c "import os,sys,pymongo; c=pymongo.MongoClient(os.environ['MONGODB_URI'])[os.environ.get('MONGODB_DB','studify')]['restore_drill']; $1"; }

python manage.py migrate --noinput
python manage.py seed_demo_student
mkdir -p "$PRIVATE_MEDIA_ROOT/chat" && echo drill-file > "$PRIVATE_MEDIA_ROOT/chat/drill.txt"
mongo "c.drop(); c.insert_one({'marker':'drill'})"
before=$(users); [[ $before -gt 0 ]]

python manage.py backup_data
folder=$(ls -d "$BACKUP_DIR"/studify-* | tail -1)
test -f "$folder/database.dump" && test -f "$folder/mongo.archive" && test -f "$folder/files.tar.gz"

psql "$db" -c 'TRUNCATE auth_user CASCADE'
rm "$PRIVATE_MEDIA_ROOT/chat/drill.txt"
mongo "c.drop()"
[[ $(users) -eq 0 ]]

python manage.py restore_data "$folder" --yes-overwrite
[[ $(users) -eq $before ]]
grep -q drill-file "$PRIVATE_MEDIA_ROOT/chat/drill.txt"
mongo "sys.exit(0 if c.count_documents({'marker':'drill'})==1 else 1)"
echo "RESTORE DRILL PASSED: $before user(s), private file and MongoDB document recovered."
