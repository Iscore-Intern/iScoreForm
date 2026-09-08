/**
 * Questionnaire Response service — business logic layer.
 * @module modules/questionnaire-response/questionnaire-response.service
 */

import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';
import ApiError from '../../utils/ApiError.js';
import * as questionnaireRepo from '../questionnaire/questionnaire.repository.js';
import * as responseRepo from './questionnaire-response.repository.js';
import { buildRowResolver, computeVisibility, questionKeyOf } from '../../shared/branching.js';
import { ZipArchive } from 'archiver';

/**
 * Strips characters that are invalid in filenames and replaces spaces with underscores.
 * @param {string} str
 * @returns {string}
 */
function sanitizeFilenamePart(str) {
  return str
    .trim()
    .replace(/[\s]+/g, '_')          // spaces → underscores
    .replace(/[/\\:*?"<>|]/g, '');   // strip invalid filename chars
}

/** Message shown whenever an employee tries to answer the same form twice. */
const DUPLICATE_MESSAGE =
  'You have already answered this form with this employee ID. Each employee can only respond once.';

/** Human wording for the stored scale values, for error messages. */
const SCALE_LABELS = {
  very_happy: 'Very happy',
  happy: 'Happy',
  neutral: 'Neutral',
  not_happy: 'Not happy',
  very_unhappy: 'Very unhappy',
};

/**
 * Removes multer's temporary uploads for a submission that is being rejected.
 * Best-effort: a file that is already gone is not worth failing the request over.
 * @param {Array} files - Uploaded files from multer.
 */
function discardUploads(files = []) {
  for (const file of files) {
    if (!file?.path) continue;
    try {
      fs.unlinkSync(file.path);
    } catch {
      // Already removed, or never written — nothing to clean up.
    }
  }
}

/**
 * Reports whether an employee has already answered a questionnaire.
 * Backs the pre-submit check on the public form, so an entrant is told before
 * filling the whole thing in rather than after.
 * @param {string} questionnaireId
 * @param {string} [employeeId]
 * @returns {Promise<{ hasResponded: boolean }>}
 * @throws {ApiError} 404 if the questionnaire does not exist.
 */
export async function checkDuplicate(questionnaireId, employeeId) {
  const questionnaire = await questionnaireRepo.findById(questionnaireId);
  if (!questionnaire) {
    throw ApiError.notFound('This form could not be found. The link may be out of date.');
  }

  const trimmed = employeeId?.trim();
  if (!trimmed) return { hasResponded: false };

  const existing = await responseRepo.findByEmployeeId(questionnaireId, trimmed);
  return { hasResponded: Boolean(existing) };
}

/**
 * Submits a response to a questionnaire.
 * @param {string} questionnaireId
 * @param {object} data - { employeeId, firstName, lastName, responses: [{ question, type, answer }] }
 * @param {Array} files - Uploaded files from multer
 * @returns {Promise<object>}
 */
export async function submitResponse(questionnaireId, data, files = []) {
  const questionnaire = await questionnaireRepo.findById(questionnaireId);

  if (!questionnaire) {
    throw ApiError.notFound('This form could not be found. The link may be out of date.');
  }

  if (questionnaire.deletedAt) {
    discardUploads(files);
    throw ApiError.badRequest('This form has been deleted and is no longer accepting responses.');
  }

  if (questionnaire.status !== 'published') {
    discardUploads(files);
    throw ApiError.badRequest('This form is closed and is no longer accepting responses.');
  }

  if (questionnaire.endDate) {
    const now = new Date();
    const startOfEndDate = new Date(questionnaire.endDate);
    startOfEndDate.setHours(0, 0, 0, 0);
    
    if (now >= startOfEndDate) {
      discardUploads(files);
      throw ApiError.badRequest(
        `This form closed on ${startOfEndDate.toLocaleDateString('en-GB')} and is no longer accepting responses.`,
      );
    }
  }

  // One response per employee. Checked before the uploads below are renamed
  // into permanent files, so a rejected duplicate leaves nothing behind.
  const duplicate = await responseRepo.findByEmployeeId(questionnaireId, data.employeeId);
  if (duplicate) {
    discardUploads(files);
    throw ApiError.conflict(DUPLICATE_MESSAGE);
  }

  // Build the structured filename base: FirstName_LastName_EmployeeId
  const safFirst = sanitizeFilenamePart(data.firstName);
  const safLast = sanitizeFilenamePart(data.lastName);
  const safEmpId = sanitizeFilenamePart(data.employeeId);
  const filenameBase = `${safFirst}_${safLast}_${safEmpId}`;

  // Identity first, text second: two questions can share wording, but a client
  // new enough to send questionKey leaves no doubt which one it answered.
  const findClientItem = (question) => {
    const key = questionKeyOf(question);
    return (
      data.responses?.find((r) => r.questionKey && r.questionKey === key)
      || data.responses?.find((r) => r.question === question.text)
    );
  };

  // Branching is decided from what was actually submitted, before any of it
  // is validated or cast — computeVisibility only needs the raw answer.
  const answersByKey = new Map();
  for (const question of questionnaire.questions) {
    const responseItem = findClientItem(question);
    if (responseItem) answersByKey.set(questionKeyOf(question), responseItem.answer);
  }
  const visibility = computeVisibility(questionnaire.questions, answersByKey);
  const hiddenQuestionKeys = [];

  const responses = [];
  // Validate each question in the questionnaire
  for (const question of questionnaire.questions) {
    const responseItem = findClientItem(question);
    const key = questionKeyOf(question);

    // A question branched away from is never required and is never stored —
    // even if a buggy or hostile client sent an answer for it, discarding it
    // here is what makes the stored row set server-authoritative, which is
    // what makes "not shown" (as opposed to "left blank") trustworthy in the
    // export and dashboard.
    if (visibility.get(key) === false) {
      hiddenQuestionKeys.push(key);
      continue;
    }

    // Check if required
    if (question.isRequired && (!responseItem || responseItem.answer === undefined || responseItem.answer === '')) {
      // For file types, check if a file was uploaded for this question
      if (question.type === 'file') {
        const file = files.find(f => f.fieldname === `file_${question._id}`);
        if (!file) throw ApiError.badRequest(`Please attach a file for "${question.text}" before submitting.`);
      } else {
        throw ApiError.badRequest(`Please answer "${question.text}" before submitting.`);
      }
    }

    if (!responseItem && question.type !== 'file') continue; // Not required and not answered
    
    // Base item
    const item = {
      question: question.text,
      type: question.type,
      questionId: question._id,
      questionKey: questionKeyOf(question),
    };

    // Validate and process based on type
    if (question.type === 'file') {
      const file = files.find(f => f.fieldname === `file_${question._id}`);
      if (file) {
        const ext = path.extname(file.originalname);
        // Append question._id if there are multiple file-type questions to avoid collisions
        const isMultiple = questionnaire.questions.filter(q => q.type === 'file').length > 1;
        let storedName = isMultiple
          ? `${filenameBase}_${question._id}${ext}`
          : `${filenameBase}${ext}`;

        // Versioning: if file already exists, append a timestamp to prevent data loss
        let newPath = path.join(file.destination, storedName);
        if (fs.existsSync(newPath)) {
          const timestamp = Date.now();
          const baseName = isMultiple
            ? `${filenameBase}_${question._id}`
            : filenameBase;
          storedName = `${baseName}_${timestamp}${ext}`;
          newPath = path.join(file.destination, storedName);
        }

        fs.renameSync(file.path, newPath);
        
        item.answer = {
          originalName: file.originalname,
          storedName,
          path: newPath,
          // Stored so the download can serve the right type without
          // inferring it from the filename.
          mimeType: file.mimetype,
        };
        responses.push(item);
      }
    } else {
      if (responseItem && responseItem.answer !== undefined && responseItem.answer !== '') {
        if (question.type === 'rating') {
          const rating = Number(responseItem.answer);
          if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            throw ApiError.badRequest(`Please choose a rating from 1 to 5 for "${question.text}".`);
          }
          item.answer = rating;
        } else if (question.type === 'number') {
          const num = Number(responseItem.answer);
          if (isNaN(num)) throw ApiError.badRequest(`Please enter a number for "${question.text}".`);
          item.answer = num;
        } else if (question.type === 'date') {
          const date = new Date(responseItem.answer);
          if (isNaN(date.getTime())) throw ApiError.badRequest(`Please enter a valid date for "${question.text}".`);
          item.answer = date.toISOString();
        } else if (question.type === 'scale') {
          const allowedChoices = question.choices || ['very_happy', 'happy', 'neutral', 'not_happy', 'very_unhappy'];
          if (!allowedChoices.includes(responseItem.answer)) {
            const readable = allowedChoices.map((choice) => SCALE_LABELS[choice] || choice).join(', ');
            throw ApiError.badRequest(`Please choose one of ${readable} for "${question.text}".`);
          }
          item.answer = responseItem.answer;
        } else {
          item.answer = responseItem.answer;
        }
        responses.push(item);
      }
    }
  }

  try {
    return await responseRepo.create({
      questionnaireId,
      employeeId: data.employeeId,
      firstName: data.firstName,
      lastName: data.lastName,
      responses,
      hiddenQuestionKeys,
    });
  } catch (error) {
    // Two submissions from the same employee can race past the check above;
    // the unique index is what actually settles it.
    if (error.code === 11000) {
      throw ApiError.conflict(DUPLICATE_MESSAGE);
    }
    throw error;
  }
}

/**
 * Lists responses for a questionnaire.
 * @param {string} questionnaireId
 * @param {object} options - { page, limit, employeeId, fileName }
 */
export async function listResponses(questionnaireId, { page = 1, limit = 10, employeeId, fileName }) {
  const questionnaire = await questionnaireRepo.findById(questionnaireId);
  if (!questionnaire) {
    throw ApiError.notFound('This form could not be found. The link may be out of date.');
  }

  const filter = { questionnaireId };
  if (employeeId) filter.employeeId = employeeId;
  if (fileName) {
    // Exact match or partial match on originalName/storedName
    filter.$or = [
      { 'responses.answer.originalName': { $regex: fileName, $options: 'i' } },
      { 'responses.answer.storedName': { $regex: fileName, $options: 'i' } },
      { employeeId: { $regex: fileName, $options: 'i' } }
    ];
  }

  const { items, total } = await responseRepo.find(filter, page, limit);
  return { items, total, page, limit };
}

/**
 * Validates and retrieves file data for a response.
 */
export async function getFileData(responseId, fileId) {
  const response = await responseRepo.findById(responseId);
  if (!response) throw ApiError.notFound('That response could not be found. It may have been deleted.');

  const fileItem = response.responses.find(r => r.type === 'file' && r.answer?.storedName === fileId);
  if (!fileItem || !fileItem.answer) throw ApiError.notFound('That file is not part of this response.');

  return { ...fileItem.answer, employeeId: response.employeeId };
}

/**
 * Gets a read stream for a file.
 */
export async function getFileStream(filePath) {
  if (!fs.existsSync(filePath)) {
    throw ApiError.notFound('This file is no longer stored on the server, so it cannot be downloaded.');
  }
  return fs.createReadStream(filePath);
}

/**
 * Downloads every file uploaded to a questionnaire as a ZIP.
 * @param {string} questionnaireId
 * @param {import('express').Response} res
 * @throws {ApiError} 404 if the form is unknown, or if there is nothing to archive.
 */
export async function downloadAllFiles(questionnaireId, res) {
  const questionnaire = await questionnaireRepo.findById(questionnaireId);
  if (!questionnaire) {
    throw ApiError.notFound('This form could not be found. The link may be out of date.');
  }

  const { items } = await responseRepo.find({ questionnaireId }, 1, 10000);

  // Work out what can actually be archived *before* touching the response.
  // Once headers are sent an error can only produce a corrupt download, so an
  // empty result has to be reported as JSON while we still can.
  const present = [];
  const missing = [];
  const usedNames = new Set();

  for (const response of items) {
    for (const item of response.responses) {
      if (item.type !== 'file' || !item.answer?.path) continue;

      if (!fs.existsSync(item.answer.path)) {
        missing.push(item.answer.storedName || item.answer.originalName);
        continue;
      }

      // Two responses from the same employee would otherwise collide inside
      // the archive and silently overwrite each other.
      let name = item.answer.storedName || item.answer.originalName;
      if (usedNames.has(name)) {
        const ext = path.extname(name);
        name = `${path.basename(name, ext)}_${response._id}${ext}`;
      }
      usedNames.add(name);
      present.push({ path: item.answer.path, name });
    }
  }

  if (present.length === 0) {
    if (missing.length > 0) {
      throw ApiError.notFound(
        `${missing.length} file(s) were uploaded to this form but are no longer stored on the server, ` +
          'so there is nothing to download.',
      );
    }
    throw ApiError.notFound('No files have been uploaded to this form yet');
  }

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="all_responses_${questionnaireId}.zip"`);
  if (missing.length > 0) {
    // Surfaced as a header so a partial archive is not mistaken for a full one.
    res.setHeader('X-Missing-Files', String(missing.length));
  }

  const archive = new ZipArchive({ zlib: { level: 9 } });
  archive.pipe(res);

  for (const file of present) {
    archive.file(file.path, { name: file.name });
  }

  await archive.finalize();
}

/**
 * Exports all responses for a questionnaire to an XLSX buffer.
 * @param {string} questionnaireId
 * @returns {Promise<{ buffer: Buffer, filename: string }>}
 */
export async function exportResponses(questionnaireId) {
  const questionnaire = await questionnaireRepo.findById(questionnaireId);
  if (!questionnaire) {
    throw ApiError.notFound('This form could not be found. The link may be out of date.');
  }

  // Fetch all responses (up to a large limit)
  const { items } = await responseRepo.find({ questionnaireId }, 1, 50000);

  if (items.length === 0) {
    throw ApiError.notFound('This form has no responses yet, so there is nothing to export.');
  }

  // Build column definitions from the form's questions
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'iScore';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Responses');

  // Fixed columns + dynamic question columns
  const columns = [
    { header: 'Employee ID', key: 'employeeId', width: 18 },
    { header: 'First Name', key: 'firstName', width: 18 },
    { header: 'Last Name', key: 'lastName', width: 18 },
    { header: 'Submitted At', key: 'submittedAt', width: 22 },
  ];

  // Add a column per question using the question text as header
  for (const question of questionnaire.questions) {
    columns.push({
      header: question.text,
      key: `q_${question._id}`,
      width: 30,
    });
  }

  worksheet.columns = columns;

  // Style the header row
  worksheet.getRow(1).font = { bold: true };
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE2E8F0' },
  };

  // Answers are matched by identity, falling back to text — the same rule the
  // dashboard uses. Without it, editing a form (which re-mints question ids)
  // would export blank columns for every answer collected before the edit.
  const resolveRow = buildRowResolver(questionnaire.questions);

  // Add data rows
  for (const response of items) {
    const row = {
      employeeId: response.employeeId || '',
      firstName: response.firstName || '',
      lastName: response.lastName || '',
      submittedAt: response.createdAt
        ? new Date(response.createdAt).toLocaleString('en-US')
        : '',
    };

    // Map each question answer
    const answerByQuestion = new Map();
    for (const item of response.responses || []) {
      const owner = resolveRow({
        key: item.questionKey || (item.questionId && String(item.questionId)) || null,
        text: item.question,
      });
      if (owner && !answerByQuestion.has(owner)) answerByQuestion.set(owner, item);
    }

    // Responses predating hiddenQuestionKeys have none, which correctly reads
    // as "everything was shown" for them.
    const hiddenKeys = Array.isArray(response.hiddenQuestionKeys) ? response.hiddenQuestionKeys : [];

    for (const question of questionnaire.questions) {
      const answerItem = answerByQuestion.get(question);
      if (!answerItem) {
        // Three distinguishable states: "Not shown" (branched away from),
        // empty (shown but left blank), and the answer itself.
        row[`q_${question._id}`] = hiddenKeys.includes(questionKeyOf(question)) ? 'Not shown' : '';
      } else if (answerItem.type === 'file' && answerItem.answer?.storedName) {
        row[`q_${question._id}`] = answerItem.answer.storedName;
      } else {
        row[`q_${question._id}`] = answerItem.answer != null ? String(answerItem.answer) : '';
      }
    }

    worksheet.addRow(row);
  }

  // Generate buffer
  const buffer = await workbook.xlsx.writeBuffer();

  // Build filename: iScore_{formTitle}_Responses_{date}.xlsx
  const safeTitle = sanitizeFilenamePart(questionnaire.title).substring(0, 50);
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `iScore_${safeTitle}_Responses_${dateStr}.xlsx`;

  return { buffer: Buffer.from(buffer), filename };
}
