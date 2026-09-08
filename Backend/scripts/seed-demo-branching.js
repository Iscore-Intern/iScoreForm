/**
 * Seeds a demo questionnaire that uses a conditional show-when rule, plus
 * responses that exercise every branch of it. Re-running replaces the
 * previous demo rather than stacking another one up.
 *
 *   docker compose exec backend node scripts/seed-demo-branching.js
 *   docker compose exec backend node scripts/seed-demo-branching.js --remove
 *
 * The form: "Are you married?" gates three follow-ups (how many kids, your
 * partner's name, whether they attend our nursery), and that last one gates a
 * fourth - "which nursery?" - so a chain has to hold across two hops
 * (q5 depends on q4 depends on q1) before it counts as answered.
 *
 * Four response groups exercise four different paths:
 *   - married, kids in our nursery      -> everything down the chain is shown
 *   - married, kids NOT in our nursery  -> the chain breaks at q4, so q5 hides
 *                                          despite q1 being "Yes"
 *   - unmarried                          -> the whole chain hides at the root
 *   - legacy (pre-branching shape)       -> no questionKey, no questionId, no
 *                                          hiddenQuestionKeys at all - the
 *                                          same shape every response had
 *                                          before this feature existed, to
 *                                          prove the text fallback still
 *                                          resolves them correctly
 *
 * @module scripts/seed-demo-branching
 */

import mongoose from 'mongoose';
import Questionnaire from '../src/modules/questionnaire/questionnaire.model.js';
import QuestionnaireResponse from '../src/modules/questionnaire-response/questionnaire-response.model.js';

/** Title used to find and replace a previous run's demo. */
const DEMO_TITLE = 'Family Benefits Enrollment (demo)';

const MARRIED_NURSERY_YES = 12;
const MARRIED_NURSERY_NO = 8;
const UNMARRIED = 15;
/** Pre-branching shape: no questionKey/questionId/hiddenQuestionKeys at all. */
const LEGACY = 5;

const FIRST_NAMES = [
  'Nour', 'Omar', 'Salma', 'Youssef', 'Mariam', 'Ahmed', 'Habiba', 'Karim',
  'Farida', 'Mostafa', 'Yara', 'Hassan', 'Menna', 'Tarek', 'Nada', 'Amr',
  'Dina', 'Khaled', 'Rana', 'Sherif', 'Aya', 'Ziad', 'Hana', 'Mahmoud',
  'Laila', 'Seif', 'Malak', 'Adham', 'Sara', 'Ali', 'Jana', 'Mazen',
  'Reem', 'Hazem', 'Nourhan', 'Bassel', 'Rowan', 'Fady', 'Alia', 'Marwan',
];
const LAST_NAMES = [
  'Hassan', 'Adel', 'Fouad', 'Said', 'Mahmoud', 'Ibrahim', 'Kamal', 'Zaki',
  'Naguib', 'Sobhy', 'Rashad', 'Farouk', 'Halim', 'Wagdy', 'Mansour', 'Shafik',
  'Ezzat', 'Lotfy', 'Sami', 'Gaber', 'Refaat', 'Nabil', 'Yassin', 'Hegazy',
  'Salem', 'Darwish', 'Abdallah', 'Rizk', 'Tawfik', 'Anwar', 'Badawy', 'Helmy',
];
const NURSERIES = ['Little Steps', 'Bright Beginnings', 'Sunshine Corner'];
const REMARKS = [
  'Would love a nursery discount for a second child.',
  'Everything about enrollment was clear, thanks.',
  'Please add weekend drop-off options.',
  'No complaints, the process was smooth.',
];

// Fixed seed keeps the demo identical run to run, so a chart that changes
// shape means the code changed, not the data.
let seed = 20260908;
function rand() {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
}
function pick(list) {
  return list[Math.floor(rand() * list.length)];
}
function nameFor(index) {
  return {
    first: FIRST_NAMES[(index * 7) % FIRST_NAMES.length],
    last: LAST_NAMES[(index * 11) % LAST_NAMES.length],
  };
}

