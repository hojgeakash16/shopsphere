import pg from 'pg';
import { required, serve, logger } from './common.js';
import { createApp } from './app.js';

const db = new pg.Pool({ connectionString: required('DATABASE_URL'), connectionTimeoutMillis: 3000 });
db.on('error', (err) => logger.error({ err: err.message }, 'database connection lost'));

serve(createApp({ db, internalKey: required('INTERNAL_API_KEY') }), Number(process.env.PORT || 3005), () => db.end());
