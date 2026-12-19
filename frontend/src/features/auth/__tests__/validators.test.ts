import { describe, expect, it } from 'vitest';
import { ROLE_META, isTabAllowedForRole } from '../roles';
import {
  computePasswordStrength,
  mapAuthError,
  validateEmail,
  validateFullName,
  validateOtp,
  validatePassword,
} from '../validators';

describe('Auth Validators', () => {
  it('validates email addresses', () => {
    expect(validateEmail('rider@vexorapulse.in').valid).toBe(true);
    expect(validateEmail('').valid).toBe(false);
    expect(validateEmail('not-an-email').valid).toBe(false);
  });

  it('validates 6 to 8 digit OTP codes', () => {
    expect(validateOtp('123456').valid).toBe(true);
    expect(validateOtp('1234567').valid).toBe(true);
    expect(validateOtp('12345678').valid).toBe(true);
    expect(validateOtp('12345').valid).toBe(false);
    expect(validateOtp('123456789').valid).toBe(false);
    expect(validateOtp('12ab56').valid).toBe(false);
  });

  it('validates password length, confirmation, and strength', () => {
    expect(validatePassword('short').valid).toBe(false);
    expect(validatePassword('StrongPass1!', 'Different1!').valid).toBe(false);
    expect(validatePassword('StrongPass1!', 'StrongPass1!').valid).toBe(true);

    expect(computePasswordStrength('abc').score).toBe(0);
    expect(computePasswordStrength('abcdefgh').label).toBe('Weak');
    expect(computePasswordStrength('Abcdefgh').label).toBe('Fair');
    expect(computePasswordStrength('Abcdefg1').label).toBe('Good');
    expect(computePasswordStrength('Abcdefg1!xyz').label).toBe('Strong');
  });

  it('validates full name', () => {
    expect(validateFullName('A').valid).toBe(false);
    expect(validateFullName('Karthik S').valid).toBe(true);
  });

  it('maps Supabase auth errors with clear & generic wording', () => {
    expect(mapAuthError({ status: 429, message: 'Rate limit' })).toContain('429');
    expect(mapAuthError({ message: 'Token has expired' })).toContain('expired');
    expect(mapAuthError({ message: 'Invalid OTP token' })).toContain('Invalid verification code');
    expect(mapAuthError({ message: 'Invalid login credentials' })).toBe('Invalid email or password.');
    expect(mapAuthError({ message: 'User not found' })).toBe('Invalid email or password.');
  });
});

describe('Role Tab Permissions', () => {
  it('enforces exact allowed tab IDs for all roles', () => {
    expect(ROLE_META.rider.allowedTabs).toEqual([1, 2, 6]);
    expect(ROLE_META.ambulance.allowedTabs).toEqual([4, 5]);
    expect(ROLE_META.hospital_er.allowedTabs).toEqual([4, 5]);
    expect(ROLE_META.control_room.allowedTabs).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(ROLE_META.analyst.allowedTabs).toEqual([7, 8]);
    expect(ROLE_META.judge.allowedTabs).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);

    expect(isTabAllowedForRole('rider', 1)).toBe(true);
    expect(isTabAllowedForRole('rider', 4)).toBe(false);
    expect(isTabAllowedForRole('analyst', 7)).toBe(true);
    expect(isTabAllowedForRole('analyst', 1)).toBe(false);
  });
});
