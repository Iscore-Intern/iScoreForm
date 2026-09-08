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

/**
 * Decides which questions are visible given a set of submitted answers.
 *
 * A question with a `showIf` rule is visible only if its source question
 * (which the rule requires to be `multipleChoice` and to come earlier in the
 * form) was answered with one of the listed values. A rule chain ANDs for
 * free: if the source is itself hidden, this question is hidden too.
 *
 * One top-down pass is enough because authoring validation only allows a rule
 * to reference a strictly earlier question, so by the time a question is
 * reached its source's visibility has already been decided.
 *
 * Every failure mode below (a deleted source, a source retyped away from
 * multipleChoice, or — should validation ever be bypassed — a rule pointing
 * at a question not yet seen) resolves to **visible**. Fail-open is
 * deliberate: a broken rule must never silently swallow a question and every
 * future answer submitted for it. A correctly authored form can never reach
 * these branches; they exist for data that predates or bypasses validation.
 *
 * @param {Array<object>} questions - In form order.
 * @param {Map<string, *>} answersByKey - Submitted answer keyed by questionKeyOf().
 * @returns {Map<string, boolean>} Visibility keyed by questionKeyOf().
 */
export function computeVisibility(questions, answersByKey) {
  const visibility = new Map();
  const seen = new Map(); // Questions processed so far, keyed by their key.

  for (const question of questions) {
    const key = questionKeyOf(question);
    const rule = question.showIf;
    const values = rule && rule.values;

    let visible = true;

    if (rule && Array.isArray(values) && values.length > 0) {
      const source = seen.get(rule.questionKey);

      if (!source || source.type !== 'multipleChoice' || !visibility.has(rule.questionKey)) {
        // Fail open — see the function comment.
        visible = true;
      } else if (visibility.get(rule.questionKey) === false) {
        // The source is itself hidden — this is how chains AND together.
        visible = false;
      } else {
        const answer = answersByKey.get(rule.questionKey);
        visible =
          answer !== undefined && answer !== null && answer !== '' && values.includes(String(answer));
      }
    }

    visibility.set(key, visible);
    seen.set(key, question);
  }

  return visibility;
}
