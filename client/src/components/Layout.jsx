import { Outlet } from 'react-router-dom';
import PillNav from './PillNav';

/**
 * Root layout — floating PillNav + page content with top padding
 * to clear the fixed navbar.
 */
export default function Layout() {
  return (
    <div className="min-h-screen">
      <PillNav />

      {/* Main content — padded below the floating nav */}
      <main className="pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-ink/10 py-6 text-center text-xs text-ink/40 font-body">
        © {new Date().getFullYear()} VendorLoan Tracker
      </footer>
    </div>
  );
}

