import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

import express from 'express';
import cors from 'cors';
import './db'; // ensure DB is initialized
import eventsRouter from './routes/events';
import meetingsRouter from './routes/meetings';
import exportRouter from './routes/export';
import authRouter from './routes/auth';
import { requireAuth, requireApproved } from './middleware/auth';

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Auth route'ları (korumasız)
app.use('/api/auth', authRouter);

// Korumalı route'lar
app.use('/api/events', requireAuth, requireApproved, eventsRouter);
app.use('/api/meetings', requireAuth, requireApproved, meetingsRouter);
app.use('/api/export', requireAuth, requireApproved, exportRouter);
app.use('/api', requireAuth, requireApproved, exportRouter); // /api/meta/... routes

// Serve built client in production
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Takvim Takip sunucusu http://localhost:${PORT} adresinde çalışıyor`);
});
