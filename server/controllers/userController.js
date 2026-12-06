import bcrypt from 'bcryptjs';
import { User, buildDefaultAvatar } from '../models/User.js';
import { Room } from '../models/Room.js';
import { Project } from '../models/Project.js';
import { AppError } from '../utils/AppError.js';

export async function getProfile(req, res, next) {
  try {
    const userId = req.user._id;
    const [createdRooms, joinedRooms, savedProjects] = await Promise.all([
      Room.find({ host: userId, status: 'active' }).sort({ updatedAt: -1 }),
      Room.find({
        'participants.user': userId,
        host: { $ne: userId },
        status: 'active',
      }).sort({ updatedAt: -1 }),
      Project.find({ owner: userId }).sort({ updatedAt: -1 }),
    ]);

    return res.status(200).json({
      success: true,
      user: req.user.toSafeObject(),
      createdRooms,
      joinedRooms,
      savedProjects,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const { fullName, bio, preferredLanguage, avatar } = req.validatedBody;
    const user = await User.findById(req.user._id);

    if (!user) {
      return next(new AppError('User not found', 404));
    }

    if (fullName !== undefined) {
      const usingGeneratedAvatar = !user.avatar || user.avatar.startsWith('data:image/svg+xml');
      user.fullName = fullName;
      if (usingGeneratedAvatar && avatar === undefined) {
        user.avatar = buildDefaultAvatar(fullName);
      }
    }

    if (bio !== undefined) user.bio = bio;
    if (preferredLanguage !== undefined) user.preferredLanguage = preferredLanguage;
    if (avatar !== undefined) {
      if (avatar.startsWith('data:image/') || avatar.startsWith('https://') || avatar === '') {
        user.avatar = avatar || buildDefaultAvatar(user.fullName);
      } else {
        return next(new AppError('Avatar must be a valid HTTPS URL or image data URI', 400));
      }
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.validatedBody;
    const user = await User.findById(req.user._id).select('+passwordHash');

    if (!user) {
      return next(new AppError('User not found', 404));
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return next(new AppError('Current password is incorrect', 401));
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully',
    });
  } catch (error) {
    return next(error);
  }
}
