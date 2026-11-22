import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { authStore } from '../lib/api';
import { Icon } from './Icon';

interface NavItem {
  to: string;
  label: string;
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
      { to: '/', label: 'Dashboard', icon: 'dashboard' },
      { to: '/live', label: 'Live map', icon: 'map' },
    ],
  },
  {
    title: 'Management',
    items: [
      { to: '/routes', label: 'Routes', icon: 'routes' },
      { to: '/stops', label: 'Stops', icon: 'stops' },
      { to: '/jeepneys', label: 'Jeepneys', icon: 'jeepneys' },
      { to: '/drivers', label: 'Drivers', icon: 'drivers' },
      { to: '/users', label: 'Users', icon: 'users' },
      { to: '/fare', label: 'Fare rules', icon: 'fare' },
    ],
  },
  {
    title: 'Monitoring',
    items: [
      { to: '/reports', label: 'Reports', icon: 'reports' },
      { to: '/announcements', label: 'Announcements', icon: 'announcements' },
      { to: '/lost-found', label: 'Lost & found', icon: 'lostfound' },
      { to: '/sos', label: 'SOS alerts', icon: 'sos' },
      { to: '/analytics', label: 'Analytics', icon: 'analytics' },
    ],
  },
  {
    title: 'System',
    items: [{ to: '/settings', label: 'Settings', icon: 'settings' }],
  },
];

export function Layout(): ReactNode {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sosCount, setSosCount] = useState(0);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const socket = io(
      (import.meta.env.VITE_SOCKET_URL as string | undefined) ?? undefined,
      {
        auth: { token: authStore.access },
        transports: ['websocket', 'polling'],
      },
    );
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    const bump = () => setSosCount((count) => count + 1);
    socket.on('sos:alert', bump);
    socket.on('sos:update', bump);
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, []);

  const title =
    navGroups
      .flatMap((group) => group.items)
      .find((item) => item.to === location.pathname)?.label ?? 'Jeep PS Tracker';

  return (
    <div className="shell">
      <aside className={`sidebar${menuOpen ? ' sidebar--open' : ''}`}>
        <div className="brand">
          <span className="brand__mark">JP</span>
          <div>
            <strong>Jeep PS Tracker</strong>
            <small>Barangay admin</small>
          </div>
        </div>

         <nav className="nav">
           {navGroups.map((group) => (
             <div key={group.title} className="nav__group">
               <span className="nav__group-title">{group.title}</span>
               {group.items.map((item) => (
                 <NavLink
                   key={item.to}
                   to={item.to}
                   end={item.to === '/'}
                   className={({ isActive }) => `nav__link${isActive ? ' nav__link--active' : ''}`}
                 >
                   <Icon name={item.icon} size={18} />
                   <span>{item.label}</span>
                   {item.to === '/sos' && sosCount > 0 ? (
                     <span className="nav__badge">{sosCount > 99 ? '99+' : sosCount}</span>
                   ) : null}
                 </NavLink>
               ))}
             </div>
           ))}
         </nav>

        <div className="sidebar__foot">
          <span className={`dot ${connected ? 'dot--on' : 'dot--off'}`} />
          {connected ? 'Realtime connected' : 'Reconnecting…'}
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn topbar__menu"
            aria-label="Toggle navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            ≡
          </button>
          <div>
            <h1>{title}</h1>
            <p className="topbar__sub">Real-time jeepney operations · PUP area</p>
          </div>
          <div className="topbar__user">
            <div className="avatar">{user?.displayName.slice(0, 2).toUpperCase()}</div>
            <div className="topbar__identity">
              <strong>{user?.displayName}</strong>
              <small>{user?.email}</small>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => void logout()}>
              <Icon name="logout" size={16} />
              Sign out
            </button>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
