import { useId } from "react";

/** The Hanko mark: a vermilion seal with the character han (stamp, judgement) knocked out in paper. */
export default function Seal({ size = 120, className = "" }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role="img" aria-label="Hanko seal">
      <defs>
        <filter id={`ink-${id}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" />
        </filter>
      </defs>
      <g filter={`url(#ink-${id})`}>
        <rect x="6" y="6" width="88" height="88" fill="#D2411B" />
        <rect x="13" y="13" width="74" height="74" fill="none" stroke="#FAF6EC" strokeWidth="2.4" />
        <g stroke="#FAF6EC" strokeWidth="5.2" strokeLinecap="square" fill="none">
          <path d="M32 27 L35 37" />
          <path d="M46 26 L43 37" />
          <path d="M27 47 H52" />
          <path d="M24 60 H55" />
          <path d="M39.5 34 V77" />
          <path d="M63 35 V58" />
          <path d="M73 28 V68 Q73 77 64 77" />
        </g>
      </g>
    </svg>
  );
}
