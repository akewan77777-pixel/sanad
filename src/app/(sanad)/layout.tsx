import '../sanad.css';

/* The new system's own layout. It renders nothing of the old shell: no header,
   no nav, no transition wrapper. Each screen owns its chrome, because the
   measured screens carry their own bar and their own margins. */
export default function SanadLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-ink="c" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      {children}
    </div>
  );
}
