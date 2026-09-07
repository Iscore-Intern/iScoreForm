/**
 * MIRRORED FILE — Backend/src/shared/branching.js and
 * Frontend/src/shared/branching.js must stay byte-identical.
 * Run `npm run check:shared` from Backend/ after touching either.
 *
 * The backend build context is ./Backend and the frontend is a separate npm
 * package, so neither can import a repo-root shared module. Keeping this file
 * tiny and dependency-free is what makes the duplication safe.
 *
 * @module shared/branching
 */

/**
 * A question's stable identity.
 *
 * Questions carry a `key` that survives editing. Older questions have none, so
 * their `_id` stands in — and because responses written before `key` existed
 * already stored `questionId`, that derived key string-equals the stored id.
 * Legacy responses therefore reattach with no data migration.
 *
 * @param {object} question
 * @returns {string}
 */
export function questionKeyOf(question) {
  return question.key || String(question._id);
}

/**
 * Resolves a stored answer row to exactly one live question.
 *
 * Identity wins: a stored key or id that names a live question is definitive.
 * A stored identity that names *nothing* on the form is treated as absent
 * rather than as a miss — that is how a response orphaned by an edit (which
 * re-mints question `_id`s) finds its way back by text.
 *
 * Rows are resolved once rather than filtered per question, so two questions
 * sharing the same text cannot both claim the same row.
 *
 * @param {Array<object>} questions
 * @returns {(row: { key: string|null, text: string }) => object|null}
 */
export function buildRowResolver(questions) {
  const byIdentity = new Map();
  const byText = new Map();

  for (const question of questions) {
    byIdentity.set(questionKeyOf(question), question);
    byIdentity.set(String(question._id), question);
    if (!byText.has(question.text)) byText.set(question.text, question);
  }

  return (row) => {
    if (row.key && byIdentity.has(row.key)) return byIdentity.get(row.key);
    return byText.get(row.text) || null;
  };
}