/**
 * The six questions, in the order the array-index and page rules require:
 * a showIf may only point at a strictly earlier question, at or before its
 * own page. Q1 and Q6 carry no rule - a form needs at least one such
 * question, since a respondent who hides everything must still see something.
 */
const QUESTIONS = [
  { key: 'q1', text: 'Are you married?', type: 'multipleChoice', isRequired: true, pageNumber: 1, options: ['Yes', 'No'] },
  { key: 'q2', text: 'How many kids do you have?', type: 'number', isRequired: true, pageNumber: 1, showIf: { questionKey: 'q1', values: ['Yes'] } },
  { key: 'q3', text: "What is your partner's name?", type: 'short', isRequired: false, pageNumber: 1, showIf: { questionKey: 'q1', values: ['Yes'] } },
  { key: 'q4', text: 'Do your kids attend our nursery?', type: 'multipleChoice', isRequired: true, pageNumber: 2, options: ['Yes', 'No'], showIf: { questionKey: 'q1', values: ['Yes'] } },
  { key: 'q5', text: 'Which nursery?', type: 'short', isRequired: false, pageNumber: 2, showIf: { questionKey: 'q4', values: ['Yes'] } },
  { key: 'q6', text: 'Anything else we should know?', type: 'short', isRequired: false, pageNumber: 2 },
];

/**
 * One person's answers for a given branch. `hidden` lists the keys of
 * questions this respondent never saw - recorded the same way the server
 * records it at submit time, not recomputed from the form's current rules.
 */
