interface BrandLogoProps {
  className?: string;
}

/**
 * Geometric inline SVG emblem combining scales of justice and a cryptographic signature seal.
 */
export function BrandLogo({ className = 'w-9 h-9' }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Shield base */}
      <rect
        x="2"
        y="2"
        width="40"
        height="40"
        rx="10"
        className="fill-emerald-900 dark:fill-emerald-800"
      />
      {/* Subtle geometric Moroccan octagonal frame */}
      <path
        d="M22 6L33.3 10.7L38 22L33.3 33.3L22 38L10.7 33.3L6 22L10.7 10.7L22 6Z"
        stroke="#D4AF37"
        strokeWidth="1.2"
        strokeOpacity="0.55"
      />
      {/* Central pillar & balance beam */}
      <path
        d="M22 11V31M14 16H30M18 31H26"
        stroke="#F8FAFC"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Scales pans */}
      <path
        d="M14 16L11 23H17L14 16Z"
        stroke="#D4AF37"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M30 16L27 23H33L30 16Z"
        stroke="#D4AF37"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Digital verification check / quill nib accent */}
      <circle cx="22" cy="11" r="2" fill="#D4AF37" />
      <path
        d="M19.5 26.5L21.3 28.3L25 24.5"
        stroke="#34D399"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
