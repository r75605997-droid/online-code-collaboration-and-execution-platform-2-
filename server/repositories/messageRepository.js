import { supabase } from '../config/supabase.js';
import { AppError } from '../utils/AppError.js';
import { formatUserSummary, parsePositiveId } from './userRepository.js';

function formatMessage(row) {
  if (!row) return null;
  const senderRow = Array.isArray(row.sender) ? row.sender[0] : row.sender;
  return {
    id: String(row.id),
    _id: String(row.id),
    room: String(row.room_ref_id),
    sender: senderRow ? formatUserSummary(senderRow) : String(row.sender_id),
    message: row.message,
    timestamp: row.timestamp,
  };
}

export async function findMessagesByRoom(roomDbId, limit = 150) {
  const numRoomId = parsePositiveId(roomDbId);
  if (!numRoomId) return [];

  const { data, error } = await supabase
    .from('messages')
    .select('id, room_ref_id, sender_id, message, timestamp, sender:users(id, full_name, username, email, avatar)')
    .eq('room_ref_id', numRoomId)
    .order('timestamp', { ascending: true })
    .limit(limit);

  if (error) throw new AppError(error.message, 500);
  return (data || []).map(formatMessage);
}

export async function createMessage({ roomDbId, senderId, message }) {
  const numRoomId = parsePositiveId(roomDbId);
  const numSenderId = parsePositiveId(senderId);
  if (!numRoomId || !numSenderId) throw new AppError('Invalid room or sender ID', 400);

  const { data, error } = await supabase
    .from('messages')
    .insert({
      room_ref_id: numRoomId,
      sender_id: numSenderId,
      message,
      timestamp: new Date().toISOString(),
    })
    .select('id, room_ref_id, sender_id, message, timestamp, sender:users(id, full_name, username, email, avatar)')
    .single();

  if (error) throw new AppError(error.message, 500);
  return formatMessage(data);
}

export async function findRecentMessagesBySender(senderId, limit = 5) {
  const numSenderId = parsePositiveId(senderId);
  if (!numSenderId) return [];

  const { data, error } = await supabase
    .from('messages')
    .select('id, message, timestamp, room:rooms(id, room_id, room_name)')
    .eq('sender_id', numSenderId)
    .order('timestamp', { ascending: false })
    .limit(limit);

  if (error) throw new AppError(error.message, 500);

  return (data || []).map((row) => {
    const roomObj = Array.isArray(row.room) ? row.room[0] : row.room;
    return {
      _id: String(row.id),
      message: row.message,
      timestamp: row.timestamp,
      room: roomObj
        ? {
            _id: String(roomObj.id),
            roomId: roomObj.room_id,
            roomName: roomObj.room_name,
          }
        : null,
    };
  });
}
