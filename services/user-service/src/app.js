import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { baseApp, errorHandler, httpError, requireAuth } from './common.js';

export function createApp({ db, jwtSecret }) {
  const app = baseApp({ readiness: () => db.query('SELECT 1') });
  const issue = (user) => ({
    token: jwt.sign({ sub: String(user.id), email: user.email }, jwtSecret, { expiresIn: '2h' }),
    user: { id: user.id, name: user.name, email: user.email },
  });

  app.post('/api/users/register', async (req, res) => {
    const { name, email, password } = req.body || {};
    if (!name || !/^\S+@\S+\.\S+$/.test(email || '') || String(password || '').length < 8) {
      throw httpError(400, 'Name, a valid email and a password of 8+ characters are required');
    }
    const hash = await bcrypt.hash(String(password), 10);
    const result = await db.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING RETURNING id, name, email',
      [String(name), email.toLowerCase(), hash]);
    if (!result.rowCount) throw httpError(409, 'That email is already registered');
    res.status(201).json(issue(result.rows[0]));
  });

  app.post('/api/users/login', async (req, res) => {
    const { email, password } = req.body || {};
    const result = await db.query('SELECT * FROM users WHERE email = $1', [String(email || '').toLowerCase()]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(String(password || ''), user.password_hash))) {
      throw httpError(401, 'Wrong email or password');
    }
    res.json(issue(user));
  });

  app.get('/api/users/me', requireAuth(jwtSecret), async (req, res) => {
    const result = await db.query('SELECT id, name, email FROM users WHERE id = $1', [req.user.sub]);
    if (!result.rowCount) throw httpError(404, 'User not found');
    res.json(result.rows[0]);
  });

  app.use(errorHandler);
  return app;
}
