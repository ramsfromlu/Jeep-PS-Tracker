import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getSocket } from '../lib/socket';
import { initials } from '../lib/format';
import { useTheme } from '../theme/ThemeProvider';
import { Icon } from './Icon';
import { Logo } from './Logo';
import { PageHeader } from './ui';

interface NavItem {
  to: string;
  label: string;
  description: string;
  icon: string;
  badge?: number;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    title: 'Operations',
    items: [
      { to: '/', label: 'Dashboard', description: 'Live operations at a glance', icon: 'dashboard' },
      { to: '/live', label: 'Live map', description: 'Jeepney locations and route activity', icon: 'map' },
    ],
  },
  {
    title: 'Management',
    items: [
      { to: '/routes', label: 'Routes', description: 'Route lines, colors and stop order', icon: 'routes' },
      { to: '/stops', label: 'Stops', description: 'Student-facing pickup points', icon: 'stops' },
      { to: '/jeepneys', label: 'Jeepneys', description: 'Fleet records and assignments', icon: 'jeepneys' },
      { to: '/drivers', label: 'Drivers', description: 'Approvals and duty status', icon: 'drivers' },
      { to: '/users', label: 'Users', description: 'Student and admin accounts', icon: 'users' },
      { to: '/fare', label: 'Fare rules', description: 'Per-route fares and discounts', icon: 'fare' },
    ],
  },
  {
    title: 'Monitoring',
    items: [
      { to: '/reports', label: 'Reports', description: 'Student reports and resolution queue', icon: 'reports' },
      { to: '/announcements', label: 'Announcements', description: 'Broadcasts to students and drivers', icon: 'announcements' },
      { to: '/lost-found', label: 'Lost & found', description: 'Reported items and claims', icon: 'lostfound' },
      { to: '/sos', label: 'SOS alerts', description: 'Urgent safety alerts', icon: 'sos' },
      { to: '/analytics', label: 'Analytics', description: 'Activity and usage trends', icon: 'analytics' },
    ],
  },
  {
    title: 'System',
    items: [
      { to: '/settings', label: 'Settings', description: 'Profile, session and service checks', icon: 'settings' },
    ],
  },
];

const navItems = navGroups.flatMap((group) => group.items);

function ThemeToggle(): ReactNode {
  const { mode, setMode } = useTheme();
  const next = mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light';
  const label = mode === 'light' ? 'Dark' : mode === 'dark' ? 'System' : 'Light';
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={`Theme: ${mode}. Switch to ${next}`}
      onClick={() => setMode(next)}
    >
      <Icon name={mode === 'dark' ? 'moon' : 'sun'} size={15} />
      {label}
    </button>
  );
}

export function Layout(): ReactNode {
  const { user, logout } = useAuth();
  const { scheme } = useTheme();
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sosCount, setSosCount] = useState(0);
  const [connected, setConnected] = useState(false);

  const current = navItems.find((item) => item.to === location.pathname);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    // Use the shared singleton instead of a second connection. Under StrictMode
    // this effect runs twice; only detach our own listeners on cleanup so we do
    // not tear down a connection other screens still rely on.
    const socket = getSocket();
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const bump = () => setSosCount((count) => count + 1);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('sos:alert', bump);
    socket.on('sos:update', bump);
    if (socket.connected) setConnected(true);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('sos:alert', bump);
      socket.off('sos:update', bump);
    };
  }, []);

  return (
    <div className="shell">
      <button type="button" className="skip-link" onClick={() => mainRef.current?.focus()}>
        Skip to content
      </button>

      {menuOpen ? (
        <button
          type="button"
          className="sidebar__scrim"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <aside
        id="admin-sidebar"
        className={`sidebar${menuOpen ? ' sidebar--open' : ''}`}
        aria-label="Admin navigation"
      >
        <NavLink to="/" className="brand" aria-label="Jeep PS Tracker dashboard">
          <Logo variant="icon" tone="dark" size={36} decorative />
          <div>
            <strong>Jeep PS Tracker</strong>
            <small>Operations console</small>
          </div>
        </NavLink>

        <nav className="nav" aria-label="Primary">
          {navGroups.map((group) => (
            <div key={group.title} className="nav__group">
              <span className="nav__group-title">{group.title}</span>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  title={item.label}
                  className={({ isActive }) => `nav__link${isActive ? ' nav__link--active' : ''}`}
                >
                  <Icon name={item.icon} size={18} />
                  <span>{item.label}</span>
                  {item.to === '/sos' && sosCount > 0 ? (
                    <span className="nav__badge" aria-label={`${sosCount} SOS updates`}>
                      {sosCount > 99 ? '99+' : sosCount}
                    </span>
                  ) : null}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar__foot">
          <div className="sidebar__status" role="status">
            <span className={`dot ${connected ? 'dot--on' : 'dot--off'}`} />
            {connected ? 'Realtime connected' : 'Reconnecting…'}
          </div>
          <button type="button" className="sidebar__logout" onClick={() => void logout()}>
            <Icon name="logout" size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn topbar__menu"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            aria-controls="admin-sidebar"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Icon name={menuOpen ? 'x' : 'menu'} size={20} />
          </button>
          <div className="topbar__crumb">
            <span>Workspace</span>
            <Icon name="chevron" size={14} />
            <strong>{current?.label ?? 'Dashboard'}</strong>
          </div>
          <div className="topbar__tools">
            <ThemeToggle />
            <div className="topbar__user">
              <div className="avatar" aria-hidden>{initials(user?.displayName ?? '') || 'JP'}</div>
              <div className="topbar__identity">
                <strong>{user?.displayName}</strong>
                <small>{user?.email}</small>
              </div>
            </div>
          </div>
        </header>

        <main className="content" id="main-content" ref={mainRef} tabIndex={-1}>
          <PageHeader
            title={current?.label ?? 'Dashboard'}
            description={current?.description ?? 'Live operations at a glance'}
          />
          <Outlet />
          <span className="sr-only" aria-live="polite">
            {scheme === 'dark' ? 'Dark theme active' : 'Light theme active'}
          </span>
        </main>
      </div>
    </div>
  );
}
