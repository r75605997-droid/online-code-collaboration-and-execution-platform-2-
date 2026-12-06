import { supabase } from '../config/supabase.js';
import { AppError } from '../utils/AppError.js';

const AVATAR_PALETTE = [
  '#7C3AED',
  '#06B6D4',
  '#8B5CF6',
  '#0D9488',
  '#6366F1',
  '#EC4899',
];

export const USER_PUBLIC_COLUMNS =
  'id, full_name, username, email, avatar, bio, preferred_language, created_at, updated_at';

export function buildDefaultAvatar(name = 'CS') {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'CS';
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const bg = AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="${bg}"/><text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Inter,system-ui,sans-serif" font-size="48" font-weight="700">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function parsePositiveId(raw) {
  const str = String(raw ?? '').trim();
  if (!/^[1-9][0-9]{0,15}$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export function formatUser(row) {
  if (!row) return null;
  const idStr = String(row.id);
  return {
    id: idStr,
    _id: idStr,
    fullName: row.full_name,
    username: row.username,
    email: row.email,
    avatar: row.avatar || buildDefaultAvatar(row.full_name || row.username),
    bio: row.bio || '',
    preferredLanguage: row.preferred_language || 'javascript',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function formatUserSummary(row) {
  if (!row) return null;
  const idStr = String(row.id);
  return {
    id: idStr,
    _id: idStr,
    fullName: row.full_name,
    username: row.username,
    email: row.email,
    avatar: row.avatar || buildDefaultAvatar(row.full_name || row.username),
  };
}

export async function findById(id) {
  const numId = parsePositiveId(id);
  if (!numId) return null;
  const { data, error } = await supabase
    .from('users')
    .select(USER_PUBLIC_COLUMNS)
    .eq('id', numId)
    .maybeSingle();
  if (error) throw new AppError(error.message, 500);
  return formatUser(data);
}

export async function findByIdWithPassword(id) {
  const numId = parsePositiveId(id);
  if (!numId) return null;
  const { data, error } = await supabase
    .from('users')
    .select(`${USER_PUBLIC_COLUMNS}, password_hash`)
    .eq('id', numId)
    .maybeSingle();
  if (error) throw new AppError(error.message, 500);
  if (!data) return null;
  return {
    ...formatUser(data),
    passwordHash: data.password_hash,
  };
}

export async function findByEmailOrUsername(email, username) {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedUsername = username.trim().toLowerCase();
  const { data, error } = await supabase
    .from('users')
    .select(USER_PUBLIC_COLUMNS)
    .or(`email.eq.${normalizedEmail},username.eq.${normalizedUsername}`)
    .limit(1)
    .maybeSingle();
  if (error) throw new AppError(error.message, 500);
  return formatUser(data);
}

export async function findByIdentifierWithPassword(identifier) {
  const normalized = identifier.trim().toLowerCase();
  const { data, error } = await supabase
    .from('users')
    .select(`${USER_PUBLIC_COLUMNS}, password_hash`)
    .or(`email.eq.${normalized},username.eq.${normalized}`)
    .limit(1)
    .maybeSingle();
  if (error) throw new AppError(error.message, 500);
  if (!data) return null;
  return {
    ...formatUser(data),
    passwordHash: data.password_hash,
  };
}

export async function createUser({ fullName, username, email, passwordHash, avatar }) {
  const { data, error } = await supabase
    .from('users')
    .insert({
      full_name: fullName,
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      password_hash: passwordHash,
      avatar: avatar || buildDefaultAvatar(fullName),
    })
    .select(USER_PUBLIC_COLUMNS)
    .single();

  if (error) {
    if (error.code === '23505') {
      const msg = error.message.includes('email')
        ? 'An account with this email already exists'
        : 'This username is already taken';
      throw new AppError(msg, 409);
    }
    throw new AppError(error.message, 500);
  }

  return formatUser(data);
}

export async function updateUserById(id, updates) {
  const numId = parsePositiveId(id);
  if (!numId) throw new AppError('Invalid user ID', 400);

  const patch = {};
  if (updates.fullName !== undefined) patch.full_name = updates.fullName;
  if (updates.bio !== undefined) patch.bio = updates.bio;
  if (updates.preferredLanguage !== undefined) patch.preferred_language = updates.preferredLanguage;
  if (updates.avatar !== undefined) patch.avatar = updates.avatar;
  if (updates.passwordHash !== undefined) patch.password_hash = updates.passwordHash;

  const { data, error } = await supabase
    .from('users')
    .update(patch)
    .eq('id', numId)
    .select(USER_PUBLIC_COLUMNS)
    .maybeSingle();

  if (error) throw new AppError(error.message, 500);
  return formatUser(data);
}
