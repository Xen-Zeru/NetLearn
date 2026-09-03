import { Request, Response } from 'express';
import { getOverviewStats } from '../services/analyticsService';

export async function getStats(_req: Request, res: Response): Promise<Response> {
  try {
    const stats = await getOverviewStats();
    return res.json({ stats });
  } catch (error) {
    console.error('Admin stats error:', error);
    return res.status(500).json({ message: 'Unable to load statistics. Please try again.' });
  }
}
