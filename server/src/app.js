import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { env } from './config/environment.js';
import { healthCheck } from './config/database.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import routes from './routes/index.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));
const allowedOrigins = env.clientUrl
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/+$/, '');
    if (allowedOrigins.includes(normalized)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
}));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 80,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again in 15 minutes.' },
});
app.use('/api/auth', authLimiter);

app.use('/uploads', express.static(path.join(env.serverRoot, 'uploads'), {
  fallthrough: true,
  setHeaders: (res) => res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'),
}));

app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', name: 'UNI360 API', time: new Date().toISOString() } });
});

app.get('/api/health/db', async (req, res) => {
  try {
    const data = await healthCheck();
    if (data.status !== 'ok') {
      return res.status(503).json({ success: false, message: 'Database unavailable' });
    }
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(503).json({ success: false, message: 'Database unavailable' });
  }
});

app.use('/api', routes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
