-- Run once as the postgres superuser. One database per service.
CREATE ROLE shop WITH LOGIN PASSWORD 'shop';
CREATE DATABASE users_db    OWNER shop;
CREATE DATABASE products_db OWNER shop;
CREATE DATABASE orders_db   OWNER shop;
CREATE DATABASE payments_db OWNER shop;