function buildGroup({ count, married, nurseryYes, skipQ3Every, skipQ5First, fillQ6Every, byId }) {
  const responses = [];
  for (let index = 0; index < count; index += 1) {
    const items = [];
    const hidden = [];
    const byKey = Object.fromEntries(QUESTIONS.map((q) => [q.key, q]));
    const add = (key, question, answer) => {
      const item = { question: question.text, type: question.type, answer };
      if (byId) {
        item.questionId = question._id;
        item.questionKey = key;
      }
      items.push(item);
    };

    add('q1', byKey.q1, married ? 'Yes' : 'No');

    if (!married) {
      hidden.push('q2', 'q3', 'q4', 'q5');
    } else {
      add('q2', byKey.q2, 1 + (index % 4));

      if (!(skipQ3Every && index % skipQ3Every === 0)) {
        const partner = nameFor(index + 100);
        add('q3', byKey.q3, `${partner.first} ${partner.last}`);
      } // else: shown but left blank - no row, nothing to record as hidden

      add('q4', byKey.q4, nurseryYes ? 'Yes' : 'No');

      if (!nurseryYes) {
        hidden.push('q5'); // the chain breaks here even though q1 was "Yes"
      } else if (!(skipQ5First && index < skipQ5First)) {
        add('q5', byKey.q5, pick(NURSERIES));
      } // else: shown but left blank
    }

    if (fillQ6Every && index % fillQ6Every === 0) {
      add('q6', byKey.q6, pick(REMARKS));
    }

    const { first, last } = nameFor(index);
    responses.push({ first, last, items, hidden: byId ? hidden : [] });
  }
  return responses;
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set');
  }

  await mongoose.connect(uri);
  console.log('connected to mongo');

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
    description: 'A sample questionnaire with a two-hop show-when chain: married -> kids in our nursery -> which one.',
    pages: [
      { pageNumber: 1, title: 'About you', description: '' },
      { pageNumber: 2, title: 'Nursery', description: '' },
    ],
    questions: QUESTIONS,
    endDate,
    status: 'published',
  });

  // Re-read the question subdocuments so `byId` groups can stamp the real _id
  // alongside the literal key, matching exactly what submitResponse writes.
  const savedByKey = Object.fromEntries(form.questions.map((q) => [q.key, q]));
  const withRealQuestions = (group) =>
    group.map(({ first, last, items, hidden }) => ({
      first,
      last,
      hidden,
      items: items.map((item) => {
        if (!item.questionKey) return item;
        const saved = savedByKey[item.questionKey];
        return { ...item, questionId: saved._id };
      }),
    }));

  const groups = [
    ...withRealQuestions(
      buildGroup({
        count: MARRIED_NURSERY_YES, married: true, nurseryYes: true,
        skipQ3Every: 3, skipQ5First: 2, fillQ6Every: 2, byId: true,
      }),
    ).map((r) => ({ ...r, tag: 'married-nursery-yes' })),
    ...withRealQuestions(
      buildGroup({
        count: MARRIED_NURSERY_NO, married: true, nurseryYes: false,
        skipQ3Every: 3, fillQ6Every: 2, byId: true,
      }),
    ).map((r) => ({ ...r, tag: 'married-nursery-no' })),
    ...withRealQuestions(
      buildGroup({ count: UNMARRIED, married: false, fillQ6Every: 2, byId: true }),
    ).map((r) => ({ ...r, tag: 'unmarried' })),
    // Legacy shape: no questionKey, no questionId, no hidden bookkeeping -
    // exactly what every response looked like before this feature existed.
    ...withRealQuestions(
      buildGroup({
        count: LEGACY, married: true, nurseryYes: true,
        skipQ3Every: 0, fillQ6Every: 1, byId: false,
      }),
    ).map((r) => ({ ...r, tag: 'legacy' })),
  ];

  const total = groups.length;
  const created = groups.map((group, index) => {
    const answeredAt = new Date(Date.now() - (total - index) * 3 * 60 * 60 * 1000);
    const doc = {
      questionnaireId: form._id,
      employeeId: `EG-${30001 + index}`,
      firstName: group.first,
      lastName: group.last,
      responses: group.items,
      createdAt: answeredAt,
      updatedAt: answeredAt,
    };
    // Only set hiddenQuestionKeys for non-legacy groups - an absent field
    // (rather than an explicit []) is what a genuinely pre-feature response
    // looks like, though both read identically as "nothing was hidden".
    if (group.tag !== 'legacy') doc.hiddenQuestionKeys = group.hidden;
    return doc;
  });

  await QuestionnaireResponse.insertMany(created);

  const counts = created.reduce((acc, doc, i) => {
    const tag = groups[i].tag;
    acc[tag] = (acc[tag] || 0) + 1;
    return acc;
  }, {});

  console.log('');
  console.log(`seeded "${DEMO_TITLE}"`);
  console.log(`  form id:   ${form._id}`);
  console.log(`  responses: ${total}`);
  Object.entries(counts).forEach(([tag, n]) => console.log(`    ${tag.padEnd(20)} ${n}`));
  console.log('');
  console.log('  expected dashboard numbers (charted questions only - q3/q5/q6 are "short" and excluded):');
  console.log('    q1 multipleChoice   answered=40 shown=40 notShown=0   Yes=25 No=15');
  console.log('    q2 number           answered=25 shown=25 notShown=15  (hidden for the 15 unmarried)');
  console.log('    q4 multipleChoice   answered=25 shown=25 notShown=15  Yes=17 No=8');
  console.log('  q3/q5/q6 do not chart, but their export column should show "Not shown" for hidden rows:');
  console.log('    q5 hidden for the 8 married-nursery-no + 15 unmarried = 23 "Not shown" cells');
  console.log('');
  console.log('  dashboard: http://localhost:5173/dashboard/' + form._id);
  console.log('  responses: http://localhost:5173/responses/' + form._id);
  console.log('  edit:      http://localhost:5173/questionnaire/' + form._id + '/edit');
  console.log('  form:      http://localhost:5173/form.html?id=' + form._id + '&type=questionnaire');
  console.log('  endpoint:  http://localhost:3000/api/forms/' + form._id + '/dashboard');
  console.log('  export:    http://localhost:3000/api/questionnaires/' + form._id + '/responses/export');

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error('seed failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
