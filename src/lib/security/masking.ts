/**
 * Data masking utilities for displaying sensitive information
 */

// Mask SSN: Show as ***-**-1234
export function maskSSN(ssn: string | null | undefined): string {
  if (!ssn) return '***-**-****';
  const cleaned = ssn.replace(/\D/g, '');
  if (cleaned.length < 4) return '***-**-****';
  const last4 = cleaned.slice(-4);
  return `***-**-${last4}`;
}

// Mask EIN: Show as **-***1234
export function maskEIN(ein: string | null | undefined): string {
  if (!ein) return '**-*******';
  const cleaned = ein.replace(/\D/g, '');
  if (cleaned.length < 4) return '**-*******';
  const last4 = cleaned.slice(-4);
  return `**-***${last4}`;
}

// Mask Tax ID (auto-detect SSN vs EIN)
export function maskTaxId(taxId: string | null | undefined): string {
  if (!taxId) return '*********';
  const cleaned = taxId.replace(/\D/g, '');
  // SSN is 9 digits with format XXX-XX-XXXX
  // EIN is 9 digits with format XX-XXXXXXX
  if (taxId.includes('-') && taxId.indexOf('-') === 3) {
    return maskSSN(taxId);
  }
  return maskEIN(taxId);
}

// Mask bank account number: Show as ****1234
export function maskAccountNumber(accountNumber: string | null | undefined): string {
  if (!accountNumber) return '****';
  const cleaned = accountNumber.replace(/\D/g, '');
  if (cleaned.length < 4) return '****';
  const last4 = cleaned.slice(-4);
  return `****${last4}`;
}

// Mask routing number: Show as ****4321
export function maskRoutingNumber(routingNumber: string | null | undefined): string {
  if (!routingNumber) return '****';
  const cleaned = routingNumber.replace(/\D/g, '');
  if (cleaned.length < 4) return '****';
  const last4 = cleaned.slice(-4);
  return `****${last4}`;
}

// Mask email: Show as j***@domain.com
export function maskEmail(email: string | null | undefined): string {
  if (!email) return '***@***.***';
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***@***.***';
  const maskedLocal = local.length > 1 
    ? local[0] + '***' 
    : '***';
  return `${maskedLocal}@${domain}`;
}

// Mask phone number: Show as (***) ***-1234
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return '(***) ***-****';
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length < 4) return '(***) ***-****';
  const last4 = cleaned.slice(-4);
  return `(***) ***-${last4}`;
}

// Mask credit card: Show as **** **** **** 1234
export function maskCreditCard(cardNumber: string | null | undefined): string {
  if (!cardNumber) return '**** **** **** ****';
  const cleaned = cardNumber.replace(/\D/g, '');
  if (cleaned.length < 4) return '**** **** **** ****';
  const last4 = cleaned.slice(-4);
  return `**** **** **** ${last4}`;
}

// Generic masking with configurable visible characters
export function maskGeneric(
  value: string | null | undefined,
  visibleStart: number = 0,
  visibleEnd: number = 4,
  maskChar: string = '*'
): string {
  if (!value) return maskChar.repeat(8);
  if (value.length <= visibleStart + visibleEnd) {
    return maskChar.repeat(value.length);
  }
  
  const start = value.slice(0, visibleStart);
  const end = value.slice(-visibleEnd);
  const masked = maskChar.repeat(value.length - visibleStart - visibleEnd);
  
  return `${start}${masked}${end}`;
}
