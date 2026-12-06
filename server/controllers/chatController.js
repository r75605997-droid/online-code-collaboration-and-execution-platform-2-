import { Message } from '../models/Message.js';
import { Room } from '../models/Room.js';
import { AppError } from '../utils/AppError.js';
import { isRoomMember } from './roomController.js';

export async function getMessages(req, res, next) {
  try {
    const code = String(req.params.roomId || '').trim().toUpperCase();
    const room = await Room.findOne({ roomId: code });

    if (!room) {
      return next(new AppError('Room not found', 404));
    }

    if (!isRoomMember(room, req.user._id)) {
      return next(new AppError('Access denied to room messages', 403));
    }

    const messages = await Message.find({ room: room._id })
      .sort({ timestamp: 1 })
      .limit(150)
      .populate('sender', 'fullName username avatar');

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
    const room = await Room.findOne({ roomId: code });

    if (!room) {
      return next(new AppError('Room not found', 404));
    }

    if (!isRoomMember(room, req.user._id)) {
      return next(new AppError('Access denied to post in this room', 403));
    }

    const created = await Message.create({
      room: room._id,
      sender: req.user._id,
      message: req.validatedBody.message,
      timestamp: new Date(),
    });

    room.lastActivityAt = new Date();
    await room.save();

    const populated = await Message.findById(created._id).populate(
      'sender',
      'fullName username avatar'
    );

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
