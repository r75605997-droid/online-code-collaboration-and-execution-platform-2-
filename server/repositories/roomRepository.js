import { supabase } from '../config/supabase.js';
import { AppError } from '../utils/AppError.js';
import { formatUserSummary, parsePositiveId } from './userRepository.js';

const ROOM_COLUMNS =
  'id, room_id, room_name, host_id, language, current_code, status, last_activity_at, created_at, updated_at';

function formatRoom(row, participantsByRoomId, usersById) {
  if (!row) return null;
  const hostUser = usersById.get(String(row.host_id)) || null;
  const rawParts = participantsByRoomId.get(String(row.id)) || [];

  return {
    id: String(row.id),
    _id: String(row.id),
    roomId: row.room_id,
    roomName: row.room_name,
    host: hostUser,
    language: row.language,
    currentCode: row.current_code,
    status: row.status,
    lastActivityAt: row.last_activity_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    participants: rawParts.map((p) => ({
      user: usersById.get(String(p.user_id)) || {
        id: String(p.user_id),
        _id: String(p.user_id),
      },
      role: p.role,
      joinedAt: p.joined_at,
    })),
  };
}

async function hydrateRooms(roomRows) {
  if (!roomRows || roomRows.length === 0) return [];

  const roomDbIds = roomRows.map((r) => r.id);
  const { data: partRows, error: partErr } = await supabase
    .from('room_participants')
    .select('room_id, user_id, role, joined_at')
    .in('room_id', roomDbIds)
    .order('joined_at', { ascending: true });

  if (partErr) throw new AppError(partErr.message, 500);

  const userIdsSet = new Set();
  roomRows.forEach((r) => userIdsSet.add(r.host_id));
  (partRows || []).forEach((p) => userIdsSet.add(p.user_id));

  const userIds = Array.from(userIdsSet);
  const { data: userRows, error: userErr } = await supabase
    .from('users')
    .select('id, full_name, username, email, avatar')
    .in('id', userIds);

  if (userErr) throw new AppError(userErr.message, 500);

  const usersById = new Map();
  (userRows || []).forEach((u) => {
    usersById.set(String(u.id), formatUserSummary(u));
  });

  const participantsByRoomId = new Map();
  (partRows || []).forEach((p) => {
    const key = String(p.room_id);
    if (!participantsByRoomId.has(key)) participantsByRoomId.set(key, []);
    participantsByRoomId.get(key).push(p);
  });

  return roomRows.map((r) => formatRoom(r, participantsByRoomId, usersById));
}

export async function roomExistsByCode(roomCode) {
  const { data, error } = await supabase
    .from('rooms')
    .select('id')
    .eq('room_id', roomCode.toUpperCase())
    .maybeSingle();
  if (error) throw new AppError(error.message, 500);
  return Boolean(data);
}

export async function createRoomWithHost({ roomId, roomName, hostId, language, currentCode }) {
  const hostNumId = parsePositiveId(hostId);
  if (!hostNumId) throw new AppError('Invalid host user ID', 400);

  const { data: roomRow, error: roomErr } = await supabase
    .from('rooms')
    .insert({
      room_id: roomId.toUpperCase(),
      room_name: roomName,
      host_id: hostNumId,
      language,
      current_code: currentCode,
      status: 'active',
      last_activity_at: new Date().toISOString(),
    })
    .select(ROOM_COLUMNS)
    .single();

  if (roomErr) {
    if (roomErr.code === '23505') {
      throw new AppError('Room ID collision. Please try again.', 409);
    }
    throw new AppError(roomErr.message, 500);
  }

  const { error: partErr } = await supabase.from('room_participants').insert({
    room_id: roomRow.id,
    user_id: hostNumId,
    role: 'host',
  });

  if (partErr) throw new AppError(partErr.message, 500);

  const [populated] = await hydrateRooms([roomRow]);
  return populated;
}

export async function findActiveRoomsForUser(userId) {
  const numUserId = parsePositiveId(userId);
  if (!numUserId) return [];

  const { data: memberLinks, error: linkErr } = await supabase
    .from('room_participants')
    .select('room_id')
    .eq('user_id', numUserId);

  if (linkErr) throw new AppError(linkErr.message, 500);

  const { data: hostedRows, error: hostErr } = await supabase
    .from('rooms')
    .select('id')
    .eq('host_id', numUserId)
    .eq('status', 'active');

  if (hostErr) throw new AppError(hostErr.message, 500);

  const idSet = new Set([
    ...(memberLinks || []).map((l) => l.room_id),
    ...(hostedRows || []).map((r) => r.id),
  ]);

  if (idSet.size === 0) return [];

  const { data: roomRows, error: roomsErr } = await supabase
    .from('rooms')
    .select(ROOM_COLUMNS)
    .in('id', Array.from(idSet))
    .eq('status', 'active')
    .order('last_activity_at', { ascending: false })
    .order('updated_at', { ascending: false });

  if (roomsErr) throw new AppError(roomsErr.message, 500);

  return hydrateRooms(roomRows);
}

