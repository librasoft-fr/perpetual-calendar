/**
 * createElement('p', 'note', 'Some ', link): children are texts or elements.
 * @template {keyof HTMLElementTagNameMap} Tag
 * @param {Tag} tag
 * @param {string} [className]
 * @param {...(string | Node)} children
 * @returns {HTMLElementTagNameMap[Tag]}
 */
export function createElement(tag, className, ...children) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children);
  return element;
}

/**
 * An element of index.html, which must exist.
 * @param {string} id
 * @returns {HTMLElement}
 */
export function getElement(id) {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element: #${id}`);
  return element;
}

/**
 * @param {string} selector
 * @returns {NodeListOf<HTMLButtonElement>}
 */
export function getButtons(selector) {
  return document.querySelectorAll(selector);
}
