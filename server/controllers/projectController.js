import {
  createProject as insertProject,
  deleteProjectByIdAndOwner,
  findProjectByIdAndOwner,
  findProjectsByOwner,
  updateProjectByIdAndOwner,
} from '../repositories/projectRepository.js';
import { findRoomByCode, persistRoomCode } from '../repositories/roomRepository.js';
import { AppError } from '../utils/AppError.js';
import { isRoomMember } from './roomController.js';

export async function createProject(req, res, next) {
  try {
    const { projectName, language, sourceCode, roomId } = req.validatedBody;
    let roomRefId = null;
    let roomIdCode = null;

    if (roomId) {
      const room = await findRoomByCode(roomId);
      if (!room) {
        return next(new AppError('Referenced room not found', 404));
      }
      if (!isRoomMember(room, req.user._id)) {
        return next(new AppError('You are not authorized in the referenced room', 403));
      }
      roomRefId = room.id;
      roomIdCode = room.roomId;
      await persistRoomCode(room.roomId, { currentCode: sourceCode, language });
    }

    const project = await insertProject({
      projectName,
      ownerId: req.user._id,
      roomRefId,
      roomIdCode,
      language,
      sourceCode,
    });

    return res.status(201).json({
      success: true,
      message: 'Project saved successfully',
      project,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getProjects(req, res, next) {
  try {
    const projects = await findProjectsByOwner(req.user._id);
    return res.status(200).json({
      success: true,
      projects,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getProjectById(req, res, next) {
  try {
    const project = await findProjectByIdAndOwner(req.params.id, req.user._id);
    if (!project) {
      return next(new AppError('Project not found', 404));
    }

    return res.status(200).json({
      success: true,
      project,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateProject(req, res, next) {
  try {
    const project = await updateProjectByIdAndOwner(
      req.params.id,
      req.user._id,
      req.validatedBody
    );

    if (!project) {
      return next(new AppError('Project not found', 404));
    }

    return res.status(200).json({
      success: true,
      message: 'Project updated successfully',
      project,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteProject(req, res, next) {
  try {
    const deletedId = await deleteProjectByIdAndOwner(req.params.id, req.user._id);
    if (!deletedId) {
      return next(new AppError('Project not found', 404));
    }

    return res.status(200).json({
      success: true,
      message: 'Project deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
}
