/**
 * Brand mark ("the mind, cradled"). currentColor-driven — follows the active theme color.
 * A circle (the mind) cradled by an upward-facing open vessel, conveying "held / supported".
 */
export default function Mark({ className = 'mark' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle cx="24" cy="15.5" r="6.2" fill="currentColor" />
      <path
        d="M12 18 C12 26 12 33 19 34.5 C22 35.2 26 35.2 29 34.5 C36 33 36 26 36 18"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
