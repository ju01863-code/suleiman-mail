import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from './db.js';
import { UserRole, SystemControls } from '../src/types.js';

const JWT_SECRET = process.env.JWT_SECRET || 'suleimanmail-secret-key-2026-production';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: UserRole;
  fullName: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export function generateToken(user: AuthenticatedUser): string {
  return jwt.sign(
    {
      userId: user.userId,
      email: user.email,
      role: user.role,
      fullName: user.fullName
    },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Authentication token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, decodedUser) => {
    if (err || !decodedUser) {
      return res.status(403).json({ error: 'Invalid or expired session token' });
    }

    const user = decodedUser as AuthenticatedUser;
    const dbUser = db.getUserById(user.userId);
    if (!dbUser || !dbUser.active) {
      return res.status(403).json({ error: 'User account is inactive or deleted' });
    }

    req.user = {
      userId: dbUser.userId,
      email: dbUser.email,
      role: dbUser.role,
      fullName: dbUser.fullName
    };
    next();
  });
}

export function requireRoles(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied: Insufficient permissions for this operational role' });
    }
    next();
  };
}

export function requireSuperAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.user.role !== 'super_admin') {
    return res.status(403).json({
      error: 'هذا الإجراء مخصص حصرياً لمدير النظام العام (Super Admin)',
      errorEn: 'This action is exclusively restricted to the Super Administrator'
    });
  }
  next();
}

export function requireSystemControl(controlKey: keyof SystemControls, controlNameAr?: string, controlNameEn?: string) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    // Check if the control is active in system settings
    const isEnabled = db.isControlEnabled(controlKey);

    // If disabled and not super_admin executing an administrative override
    if (!isEnabled) {
      // If it's a deletion lock (delete_records, delete_conversations, delete_files), even Super Admin is prompted
      // or strictly block for non-superadmins
      if (req.user?.role !== 'super_admin') {
        const arName = controlNameAr || controlKey;
        const enName = controlNameEn || controlKey;
        return res.status(403).json({
          error: `خاصية (${arName}) معطلة حالياً من قبل مدير النظام العام (Super Admin)`,
          errorEn: `The feature (${enName}) is currently disabled by the Super Administrator`,
          controlKey,
          disabled: true
        });
      }
    }
    next();
  };
}
