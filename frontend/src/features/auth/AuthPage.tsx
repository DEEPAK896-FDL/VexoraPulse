import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Bike,
  CheckCircle2,
  Eye,
  EyeOff,
  Hospital,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { OtpInput } from './OtpInput';
import { SELECTABLE_ROLES } from './roles';
import type { SelectableRole, UserRole } from './roles';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import {
  computePasswordStrength,
  mapAuthError,
  validateEmail,
  validateFullName,
  validateOtp,
  validatePassword,
} from './validators';

type AuthMode = 'signup' | 'signin' | 'forgot';
type AuthStep = 'email' | 'code' | 'password' | 'profile';

const ONE_LINERS = [
  'Link 01: Unconscious riders cannot unlock a phone or dial 108.',
  'Link 02: Physical IMU gates reject potholes and flyover GPS drift.',
  'Link 03: 4G retries auto-fallback to ≤160-char SMS in dead zones.',
  'Link 04: 15s RAM ring-buffer logs zero bytes during normal riding.',
];

const ROLE_ICONS: Record<SelectableRole, React.ReactNode> = {
  rider: <Bike className="w-4 h-4" />,
  ambulance: <Truck className="w-4 h-4" />,
  hospital_er: <Hospital className="w-4 h-4" />,
  control_room: <Radio className="w-4 h-4" />,
  analyst: <BarChart3 className="w-4 h-4" />,
};

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