export async function findRoomByCode(roomCode, { activeOnly = false } = {}) {
  const code = String(roomCode || '').trim().toUpperCase();
  if (!code) return null;

  let query = supabase.from('rooms').select(ROOM_COLUMNS).eq('room_id', code);
  if (activeOnly) query = query.eq('status', 'active');

  const { data: roomRow, error } = await query.maybeSingle();
  if (error) throw new AppError(error.message, 500);
  if (!roomRow) return null;

  const [populated] = await hydrateRooms([roomRow]);
  return populated;
}

export async function addParticipantIfMissing(roomDbId, userId) {
  const numRoomId = parsePositiveId(roomDbId);
  const numUserId = parsePositiveId(userId);
  if (!numRoomId || !numUserId) throw new AppError('Invalid room or user ID', 400);

  const { error: partErr } = await supabase.from('room_participants').upsert(
    {
      room_id: numRoomId,
      user_id: numUserId,
      role: 'member',
    },
    { onConflict: 'room_id,user_id', ignoreDuplicates: true }
  );

  if (partErr) throw new AppError(partErr.message, 500);

  await supabase
    .from('rooms')
    .update({ last_activity_at: new Date().toISOString() })
    .eq('id', numRoomId);
}

export async function removeUserFromRoom(room, userId) {
  const numRoomId = parsePositiveId(room.id);
  const numUserId = parsePositiveId(userId);

  const { error: delErr } = await supabase
    .from('room_participants')
    .delete()
    .eq('room_id', numRoomId)
    .eq('user_id', numUserId);

  if (delErr) throw new AppError(delErr.message, 500);

  const isHost = String(room.host?.id || room.host) === String(userId);
  if (isHost) {
    const remaining = room.participants.filter(
      (p) => String(p.user?.id || p.user) !== String(userId)
    );
    if (remaining.length > 0) {
      const nextHostId = parsePositiveId(remaining[0].user?.id || remaining[0].user);
      await supabase
        .from('rooms')
        .update({ host_id: nextHostId, last_activity_at: new Date().toISOString() })
        .eq('id', numRoomId);
      await supabase
        .from('room_participants')
        .update({ role: 'host' })
        .eq('room_id', numRoomId)
        .eq('user_id', nextHostId);
    } else {
      await supabase
        .from('rooms')
        .update({ status: 'archived', last_activity_at: new Date().toISOString() })
        .eq('id', numRoomId);
    }
  } else {
    await supabase
      .from('rooms')
      .update({ last_activity_at: new Date().toISOString() })
      .eq('id', numRoomId);
  }
}

export async function updateRoomByCode(roomCode, updates) {
  const patch = { last_activity_at: new Date().toISOString() };
  if (updates.roomName !== undefined) patch.room_name = updates.roomName;
  if (updates.language !== undefined) patch.language = updates.language;
  if (updates.status !== undefined) patch.status = updates.status;
  if (updates.currentCode !== undefined) patch.current_code = updates.currentCode;

  const { data: roomRow, error } = await supabase
    .from('rooms')
    .update(patch)
    .eq('room_id', String(roomCode).trim().toUpperCase())
    .select(ROOM_COLUMNS)
    .maybeSingle();

  if (error) throw new AppError(error.message, 500);
  if (!roomRow) return null;

  const [populated] = await hydrateRooms([roomRow]);
  return populated;
}

export async function removeParticipantByHost(roomDbId, targetUserId) {
  const numRoomId = parsePositiveId(roomDbId);
  const numTargetId = parsePositiveId(targetUserId);
  if (!numRoomId || !numTargetId) throw new AppError('Invalid participant ID', 400);

  const { error } = await supabase
    .from('room_participants')
    .delete()
    .eq('room_id', numRoomId)
    .eq('user_id', numTargetId);

  if (error) throw new AppError(error.message, 500);

  await supabase
    .from('rooms')
    .update({ last_activity_at: new Date().toISOString() })
    .eq('id', numRoomId);
}

export async function touchRoomActivity(roomDbId) {
  const numRoomId = parsePositiveId(roomDbId);
  if (!numRoomId) return;
  await supabase
    .from('rooms')
    .update({ last_activity_at: new Date().toISOString() })
    .eq('id', numRoomId);
}

export async function persistRoomCode(roomCode, { currentCode, language }) {
  const { error } = await supabase
    .from('rooms')
    .update({
      current_code: currentCode,
      language,
      last_activity_at: new Date().toISOString(),
    })
    .eq('room_id', String(roomCode).trim().toUpperCase());

  if (error) throw new AppError(error.message, 500);
}
