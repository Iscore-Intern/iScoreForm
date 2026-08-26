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
    throw ApiError.notFound('Questionnaire not found');
  }

  if (questionnaire.status !== 'published') {
    throw ApiError.badRequest('This questionnaire is no longer accepting responses');
  }

  if (questionnaire.endDate) {
    const now = new Date();
    const startOfEndDate = new Date(questionnaire.endDate);
    startOfEndDate.setHours(0, 0, 0, 0);
    
    if (now >= startOfEndDate) {
      throw ApiError.badRequest('This questionnaire has ended and is no longer accepting responses.');
    }
  }

  // Build the structured filename base: FirstName_LastName_EmployeeId
  const safFirst = sanitizeFilenamePart(data.firstName);
  const safLast = sanitizeFilenamePart(data.lastName);
  const safEmpId = sanitizeFilenamePart(data.employeeId);
  const filenameBase = `${safFirst}_${safLast}_${safEmpId}`;

  const responses = [];
  // Validate each question in the questionnaire
  for (const question of questionnaire.questions) {
    const responseItem = data.responses?.find((r) => r.question === question.text);
    
    // Check if required
    if (question.isRequired && (!responseItem || responseItem.answer === undefined || responseItem.answer === '')) {
      // For file types, check if a file was uploaded for this question
      if (question.type === 'file') {
        const file = files.find(f => f.fieldname === `file_${question._id}`);
        if (!file) throw ApiError.badRequest(`Question "${question.text}" is required.`);
      } else {
        throw ApiError.badRequest(`Question "${question.text}" is required.`);
      }
    }

    if (!responseItem && question.type !== 'file') continue; // Not required and not answered
    
    // Base item
    const item = { question: question.text, type: question.type };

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
          path: newPath
        };
        responses.push(item);
      }
    } else {
      if (responseItem && responseItem.answer !== undefined && responseItem.answer !== '') {
        if (question.type === 'rating') {
          const rating = Number(responseItem.answer);
          if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            throw ApiError.badRequest(`Rating answer for "${question.text}" must be an integer between 1 and 5`);
          }
          item.answer = rating;
        } else if (question.type === 'number') {
          const num = Number(responseItem.answer);
          if (isNaN(num)) throw ApiError.badRequest(`Answer for "${question.text}" must be a number`);
          item.answer = num;
        } else if (question.type === 'date') {
          const date = new Date(responseItem.answer);
          if (isNaN(date.getTime())) throw ApiError.badRequest(`Answer for "${question.text}" must be a valid date`);
          item.answer = date.toISOString();
        } else if (question.type === 'scale') {
          const allowedChoices = question.choices || ['very_happy', 'happy', 'neutral', 'not_happy', 'very_unhappy'];
          if (!allowedChoices.includes(responseItem.answer)) {
            throw ApiError.badRequest(`Answer for "${question.text}" must be one of: ${allowedChoices.join(', ')}`);
          }
          item.answer = responseItem.answer;
        } else {
          item.answer = responseItem.answer;
        }
        responses.push(item);
      }
    }
  }

  return responseRepo.create({
    questionnaireId,
    employeeId: data.employeeId,
    firstName: data.firstName,
    lastName: data.lastName,
    responses,
  });
}

/**
 * Lists responses for a questionnaire.
 * @param {string} questionnaireId
 * @param {object} options - { page, limit, employeeId, fileName }
 */
export async function listResponses(questionnaireId, { page = 1, limit = 10, employeeId, fileName }) {
  const questionnaire = await questionnaireRepo.findById(questionnaireId);
  if (!questionnaire) {
    throw ApiError.notFound('Questionnaire not found');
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
  if (!response) throw ApiError.notFound('Response not found');

  const fileItem = response.responses.find(r => r.type === 'file' && r.answer?.storedName === fileId);
  if (!fileItem || !fileItem.answer) throw ApiError.notFound('File not found in this response');

  return { ...fileItem.answer, employeeId: response.employeeId };
}

/**
 * Gets a read stream for a file.
 */
export async function getFileStream(filePath) {
  if (!fs.existsSync(filePath)) {
    throw ApiError.notFound('File not found on disk');
  }
  return fs.createReadStream(filePath);
}

/**
 * Downloads all PDF files for a questionnaire as a ZIP.
 * @param {string} questionnaireId
 * @param {import('express').Response} res
 * @throws {ApiError} 404 if the form is unknown, or if there is nothing to archive.
 */
export async function downloadAllFiles(questionnaireId, res) {
  const questionnaire = await questionnaireRepo.findById(questionnaireId);
  if (!questionnaire) {
    throw ApiError.notFound('Questionnaire not found');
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
    throw ApiError.notFound('Questionnaire not found');
  }

  // Fetch all responses (up to a large limit)
  const { items } = await responseRepo.find({ questionnaireId }, 1, 50000);

  if (items.length === 0) {
    throw ApiError.notFound('No responses to export for this form');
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
    for (const question of questionnaire.questions) {
      const answerItem = response.responses?.find(r => r.question === question.text);
      if (!answerItem) {
        row[`q_${question._id}`] = '';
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
