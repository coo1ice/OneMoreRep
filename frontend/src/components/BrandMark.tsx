export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1000 1000" role="img" aria-label="OneMoreRep">
      <rect width="1000" height="1000" rx="150" fill="var(--paper)" />
      <path d="M 620 460 H 310 A 190 190 0 0 0 310 840 H 690 A 190 190 0 0 0 690 460 H 620" fill="none" stroke="var(--ink)" strokeWidth="90" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 500 500 L 690 400 V 465 H 830 L 690 535 V 600 Z" fill="var(--ink)" />
    </svg>
  );
}
