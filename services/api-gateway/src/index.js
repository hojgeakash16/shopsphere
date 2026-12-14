import { required, serve } from './common.js';
import { createApp } from './app.js';

const app = createApp({
  routes: {
    '/api/users': required('USER_SERVICE_URL'),
    '/api/products': required('PRODUCT_SERVICE_URL'),
    '/api/cart': required('CART_SERVICE_URL'),
    '/api/orders': required('ORDER_SERVICE_URL'),
  },
  limitPerMinute: Number(process.env.RATE_LIMIT_PER_MINUTE || 300),
  trustProxy: Number(process.env.TRUST_PROXY || 0),
});
serve(app, Number(process.env.PORT || 8080));
