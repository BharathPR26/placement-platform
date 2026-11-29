/**
 * Vitest setup — src/tests/setup.js
 *
 * Runs before every test file. Add global mocks and polyfills here.
 */

// jsdom doesn't implement matchMedia; mock it so layout code doesn't throw.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});
