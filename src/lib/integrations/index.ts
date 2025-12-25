/**
 * Integration library exports
 * All third-party API clients for M&A deal management
 */

// Modern Treasury - Payment rails and escrow fund management
export {
  modernTreasuryApi,
  useModernTreasury,
  type MTCounterparty,
  type MTPaymentOrder,
  type MTLedgerAccount,
  type MTLedgerTransaction,
  type CreateCounterpartyParams,
  type CreatePaymentOrderParams,
} from "./modern-treasury";

// DocuSign - E-signature workflows
export {
  docuSignApi,
  useDocuSign,
  type DocuSignEnvelope,
  type DocuSignTemplate,
  type DocumentType,
  type EnvelopeStatus,
  type CreateEnvelopeParams,
  type EmbeddedSigningSession,
} from "./docusign";

// Persona - KYC/KYB verification
export {
  personaApi,
  usePersona,
  type PersonaInquiry,
  type PersonaInquirySession,
  type PersonaReport,
  type InquiryStatus,
  type VerificationType,
  type VerificationStatus,
  type CreateInquiryParams,
} from "./persona";

// Plaid - Bank account verification
export {
  plaidApi,
  usePlaid,
  type PlaidLinkToken,
  type PlaidAccount,
  type PlaidIdentity,
  type PlaidInstitution,
  type PlaidItem,
  type PlaidProduct,
} from "./plaid";

// ComplyAdvantage - AML screening
export {
  complyAdvantageApi,
  useComplyAdvantage,
  type AMLScreeningResult,
  type AMLMatch,
  type OngoingMonitoringAlert,
  type MatchType,
  type AlertStatus,
  type ScreenEntityParams,
} from "./comply-advantage";

// Escrow.com - Escrow transaction management
export {
  escrowApi,
  useEscrowCom,
  type EscrowTransaction,
  type EscrowParty,
  type EscrowItem,
  type EscrowMilestone,
  type EscrowTransactionStatus,
  type EscrowType,
  type CreateEscrowTransactionParams,
} from "./escrow-com";
