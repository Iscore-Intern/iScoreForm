/**
 * Editor-only helpers for the show-if rule UI. This is NOT the mirrored
 * evaluator — see `shared/branching.js` for `computeVisibility` and friends,
 * which must stay byte-identical to the backend copy. This file is free to
 * change.
 */

const sourceOptionValues = (source) =>
  (source.options || []).map((option) => (option.value || '').trim()).filter(Boolean);

/**
 * Drops a question's `showIf` rule once it points at something that no
 * longer makes sense: the source question was deleted, retyped away from
 * `multipleChoice`, or moved to a later page than the question depending on
 * it. Individual values that no longer name one of the source's options are
 * dropped too, and if that empties the rule, the whole rule goes.
 *
 * Deliberately NOT called on every keystroke — an option *rename* (typing
 * "Yes" then backspacing) would otherwise nuke the rule before the author
 * finishes typing. Callers only run this after a structural edit (a question
 * removed, a type or page change, an option removed). A rename that breaks a
 * rule is instead caught at save time by validateQuestionnaire.
 *
 * @param {Array<object>} questions
 * @returns {{ questions: Array<object>, dropped: Array<{ text: string, reason: string }> }}
 */
export function pruneBranching(questions) {
  const byKey = new Map(questions.map((question) => [question.key, question]));
  const dropped = [];
  let changed = false;

  const nextQuestions = questions.map((question) => {
    const rule = question.showIf;
    if (!rule) return question;

    const source = byKey.get(rule.questionKey);
    let reason = null;

    if (!source) {
      reason = 'sourceDeleted';
    } else if (source.type !== 'multipleChoice') {
      reason = 'sourceNotMultipleChoice';
    } else if ((source.pageNumber || 1) > (question.pageNumber || 1)) {
      reason = 'sourcePageMoved';
    }

    if (reason) {
      changed = true;
      dropped.push({ text: question.text || '', reason });
      return { ...question, showIf: null };
    }

    const validValues = sourceOptionValues(source);
    const keptValues = (rule.values || []).filter((value) => validValues.includes(value));

    if (keptValues.length === 0) {
      changed = true;
      dropped.push({ text: question.text || '', reason: 'optionRemoved' });
      return { ...question, showIf: null };
    }

    if (keptValues.length !== rule.values.length) {
      changed = true;
      return { ...question, showIf: { ...rule, values: keptValues } };
    }

    return question;
  });

  return { questions: changed ? nextQuestions : questions, dropped };
}
