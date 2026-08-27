import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from './db.js';
import { UserRole } from '../src/types.js';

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
