import bcrypt from 'bcryptjs';
import {
  buildDefaultAvatar,
  findById as findUserById,
  findByIdWithPassword,
  updateUserById,
} from '../repositories/userRepository.js';
import { findActiveRoomsForUser } from '../repositories/roomRepository.js';
import { findProjectsByOwner } from '../repositories/projectRepository.js';
import { AppError } from '../utils/AppError.js';

export async function getProfile(req, res, next) {
  try {
    const userId = req.user._id;
    const [allRooms, savedProjects] = await Promise.all([
      findActiveRoomsForUser(userId),
      findProjectsByOwner(userId),
    ]);

    const createdRooms = allRooms.filter(
      (r) => String(r.host?._id || r.host) === String(userId)
    );
    const joinedRooms = allRooms.filter(
      (r) => String(r.host?._id || r.host) !== String(userId)
    );

    return res.status(200).json({
      success: true,
      user: req.user,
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
    const user = await findUserById(req.user._id);

    if (!user) {
      return next(new AppError('User not found', 404));
    }

    const updates = {};
    if (fullName !== undefined) {
      const usingGeneratedAvatar = !user.avatar || user.avatar.startsWith('data:image/svg+xml');
      updates.fullName = fullName;
      if (usingGeneratedAvatar && avatar === undefined) {
        updates.avatar = buildDefaultAvatar(fullName);
      }
    }

    if (bio !== undefined) updates.bio = bio;
    if (preferredLanguage !== undefined) updates.preferredLanguage = preferredLanguage;
    if (avatar !== undefined) {
      if (avatar.startsWith('data:image/') || avatar.startsWith('https://') || avatar === '') {
        updates.avatar = avatar || buildDefaultAvatar(fullName || user.fullName);
      } else {
        return next(new AppError('Avatar must be a valid HTTPS URL or image data URI', 400));
      }
    }

    const updatedUser = await updateUserById(user.id, updates);

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedUser,
    });
  } catch (error) {
    return next(error);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.validatedBody;
    const user = await findByIdWithPassword(req.user._id);

    if (!user) {
      return next(new AppError('User not found', 404));
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return next(new AppError('Current password is incorrect', 401));
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await updateUserById(user.id, { passwordHash });

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully',
    });
  } catch (error) {
    return next(error);
  }
}
