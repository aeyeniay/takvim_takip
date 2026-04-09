import express from 'express';
import cors from 'cors';
import path from 'path';
import './db'; // ensure DB is initialized
import eventsRouter from './routes/events';
import exportRouter from './routes/export';

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.use('/api/events', eventsRouter);
app.use('/api/export', exportRouter);
app.use('/api', exportRouter); // /api/meta/... routes

// Serve built client in production
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Takvim Takip sunucusu http://localhost:${PORT} adresinde çalışıyor`);
});
