export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1000 1000" role="img" aria-label="OneMoreRep">
      <rect width="1000" height="1000" rx="150" fill="var(--paper)" />
      <path d="M 710 430 H 290 A 130 130 0 0 0 290 690 H 710 A 130 130 0 0 0 710 430 H 650" fill="none" stroke="var(--ink)" strokeWidth="60" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 650 400 L 500 470 L 650 540 V 500 H 760 V 440 H 650 Z" fill="var(--ink)" />
    </svg>
  );
}
