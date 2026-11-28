export function Mark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#1f7a4d" />
      <rect x="7" y="6.5" width="18" height="19" rx="2.4" stroke="#f6f3ec" strokeWidth="1.6" />
      <path d="M7 12.2h18" stroke="#f6f3ec" strokeWidth="1.6" />
      <circle cx="11" cy="9.3" r="1" fill="#e0a15a" />
      <path d="M12.2 21.6c1.1-2.8 2.2-4 3.8-4s2.7 1.2 3.8 4" stroke="#f0c39a" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
