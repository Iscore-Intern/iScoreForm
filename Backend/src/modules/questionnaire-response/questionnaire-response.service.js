/**
 * Questionnaire Response service — business logic layer.
 * @module modules/questionnaire-response/questionnaire-response.service
 */

import fs from 'fs';
import path from 'path';
import ApiError from '../../utils/ApiError.js';
import * as questionnaireRepo from '../questionnaire/questionnaire.repository.js';
import * as responseRepo from './questionnaire-response.repository.js';

/**
 * Submits a response to a questionnaire.
 * @param {string} questionnaireId
 * @param {object} data - { employeeId, responses: [{ question, type, answer }] }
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
        // Rename file according to convention: {employeeId}_{questionId}_{timestamp}.pdf
        const ext = path.extname(file.originalname);
        const storedName = `${data.employeeId}_${question._id}_${Date.now()}${ext}`;
        const newPath = path.join(file.destination, storedName);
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
        } else {
          item.answer = responseItem.answer;
        }
        responses.push(item);
      }
    }
  }

  return responseRepo.create({ questionnaireId, employeeId: data.employeeId, responses });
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
      { 'responses.answer.storedName': { $regex: fileName, $options: 'i' } }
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

  return fileItem.answer;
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
