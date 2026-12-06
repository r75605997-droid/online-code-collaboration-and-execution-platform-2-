import * as Y from 'yjs';
import { Room } from '../models/Room.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { TOKEN_COOKIE_NAME, verifyAuthToken } from '../middleware/authMiddleware.js';
import { isRoomMember } from '../controllers/roomController.js';
import { getStarterCode, SUPPORTED_LANGUAGES } from '../utils/starterCode.js';

const CURSOR_COLORS = [
  '#7C3AED',
  '#06B6D4',
  '#EC4899',
  '#10B981',
  '#F59E0B',
  '#6366F1',
  '#EF4444',
  '#14B8A6',
];

const roomStates = new Map();

function pickUserColor(userId) {
  let hash = 0;
  const str = String(userId);
  for (let i = 0; i < str.length; i += 1) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return CURSOR_COLORS[Math.abs(hash) % CURSOR_COLORS.length];
}

function parseCookies(cookieHeader = '') {
  const result = {};
  if (!cookieHeader) return result;
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > -1) {
      const key = pair.slice(0, idx).trim();
      const val = pair.slice(idx + 1).trim();
      result[key] = decodeURIComponent(val);
    }
  });
  return result;
}

function toUint8Array(data) {
  if (!data) return null;
  if (data instanceof Uint8Array) return data;
  if (Buffer.isBuffer(data)) return new Uint8Array(data);
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (Array.isArray(data)) return new Uint8Array(data);
  return null;
}

function getUniqueOnlineUsers(roomState) {
  const byUser = new Map();
  for (const entry of roomState.onlineUsers.values()) {
    if (!byUser.has(entry.userId)) {
      byUser.set(entry.userId, entry);
    }
  }
  return Array.from(byUser.values());
}

async function flushRoomCodeToDb(roomCode, roomState) {
  try {
    const codeText = roomState.doc.getText('monaco').toString();
    await Room.updateOne(
      { roomId: roomCode },
      {
        $set: {
          currentCode: codeText,
          language: roomState.language,
          lastActivityAt: new Date(),
        },
      }
    );
  } catch (err) {
    console.error(`[Socket] Failed to persist room ${roomCode} code:`, err.message);
  }
}

function scheduleCodePersist(roomCode, roomState) {
  if (roomState.saveTimer) {
    clearTimeout(roomState.saveTimer);
  }
  roomState.saveTimer = setTimeout(() => {
    roomState.saveTimer = null;
    flushRoomCodeToDb(roomCode, roomState);
  }, 1200);
}

