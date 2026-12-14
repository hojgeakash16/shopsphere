import crypto from 'node:crypto';
import { httpError, logger } from './common.js';

// Saga: reserve stock, save the order, take payment. Undo the reservation if a later step fails.
export async function checkout({ user, method, requestId }, { carts, products, payments, orders, events }) {
  const { items } = await carts.get(user.sub, requestId);
  if (!items.length) throw httpError(400, 'Your cart is empty');

  const orderId = crypto.randomUUID();
  let order;
  try {
    const reserved = await products.reserve(orderId, items, requestId);
    const totalPaise = reserved.items.reduce((sum, i) => sum + i.pricePaise * i.quantity, 0);
    order = { id: orderId, userId: Number(user.sub), email: user.email, status: 'PENDING', totalPaise, items: reserved.items };
    await orders.create(order);
    await payments.charge({ orderId, amountPaise: totalPaise, method }, requestId);
    await orders.setStatus(orderId, 'PAID');
    order.status = 'PAID';
  } catch (err) {
    await products.release(orderId, requestId).catch((e) =>
      logger.error({ orderId, err: e.message }, 'stock release failed, needs manual fix'));
    if (order) await orders.setStatus(orderId, 'FAILED').catch(() => {});
    throw err;
  }

  // The customer has paid. Problems from here on are logged, not returned.
  await carts.clear(user.sub, requestId).catch((e) => logger.warn({ orderId, err: e.message }, 'cart not cleared'));
  await events.publish({ type: 'order.paid', orderId, email: order.email, totalPaise: order.totalPaise })
    .catch((e) => logger.error({ orderId, err: e.message }, 'event not published'));
  return order;
}
