import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';

const uploadsDir = path.resolve(__dirname, '../../uploads');
const avatarsDir = path.join(uploadsDir, 'avatars');

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

fs.mkdirSync(avatarsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, avatarsDir);
  },
  filename: (_req, file, cb) => {
    const ext = (path.extname(file.originalname) || '.png').toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`);
  },
});

export const avatarUpload = multer({
  storage,
  limits: { fileSize: AVATAR_MAX_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(new Error('Only PNG, JPEG, GIF or WebP images are allowed.'));
      return;
    }
    cb(null, true);
  },
});

interface AvatarRequestLike {
  protocol: string;
  get(name: string): string | undefined;
}

/**
 * Builds the public avatar URL. When AVATAR_STORAGE_URL is configured (e.g. an
 * S3/Cloudinary base URL) it is used as the CDN base; otherwise avatars are
 * served from the local /uploads directory. Swapping in a real object-storage
 * provider only requires changing this module.
 */
export function getAvatarUrl(req: AvatarRequestLike, filename: string): string {
  const externalBase = process.env.AVATAR_STORAGE_URL;

  if (externalBase) {
    return `${externalBase.replace(/\/$/, '')}/avatars/${filename}`;
  }

  const host = req.get('host') ?? 'localhost:5000';
  return `${req.protocol}://${host}/uploads/avatars/${filename}`;
}

/** Deletes a locally stored avatar file. External storage URLs are ignored. */
export function deleteAvatarFile(url: string): void {
  if (!url) {
    return;
  }
  const marker = '/uploads/avatars/';
  const index = url.indexOf(marker);
  if (index === -1) {
    return;
  }
  const filename = path.basename(url.slice(index + marker.length));
  fs.promises.unlink(path.join(avatarsDir, filename)).catch(() => undefined);
}
