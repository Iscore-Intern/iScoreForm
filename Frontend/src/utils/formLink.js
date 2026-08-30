/**
 * Generates an absolute link to the public form.
 *
 * The path is anchored to the site root rather than resolved against whatever
 * page you happen to be on. Resolving it relatively used to work only because
 * every screen showing a share link sat at the top level; from a nested route
 * like /form/questionnaire/:id it produced
 * `/form/questionnaire/form.html?...`, which loads the app instead of the
 * form and reports the link as out of date.
 *
 * @param {string} id - The MongoDB ID of the form
 * @param {string} type - 'questionnaire' or 'prizeDraw'
 * @returns {string}
 */
export function buildFormUrl(id, type) {
  const url = new URL('/form.html', window.location.origin);
  url.searchParams.set('id', id);
  url.searchParams.set('type', type);
  return url.toString();
}
