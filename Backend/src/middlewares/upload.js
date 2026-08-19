import multer from 'multer';
import path from 'path';
import fs from 'fs';
import ApiError from '../utils/ApiError.js';

const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
const BANNERS_DIR = path.join(UPLOADS_DIR, 'banners');
const RESPONSES_DIR = path.join(UPLOADS_DIR, 'responses');

// Ensure directories exist
[BANNERS_DIR, RESPONSES_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'banner') {
      cb(null, BANNERS_DIR);
    } else {
      cb(null, RESPONSES_DIR);
    }
  },
  filename: (req, file, cb) => {
    if (file.fieldname === 'banner') {
      const ext = path.extname(file.originalname);
      // For banners, we can just use the form ID + timestamp
      const formId = req.params.id || 'new';
      cb(null, `banner_${formId}_${Date.now()}${ext}`);
    } else {
      // For responses: {employeeId}_{questionId}_{timestamp}.pdf
      // We expect employeeId and questionId to be in req.body or handled manually if not available.
      // Wait, multer runs before we parse req.body fully if it's multipart, but we can access it if fields come first.
      // However, since the response might submit multiple files, we'll name it securely and rename it in the service if needed,
      // or rely on the client sending them.
      // A safer approach: the service layer renames the file according to the strict convention, 
      // because we only get `employeeId` in the body. We'll give it a temporary name here.
      const ext = path.extname(file.originalname);
      cb(null, `temp_${Date.now()}_${Math.round(Math.random() * 1E9)}${ext}`);
    }
  },
});

const fileFilter = (req, file, cb) => {
  if (file.fieldname === 'banner') {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Invalid file type. Only JPG, PNG, and WebP are allowed for banners.'), false);
    }
  } else {
    // Response files (PDF only)
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Invalid file type. Only PDF is allowed for responses.'), false);
    }
  }
};

export const uploadBanner = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
});

export const uploadResponseFiles = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});
