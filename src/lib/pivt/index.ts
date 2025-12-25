/**
 * PIVT Core Library
 * Central export for all PIVT modules and services
 */

// Core modules
export * from '../core';

// Event sourcing
export * from '../events';

// Audit trail
export * from '../audit';

// Fraud detection
export * from '../fraud';

// Payment orchestration
export * from '../payment';

// Document intelligence
export * from '../document';

// Deal management
export * from '../deal';

// Identity & KYC
export * from '../identity';

// Notifications
export * from '../notifications';

// Compliance
export * from '../compliance';

// Data ingestion
export * from '../data-ingestion';

// Deal execution
export * from '../deal-execution';

// Configuration
export * from '../config';

// Re-export key types for convenience
export type {
  DealPhase,
  DealEvent,
  DealStateContext,
  DealBlocker,
} from '../core/dealStateMachine';

export type {
  Deal,
  Recipient,
  Document,
  FundsFlowItem,
  Notification,
  AuditEntry,
} from '../core/store';

// Version info
export const PIVT_VERSION = '2.0.0';
export const PIVT_BUILD_DATE = '2024-12-23';

// Initialize all services
import { startAutonomousEngine } from '../core/autonomousEngine';

export function initializePIVT(): void {
  console.log('[PIVT] Initializing platform v' + PIVT_VERSION + '...');
  
  // Start autonomous workflow engine
  startAutonomousEngine();
  
  console.log('[PIVT] Platform initialized');
}
