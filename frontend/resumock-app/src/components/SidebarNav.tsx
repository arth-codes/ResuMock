import { NavLink } from 'react-router-dom';

const navItems = [
  { to: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { to: '/resume-library', icon: 'description', label: 'Resume Library' },
  { to: '/history', icon: 'history', label: 'Interview History' },
  { to: '/settings', icon: 'settings', label: 'Settings' },
];

interface SidebarNavProps {
  sidebarContent?: React.ReactNode; // slot for page-specific sidebar bottom content
}

export function SidebarNav({ sidebarContent }: SidebarNavProps) {
  return (
    <aside className="hidden md:flex flex-col w-16 lg:w-56 bg-[var(--color-surface-lowest)] border-r border-[var(--color-outline-variant)]/40 py-5 px-3 justify-between fixed top-0 bottom-0 left-0 z-40">
      <div className="space-y-6">
        {/* Logo */}
        <NavLink to="/dashboard" className="flex items-center gap-2.5 px-2">
          <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] flex items-center justify-center font-black text-lg shrink-0">R</div>
          <span className="hidden lg:inline text-lg font-black tracking-tight text-[var(--color-on-surface)]">ResuMock</span>
        </NavLink>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {navItems.map(({ to, icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-full font-semibold text-xs transition-all ${
                  isActive
                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] font-bold shadow-sm shadow-[var(--color-primary)]/10'
                    : 'text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-high)] hover:text-[var(--color-on-surface)]'
                }`
              }
            >
              <span className="material-symbols-outlined text-lg">{icon}</span>
              <span className="hidden lg:inline">{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Page-specific sidebar bottom content */}
      <div>{sidebarContent}</div>
    </aside>
  );
}

// ── Mobile Bottom Nav ─────────────────────────────────────────────────────────
const mobileNavItems = [
  { to: '/dashboard', icon: 'dashboard', label: 'Home' },
  { to: '/resume-library', icon: 'description', label: 'Resumes' },
  { to: '/history', icon: 'history', label: 'History' },
  { to: '/settings', icon: 'settings', label: 'Settings' },
];

export function MobileBottomNav() {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-14 bg-[var(--color-surface-lowest)]/95 backdrop-blur-lg border-t border-[var(--color-outline-variant)]/60 flex items-center z-40 overflow-hidden">
      {mobileNavItems.map(({ to, icon, label }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex-1 flex flex-col items-center justify-center py-1 min-w-0 ${isActive ? 'text-[var(--color-primary)]' : 'text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)]'}`
          }
        >
          <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>{icon}</span>
          <span className="text-[9px] font-bold truncate leading-tight mt-0.5">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
