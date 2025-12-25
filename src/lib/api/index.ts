/**
 * PIVT API SDK
 * 
 * @example
 * ```typescript
 * import PIVT from '@pivt/sdk';
 * 
 * const pivt = new PIVT('sk_live_...');
 * 
 * const deal = await pivt.deals.create({
 *   name: 'CloudMatrix Acquisition',
 *   total_consideration: 61_000_000_000,
 *   target_close: '2025-12-31'
 * });
 * ```
 */

export { PIVT, PIVTError } from './client';
export type { PIVTConfig } from './client';
export * from './types';

// Default export
import { PIVT } from './client';
export default PIVT;
