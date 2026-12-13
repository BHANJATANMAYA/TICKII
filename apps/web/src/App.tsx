import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { AuthProvider } from './context/AuthContext';
import { AdminPage } from './pages/AdminPage';
import { EventDetailPage } from './pages/EventDetailPage';
import { EventsPage } from './pages/EventsPage';
import { LoginPage } from './pages/LoginPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { RegisterPage } from './pages/RegisterPage';

export default function App() {
  return (
    <AuthProvider>
      <div className="flex min-h-screen flex-col bg-white text-zinc-950">
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <Routes>
            <Route path="/" element={<EventsPage />} />
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/bookings" element={<MyBookingsPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="mt-16 border-t border-zinc-200 bg-zinc-950 text-zinc-100">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/tickii.png"
                  alt=""
                  aria-hidden="true"
                  className="h-7 w-7 rounded-lg object-cover ring-1 ring-white/20"
                />
                <span className="text-sm font-medium uppercase tracking-[0.12em] text-white">
                  TICKII
                </span>
              </div>
              <p className="max-w-xs text-xs leading-relaxed text-zinc-400">
                Architectural live event ticketing. Instant verified seat reservations with
                transparent pricing across concerts, summits, workshops, and theater.
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-medium uppercase tracking-[0.14em] text-zinc-500">Navigation</p>
              <ul className="space-y-1.5 text-zinc-300">
                <li>
                  <Link to="/" className="transition hover:text-white hover:underline">
                    Upcoming Events
                  </Link>
                </li>
                <li>
                  <Link to="/bookings" className="transition hover:text-white hover:underline">
                    Your Passes
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="transition hover:text-white hover:underline">
                    Member Sign In
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-medium uppercase tracking-[0.14em] text-zinc-500">
                Box Office Guarantee
              </p>
              <p className="leading-relaxed text-zinc-400">
                Atomic PostgreSQL seat locking, exact cent-level totals, and one-click pre-event
                cancellation.
              </p>
            </div>
          </div>

          <div className="border-t border-zinc-800">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-[11px] uppercase tracking-[0.08em] text-zinc-500 sm:flex-row sm:px-6">
              <span>&copy; {new Date().getFullYear()} TICKII Box Office</span>
              <span>Curated Live Seating</span>
            </div>
          </div>
        </footer>
      </div>
    </AuthProvider>
  );
}
