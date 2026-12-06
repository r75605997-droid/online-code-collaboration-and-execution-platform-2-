import { createMessage, findMessagesByRoom } from '../repositories/messageRepository.js';
import { findRoomByCode, touchRoomActivity } from '../repositories/roomRepository.js';
import { AppError } from '../utils/AppError.js';
import { isRoomMember } from './roomController.js';

export async function getMessages(req, res, next) {
  try {
    const code = String(req.params.roomId || '').trim().toUpperCase();
    const room = await findRoomByCode(code);

    if (!room) {
      return next(new AppError('Room not found', 404));
    }

    if (!isRoomMember(room, req.user._id)) {
      return next(new AppError('Access denied to room messages', 403));
    }

    const messages = await findMessagesByRoom(room.id, 150);

    return res.status(200).json({
      success: true,
      messages,
    });
  } catch (error) {
    return next(error);
  }
}

export async function postMessage(req, res, next) {
  try {
    const code = String(req.params.roomId || '').trim().toUpperCase();
    const room = await findRoomByCode(code);

    if (!room) {
      return next(new AppError('Room not found', 404));
    }

    if (!isRoomMember(room, req.user._id)) {
      return next(new AppError('Access denied to post in this room', 403));
    }

    const populated = await createMessage({
      roomDbId: room.id,
      senderId: req.user._id,
      message: req.validatedBody.message,
    });

    await touchRoomActivity(room.id);

    const io = req.app.get('io');
    if (io) {
      io.to(room.roomId).emit('new-message', populated);
    }

    return res.status(201).json({
      success: true,
      message: populated,
    });
  } catch (error) {
    return next(error);
  }
}
