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

/**
 * What a file-type question accepts. Mirrored on the client in
 * `Frontend/src/utils/uploads.js` — change both together.
 */
export const RESPONSE_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
];

/** Extensions accepted when the browser sends no usable MIME type. */
const RESPONSE_EXTENSIONS = /\.(pdf|docx|jpe?g|png|webp|gif|heic|heif)$/i;

const fileFilter = (req, file, cb) => {
  if (file.fieldname === 'banner') {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'That image is not a type we can use. Please upload a JPG, PNG or WebP.'), false);
    }
  } else {
    // Some browsers send application/octet-stream for .docx, so the extension
    // is the fallback rather than rejecting a file the picker itself offered.
    const okByMime = RESPONSE_MIME_TYPES.includes(file.mimetype);
    const okByExt = RESPONSE_EXTENSIONS.test(file.originalname || '');
    if (okByMime || okByExt) {
      cb(null, true);
    } else {
      cb(
        new ApiError(
          400,
          'That file type is not accepted. Please upload a PDF, a Word document (.docx), or a picture.',
        ),
        false,
      );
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
  // Raised from 5MB with the file types: a photo straight off a phone
  // regularly lands between 4 and 8MB.
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

const EXCEL_MIME_TYPES = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
  'application/vnd.ms-excel', // .xls
  'application/octet-stream',
];
const EXCEL_EXTENSIONS = /\.(xlsx|xls)$/i;

export const uploadExcel = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    const okByMime = EXCEL_MIME_TYPES.includes(file.mimetype);
    const okByExt = EXCEL_EXTENSIONS.test(file.originalname || '');
    if (okByMime || okByExt) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Please upload a valid Excel file (.xlsx or .xls)'), false);
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

