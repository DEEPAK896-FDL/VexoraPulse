import React, { useRef } from 'react';

interface OtpInputProps {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}

const BOX_COUNT = 8; // Supports 6 to 8 digit codes cleanly

export const OtpInput: React.FC<OtpInputProps> = ({ value, onChange, disabled = false }) => {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: BOX_COUNT }, (_, i) => value[i] ?? '');

  const setAt = (index: number, char: string) => {
    const clean = char.replace(/\D/g, '');
    if (!clean) {
      const arr = digits.slice();
      arr[index] = '';
      onChange(arr.join('').slice(0, BOX_COUNT));
      return;
    }

    // Handle multi-char paste or autocomplete
    if (clean.length > 1) {
      const pasted = clean.slice(0, BOX_COUNT);
      onChange(pasted);
      const focusIdx = Math.min(BOX_COUNT - 1, pasted.length - 1);
      refs.current[focusIdx]?.focus();
      return;
    }

    const arr = digits.slice();
    arr[index] = clean;
    const next = arr.join('').slice(0, BOX_COUNT);
    onChange(next);
    if (index < BOX_COUNT - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < BOX_COUNT - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, BOX_COUNT);
    if (pasted) {
      onChange(pasted);
      const focusIdx = Math.min(BOX_COUNT - 1, pasted.length - 1);
      refs.current[focusIdx]?.focus();
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] text-white/70 font-mono-telemetry">
        <span>Verification Code (6–8 digits)</span>
        <span>{value.length}/8 digits</span>
      </div>
      <div className="grid grid-cols-8 gap-1.5" role="group" aria-label="6 to 8 digit verification code">
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={i === 0 ? BOX_COUNT : 1}
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            aria-label={`Digit ${i + 1}`}
            disabled={disabled}
            value={digit}
            onChange={(e) => setAt(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
            className="h-11 w-full rounded-md border border-white/20 bg-black/50 text-center font-mono-telemetry text-base font-bold text-[#FFB400] focus:border-[#FFB400] disabled:opacity-40"
          />
        ))}
      </div>
    </div>
  );
};
