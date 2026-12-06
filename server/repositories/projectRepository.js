import { supabase } from '../config/supabase.js';
import { AppError } from '../utils/AppError.js';
import { parsePositiveId } from './userRepository.js';

const PROJECT_COLUMNS =
  'id, project_name, owner_id, room_ref_id, room_id_code, language, source_code, created_at, updated_at';

function formatProject(row) {
  if (!row) return null;
  const idStr = String(row.id);
  return {
    id: idStr,
    _id: idStr,
    projectName: row.project_name,
    owner: String(row.owner_id),
    room: row.room_ref_id ? String(row.room_ref_id) : null,
    roomIdCode: row.room_id_code || null,
    language: row.language,
    sourceCode: row.source_code,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createProject({
  projectName,
  ownerId,
  roomRefId = null,
  roomIdCode = null,
  language,
  sourceCode,
}) {
  const numOwnerId = parsePositiveId(ownerId);
  const numRoomRefId = roomRefId ? parsePositiveId(roomRefId) : null;

  const { data, error } = await supabase
    .from('projects')
    .insert({
      project_name: projectName,
      owner_id: numOwnerId,
      room_ref_id: numRoomRefId,
      room_id_code: roomIdCode,
      language,
      source_code: sourceCode,
    })
    .select(PROJECT_COLUMNS)
    .single();

  if (error) throw new AppError(error.message, 500);
  return formatProject(data);
}

export async function findProjectsByOwner(ownerId, { limit = null } = {}) {
  const numOwnerId = parsePositiveId(ownerId);
  if (!numOwnerId) return [];

  let query = supabase
    .from('projects')
    .select(PROJECT_COLUMNS)
    .eq('owner_id', numOwnerId)
    .order('updated_at', { ascending: false });

  if (limit) query = query.limit(limit);

  const { data, error } = await query;
  if (error) throw new AppError(error.message, 500);
  return (data || []).map(formatProject);
}

export async function countProjectsByOwner(ownerId) {
  const numOwnerId = parsePositiveId(ownerId);
  if (!numOwnerId) return 0;

  const { count, error } = await supabase
    .from('projects')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', numOwnerId);

  if (error) throw new AppError(error.message, 500);
  return count || 0;
}

export async function findProjectByIdAndOwner(projectId, ownerId) {
  const numProjId = parsePositiveId(projectId);
  const numOwnerId = parsePositiveId(ownerId);
  if (!numProjId || !numOwnerId) return null;

  const { data, error } = await supabase
    .from('projects')
    .select(PROJECT_COLUMNS)
    .eq('id', numProjId)
    .eq('owner_id', numOwnerId)
    .maybeSingle();

  if (error) throw new AppError(error.message, 500);
  return formatProject(data);
}

export async function updateProjectByIdAndOwner(projectId, ownerId, updates) {
  const numProjId = parsePositiveId(projectId);
  const numOwnerId = parsePositiveId(ownerId);
  if (!numProjId || !numOwnerId) return null;

  const patch = {};
  if (updates.projectName !== undefined) patch.project_name = updates.projectName;
  if (updates.language !== undefined) patch.language = updates.language;
  if (updates.sourceCode !== undefined) patch.source_code = updates.sourceCode;

  const { data, error } = await supabase
    .from('projects')
    .update(patch)
    .eq('id', numProjId)
    .eq('owner_id', numOwnerId)
    .select(PROJECT_COLUMNS)
    .maybeSingle();

  if (error) throw new AppError(error.message, 500);
  return formatProject(data);
}

export async function deleteProjectByIdAndOwner(projectId, ownerId) {
  const numProjId = parsePositiveId(projectId);
  const numOwnerId = parsePositiveId(ownerId);
  if (!numProjId || !numOwnerId) return null;

  const { data, error } = await supabase
    .from('projects')
    .delete()
    .eq('id', numProjId)
    .eq('owner_id', numOwnerId)
    .select('id')
    .maybeSingle();

  if (error) throw new AppError(error.message, 500);
  return data ? String(data.id) : null;
}
