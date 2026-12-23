#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    CREATE USER shop WITH PASSWORD '$SHOP_DB_PASSWORD';
    CREATE DATABASE users_db OWNER shop;
    CREATE DATABASE products_db OWNER shop;
    CREATE DATABASE orders_db OWNER shop;
    CREATE DATABASE payments_db OWNER shop;
EOSQL
