import { Outlet } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { Navbar } from './Navbar';

export function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 sm:px-6 sm:py-6">
        <Outlet />
      </main>
      <footer className="px-4 pb-6 pt-2 text-center text-xs font-bold text-ink-500/80">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3.5 py-1.5 ring-1 ring-brand-100">
          Puka y Garu Sushi
          <Heart className="h-3 w-3 text-brand-500" fill="currentColor" aria-hidden="true" />
          POS local
        </span>
      </footer>
    </div>
  );
}
