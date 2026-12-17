import React, { useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Cpu,
  FilePlus2,
  Home,
  Info,
  Menu,
  SearchCheck,
  ShieldCheck,
  X,
  Database,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useComplaints } from '@/context/ComplaintsContext';
import { Button } from '@/components/ui/button';

const MAIN_NAV = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/report', label: 'Report a Complaint', icon: FilePlus2 },
  { to: '/track', label: 'Track Complaint', icon: SearchCheck },
  { to: '/dashboard', label: 'Civic Dashboard', icon: BarChart3 },
  { to: '/about', label: 'About the Project', icon: Info },
];

const ADMIN_NAV = [{ to: '/admin', label: 'Administration Panel', icon: ShieldCheck }];

function CivicCrest() {
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#142B4A" />
      <rect x="3" y="3" width="34" height="34" rx="8" fill="none" stroke="#F2A900" strokeOpacity="0.55" strokeWidth="1.2" />
      <path d="M20 8L28 13V16H12V13L20 8Z" fill="#F2A900" />
      <rect x="13" y="18" width="2.8" height="10" rx="1" fill="#FFFFFF" />
      <rect x="18.6" y="18" width="2.8" height="10" rx="1" fill="#FFFFFF" />
      <rect x="24.2" y="18" width="2.8" height="10" rx="1" fill="#FFFFFF" />
      <rect x="10.5" y="29.5" width="19" height="2.5" rx="1" fill="#64AFE9" />
    </svg>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { health, storageMode } = useComplaints();
  const location = useLocation();

  const isAdminRoute = location.pathname.startsWith('/admin');

  const renderLinks = (onNavigate?: () => void) => (
    <div className="flex flex-1 flex-col justify-between">
      <div className="space-y-6">
        <div>
          <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Citizen Services
          </p>
          <nav className="space-y-1" aria-label="Main Navigation">
            {MAIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-[#142B4A] text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#142B4A]'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-200 pt-5">
          <div className="mb-2 flex items-center justify-between px-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Administration</p>
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
              Prototype
            </span>
          </div>
          <nav className="space-y-1" aria-label="Administration Navigation">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-[#1769AA] text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#142B4A]'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-slate-200 bg-[#F7F9FC] p-3.5 text-xs">
        <div className="flex items-center gap-2 font-semibold text-[#142B4A]">
          <Cpu className="h-3.5 w-3.5 text-[#1769AA]" />
          <span>Adaption Labs Stack</span>
        </div>
        <p className="mt-1 font-mono text-[11px] text-slate-600">{health.aiModel}</p>
        <div className="mt-2 flex items-center gap-1.5">
          <span
            className={cn(
              'h-2 w-2 rounded-full',
              health.aiConfigured ? 'bg-emerald-500' : 'bg-amber-500'
            )}
          />
          <span className="text-[11px] text-slate-600">
            {!health.checked
              ? 'Checking inference endpoint...'
              : health.aiConfigured
                ? 'Live AI endpoint ready'
                : 'ADAPTION_API_KEY not set'}
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500">
          <Database className="h-3 w-3 shrink-0" />
          <span>{storageMode === 'supabase' ? 'Supabase PostgreSQL' : 'Session Demo Storage'}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F9FC] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-[264px] lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5">
          <Link to="/" className="flex items-center gap-3">
            <CivicCrest />
            <div className="leading-tight">
              <div className="text-sm font-extrabold tracking-tight text-[#142B4A]">
                Chennai Civic
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1769AA]">
                Intelligence
              </div>
            </div>
          </Link>
        </div>
        <div className="flex flex-1 flex-col overflow-y-auto px-4 py-5">{renderLinks()}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
              <Link to="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5">
                <CivicCrest />
                <div className="leading-tight">
                  <div className="text-sm font-extrabold text-[#142B4A]">Chennai Civic</div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1769AA]">
                    Intelligence
                  </div>
                </div>
              </Link>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-1 flex-col overflow-y-auto p-4">
              {renderLinks(() => setMobileOpen(false))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex flex-1 flex-col lg:pl-[264px]">
        {/* Top Accent Strip + Header */}
        <div className="h-1 w-full bg-gradient-to-r from-[#142B4A] via-[#1769AA] to-[#F2A900]" />
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2 text-xs sm:text-sm">
                <span className="hidden font-semibold text-[#142B4A] sm:inline">
                  Your Voice. Our City. Smarter Governance.
                </span>
                <span className="rounded-full border border-amber-200 bg-[#FFF9E6] px-2.5 py-0.5 text-[11px] font-semibold text-[#9B6800]">
                  Experimental Civic-Tech Platform
                </span>
                {isAdminRoute && (
                  <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800">
                    Admin Mode
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Link to="/track" className="hidden sm:inline-block">
                <Button variant="outline" size="sm">
                  Track Status
                </Button>
              </Link>
              <Link to="/report">
                <Button variant="default" size="sm">
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Report Issue
                </Button>
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div>
              <p className="font-semibold text-[#142B4A]">
                Chennai Civic Intelligence — Powered by Custom Civic Intelligence Datasets &amp; Adaption Labs AI
              </p>
              <p className="mt-1">
                Experimental civic-tech prototype. Portal submissions are not automatically registered with Greater
                Chennai Corporation (GCC) unless an authorized integration is configured.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 font-medium text-slate-600">
              <Link to="/report" className="hover:text-[#1769AA]">
                Submit Complaint
              </Link>
              <Link to="/dashboard" className="hover:text-[#1769AA]">
                Analytics
              </Link>
              <Link to="/about" className="hover:text-[#1769AA]">
                Architecture
              </Link>
              <Link to="/admin" className="hover:text-[#1769AA]">
                Admin Console
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
