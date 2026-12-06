import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { findById as findUserById } from '../repositories/userRepository.js';
import { AppError } from '../utils/AppError.js';

export const TOKEN_COOKIE_NAME = 'codesync_token';

const JWT_OPTIONS = {
  algorithm: 'HS256',
  issuer: 'codesync-api',
  audience: 'codesync-client',
};

export function signAuthToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.jwtSecret, {
    ...JWT_OPTIONS,
    expiresIn: env.jwtExpiresIn,
  });
}

export function verifyAuthToken(token) {
  const claims = jwt.verify(token, env.jwtSecret, {
    algorithms: ['HS256'],
    issuer: JWT_OPTIONS.issuer,
    audience: JWT_OPTIONS.audience,
  });

  if (!claims || typeof claims !== 'object' || typeof claims.sub !== 'string' || !claims.sub) {
    throw new AppError('Invalid authentication token', 401);
  }
  return claims.sub;
}

export function extractTokenFromRequest(req) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  if (req.cookies && typeof req.cookies[TOKEN_COOKIE_NAME] === 'string') {
    const cookieToken = req.cookies[TOKEN_COOKIE_NAME].trim();
    if (cookieToken) return cookieToken;
  }

  return null;
}

export async function protect(req, res, next) {
  try {
    const token = extractTokenFromRequest(req);
    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    const userId = verifyAuthToken(token);
    const user = await findUserById(userId);
    if (!user) {
      return next(new AppError('User account no longer exists.', 401));
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Session expired. Please log in again.', 401));
    }
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid session token. Please log in again.', 401));
    }
    return next(error);
  }
}

export function setAuthCookie(res, token) {
  res.cookie(TOKEN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(TOKEN_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
  });
}
