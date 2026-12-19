export interface ValidationResult {
  valid: boolean;
  error: string | null;
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too Short' | 'Weak' | 'Fair' | 'Good' | 'Strong';
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OTP_REGEX = /^\d{6,8}$/;

export function validateEmail(raw: string): ValidationResult {
  const email = raw.trim();
  if (!email) {
    return { valid: false, error: 'Email address is required.' };
  }
  if (!EMAIL_REGEX.test(email)) {
    return { valid: false, error: 'Enter a valid email address.' };
  }
  return { valid: true, error: null };
}

export function validateOtp(raw: string): ValidationResult {
  const token = raw.trim();
  if (!token) {
    return { valid: false, error: 'Enter the 6 to 8 digit verification code.' };
  }
  if (!OTP_REGEX.test(token)) {
    return { valid: false, error: 'Code must be 6 to 8 numeric digits.' };
  }
  return { valid: true, error: null };
}

export function computePasswordStrength(password: string): PasswordStrength {
  if (password.length < 8) {
    return { score: 0, label: 'Too Short' };
  }
  let score = 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score++;

  const clamped = Math.min(4, score) as 1 | 2 | 3 | 4;
  const labels: Record<1 | 2 | 3 | 4, PasswordStrength['label']> = {
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };
  return { score: clamped, label: labels[clamped] };
}

export function validatePassword(
  password: string,
  confirmPassword?: string,
): ValidationResult {
  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters.' };
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return { valid: false, error: 'Passwords do not match.' };
  }
  return { valid: true, error: null };
}

export function validateFullName(raw: string): ValidationResult {
  const name = raw.trim();
  if (name.length < 2) {
    return { valid: false, error: 'Enter your full name (at least 2 characters).' };
  }
  return { valid: true, error: null };
}

export function mapAuthError(err: { message?: string; status?: number } | null | undefined): string {
  if (!err) return 'Authentication failed. Please try again.';
  const msg = (err.message ?? '').toLowerCase();

  if (err.status === 429 || msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Too many attempts (429). Please wait 60 seconds before trying again.';
  }
  if (msg.includes('expired')) {
    return 'Verification code expired. Request a new code.';
  }
  if (msg.includes('invalid') && (msg.includes('otp') || msg.includes('token'))) {
    return 'Invalid verification code. Check the 6–8 digit code and try again.';
  }
  if (msg.includes('invalid login credentials') || msg.includes('user not found')) {
    return 'Invalid email or password.';
  }
  return err.message || 'Authentication failed. Please try again.';
}
