/**
 * Vitest setup — src/tests/setup.js (Sprint 2)
 *
 * Runs before every test file.
 */
import '@testing-library/jest-dom';
import {cleanup} from '@testing-library/react';
import {afterEach} from 'vitest';

// Explicitly unmount between tests even when a worker runs multiple suites.
afterEach(cleanup);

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
