mkdir -p database/initdb
cat <<'EOF' > database/initdb/01-init-shop.sh
#!/usr/bin/env bash
set -euo pipefail

: "${POSTGRES_USER:?POSTGRES_USER is required}"
: "${SHOP_DB_PASSWORD:?SHOP_DB_PASSWORD is required}"

ESCAPED_PW="${SHOP_DB_PASSWORD//\'/\'\'}"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres <<EOSQL
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'shop') THEN
    CREATE ROLE shop LOGIN PASSWORD '${ESCAPED_PW}';
  ELSE
    ALTER ROLE shop WITH LOGIN PASSWORD '${ESCAPED_PW}';
  END IF;
END
\$\$;
EOSQL

for db in users_db products_db orders_db payments_db; do
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres -tc "SELECT 1 FROM pg_database WHERE datname = '${db}'" | grep -q 1 \
    || psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres -c "CREATE DATABASE ${db} OWNER shop;"
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "${db}" -c "GRANT ALL PRIVILEGES ON SCHEMA public TO shop;"
done
EOF
chmod +x database/initdb/01-init-shop.sh