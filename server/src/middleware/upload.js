import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { env } from '../config/environment.js';
import { ApiError } from '../utils/ApiError.js';

const allowedTypes = {
  avatars: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  materials: ['image/jpeg', 'image/png', 'application/pdf', 'text/plain', 'text/markdown', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  projects: ['image/jpeg', 'image/png', 'application/pdf', 'text/plain', 'application/zip'],
  reports: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  portfolio: ['image/jpeg', 'image/png', 'application/pdf'],
};

const extensionByMime = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
  'text/plain': '.txt',
  'text/markdown': '.md',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/zip': '.zip',
};

const makeUploader = (folder) => {
  const destination = path.join(env.uploadDir, folder);
  fs.mkdirSync(destination, { recursive: true });

  return multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => cb(null, destination),
      filename: (req, file, cb) => {
        const storedName = `${randomUUID()}${extensionByMime[file.mimetype] || '.bin'}`;
        file.storedName = storedName;
        file.uploadFolder = folder;
        cb(null, storedName);
      },
    }),
    limits: { fileSize: env.maxUploadMb * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
      if (!allowedTypes[folder].includes(file.mimetype)) {
        return cb(new ApiError(400, 'This file type is not allowed'));
      }
      return cb(null, true);
    },
  }).single('file');
};

export const uploadAvatar = makeUploader('avatars');
export const uploadMaterial = makeUploader('materials');
export const uploadProjectDocument = makeUploader('projects');
export const uploadReportAttachment = makeUploader('reports');
export const uploadPortfolioFile = makeUploader('portfolio');

export const storedFilePath = (file) => (file ? `uploads/${file.uploadFolder}/${file.storedName}` : null);

export const uploadSingle = (middleware) => (req, res, next) => {
  middleware(req, res, (error) => {
    if (error) return next(error);
    return next();
  });
};
