import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { MulterError } from 'multer';
import { connectDatabase } from './config/database';
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import adminRoutes from './routes/adminRoutes';
import topicRoutes from './routes/topicRoutes';
import lessonRoutes from './routes/lessonRoutes';
import quizRoutes from './routes/quizRoutes';
import leaderboardRoutes from './routes/leaderboardRoutes';
import achievementRoutes from './routes/achievementRoutes';
import analyticsRoutes from './routes/analyticsRoutes';

const app = express();

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((origin) => origin.trim())
  : true;

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'NetLearn API is running.' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/achievements', achievementRoutes);
app.use('/api/analytics', analyticsRoutes);

// Locally stored avatars (used when no external AVATAR_STORAGE_URL is set).
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found.' });
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (res.headersSent) {
    return;
  }
  if (error instanceof MulterError) {
    res.status(400).json({ message: `Upload failed: ${error.message}` });
    return;
  }
  if (error instanceof SyntaxError) {
    res.status(400).json({ message: 'Invalid JSON payload.' });
    return;
  }
  console.error('Unhandled error:', error);
  res.status(500).json({ message: 'Internal server error.' });
});

const PORT = Number(process.env.PORT) || 5000;

async function main(): Promise<void> {
  try {
    // The server only starts accepting requests once MongoDB is connected.
    await connectDatabase();
    app.listen(PORT, () => {
      console.log(`NetLearn server listening on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start NetLearn server:', error);
    process.exit(1);
  }
}

void main();
