import Navbar from './Navbar';

export default function Layout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        {children}
      </main>
      <footer className="border-t border-border bg-surface py-4 text-center text-xs text-muted">
        DZ-StageTrack — Plateforme de stages et PFE en Algérie
      </footer>
    </div>
  );
}