export function initializeSocket(io) {
  io.use(async (socket, next) => {
    try {
      let token = socket.handshake.auth?.token;
      if (!token && typeof socket.handshake.headers.authorization === 'string') {
        const auth = socket.handshake.headers.authorization;
        if (auth.startsWith('Bearer ')) token = auth.slice(7).trim();
      }
      if (!token && socket.handshake.headers.cookie) {
        const cookies = parseCookies(socket.handshake.headers.cookie);
        token = cookies[TOKEN_COOKIE_NAME];
      }

      if (!token) {
        return next(new Error('Authentication required for real-time connection'));
      }

      const userId = verifyAuthToken(token);
      const user = await User.findById(userId);
      if (!user) {
        return next(new Error('Authenticated user not found'));
      }

      socket.user = user.toSafeObject();
      socket.data.joinedRooms = new Set();
      return next();
    } catch {
      return next(new Error('Invalid or expired session token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = String(socket.user._id);
    const userColor = pickUserColor(userId);

    const handleLeaveRoom = async (rawRoomId) => {
      const code = String(rawRoomId || '').trim().toUpperCase();
      if (!code || !socket.data.joinedRooms.has(code)) return;

      socket.leave(code);
      socket.data.joinedRooms.delete(code);

      const roomState = roomStates.get(code);
      if (!roomState) return;

      roomState.onlineUsers.delete(socket.id);
      const onlineUsers = getUniqueOnlineUsers(roomState);

      io.to(code).emit('user-left', {
        roomId: code,
        user: {
          userId,
          fullName: socket.user.fullName,
          username: socket.user.username,
          avatar: socket.user.avatar,
        },
        onlineUsers,
      });
      io.to(code).emit('participant-offline', { roomId: code, userId, onlineUsers });
      io.to(code).emit('participant-update', { roomId: code, onlineUsers });

      if (roomState.onlineUsers.size === 0) {
        if (roomState.saveTimer) {
          clearTimeout(roomState.saveTimer);
          roomState.saveTimer = null;
        }
        await flushRoomCodeToDb(code, roomState);
        roomState.cleanupTimer = setTimeout(() => {
          const current = roomStates.get(code);
          if (current && current.onlineUsers.size === 0) {
            current.doc.destroy();
            roomStates.delete(code);
          }
        }, 30000);
      }
    };

    socket.on('join-room', async ({ roomId }, callback) => {
      try {
        const code = String(roomId || '').trim().toUpperCase();
        if (!code) {
          return callback?.({ ok: false, message: 'Room ID is required' });
        }

        const room = await Room.findOne({ roomId: code, status: 'active' });
        if (!room) {
          return callback?.({ ok: false, message: 'Room not found' });
        }

        if (!isRoomMember(room, userId)) {
          return callback?.({ ok: false, message: 'Access denied. Join the room first.' });
        }

        let roomState = roomStates.get(code);
        if (!roomState) {
          const doc = new Y.Doc();
          const yText = doc.getText('monaco');
          const initialContent =
            typeof room.currentCode === 'string' && room.currentCode.length > 0
              ? room.currentCode
              : getStarterCode(room.language);
          doc.transact(() => {
            yText.insert(0, initialContent);
          }, 'server-init');

          roomState = {
            doc,
            language: room.language || 'javascript',
            onlineUsers: new Map(),
            saveTimer: null,
            cleanupTimer: null,
          };
          roomStates.set(code, roomState);
        }

        if (roomState.cleanupTimer) {
          clearTimeout(roomState.cleanupTimer);
          roomState.cleanupTimer = null;
        }

        socket.join(code);
        socket.data.joinedRooms.add(code);

        roomState.onlineUsers.set(socket.id, {
          socketId: socket.id,
          userId,
          fullName: socket.user.fullName,
          username: socket.user.username,
          avatar: socket.user.avatar,
          color: userColor,
        });

        const stateUpdate = Y.encodeStateAsUpdate(roomState.doc);
        const onlineUsers = getUniqueOnlineUsers(roomState);

        socket.emit('code-sync', {
          roomId: code,
          update: Array.from(stateUpdate),
          language: roomState.language,
          code: roomState.doc.getText('monaco').toString(),
        });

        io.to(code).emit('user-joined', {
          roomId: code,
          user: {
            userId,
            fullName: socket.user.fullName,
            username: socket.user.username,
            avatar: socket.user.avatar,
            color: userColor,
          },
          onlineUsers,
        });
        io.to(code).emit('participant-online', { roomId: code, userId, onlineUsers });
        io.to(code).emit('participant-update', { roomId: code, onlineUsers });

        return callback?.({
          ok: true,
          roomId: code,
          language: roomState.language,
          onlineUsers,
          color: userColor,
        });
      } catch (err) {
        console.error('[Socket] join-room error:', err.message);
        return callback?.({ ok: false, message: 'Failed to join real-time session' });
      }
    });

    socket.on('leave-room', async ({ roomId }) => {
      await handleLeaveRoom(roomId);
    });

    socket.on('code-update', ({ roomId, update }) => {
      const code = String(roomId || '').trim().toUpperCase();
      if (!socket.data.joinedRooms.has(code)) return;

      const roomState = roomStates.get(code);
      const uint8Update = toUint8Array(update);
      if (!roomState || !uint8Update || uint8Update.length === 0) return;

      try {
        Y.applyUpdate(roomState.doc, uint8Update, socket.id);
        socket.to(code).emit('code-update', {
          roomId: code,
          update: Array.from(uint8Update),
          senderId: userId,
        });
        scheduleCodePersist(code, roomState);
      } catch (err) {
        console.error(`[Socket] Invalid Yjs update in room ${code}:`, err.message);
      }
    });

    socket.on('code-sync-request', ({ roomId }) => {
      const code = String(roomId || '').trim().toUpperCase();
      if (!socket.data.joinedRooms.has(code)) return;
      const roomState = roomStates.get(code);
      if (!roomState) return;

      const stateUpdate = Y.encodeStateAsUpdate(roomState.doc);
      socket.emit('code-sync', {
        roomId: code,
        update: Array.from(stateUpdate),
        language: roomState.language,
        code: roomState.doc.getText('monaco').toString(),
      });
    });

    socket.on('language-change', async ({ roomId, language, resetToStarter = true }) => {
      const code = String(roomId || '').trim().toUpperCase();
      if (!socket.data.joinedRooms.has(code) || !SUPPORTED_LANGUAGES.includes(language)) return;

      const roomState = roomStates.get(code);
      if (!roomState) return;

      roomState.language = language;

      if (resetToStarter) {
        const yText = roomState.doc.getText('monaco');
        const starter = getStarterCode(language);
        roomState.doc.transact(() => {
          yText.delete(0, yText.length);
          yText.insert(0, starter);
        }, 'language-switch');

        const stateUpdate = Y.encodeStateAsUpdate(roomState.doc);
        io.to(code).emit('code-sync', {
          roomId: code,
          update: Array.from(stateUpdate),
          language,
          code: starter,
          reset: true,
          changedBy: socket.user.fullName,
        });
      } else {
        io.to(code).emit('language-changed', {
          roomId: code,
          language,
          changedBy: socket.user.fullName,
        });
      }

      await flushRoomCodeToDb(code, roomState);
    });

    socket.on('reset-code', async ({ roomId }) => {
      const code = String(roomId || '').trim().toUpperCase();
      if (!socket.data.joinedRooms.has(code)) return;

      const roomState = roomStates.get(code);
      if (!roomState) return;

      const yText = roomState.doc.getText('monaco');
      const starter = getStarterCode(roomState.language);
      roomState.doc.transact(() => {
        yText.delete(0, yText.length);
        yText.insert(0, starter);
      }, 'code-reset');

      const stateUpdate = Y.encodeStateAsUpdate(roomState.doc);
      io.to(code).emit('code-sync', {
        roomId: code,
        update: Array.from(stateUpdate),
        language: roomState.language,
        code: starter,
        reset: true,
        changedBy: socket.user.fullName,
      });

      await flushRoomCodeToDb(code, roomState);
    });

    socket.on('awareness-update', ({ roomId, update }) => {
      const code = String(roomId || '').trim().toUpperCase();
      if (!socket.data.joinedRooms.has(code)) return;
      const uint8Update = toUint8Array(update);
      if (!uint8Update || uint8Update.length === 0) return;

      socket.to(code).emit('awareness-update', {
        roomId: code,
        update: Array.from(uint8Update),
        senderId: userId,
      });
    });

    socket.on('cursor-update', ({ roomId, cursor }) => {
      const code = String(roomId || '').trim().toUpperCase();
      if (!socket.data.joinedRooms.has(code)) return;

      socket.to(code).emit('cursor-update', {
        roomId: code,
        userId,
        fullName: socket.user.fullName,
        username: socket.user.username,
        color: userColor,
        cursor,
      });
    });

    socket.on('chat-message', async ({ roomId, message }, callback) => {
      try {
        const code = String(roomId || '').trim().toUpperCase();
        if (!socket.data.joinedRooms.has(code)) {
          return callback?.({ ok: false, message: 'Join the room before sending messages' });
        }

        const trimmed = typeof message === 'string' ? message.trim() : '';
        if (!trimmed || trimmed.length > 2000) {
          return callback?.({ ok: false, message: 'Message must be 1 to 2000 characters' });
        }

        const room = await Room.findOne({ roomId: code, status: 'active' });
        if (!room || !isRoomMember(room, userId)) {
          return callback?.({ ok: false, message: 'Unauthorized room chat access' });
        }

        const created = await Message.create({
          room: room._id,
          sender: userId,
          message: trimmed,
          timestamp: new Date(),
        });

        room.lastActivityAt = new Date();
        await room.save();

        const populated = await Message.findById(created._id).populate(
          'sender',
          'fullName username avatar'
        );

        io.to(code).emit('new-message', populated);
        return callback?.({ ok: true, message: populated });
      } catch (err) {
        console.error('[Socket] chat-message error:', err.message);
        return callback?.({ ok: false, message: 'Failed to send message' });
      }
    });

    socket.on('disconnect', async () => {
      const joined = Array.from(socket.data.joinedRooms);
      for (const code of joined) {
        await handleLeaveRoom(code);
      }
    });
  });
}
