export default function InlineSendButton({ label, busy }: { label: string; busy: boolean }) {
  return (
    <button
      type="submit"
      disabled={busy}
      aria-label={label}
      title={label}
      aria-busy={busy}
      className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-blush text-ink transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50"
    >
      {busy ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 animate-spin motion-reduce:animate-none" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" opacity=".25" />
          <path d="M12 3a9 9 0 0 1 9 9" strokeLinecap="round" />
        </svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="m21 3-7 18-4-7-7-4 18-7Z" />
          <path d="m10 14 11-11" />
        </svg>
      )}
    </button>
  );
}
