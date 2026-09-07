/**
 * Seeds a demo questionnaire that uses every question type the dashboard
 * charts, plus responses to fill it. Re-running replaces the previous demo
 * rather than stacking another one up.
 *
 *   docker compose exec backend node scripts/seed-demo-questionnaire.js
 *   docker compose exec backend node scripts/seed-demo-questionnaire.js --remove
 *
 * Some responses are written deliberately WITHOUT a questionId, the way every
 * response looked before that field existed. The dashboard has to fall back to
 * matching those on question text and add them to the id-matched ones — if it
 * ever reports only half the answers while the total stays right, that merge
 * is what broke.
 *
 * @module scripts/seed-demo-questionnaire
 */

import mongoose from 'mongoose';
import Questionnaire from '../src/modules/questionnaire/questionnaire.model.js';
import QuestionnaireResponse from '../src/modules/questionnaire-response/questionnaire-response.model.js';

/** Title used to find and replace a previous run's demo. */
const DEMO_TITLE = 'Workplace Experience Check-in (demo)';
const RESPONSE_COUNT = 45;
/** How many of those are written the pre-questionId way. */
const LEGACY_COUNT = 15;

const OFFICES = ['Cairo HQ', 'Alexandria', 'Remote'];
const BENEFITS = ['Medical cover', 'Gym membership', 'Learning budget', 'Transport allowance'];
const SCALE_VALUES = ['very_happy', 'happy', 'neutral', 'not_happy', 'very_unhappy'];

const FIRST_NAMES = [
  'Nour', 'Omar', 'Salma', 'Youssef', 'Mariam', 'Ahmed', 'Habiba', 'Karim',
  'Farida', 'Mostafa', 'Yara', 'Hassan', 'Menna', 'Tarek', 'Nada', 'Amr',
  'Dina', 'Khaled', 'Rana', 'Sherif', 'Aya', 'Ziad', 'Hana', 'Mahmoud',
];

const LAST_NAMES = [
  'Hassan', 'Adel', 'Fouad', 'Said', 'Mahmoud', 'Ibrahim', 'Kamal', 'Zaki',
  'Naguib', 'Sobhy', 'Rashad', 'Farouk', 'Halim', 'Wagdy', 'Mansour', 'Shafik',
];

const REMARKS = [
  'More flexibility on remote days would help.',
  'The learning budget is great, the approval flow is not.',
  'Happy overall, just need clearer priorities.',
  'Parking is the single biggest daily annoyance.',
];

/** The eight questions. The last two are never charted — they prove the exclusion. */
const QUESTIONS = [
  { text: 'Which office do you work from?', type: 'multipleChoice', isRequired: true, options: OFFICES },
  { text: 'Which benefits do you actually use?', type: 'checkbox', isRequired: false, options: BENEFITS },
  { text: 'How well does your manager support you?', type: 'rating', isRequired: true, options: [] },
  { text: 'How happy are you at work right now?', type: 'scale', isRequired: true, options: [] },
  { text: 'How many years have you been with us?', type: 'number', isRequired: false, options: [] },
  { text: 'When did you last take annual leave?', type: 'date', isRequired: true, options: [] },
  { text: 'Anything you would change?', type: 'short', isRequired: false, options: [] },
  { text: 'Attach anything you want us to see', type: 'file', isRequired: false, options: [] },
];

// A fixed seed keeps the demo identical run to run, so a chart that changes
// shape means the code changed, not the data.
let seed = 20260907;
function rand() {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
}
function pick(list) {
  return list[Math.floor(rand() * list.length)];
}

/**
 * Months back from today for the "last annual leave" answer. Deliberately
 * skips three months back so the histogram has a gap to fill in.
 */
function leaveDate(index) {
  const monthsBack = [1, 2, 4, 5, 6][index % 5];
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() - monthsBack);
  date.setDate(1 + (index % 26));
  return date.toISOString();
}

/** One person's answers. `withIds` decides whether questionId is stamped on. */
function buildResponses(questions, index, withIds) {
  const byType = Object.fromEntries(questions.map((question) => [question.type, question]));
  const items = [];

  const add = (question, answer) => {
    const item = { question: question.text, type: question.type, answer };
    if (withIds) item.questionId = question._id;
    items.push(item);
  };

  add(byType.multipleChoice, pick(OFFICES));

  // Every fifth person ticks nothing at all, and every seventh skips the
  // question outright — an empty array still counts as answered, a missing
  // item does not.
  if (index % 7 !== 0) {
    const ticked = index % 5 === 0 ? [] : BENEFITS.filter(() => rand() > 0.5);
    add(byType.checkbox, ticked);
  }

  add(byType.rating, 1 + Math.floor(rand() * 5));
  add(byType.scale, pick(SCALE_VALUES));

  // Optional, so roughly a third of people leave it blank.
  if (index % 3 !== 0) {
    add(byType.number, Math.floor(rand() * 18));
  }

  add(byType.date, leaveDate(index));

  if (index % 4 === 0) {
    add(byType.short, pick(REMARKS));
  }

  return items;
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set');
  }

  await mongoose.connect(uri);
  console.log('connected to mongo');

  // Clear any previous demo so the script can be run repeatedly.
  const existing = await Questionnaire.find({ title: DEMO_TITLE }).lean();
  if (existing.length > 0) {
    const ids = existing.map((form) => form._id);
    const removed = await QuestionnaireResponse.deleteMany({ questionnaireId: { $in: ids } });
    await Questionnaire.deleteMany({ _id: { $in: ids } });
    console.log(`removed ${existing.length} previous demo form(s) and ${removed.deletedCount} response(s)`);
  }

  if (process.argv.includes('--remove')) {
    console.log('demo removed; nothing seeded');
    await mongoose.disconnect();
    return;
  }

  const endDate = new Date();
  endDate.setMonth(endDate.getMonth() + 1);

  const form = await Questionnaire.create({
    title: DEMO_TITLE,
    description: 'A sample questionnaire covering every question type the dashboard charts.',
    questions: QUESTIONS,
    endDate,
    status: 'published',
  });

  const created = [];
  for (let index = 0; index < RESPONSE_COUNT; index += 1) {
    const first = FIRST_NAMES[(index * 7) % FIRST_NAMES.length];
    const last = LAST_NAMES[(index * 11) % LAST_NAMES.length];
    const answeredAt = new Date(Date.now() - (RESPONSE_COUNT - index) * 3 * 60 * 60 * 1000);

    created.push({
      questionnaireId: form._id,
      employeeId: `EG-${20001 + index}`,
      firstName: first,
      lastName: last,
      responses: buildResponses(form.questions, index, index >= LEGACY_COUNT),
      createdAt: answeredAt,
      updatedAt: answeredAt,
    });
  }

  await QuestionnaireResponse.insertMany(created);

  console.log('');
  console.log(`seeded "${DEMO_TITLE}"`);
  console.log(`  form id:   ${form._id}`);
  console.log(`  questions: ${QUESTIONS.length} (6 charted, 2 text/file that are not)`);
  console.log(`  responses: ${created.length}, of which ${LEGACY_COUNT} carry no questionId`);
  console.log('');
  console.log('  dashboard: http://localhost:5173/dashboard/' + form._id);
  console.log('  responses: http://localhost:5173/responses/' + form._id);
  console.log('  form:      http://localhost:5173/form.html?id=' + form._id + '&type=questionnaire');
  console.log('  endpoint:  http://localhost:3000/api/forms/' + form._id + '/dashboard');

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error('seed failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
