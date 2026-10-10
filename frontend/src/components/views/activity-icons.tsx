type IconProps = { size?: string | number };

export function CyclingIcon({ size = 17 }: IconProps) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="m5.5 17.5 4-9h4l5 9h-8l-4-9H8M13.5 8.5l2-3h2.5M9.5 8.5 8 5.5H5.5"/></svg>;
}

export function SportShoeIcon({ size = 17 }: IconProps) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 15.5c2.4-.1 4.3-1.3 5.6-4.3l2.1 1.2c1.1.7 2.3 1.1 3.6 1.3l3 .5c2 .3 3.7 1.7 3.7 3.6V19H3z"/><path d="m10 13 1.1-1.7m1.2 2.2 1.1-1.6m1.4 2.2 1-1.3M3 16h5"/></svg>;
}
