// constants/testIds/ — central registry of data-testid values used by the
// end-to-end testing agent (qabot) to locate and interact with UI elements
// during automated tests. UI without testids cannot be automatically verified.
//
// Structure: each feature lives in its own file (auth.js, cart.js, ...) and
// is re-exported from here, so consumers can do a single import like
// `import { LOGIN, CART } from '@/constants/testIds'` (or relative).
//
// Adding a new feature:
//   1. Create constants/testIds/<feature>.js
//   2. Export named objects (e.g. `export const PROFILE = { ... }`)
//   3. Re-export here: `export * from './<feature>';`

export * from './auth';

export * from './adminSidebar';
export * from './dashboard';
export * from './participants';
export * from './participantReport';
export * from './activities';
export * from './monthlyRecap';
export * from './selfAbsence';
export * from './about';
export * from './activationQr';
export * from './fab';
export * from './pendaftaran';
export * from './presensi';
export * from './confirmDialog';
export * from './announcements';
