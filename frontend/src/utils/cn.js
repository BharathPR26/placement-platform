/**
 * src/utils/cn.js — class name helper
 *
 * Joins truthy class name strings. Avoids a dependency on clsx for now.
 *
 * @param {...(string|undefined|null|false)} classes
 * @returns {string}
 */
export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}
