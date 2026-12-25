import '../sanad.css';

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-ink="c" className="sanad-page min-h-dvh">
      {children}
    </div>
  );
}
