ALTER TABLE products ADD COLUMN mrp_paise integer;
ALTER TABLE products ADD COLUMN image text NOT NULL DEFAULT '';

UPDATE products SET name = v.name, description = v.description, category = v.category,
  price_paise = v.price, mrp_paise = v.mrp, image = '/images/products/' || v.image || '.svg'
FROM (VALUES
  (1, 'Mechanical Keyboard', 'Hot-swappable switches, white backlight', 'Accessories', 349900, 499900, 'keyboard'),
  (2, 'Wireless Mouse', 'Silent clicks, 12 month battery', 'Accessories', 89900, 129900, 'mouse'),
  (3, 'USB-C Hub 7-in-1', 'HDMI, USB 3.0 and card reader', 'Accessories', 199900, 299900, 'hub'),
  (4, 'Laptop Backpack', 'Water resistant, fits 15.6 inch', 'Accessories', 159900, 249900, 'backpack'),
  (5, 'Nova X5 5G Smartphone', '8 GB RAM, 128 GB, 50 MP camera', 'Mobiles', 1699900, 2199900, 'phone'),
  (6, 'Vista 55-inch 4K Smart TV', 'HDR, 30 W speakers, voice remote', 'TV & Audio', 3799900, 5499900, 'tv'),
  (7, 'AeroBook 14 Laptop', '16 GB RAM, 512 GB SSD, full HD', 'Laptops', 5499900, 6999900, 'laptop'),
  (8, 'Noise Cancelling Headphones', '30 hour playback, fast charging', 'TV & Audio', 799900, 1299900, 'headphones')
) AS v(id, name, description, category, price, mrp, image)
WHERE products.id = v.id;

INSERT INTO products (name, description, category, price_paise, mrp_paise, stock, image) VALUES
  ('Pulse Smart Watch', 'AMOLED display, heart rate, GPS', 'Mobiles', 449900, 799900, 45, '/images/products/watch.svg'),
  ('Boom Mini Bluetooth Speaker', '20 W, splash resistant, 12 hours', 'TV & Audio', 249900, 399900, 50, '/images/products/speaker.svg'),
  ('Slate 11 Tablet', '11 inch 2K display, 128 GB', 'Mobiles', 2299900, 2899900, 20, '/images/products/tablet.svg'),
  ('FreshSpin 8 kg Washing Machine', 'Front load, inverter motor', 'Appliances', 2899900, 3999900, 12, '/images/products/washer.svg'),
  ('CoolMax 260 L Refrigerator', 'Double door, frost free', 'Appliances', 2549900, 3299900, 10, '/images/products/fridge.svg'),
  ('BreezeAir 1.5 Ton Split AC', '5 star inverter, copper coil', 'Appliances', 3699900, 5299900, 15, '/images/products/ac.svg'),
  ('QuickHeat 25 L Microwave', 'Convection, 100 auto menus', 'Appliances', 1199900, 1599900, 18, '/images/products/microwave.svg'),
  ('Echo Buds Wireless Earbuds', 'Low latency, 36 hours with case', 'TV & Audio', 179900, 499900, 80, '/images/products/earbuds.svg');
