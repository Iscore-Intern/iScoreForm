/**
 * Forms travel in the URL, so a payload is untrusted input from whoever holds
 * the link. Everything decoded here is validated against a strict schema with
 * hard size caps before any of it reaches the render tree — a malformed or
 * hostile link must fail closed, never render partially.
 */

export const QUESTION_TYPES = ['short', 'long', 'multipleChoice', 'rating'];
export const ENTRY_METHODS = ['automatic', 'manual', 'questionnaire'];

const LIMITS = {
  encoded: 12000,
  title: 120,
  description: 500,
  prizeDetails: 500,
  questions: 50,
  questionText: 300,
  options: 20,
  optionText: 200,
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded) {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

const isString = (value, max) => typeof value === 'string' && value.length <= max;

/** Encodes a questionnaire built in the admin UI into a shareable payload. */
export function encodeQuestionnaire(form) {
  return toBase64Url(
    JSON.stringify({
      k: 'q',
      t: form.title,
      d: form.description || undefined,
      q: form.questions.map((question) => ({
        t: question.text,
        y: question.type,
        ...(question.type === 'multipleChoice' ? { o: question.options } : {}),
      })),
    }),
  );
}

/** Encodes a prize draw built in the admin UI into a shareable payload. */
export function encodePrizeDraw(form) {
  return toBase64Url(
    JSON.stringify({
      k: 'p',
      t: form.title,
      d: form.description || undefined,
      p: form.prizeDetails,
      m: form.entryMethod,
      s: form.startDate,
      e: form.endDate,
    }),
  );
}

function parseQuestionnaire(raw) {
  if (!isString(raw.t, LIMITS.title) || !raw.t.trim()) return null;
  if (raw.d !== undefined && !isString(raw.d, LIMITS.description)) return null;
  if (!Array.isArray(raw.q) || raw.q.length === 0 || raw.q.length > LIMITS.questions) return null;

  const questions = [];
  for (const [index, item] of raw.q.entries()) {
    if (!item || typeof item !== 'object') return null;
    if (!isString(item.t, LIMITS.questionText) || !item.t.trim()) return null;
    if (!QUESTION_TYPES.includes(item.y)) return null;

    let options = [];
    if (item.y === 'multipleChoice') {
      if (!Array.isArray(item.o) || item.o.length < 2 || item.o.length > LIMITS.options) return null;
      if (!item.o.every((option) => isString(option, LIMITS.optionText) && option.trim())) return null;
      options = item.o;
    }

    questions.push({ id: `q${index}`, text: item.t, type: item.y, options });
  }

  return { kind: 'questionnaire', title: raw.t, description: raw.d ?? '', questions };
}

function parsePrizeDraw(raw) {
  if (!isString(raw.t, LIMITS.title) || !raw.t.trim()) return null;
  if (raw.d !== undefined && !isString(raw.d, LIMITS.description)) return null;
  if (!isString(raw.p, LIMITS.prizeDetails) || !raw.p.trim()) return null;
  if (!ENTRY_METHODS.includes(raw.m)) return null;
  if (!isString(raw.s, 10) || !DATE_PATTERN.test(raw.s)) return null;
  if (!isString(raw.e, 10) || !DATE_PATTERN.test(raw.e)) return null;
  if (raw.e <= raw.s) return null;

  return {
    kind: 'prizeDraw',
    title: raw.t,
    description: raw.d ?? '',
    prizeDetails: raw.p,
    entryMethod: raw.m,
    startDate: raw.s,
    endDate: raw.e,
  };
}

/**
 * Decodes a link payload. Returns the validated form, or null for anything
 * oversized, malformed, or not matching the schema.
 */
export function decodeForm(encoded) {
  if (typeof encoded !== 'string' || !encoded || encoded.length > LIMITS.encoded) return null;

  let raw;
  try {
    raw = JSON.parse(fromBase64Url(encoded));
  } catch {
    return null;
  }

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

  if (raw.k === 'q') return parseQuestionnaire(raw);
  if (raw.k === 'p') return parsePrizeDraw(raw);
  return null;
}

/** Absolute link to the public form for a given payload. */
export function buildFormUrl(payload) {
  const url = new URL('form.html', window.location.href);
  url.search = `?d=${payload}`;
  return url.toString();
}
