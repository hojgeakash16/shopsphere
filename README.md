# ShopSphere

E-commerce microservices app for a DevOps capstone: React frontend, seven Node.js services, PostgreSQL and Redis.

## Run locally (Linux, macOS or WSL2)

Needs Node.js 22+, PostgreSQL 16+, Redis 7+ and openssl.

    sudo -u postgres psql < database/create-databases.sql
    ./scripts/setup.sh
    ./scripts/start.sh          # http://localhost:5173
    ./scripts/smoke-test.sh     # in a second terminal

## Test

    cd services/order-service && npm test

The DevOps files (containers, pipelines, infrastructure) are deliberately not included; you build them.

## Product pictures

The pictures are original illustrations in `frontend/public/images/products/`. To use your own photos,
copy them into that folder and point the product at the file (use a new migration, or for a quick local change):

    psql postgres://shop:shop@localhost:5432/products_db \
      -c "UPDATE products SET image = '/images/products/my-phone.jpg' WHERE id = 5"

Only use photos you took yourself or that are licensed for reuse.

## Release v1.0.0

Initial tagged release.
