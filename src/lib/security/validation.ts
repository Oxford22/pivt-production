/**
 * Input validation utilities for security and data integrity
 */

import { z } from 'zod';

// Email validation
export const emailSchema = z.string()
  .email('Invalid email format')
  .max(255, 'Email must be less than 255 characters');

export function validateEmail(email: string): { valid: boolean; error?: string } {
  const result = emailSchema.safeParse(email);
  return result.success 
    ? { valid: true } 
    : { valid: false, error: result.error.errors[0]?.message };
}

// Phone validation (E.164 format)
export const phoneSchema = z.string()
  .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format (use E.164: +1XXXXXXXXXX)')
  .max(16, 'Phone number too long');

export function validatePhone(phone: string): { valid: boolean; error?: string } {
  // Clean and normalize
  const cleaned = phone.replace(/[\s\-\(\)\.]/g, '');
  const result = phoneSchema.safeParse(cleaned);
  return result.success 
    ? { valid: true } 
    : { valid: false, error: result.error.errors[0]?.message };
}

// SSN validation (XXX-XX-XXXX)
export const ssnSchema = z.string()
  .regex(/^\d{3}-?\d{2}-?\d{4}$/, 'Invalid SSN format (XXX-XX-XXXX)')
  .refine((ssn) => {
    const cleaned = ssn.replace(/\D/g, '');
    // Cannot start with 9, 000, or area number 666
    const area = parseInt(cleaned.slice(0, 3));
    return area !== 0 && area !== 666 && !cleaned.startsWith('9');
  }, 'Invalid SSN');

export function validateSSN(ssn: string): { valid: boolean; error?: string } {
  const result = ssnSchema.safeParse(ssn);
  return result.success 
    ? { valid: true } 
    : { valid: false, error: result.error.errors[0]?.message };
}

// EIN validation (XX-XXXXXXX)
export const einSchema = z.string()
  .regex(/^\d{2}-?\d{7}$/, 'Invalid EIN format (XX-XXXXXXX)')
  .refine((ein) => {
    const cleaned = ein.replace(/\D/g, '');
    const prefix = parseInt(cleaned.slice(0, 2));
    // Valid EIN prefixes (as strings to avoid octal issues)
    const validPrefixes = [
      1, 2, 3, 4, 5, 6, 10, 11, 12, 13, 14, 15, 16, 20, 21, 22, 23, 24, 25, 26, 27, 
      30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 
      50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 
      71, 72, 73, 74, 75, 76, 77, 80, 81, 82, 83, 84, 85, 86, 87, 88, 90, 91, 92, 
      93, 94, 95, 98, 99
    ];
    return validPrefixes.includes(prefix);
  }, 'Invalid EIN prefix');

export function validateEIN(ein: string): { valid: boolean; error?: string } {
  const result = einSchema.safeParse(ein);
  return result.success 
    ? { valid: true } 
    : { valid: false, error: result.error.errors[0]?.message };
}

// ABA Routing Number validation (9 digits with checksum)
export const routingNumberSchema = z.string()
  .regex(/^\d{9}$/, 'Routing number must be 9 digits')
  .refine((routing) => {
    // ABA checksum algorithm
    const d = routing.split('').map(Number);
    const checksum = (
      3 * (d[0] + d[3] + d[6]) +
      7 * (d[1] + d[4] + d[7]) +
      1 * (d[2] + d[5] + d[8])
    );
    return checksum % 10 === 0;
  }, 'Invalid routing number checksum');

export function validateRoutingNumber(routing: string): { valid: boolean; error?: string } {
  const cleaned = routing.replace(/\D/g, '');
  const result = routingNumberSchema.safeParse(cleaned);
  return result.success 
    ? { valid: true } 
    : { valid: false, error: result.error.errors[0]?.message };
}

// Bank account number validation (basic)
export const accountNumberSchema = z.string()
  .min(4, 'Account number too short')
  .max(17, 'Account number too long')
  .regex(/^\d+$/, 'Account number must contain only digits');

export function validateAccountNumber(account: string): { valid: boolean; error?: string } {
  const cleaned = account.replace(/\D/g, '');
  const result = accountNumberSchema.safeParse(cleaned);
  return result.success 
    ? { valid: true } 
    : { valid: false, error: result.error.errors[0]?.message };
}

// Currency amount validation
export const currencySchema = z.number()
  .min(0, 'Amount cannot be negative')
  .max(999999999999.99, 'Amount exceeds maximum')
  .refine((amount) => {
    // Check max 2 decimal places
    const str = amount.toString();
    const decimals = str.includes('.') ? str.split('.')[1]?.length || 0 : 0;
    return decimals <= 2;
  }, 'Amount must have at most 2 decimal places');

export function validateCurrency(amount: number): { valid: boolean; error?: string } {
  const result = currencySchema.safeParse(amount);
  return result.success 
    ? { valid: true } 
    : { valid: false, error: result.error.errors[0]?.message };
}

// Percentage validation (0-100)
export const percentageSchema = z.number()
  .min(0, 'Percentage cannot be negative')
  .max(100, 'Percentage cannot exceed 100');

export function validatePercentage(percent: number): { valid: boolean; error?: string } {
  const result = percentageSchema.safeParse(percent);
  return result.success 
    ? { valid: true } 
    : { valid: false, error: result.error.errors[0]?.message };
}

// Text sanitization (XSS prevention)
export function sanitizeText(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

// URL validation
export const urlSchema = z.string()
  .url('Invalid URL format')
  .max(2048, 'URL too long');

export function validateURL(url: string): { valid: boolean; error?: string } {
  const result = urlSchema.safeParse(url);
  return result.success 
    ? { valid: true } 
    : { valid: false, error: result.error.errors[0]?.message };
}

// UUID validation
export const uuidSchema = z.string()
  .uuid('Invalid UUID format');

export function validateUUID(uuid: string): { valid: boolean; error?: string } {
  const result = uuidSchema.safeParse(uuid);
  return result.success 
    ? { valid: true } 
    : { valid: false, error: result.error.errors[0]?.message };
}

// Comprehensive form validation helper
export function validateForm<T extends Record<string, unknown>>(
  data: T,
  schema: z.ZodSchema<T>
): { valid: boolean; errors: Record<string, string> } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { valid: true, errors: {} };
  }
  
  const errors: Record<string, string> = {};
  result.error.errors.forEach((err) => {
    const path = err.path.join('.');
    errors[path] = err.message;
  });
  
  return { valid: false, errors };
}
