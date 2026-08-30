/**
 * Recently Deleted: the retention window a deleted form sits in before it is
 * removed for good, and the sweep that eventually removes it.
 *
 * Deleting a form does not destroy anything. It sets `deletedAt`, which takes
 * the form out of the list and stops its public link accepting anything new,
 * while leaving the form and its answers readable so the creator can still
 * export them or change their mind. Only once the window has passed does the
 * sweep delete the form, its responses or entries, and their uploaded files.
 *
 * @module modules/forms/forms.retention
 */

import fs from 'fs';
import path from 'path';
import * as questionnaireRepo from '../questionnaire/questionnaire.repository.js';
import * as prizeDrawRepo from '../prize-draw/prize-draw.repository.js';
import * as responseRepo from '../questionnaire-response/questionnaire-response.repository.js';
import * as entryRepo from '../prize-draw-entry/prize-draw-entry.repository.js';

/** How long a deleted form stays recoverable. */
export const RETENTION_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

/** When a form deleted at `deletedAt` will be removed for good. */
export function purgeDateFor(deletedAt) {
  return new Date(new Date(deletedAt).getTime() + RETENTION_DAYS * DAY_MS);
}

/**
 * Whole days left before a deleted form is purged. Never negative, and never
 * rounded down to zero while the form is still here — a form in its final
 * hours should read "1 day left", not "0 days left".
 * @param {Date|string} deletedAt
 * @returns {number}
 */
export function daysLeftFor(deletedAt) {
  const remaining = purgeDateFor(deletedAt).getTime() - Date.now();
  if (remaining <= 0) return 0;
  return Math.max(1, Math.ceil(remaining / DAY_MS));
}

/**
 * Deletes a file, ignoring one that is already gone.
 * @param {string} filePath
 */
function removeFile(filePath) {
  if (!filePath) return;
  try {
    fs.unlinkSync(filePath);
  } catch {
    // Already deleted, or never written — nothing to do.
  }
}

/** Resolves a stored banner URL (/uploads/banners/x.png) to a path on disk. */
function bannerPathFor(imageBanner) {
  if (!imageBanner) return null;
  const name = path.basename(imageBanner);
  if (!name || name === '.' || name === '..') return null;
  return path.join(process.cwd(), 'uploads', 'banners', name);
}

/**
 * Permanently removes one questionnaire: its responses, the files those
 * responses uploaded, its banner, and finally the form itself.
 * @param {object} questionnaire - A lean questionnaire document.
 * @returns {Promise<{ responses: number, files: number }>}
 */
async function purgeQuestionnaire(questionnaire) {
  const id = String(questionnaire._id);
  const responses = await responseRepo.findAllForQuestionnaire(id);

  let files = 0;
  for (const response of responses) {
    for (const item of response.responses || []) {
      if (item.type === 'file' && item.answer?.path) {
        removeFile(item.answer.path);
        files += 1;
      }
    }
  }

  const removed = await responseRepo.deleteAllForQuestionnaire(id);
  removeFile(bannerPathFor(questionnaire.imageBanner));
  await questionnaireRepo.hardDelete(id);

  return { responses: removed, files };
}

/**
 * Permanently removes one prize draw and its entries.
 *
 * Entries of a questionnaire-gated draw point at responses stored under the
 * questionnaire itself; those belong to that questionnaire's own lifecycle and
 * are left alone.
 *
 * @param {object} draw - A lean prize draw document.
 * @returns {Promise<{ entries: number }>}
 */
async function purgePrizeDraw(draw) {
  const id = String(draw._id);
  const entries = await entryRepo.deleteAllForPrizeDraw(id);
  await prizeDrawRepo.hardDelete(id);
  return { entries };
}

/**
 * Removes every form whose retention window has run out.
 *
 * Called when the forms lists are read and once at start-up, which is often
 * enough without a scheduler: a form only overstays its window if nobody opens
 * the app at all, and it is removed the moment somebody does.
 *
 * @returns {Promise<{ forms: number, responses: number, entries: number, files: number }>}
 */
export async function purgeExpired() {
  const cutoff = new Date(Date.now() - RETENTION_DAYS * DAY_MS);
  const summary = { forms: 0, responses: 0, entries: 0, files: 0 };

  const [questionnaires, draws] = await Promise.all([
    questionnaireRepo.findPurgeable(cutoff),
    prizeDrawRepo.findPurgeable(cutoff),
  ]);

  for (const questionnaire of questionnaires) {
    try {
      const result = await purgeQuestionnaire(questionnaire);
      summary.forms += 1;
      summary.responses += result.responses;
      summary.files += result.files;
    } catch (error) {
      // One unremovable form must not stop the rest of the sweep, and it will
      // be picked up again on the next pass.
      console.error(`Retention sweep failed for questionnaire ${questionnaire._id}:`, error.message);
    }
  }

  for (const draw of draws) {
    try {
      const result = await purgePrizeDraw(draw);
      summary.forms += 1;
      summary.entries += result.entries;
    } catch (error) {
      console.error(`Retention sweep failed for prize draw ${draw._id}:`, error.message);
    }
  }

  return summary;
}

/**
 * Everything currently in Recently Deleted, both form types together, with the
 * time each has left. Sweeps first so an expired form is never listed as
 * recoverable.
 *
 * @returns {Promise<Array<object>>} Newest deletion first.
 */
export async function listDeletedForms() {
  await purgeExpired();

  const [questionnaires, draws] = await Promise.all([
    questionnaireRepo.findDeleted(),
    prizeDrawRepo.findDeleted(),
  ]);

  const shape = (form, formType) => ({
    _id: form._id,
    title: form.title,
    status: form.status,
    createdAt: form.createdAt,
    endDate: form.endDate,
    deletedAt: form.deletedAt,
    purgesAt: purgeDateFor(form.deletedAt),
    daysLeft: daysLeftFor(form.deletedAt),
    formType,
  });

  return [
    ...questionnaires.map((q) => shape(q, q.formType || 'standard')),
    ...draws.map((d) => shape(d, 'prizeDraw')),
  ].sort((a, b) => new Date(b.deletedAt) - new Date(a.deletedAt));
}
