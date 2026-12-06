import mongoose from 'mongoose';
import { SUPPORTED_LANGUAGES } from '../utils/starterCode.js';

const projectSchema = new mongoose.Schema(
  {
    projectName: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [1, 'Project name is required'],
      maxlength: [100, 'Project name cannot exceed 100 characters'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      default: null,
    },
    roomIdCode: {
      type: String,
      default: null,
    },
    language: {
      type: String,
      enum: SUPPORTED_LANGUAGES,
      required: true,
    },
    sourceCode: {
      type: String,
      required: [true, 'Source code is required'],
      maxlength: [250000, 'Source code exceeds maximum size limit'],
    },
  },
  {
    timestamps: true,
  }
);

projectSchema.index({ owner: 1, updatedAt: -1 });

export const Project = mongoose.model('Project', projectSchema);
