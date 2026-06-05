import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// When globals: false, @testing-library/react does not auto-register cleanup,
// so we must manually unmount the component tree after each test to prevent multiple renders within the same file from polluting each other.
afterEach(() => cleanup());
