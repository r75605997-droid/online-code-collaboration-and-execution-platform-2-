import bcrypt from 'bcryptjs';
import {
  buildDefaultAvatar,
  createUser,
  findByEmailOrUsername,
  findByIdentifierWithPassword,
} from '../repositories/userRepository.js';
import { AppError } from '../utils/AppError.js';
import { clearAuthCookie, setAuthCookie, signAuthToken } from '../middleware/authMiddleware.js';

export async function register(req, res, next) {
  try {
    const { fullName, username, email, password } = req.validatedBody;

    const existingUser = await findByEmailOrUsername(email, username);
    if (existingUser) {
      if (existingUser.email === email.toLowerCase()) {
        return next(new AppError('An account with this email already exists', 409));
      }
      return next(new AppError('This username is already taken', 409));
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await createUser({
      fullName,
      username,
      email,
      passwordHash,
      avatar: buildDefaultAvatar(fullName),
    });

    const token = signAuthToken(user.id);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user,
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { identifier, password } = req.validatedBody;
    const userWithHash = await findByIdentifierWithPassword(identifier);

    if (!userWithHash) {
      return next(new AppError('Invalid email/username or password', 401));
    }

    const isMatch = await bcrypt.compare(password, userWithHash.passwordHash);
    if (!isMatch) {
      return next(new AppError('Invalid email/username or password', 401));
    }

    const { passwordHash: _omit, ...safeUser } = userWithHash;
    const token = signAuthToken(safeUser.id);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: safeUser,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
}

export async function logout(_req, res) {
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
}
