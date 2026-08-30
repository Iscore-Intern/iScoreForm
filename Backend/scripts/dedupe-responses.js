/**
 * Reports — and optionally removes — duplicate questionnaire responses, so the
 * unique {questionnaireId, employeeId} index can be built.
 *
 * Mongoose builds that index on boot, but a collection that already holds
 * duplicates makes the build fail silently, leaving the rule unenforced. Run
 * this first. It is a dry run unless --apply is passed.
 *
 *   docker compose exec backend node scripts/dedupe-responses.js
 *   docker compose exec backend node scripts/dedupe-responses.js --apply
 *
 * The earliest response in each group is kept. Uploaded files belonging to the
 * removed responses are listed but never deleted — that call is the operator's.
 *
 * @module scripts/dedupe-responses
 */

import mongoose from 'mongoose';
import Questionnaire from '../src/modules/questionnaire/questionnaire.model.js';
import QuestionnaireResponse from '../src/modules/questionnaire-response/questionnaire-response.model.js';

const APPLY = process.argv.includes('--apply');

/**
 * Groups responses by form and employee, keeping only the groups with more
 * than one response. Sorted oldest-first inside each group.
 * @returns {Promise<Array<{ _id: object, docs: Array }>>}
 */
async function findDuplicateGroups() {
  return QuestionnaireResponse.aggregate([
    { $sort: { createdAt: 1, _id: 1 } },
    {
      $group: {
        _id: { questionnaireId: '$questionnaireId', employeeId: '$employeeId' },
        docs: {
          $push: {
            _id: '$_id',
            firstName: '$firstName',
            lastName: '$lastName',
            createdAt: '$createdAt',
            responses: '$responses',
          },
        },
        count: { $sum: 1 },
      },
    },
    { $match: { count: { $gt: 1 } } },
    { $sort: { count: -1 } },
  ]);
}

/** Collects the stored filenames attached to a response's file answers. */
function fileNames(doc) {
  return (doc.responses || [])
    .filter((item) => item.type === 'file' && item.answer?.storedName)
    .map((item) => item.answer.storedName);
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set');
  }

  await mongoose.connect(uri);
  console.log('connected to mongo');
  console.log(APPLY ? 'mode: APPLY (duplicates will be deleted)' : 'mode: dry run (nothing will be deleted)');
  console.log('');

  const groups = await findDuplicateGroups();

  if (groups.length === 0) {
    console.log('No duplicate responses found. The unique index can be built safely.');
    await mongoose.disconnect();
    return;
  }

  // Resolve form titles once so the report is readable.
  const formIds = [...new Set(groups.map((g) => String(g._id.questionnaireId)))];
  const forms = await Questionnaire.find({ _id: { $in: formIds } }).select('title').lean();
  const titleById = new Map(forms.map((form) => [String(form._id), form.title]));

  const toDelete = [];
  const orphanedFiles = [];

  for (const group of groups) {
    const { questionnaireId, employeeId } = group._id;
    const title = titleById.get(String(questionnaireId)) || '(form deleted)';
    const [keep, ...remove] = group.docs;

    console.log(`${title}  [${questionnaireId}]`);
    console.log(`  employee ${employeeId} — ${group.docs.length} responses`);
    console.log(`    KEEP   ${keep._id}  ${new Date(keep.createdAt).toISOString()}  ${keep.firstName} ${keep.lastName}`);

    for (const doc of remove) {
      const files = fileNames(doc);
      const suffix = files.length ? `  files: ${files.join(', ')}` : '';
      console.log(`    DELETE ${doc._id}  ${new Date(doc.createdAt).toISOString()}  ${doc.firstName} ${doc.lastName}${suffix}`);
      toDelete.push(doc._id);
      orphanedFiles.push(...files);
    }
    console.log('');
  }

  console.log(`${groups.length} duplicate group(s), ${toDelete.length} response(s) to remove.`);

  if (orphanedFiles.length > 0) {
    console.log('');
    console.log(`${orphanedFiles.length} uploaded file(s) belong to the removed responses and will be`);
    console.log('left on disk in uploads/. Review and delete them yourself if they are not needed:');
    for (const name of orphanedFiles) console.log(`  ${name}`);
  }

  if (!APPLY) {
    console.log('');
    console.log('Dry run — nothing was changed. Re-run with --apply to delete.');
    await mongoose.disconnect();
    return;
  }

  const result = await QuestionnaireResponse.deleteMany({ _id: { $in: toDelete } });
  console.log('');
  console.log(`deleted ${result.deletedCount} response(s)`);
  console.log('Restart the backend so Mongoose can build the unique index.');

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error('dedupe failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
