import { getButtons, getElement } from './dom.js';

// On small screens the calendar shows one month at a time: swipe or use the month tabs.
const mobileLayout = matchMedia('(max-width: 640px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// In this module, a month is its position in the semester, from 0 to 5.
let visibleMonth = 0;

const getGrid = () => getElement('calendar-grid');

export function isMobileLayout() {
  return mobileLayout.matches;
}

export function getVisibleMonth() {
  return visibleMonth;
}

/** @param {number} month */
function setVisibleMonth(month) {
  visibleMonth = month;
  getButtons('#month-tabs button').forEach((btn, i) => {
    btn.classList.toggle('active', i === month);
    btn.setAttribute('aria-pressed', String(i === month));
  });
}

/**
 * @param {HTMLElement} grid
 * @param {number} month
 */
function columnLeft(grid, month) {
  const columns = /** @type {HTMLCollectionOf<HTMLElement>} */ (grid.children);
  return columns[month].offsetLeft - columns[0].offsetLeft;
}

/**
 * @param {number} month
 * @param {{ smooth?: boolean }} [options]
 */
export function showMonth(month, { smooth = false } = {}) {
  const grid = getGrid();
  setVisibleMonth(month);
  grid.scrollTo({
    left: columnLeft(grid, month),
    behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant'
  });
}

export function scrollToToday() {
  document.querySelector('.day-row.today')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

export function bindMonthSwipe() {
  const grid = getGrid();
  grid.addEventListener('scroll', () => {
    if (!isMobileLayout() || grid.children.length < 2) return;
    const month = Math.round(grid.scrollLeft / columnLeft(grid, 1));
    if (month !== visibleMonth) setVisibleMonth(month);
  }, { passive: true });

  // Rotating the phone or resizing the window changes the width of the months.
  window.addEventListener('resize', () => {
    if (isMobileLayout() && grid.children.length > 0) showMonth(visibleMonth);
  });
}
