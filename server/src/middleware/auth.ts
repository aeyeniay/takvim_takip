import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../services/authService';
import { JwtPayload } from '../types';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

// Token doğrulama — giriş yapılmış mı
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Giriş yapmanız gerekiyor.' });
  }

  const token = header.slice(7);
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Oturum süresi dolmuş. Tekrar giriş yapın.' });
  }

  req.user = payload;
  next();
}

// Onaylanmış kullanıcı mı
export function requireApproved(req: Request, res: Response, next: NextFunction) {
  if (!req.user?.is_approved) {
    return res.status(403).json({ error: 'Hesabınız henüz onaylanmamış. Admin onayı bekleniyor.' });
  }
  next();
}

// Admin mi
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user?.is_admin) {
    return res.status(403).json({ error: 'Bu işlem için admin yetkisi gerekiyor.' });
  }
  next();
}
