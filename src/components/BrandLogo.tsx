import React from 'react';

interface BrandIconProps {
  className?: string;
  size?: number;
}

export const BrandIcon: React.FC<BrandIconProps> = ({ className = '', size = 28 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="VexoraPulse icon"
    role="img"
  >
    <rect width="40" height="40" rx="9" fill="#0B0D10" />
    <rect x="1" y="1" width="38" height="38" rx="8" stroke="#FFB400" strokeOpacity="0.45" strokeWidth="1.5" />
    <path
      d="M5 22H11L14.5 14L18.5 29L22.5 8L26.5 25L29 22H35"
      stroke="#FFB400"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="22.5" cy="8" r="2.5" fill="#FF3B30" />
    <circle cx="35" cy="22" r="2" fill="#1FD187" />
  </svg>
);

interface BrandLogoProps {
  theme?: 'dark' | 'light';
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ theme = 'dark', compact = false }) => {
  const primaryText = theme === 'dark' ? 'text-[#F4F1EA]' : 'text-[#0B0D10]';
  const pulseAccent = theme === 'dark' ? 'text-[#FFB400]' : 'text-[#0B0D10]';

  return (
    <div className="inline-flex items-center gap-2 select-none">
      <BrandIcon size={compact ? 26 : 32} />
      <div className="flex flex-col leading-none">
        <div className="inline-flex items-center font-display font-extrabold tracking-tight text-lg whitespace-nowrap">
          <span className={primaryText}>Vexora</span>
          <span className={pulseAccent}>Pulse</span>
          <svg
            width="40"
            height="10"
            viewBox="0 0 40 10"
            fill="none"
            className="ml-1.5 hidden sm:inline-block shrink-0"
            aria-hidden="true"
          >
            <path
              d="M1 6H10L13 2L17 9L21 1L25 7L28 6H39"
              stroke="#FF3B30"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        {!compact && (
          <span
            className={`text-[10px] font-mono-telemetry tracking-widest uppercase ${
              theme === 'dark' ? 'text-[#F4F1EA]/70' : 'text-[#0B0D10]/75'
            }`}
          >
            No rider left waiting
          </span>
        )}
      </div>
    </div>
  );
};
