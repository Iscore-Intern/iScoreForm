/**
 * Generates absolute link to the public form.
 * @param {string} id - The MongoDB ID of the form
 * @param {string} type - 'questionnaire' or 'prizeDraw'
 */
export function buildFormUrl(id, type) {
  const url = new URL('form.html', window.location.href);
  url.search = `?id=${id}&type=${type}`;
  return url.toString();
}