interface AuthPageProps {
  initialStep?: AuthStep;
  initialUserId?: string;
  initialEmail?: string;
  onAuthenticated: (user: AuthenticatedUser) => void;
  onContinueAsJudge: () => void;
  onBackToLanding: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialStep = 'email',
  initialUserId = '',
  initialEmail = '',
  onAuthenticated,
  onContinueAsJudge,
  onBackToLanding,
}) => {
  const [mode, setMode] = useState<AuthMode>('signup');
  const [step, setStep] = useState<AuthStep>(initialStep);
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [selectedRole, setSelectedRole] = useState<SelectableRole>('control_room');
  const [userId, setUserId] = useState(initialUserId);

  const [resendCooldownSec, setResendCooldownSec] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [linerIdx, setLinerIdx] = useState(0);

  // Rotating 60-minute chain one-liners
  useEffect(() => {
    const id = window.setInterval(() => {
      setLinerIdx((i) => (i + 1) % ONE_LINERS.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, []);

  // 60s resend countdown
  useEffect(() => {
    if (resendCooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setResendCooldownSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendCooldownSec]);

  const strength = computePasswordStrength(password);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setStep('email');
    setError(null);
    setInfo(null);
    setOtp('');
    setPassword('');
    setConfirmPassword('');
  };

  // Step 1: Send OTP (Sign up or Forgot password)
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!supabase) return;

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error);
      return;
    }

    setLoading(true);
    try {
      const { error: otpErr } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: mode === 'signup',
        },
      });
      if (otpErr) {
        setError(mapAuthError(otpErr));
        return;
      }
      setStep('code');
      setResendCooldownSec(60);
      setInfo('If eligible, a 6–8 digit verification code has been sent to your email.');
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (!supabase || resendCooldownSec > 0) return;
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const { error: otpErr } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: mode === 'signup',
        },
      });
      if (otpErr) {
        setError(mapAuthError(otpErr));
        return;
      }
      setResendCooldownSec(60);
      setInfo('New verification code requested.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!supabase) return;

    const otpCheck = validateOtp(otp);
    if (!otpCheck.valid) {
      setError(otpCheck.error);
      return;
    }

    setLoading(true);
    try {
      const { data, error: verifyErr } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp.trim(),
        type: 'email',
      });
      if (verifyErr || !data.user) {
        setError(mapAuthError(verifyErr));
        return;
      }
      setUserId(data.user.id);
      setStep('password');
      setInfo(null);
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Set Password (Signup or Forgot Password)
  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!supabase) return;

    const pwCheck = validatePassword(password, confirmPassword);
    if (!pwCheck.valid) {
      setError(pwCheck.error);
      return;
    }

    setLoading(true);
    try {
      const { data, error: updateErr } = await supabase.auth.updateUser({
        password,
      });
      if (updateErr) {
        setError(mapAuthError(updateErr));
        return;
      }

      const activeId = data.user?.id ?? userId;
      if (mode === 'forgot') {
        // Check if profile already exists
        const { data: prof } = await supabase
          .from('profiles')
          .select('full_name, role')
          .eq('id', activeId)
          .maybeSingle();

        if (prof?.role) {
          onAuthenticated({
            id: activeId,
            email: email.trim(),
            fullName: prof.full_name || 'Operator',
            role: prof.role as UserRole,
          });
          return;
        }
      }

      setUserId(activeId);
      setStep('profile');
    } finally {
      setLoading(false);
    }
  };

  // Step 4: Save Profile + Role
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!supabase) return;

    const nameCheck = validateFullName(fullName);
    if (!nameCheck.valid) {
      setError(nameCheck.error);
      return;
    }

    setLoading(true);
    try {
      const { error: upsertErr } = await supabase.from('profiles').upsert({
        id: userId,
        full_name: fullName.trim(),
        role: selectedRole,
      });
      if (upsertErr) {
        setError(mapAuthError(upsertErr));
        return;
      }
      onAuthenticated({
        id: userId,
        email: email.trim(),
        fullName: fullName.trim(),
        role: selectedRole,
      });
    } finally {
      setLoading(false);
    }
  };

  // Returning user Sign In
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!supabase) return;

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error);
      return;
    }
    const pwCheck = validatePassword(password);
    if (!pwCheck.valid) {
      setError('Invalid email or password.');
      return;
    }

    setLoading(true);
    try {
      const { data, error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr || !data.user) {
        setError('Invalid email or password.');
        return;
      }

      const { data: prof } = await supabase
        .from('profiles')
        .select('full_name, role')
        .eq('id', data.user.id)
        .maybeSingle();

      if (!prof?.role) {
        setUserId(data.user.id);
        setStep('profile');
        return;
      }

      onAuthenticated({
        id: data.user.id,
        email: data.user.email ?? email.trim(),
        fullName: prof.full_name || 'Operator',
        role: prof.role as UserRole,
      });
    } finally {
      setLoading(false);
    }
  };

  const stepperItems: { id: AuthStep; label: string }[] = [
    { id: 'email', label: 'Email' },
    { id: 'code', label: 'Code' },
    { id: 'password', label: 'Password' },
    { id: 'profile', label: 'Profile' },
  ];
  const currentStepIdx = stepperItems.findIndex((s) => s.id === step);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F4F1EA] text-[#0B0D10]">
      {/* Left: Paper background + live ECG-to-crash-spike animation + rotating one-liners */}
      <section className="lg:w-1/2 vp-paper-grid vp-paper-grain border-b lg:border-b-0 lg:border-r border-[#0B0D10]/20 p-6 sm:p-10 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-3">
            <BrandLogo theme="light" />
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#0B0D10]/25 bg-white text-xs font-semibold hover:bg-[#0B0D10] hover:text-[#F4F1EA] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Story
            </button>
          </div>

          <div className="mt-10 space-y-4 max-w-lg">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-[#0B0D10] text-[#FFB400] font-mono-telemetry text-[11px] uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1FD187]" />
              Role-Scoped Ops Access · Tamil Nadu
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0B0D10]">
              Every second in the 60-Minute Chain has an operator.
            </h1>

            {/* Live ECG-to-crash-spike SVG */}
            <div className="rounded-lg border-2 border-[#0B0D10] bg-[#0B0D10] p-4 space-y-2 shadow-md">
              <div className="flex items-center justify-between text-[10px] font-mono-telemetry text-[#FFB400]">
                <span className="inline-flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-[#FF3B30]" />
                  CHASSIS IMU · ECG-TO-SPIKE MONITOR
                </span>
                <span>200 Hz</span>
              </div>
              <svg viewBox="0 0 320 60" className="w-full h-14" aria-hidden="true">
                <line x1="0" y1="34" x2="320" y2="34" stroke="rgba(255,255,255,0.1)" strokeDasharray="3 3" />
                <path
                  d="M4 34 H64 L72 22 L80 46 L88 34 H150 L158 6 L166 56 L174 34 H240 L248 24 L256 44 L264 34 H316"
                  fill="none"
                  stroke="#FFB400"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="158" cy="6" r="3.5" fill="#FF3B30" />
              </svg>
              <p className="font-mono-telemetry text-xs text-[#F4F1EA]" aria-live="polite">
                {ONE_LINERS[linerIdx]}
              </p>
            </div>
          </div>
        </div>

        <p className="mt-8 text-xs font-mono-telemetry text-[#1F242D]">
          Roles are demo-selectable during evaluation; production deployment uses verified agency invites.
        </p>
      </section>

      {/* Right: Dark Card with 4-step stepper & Auth Flows */}
      <section className="lg:w-1/2 bg-[#0B0D10] text-[#F4F1EA] p-5 sm:p-10 flex items-center justify-center">
        <div className="w-full max-w-md rounded-xl border border-white/15 bg-[#12161C] p-5 sm:p-7 space-y-5 shadow-2xl">
          {/* Auth not configured banner */}
          {!isSupabaseConfigured && (
            <div
              role="status"
              className="rounded-lg border border-[#FFB400]/60 bg-[#FFB400]/15 p-3 text-xs text-[#FFB400] space-y-1"
            >
              <div className="flex items-center gap-1.5 font-display font-bold">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                Auth not configured
              </div>
              <p className="text-white/85">
                Missing <code className="font-mono-telemetry">VITE_SUPABASE_URL</code> or{' '}
                <code className="font-mono-telemetry">VITE_SUPABASE_ANON_KEY</code>. Use Judge Demo
                below for full console access.
              </p>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-black/50 border border-white/10 text-xs">
            {(
              [
                ['signup', 'Sign Up'],
                ['signin', 'Sign In'],
                ['forgot', 'Reset'],
              ] as [AuthMode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                className={`py-2 rounded-md font-semibold transition-colors cursor-pointer ${
                  mode === m
                    ? 'bg-[#FFB400] text-[#0B0D10]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* 4-Step Stepper (Sign Up & Reset) */}
          {mode !== 'signin' && (
            <ol className="grid grid-cols-4 gap-1.5 text-[10px] font-mono-telemetry" aria-label="Onboarding steps">
              {stepperItems.map((item, idx) => {
                if (mode === 'forgot' && item.id === 'profile') return null;
                const active = item.id === step;
                const done = idx < currentStepIdx;
                return (
                  <li
                    key={item.id}
                    className={`px-2 py-1.5 rounded border text-center ${
                      active
                        ? 'border-[#FFB400] bg-[#FFB400]/15 text-[#FFB400] font-bold'
                        : done
                          ? 'border-[#1FD187]/50 bg-[#1FD187]/10 text-[#1FD187]'
                          : 'border-white/10 bg-black/30 text-white/50'
                    }`}
                  >
                    {idx + 1}. {item.label}
                  </li>
                );
              })}
            </ol>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-md border border-[#FF3B30]/60 bg-[#FF3B30]/15 p-2.5 text-xs text-[#FF3B30] font-medium"
            >
              {error}
            </div>
          )}

          {info && (
            <div className="rounded-md border border-[#1FD187]/50 bg-[#1FD187]/10 p-2.5 text-xs text-[#1FD187]">
              {info}
            </div>
          )}

          {/* SIGN IN FORM */}
          {mode === 'signin' && step !== 'profile' && (
            <form onSubmit={handleSignIn} className="space-y-3.5 text-xs">
              <label className="block space-y-1">
                <span className="text-white/80 font-medium">Email Address</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  disabled={!isSupabaseConfigured || loading}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@vexorapulse.in"
                  className="w-full px-3 py-2.5 rounded-md border border-white/20 bg-black/50 text-[#F4F1EA] disabled:opacity-40"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-white/80 font-medium">Password</span>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    disabled={!isSupabaseConfigured || loading}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full px-3 py-2.5 pr-10 rounded-md border border-white/20 bg-black/50 text-[#F4F1EA] disabled:opacity-40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-2.5 text-white/60 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                disabled={!isSupabaseConfigured || loading}
                className="w-full py-2.5 rounded-md bg-[#FFB400] text-[#0B0D10] font-display font-bold text-sm hover:bg-[#ffc333] disabled:opacity-40 cursor-pointer"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          )}

          {/* SIGN UP / FORGOT: STEP 1 EMAIL */}
          {mode !== 'signin' && step === 'email' && (
            <form onSubmit={handleSendOtp} className="space-y-3.5 text-xs">
              <label className="block space-y-1">
                <span className="text-white/80 font-medium">
                  {mode === 'signup' ? 'Work or Personal Email' : 'Account Email'}
                </span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  disabled={!isSupabaseConfigured || loading}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@vexorapulse.in"
                  className="w-full px-3 py-2.5 rounded-md border border-white/20 bg-black/50 text-[#F4F1EA] disabled:opacity-40"
                />
              </label>

              <button
                type="submit"
                disabled={!isSupabaseConfigured || loading}
                className="w-full py-2.5 rounded-md bg-[#FFB400] text-[#0B0D10] font-display font-bold text-sm hover:bg-[#ffc333] disabled:opacity-40 cursor-pointer"
              >
                {loading ? 'Sending code...' : 'Send Verification Code'}
              </button>
            </form>
          )}

          {/* STEP 2: OTP CODE */}
          {mode !== 'signin' && step === 'code' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4 text-xs">
              <OtpInput value={otp} onChange={setOtp} disabled={!isSupabaseConfigured || loading} />

              <div className="flex items-center justify-between text-[11px] font-mono-telemetry">
                <button
                  type="button"
                  disabled={resendCooldownSec > 0 || loading}
                  onClick={handleResendOtp}
                  className="text-[#FFB400] hover:underline disabled:text-white/40 disabled:no-underline cursor-pointer"
                >
                  {resendCooldownSec > 0
                    ? `Resend code in ${resendCooldownSec}s`
                    : 'Resend code'}
                </button>
                <button
                  type="button"
                  onClick={() => setStep('email')}
                  className="text-white/65 hover:text-white cursor-pointer"
                >
                  Change email
                </button>
              </div>

              <button
                type="submit"
                disabled={!isSupabaseConfigured || loading}
                className="w-full py-2.5 rounded-md bg-[#FFB400] text-[#0B0D10] font-display font-bold text-sm hover:bg-[#ffc333] disabled:opacity-40 cursor-pointer"
              >
                {loading ? 'Verifying...' : 'Verify Code'}
              </button>
            </form>
          )}

          {/* STEP 3: SET PASSWORD */}
          {mode !== 'signin' && step === 'password' && (
            <form onSubmit={handleSetPassword} className="space-y-3.5 text-xs">
              <label className="block space-y-1">
                <span className="text-white/80 font-medium">Set Password (min 8 chars)</span>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    disabled={!isSupabaseConfigured || loading}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full px-3 py-2.5 pr-10 rounded-md border border-white/20 bg-black/50 text-[#F4F1EA]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-2.5 text-white/60 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              {/* Strength Meter */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-mono-telemetry">
                  <span className="text-white/60">Password Strength</span>
                  <span
                    className={
                      strength.score >= 3
                        ? 'text-[#1FD187]'
                        : strength.score >= 2
                          ? 'text-[#FFB400]'
                          : 'text-[#FF3B30]'
                    }
                  >
                    {strength.label}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1 h-1.5">
                  {[1, 2, 3, 4].map((lvl) => (
                    <div
                      key={lvl}
                      className={`rounded-full ${
                        strength.score >= lvl
                          ? strength.score >= 3
                            ? 'bg-[#1FD187]'
                            : 'bg-[#FFB400]'
                          : 'bg-white/10'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <label className="block space-y-1">
                <span className="text-white/80 font-medium">Confirm Password</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  disabled={!isSupabaseConfigured || loading}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3 py-2.5 rounded-md border border-white/20 bg-black/50 text-[#F4F1EA]"
                />
              </label>

              <button
                type="submit"
                disabled={!isSupabaseConfigured || loading}
                className="w-full py-2.5 rounded-md bg-[#FFB400] text-[#0B0D10] font-display font-bold text-sm hover:bg-[#ffc333] disabled:opacity-40 cursor-pointer"
              >
                {loading ? 'Saving password...' : 'Save Password & Continue'}
              </button>
            </form>
          )}

          {/* STEP 4: PROFILE + ROLE CARDS */}
          {step === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-3.5 text-xs">
              <label className="block space-y-1">
                <span className="text-white/80 font-medium">Full Name</span>
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Karthik Sundaram"
                  className="w-full px-3 py-2 rounded-md border border-white/20 bg-black/50 text-[#F4F1EA]"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-white/80 font-medium block">
                  Select Operational Role (demo-selectable)
                </span>
                <div className="space-y-1.5" role="radiogroup" aria-label="Operational Role">
                  {SELECTABLE_ROLES.map((role) => {
                    const active = selectedRole === role.id;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setSelectedRole(role.id as SelectableRole)}
                        className={`w-full text-left p-2.5 rounded-md border flex items-start gap-2.5 transition-colors cursor-pointer ${
                          active
                            ? 'border-[#FFB400] bg-[#FFB400]/15 text-[#F4F1EA]'
                            : 'border-white/15 bg-black/30 text-white/80 hover:border-white/35'
                        }`}
                      >
                        <span className="mt-0.5 text-[#FFB400] shrink-0">
                          {ROLE_ICONS[role.id as SelectableRole]}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold">{role.label}</span>
                            {active && <CheckCircle2 className="w-3.5 h-3.5 text-[#1FD187]" />}
                          </div>
                          <div className="text-[11px] text-white/65">{role.description}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-md bg-[#1FD187] text-[#0B0D10] font-display font-bold text-sm hover:bg-[#32e098] disabled:opacity-40 cursor-pointer"
              >
                {loading ? 'Creating profile...' : 'Enter VexoraPulse Console'}
              </button>
            </form>
          )}

          {/* Judge Demo Bypass */}
          <div className="pt-3 border-t border-white/15 space-y-2">
            <button
              type="button"
              onClick={onContinueAsJudge}
              className="w-full py-2.5 px-4 rounded-md border border-[#1FD187]/60 bg-[#1FD187]/10 text-[#1FD187] font-display font-bold text-xs hover:bg-[#1FD187]/20 transition-colors cursor-pointer"
            >
              Continue as Judge (no login) · Demo Access
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AuthPage;
