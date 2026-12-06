import bcrypt from 'bcryptjs';
import { User, buildDefaultAvatar } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { clearAuthCookie, setAuthCookie, signAuthToken } from '../middleware/authMiddleware.js';

export async function register(req, res, next) {
  try {
    const { fullName, username, email, password } = req.validatedBody;

    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    });

    if (existingUser) {
      if (existingUser.email === email) {
        return next(new AppError('An account with this email already exists', 409));
      }
      return next(new AppError('This username is already taken', 409));
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      fullName,
      username,
      email,
      passwordHash,
      avatar: buildDefaultAvatar(fullName),
    });

    const token = signAuthToken(user._id);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { identifier, password } = req.validatedBody;
    const normalized = identifier.trim().toLowerCase();

    const user = await User.findOne({
      $or: [{ email: normalized }, { username: normalized }],
    }).select('+passwordHash');

    if (!user) {
      return next(new AppError('Invalid email/username or password', 401));
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return next(new AppError('Invalid email/username or password', 401));
    }

    const token = signAuthToken(user._id);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
  });
}

export async function logout(_req, res) {
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
}
