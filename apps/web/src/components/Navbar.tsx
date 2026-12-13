import { Calendar, LogOut, ShieldCheck, Ticket, User as UserIcon } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.08em] transition-all ${
      isActive
        ? 'bg-zinc-950 text-white'
        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="group inline-flex items-center gap-2.5 text-zinc-950"
          >
            <img
              src="/tickii.png"
              alt="TICKII logo"
              className="h-8 w-8 rounded-lg object-cover ring-1 ring-zinc-900/10 transition-transform duration-200 group-hover:scale-105"
            />
            <span className="text-base font-medium tracking-[0.06em] uppercase text-zinc-950">
              TICKII
            </span>
          </Link>

          <nav aria-label="Main navigation" className="flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Events</span>
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/bookings" className={navLinkClass}>
                <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                <span>My Bookings</span>
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Admin</span>
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {isAuthenticated && user ? (
            <>
              <div className="hidden items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-800 sm:inline-flex">
                <UserIcon className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                <span>{user.name}</span>
                {isAdmin && (
                  <span className="rounded-full bg-zinc-950 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                    Admin
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.06em] text-zinc-900 transition hover:border-zinc-950 hover:bg-zinc-950 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full px-4 py-1.5 text-xs font-medium uppercase tracking-[0.06em] text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-full border border-zinc-950 bg-zinc-950 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.06em] text-white transition hover:bg-zinc-800"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
