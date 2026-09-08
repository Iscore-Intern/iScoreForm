/**
 * Rewrites any questionnaire with a legacy `formType` (e.g. `'survey'`) back
 * to `'standard'`, now that the survey form type has been removed.
 *
 * A legacy document can never trip the narrowed `formType` enum on its own —
 * update-validators only check paths present in the update, and nothing calls
 * `doc.save()` on Questionnaire — so this script is hygiene, not a blocker,
 * and can run at any time. It is a dry run unless --apply is passed.
 *
 *   docker compose exec backend node scripts/normalize-form-types.js
 *   docker compose exec backend node scripts/normalize-form-types.js --apply
 *
 * @module scripts/normalize-form-types
 */

import mongoose from 'mongoose';
import Questionnaire from '../src/modules/questionnaire/questionnaire.model.js';

const APPLY = process.argv.includes('--apply');

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set');
  }

  await mongoose.connect(uri);
  console.log('connected to mongo');
  console.log(APPLY ? 'mode: APPLY (legacy form types will be rewritten)' : 'mode: dry run (nothing will be changed)');
  console.log('');

  const legacy = await Questionnaire.find({ formType: { $ne: 'standard' } }).select('title formType').lean();

  if (legacy.length === 0) {
    console.log('No legacy form types found. Nothing to do.');
    await mongoose.disconnect();
    return;
  }

  for (const form of legacy) {
    console.log(`${form.title}  [${form._id}]  formType: ${form.formType}`);
  }

  console.log('');
  console.log(`${legacy.length} form(s) to normalize to 'standard'.`);

  if (!APPLY) {
    console.log('');
    console.log('Dry run — nothing was changed. Re-run with --apply to update.');
    await mongoose.disconnect();
    return;
  }

  const result = await Questionnaire.updateMany(
    { formType: { $ne: 'standard' } },
    { $set: { formType: 'standard' } },
  );
  console.log('');
  console.log(`updated ${result.modifiedCount} form(s)`);

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error('normalize failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
