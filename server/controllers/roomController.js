import crypto from 'crypto';
import {
  addParticipantIfMissing,
  createRoomWithHost,
  findActiveRoomsForUser,
  findRoomByCode,
  removeParticipantByHost,
  removeUserFromRoom,
  roomExistsByCode,
  updateRoomByCode,
} from '../repositories/roomRepository.js';
import {
  countProjectsByOwner,
  findProjectsByOwner,
} from '../repositories/projectRepository.js';
import { findRecentMessagesBySender } from '../repositories/messageRepository.js';
import { AppError } from '../utils/AppError.js';
import { getStarterCode } from '../utils/starterCode.js';

const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

async function generateUniqueRoomId() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    let code = 'CS-';
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i += 1) {
      code += ROOM_CHARS[bytes[i] % ROOM_CHARS.length];
    }
    const exists = await roomExistsByCode(code);
    if (!exists) return code;
  }
  throw new AppError('Could not generate a unique room ID. Please try again.', 500);
}

export function isRoomMember(room, userId) {
  const uid = String(userId);
  if (String(room.host?._id || room.host?.id || room.host) === uid) return true;
  return (room.participants || []).some(
    (p) => String(p.user?._id || p.user?.id || p.user) === uid
  );
}

export async function createRoom(req, res, next) {
  try {
    const { roomName, language } = req.validatedBody;
    const roomId = await generateUniqueRoomId();

    const room = await createRoomWithHost({
      roomId,
      roomName,
      hostId: req.user._id,
      language,
      currentCode: getStarterCode(language),
    });

    return res.status(201).json({
      success: true,
      message: 'Room created successfully',
      room,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getRooms(req, res, next) {
  try {
    const userId = req.user._id;

    const [rooms, savedProjectsCount, recentProjects, recentMessages] = await Promise.all([
      findActiveRoomsForUser(userId),
      countProjectsByOwner(userId),
      findProjectsByOwner(userId, { limit: 5 }),
      findRecentMessagesBySender(userId, 5),
    ]);

    const totalCreated = rooms.filter(
      (r) => String(r.host?._id || r.host) === String(userId)
    ).length;
    const totalJoined = rooms.filter(
      (r) => String(r.host?._id || r.host) !== String(userId)
    ).length;

    const recentActivities = [
      ...rooms.slice(0, 5).map((r) => ({
        id: `room-${r._id}`,
        type: String(r.host?._id || r.host) === String(userId) ? 'room_created' : 'room_joined',
        title:
          String(r.host?._id || r.host) === String(userId)
            ? `Created room "${r.roomName}"`
            : `Joined room "${r.roomName}"`,
        meta: `${r.roomId} • ${r.language.toUpperCase()}`,
        timestamp: r.lastActivityAt || r.updatedAt,
        link: `/room/${r.roomId}`,
      })),
      ...recentProjects.map((p) => ({
        id: `proj-${p._id}`,
        type: 'project_saved',
        title: `Saved project "${p.projectName}"`,
        meta: `${p.language.toUpperCase()}${p.roomIdCode ? ` • ${p.roomIdCode}` : ''}`,
        timestamp: p.updatedAt,
        link: p.roomIdCode ? `/room/${p.roomIdCode}/editor` : '/profile',
      })),
      ...recentMessages
        .filter((m) => m.room)
        .map((m) => ({
          id: `msg-${m._id}`,
          type: 'chat_message',
          title: `Messaged in "${m.room.roomName}"`,
          meta: m.message.slice(0, 50),
          timestamp: m.timestamp,
          link: `/room/${m.room.roomId}/editor`,
        })),
    ]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 8);

    return res.status(200).json({
      success: true,
      rooms,
      stats: {
        totalCreated,
        totalJoined,
        totalRooms: rooms.length,
        savedProjects: savedProjectsCount,
        recentActivitiesCount: recentActivities.length,
      },
      recentActivities,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getRoomById(req, res, next) {
  try {
    const code = String(req.params.roomId || '').trim().toUpperCase();
    const room = await findRoomByCode(code);

    if (!room) {
      return next(new AppError('Room not found. Check the Room ID and try again.', 404));
    }

    if (!isRoomMember(room, req.user._id)) {
      return next(
        new AppError('Access denied. Please join this room with its Room ID first.', 403)
      );
    }

    return res.status(200).json({
      success: true,
      room,
    });
  } catch (error) {
    return next(error);
  }
}

export async function joinRoom(req, res, next) {
  try {
    const { roomId } = req.validatedBody;
    const room = await findRoomByCode(roomId, { activeOnly: true });

    if (!room) {
      return next(new AppError('Invalid Room ID or room is no longer active.', 404));
    }

    const alreadyMember = isRoomMember(room, req.user._id);
    await addParticipantIfMissing(room.id, req.user._id);
    const updatedRoom = await findRoomByCode(room.roomId);

    return res.status(200).json({
      success: true,
      message: alreadyMember ? 'Returned to room' : 'Joined room successfully',
      room: updatedRoom,
    });
  } catch (error) {
    return next(error);
  }
}

export async function leaveRoom(req, res, next) {
  try {
    const code = String(req.params.roomId || '').trim().toUpperCase();
    const room = await findRoomByCode(code);

    if (!room) {
      return next(new AppError('Room not found', 404));
    }

    if (!isRoomMember(room, req.user._id)) {
      return next(new AppError('You are not a member of this room', 403));
    }

    await removeUserFromRoom(room, req.user._id);

    return res.status(200).json({
      success: true,
      message: 'Left room successfully',
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateRoom(req, res, next) {
  try {
    const code = String(req.params.roomId || '').trim().toUpperCase();
    const room = await findRoomByCode(code);

    if (!room) {
      return next(new AppError('Room not found', 404));
    }

    if (String(room.host?._id || room.host) !== String(req.user._id)) {
      return next(new AppError('Only the room host can update room settings', 403));
    }

    const updated = await updateRoomByCode(code, req.validatedBody);

    return res.status(200).json({
      success: true,
      message: 'Room settings updated',
      room: updated,
    });
  } catch (error) {
    return next(error);
  }
}

export async function removeParticipant(req, res, next) {
  try {
    const code = String(req.params.roomId || '').trim().toUpperCase();
    const targetUserId = String(req.params.userId || '').trim();
    const room = await findRoomByCode(code);

    if (!room) {
      return next(new AppError('Room not found', 404));
    }

    const hostId = String(room.host?._id || room.host);
    if (hostId !== String(req.user._id)) {
      return next(new AppError('Only the room host can remove participants', 403));
    }

    if (targetUserId === hostId) {
      return next(new AppError('The host cannot be removed from the room', 400));
    }

    await removeParticipantByHost(room.id, targetUserId);
    const updated = await findRoomByCode(code);

    return res.status(200).json({
      success: true,
      message: 'Participant removed from room',
      room: updated,
    });
  } catch (error) {
    return next(error);
  }
}
