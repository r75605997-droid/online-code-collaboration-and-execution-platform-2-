import { z } from 'zod';
import { SUPPORTED_LANGUAGES } from './starterCode.js';

const languageEnum = z.enum(SUPPORTED_LANGUAGES);

export const registerSchema = z
  .object({
    fullName: z
      .string({ required_error: 'Full name is required' })
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(80, 'Full name cannot exceed 80 characters'),
    username: z
      .string({ required_error: 'Username is required' })
      .trim()
      .toLowerCase()
      .min(3, 'Username must be at least 3 characters')
      .max(30, 'Username cannot exceed 30 characters')
      .regex(/^[a-z0-9_-]+$/, 'Username may only contain letters, numbers, hyphens, and underscores'),
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password cannot exceed 72 characters')
      .regex(/[A-Za-z]/, 'Password must contain at least one letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    confirmPassword: z.string().optional(),
  })
  .refine((data) => !data.confirmPassword || data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  identifier: z
    .string({ required_error: 'Email or username is required' })
    .trim()
    .min(1, 'Email or username is required')
    .max(120),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required')
    .max(72),
});

export const createRoomSchema = z.object({
  roomName: z
    .string({ required_error: 'Room name is required' })
    .trim()
    .min(2, 'Room name must be at least 2 characters')
    .max(80, 'Room name cannot exceed 80 characters'),
  language: languageEnum.default('javascript'),
});

export const joinRoomSchema = z.object({
  roomId: z
    .string({ required_error: 'Room ID is required' })
    .trim()
    .toUpperCase()
    .min(4, 'Invalid Room ID format')
    .max(20, 'Invalid Room ID format')
    .regex(/^[A-Z0-9-]+$/, 'Room ID contains invalid characters'),
});

export const updateRoomSchema = z.object({
  roomName: z.string().trim().min(2).max(80).optional(),
  language: languageEnum.optional(),
  status: z.enum(['active', 'archived']).optional(),
});

export const createProjectSchema = z.object({
  projectName: z
    .string({ required_error: 'Project name is required' })
    .trim()
    .min(1, 'Project name is required')
    .max(100, 'Project name cannot exceed 100 characters'),
  language: languageEnum,
  sourceCode: z
    .string({ required_error: 'Source code is required' })
    .max(250000, 'Source code exceeds 250KB limit'),
  roomId: z.string().trim().toUpperCase().optional().nullable(),
});

export const updateProjectSchema = z.object({
  projectName: z.string().trim().min(1).max(100).optional(),
  language: languageEnum.optional(),
  sourceCode: z.string().max(250000).optional(),
});

export const executeCodeSchema = z.object({
  language: languageEnum,
  sourceCode: z
    .string({ required_error: 'Source code is required' })
    .min(1, 'Source code cannot be empty')
    .max(100000, 'Source code exceeds execution limit (100KB)'),
  stdin: z.string().max(50000, 'Standard input exceeds 50KB limit').optional().default(''),
});

export const sendMessageSchema = z.object({
  message: z
    .string({ required_error: 'Message is required' })
    .trim()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message cannot exceed 2000 characters'),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(240).optional(),
  preferredLanguage: languageEnum.optional(),
  avatar: z.string().max(50000).optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(72),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(72, 'New password cannot exceed 72 characters')
      .regex(/[A-Za-z]/, 'New password must contain at least one letter')
      .regex(/[0-9]/, 'New password must contain at least one number'),
    confirmPassword: z.string().optional(),
  })
  .refine((data) => !data.confirmPassword || data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  });
