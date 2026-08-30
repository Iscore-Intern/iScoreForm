/**
 * What a file-type question accepts.
 *
 * Kept in one place because three screens validate uploads (the questionnaire,
 * the gated prize draw, and the field itself) and the backend's own filter in
 * `Backend/src/middlewares/upload.js` has to agree with all of them.
 */

/** MIME types a responder may upload against a file question. */
export const ACCEPTED_UPLOAD_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
];

/**
 * The `accept` attribute for the file input. Extensions are listed alongside
 * the MIME types because Windows reports .docx and .heic inconsistently, and
 * without them the picker greys those files out.
 */
export const UPLOAD_ACCEPT_ATTR = [...ACCEPTED_UPLOAD_TYPES, '.pdf', '.docx', '.heic', '.heif'].join(',');

/** Largest upload a responder may attach, matching the server's own limit. */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/**
 * Whether a chosen file is one we accept. Falls back to the extension when the
 * browser reports no MIME type, which happens for .docx on some systems.
 * @param {File} file
 * @returns {boolean}
 */
export function isAcceptedUpload(file) {
  if (!file) return false;
  if (ACCEPTED_UPLOAD_TYPES.includes(file.type)) return true;
  if (file.type) return false;
  return /\.(pdf|docx|jpe?g|png|webp|gif|heic|heif)$/i.test(file.name || '');
}
