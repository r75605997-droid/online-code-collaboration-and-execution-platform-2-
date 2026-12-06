import { Project } from '../models/Project.js';
import { Room } from '../models/Room.js';
import { AppError } from '../utils/AppError.js';
import { isRoomMember } from './roomController.js';

export async function createProject(req, res, next) {
  try {
    const { projectName, language, sourceCode, roomId } = req.validatedBody;
    let roomObjectId = null;
    let roomIdCode = null;

    if (roomId) {
      const room = await Room.findOne({ roomId: roomId.toUpperCase() });
      if (!room) {
        return next(new AppError('Referenced room not found', 404));
      }
      if (!isRoomMember(room, req.user._id)) {
        return next(new AppError('You are not authorized in the referenced room', 403));
      }
      roomObjectId = room._id;
      roomIdCode = room.roomId;
      room.currentCode = sourceCode;
      room.language = language;
      room.lastActivityAt = new Date();
      await room.save();
    }

    const project = await Project.create({
      projectName,
      owner: req.user._id,
      room: roomObjectId,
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
    const projects = await Project.find({ owner: req.user._id }).sort({ updatedAt: -1 });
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
    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });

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
    const updates = {};
    const { projectName, language, sourceCode } = req.validatedBody;
    if (projectName !== undefined) updates.projectName = projectName;
    if (language !== undefined) updates.language = language;
    if (sourceCode !== undefined) updates.sourceCode = sourceCode;

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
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
    const project = await Project.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id,
    });

    if (!project) {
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
