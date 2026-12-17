import { useState } from 'react';
import {
  FiBookOpen,
  FiClock,
  FiFileText,
  FiGrid,
  FiHelpCircle,
  FiLogOut,
  FiMenu,
  FiMessageSquare,
  FiMoon,
  FiSun,
  FiUser,
  FiZap,
} from 'react-icons/fi';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: <FiGrid /> },
  { to: '/documents', label: 'My Documents', icon: <FiFileText /> },
  { to: '/summary', label: 'AI Summary', icon: <FiZap /> },
  { to: '/chat', label: 'AI Study Chatbot', icon: <FiMessageSquare /> },
  { to: '/quiz', label: 'AI Quiz Generator', icon: <FiHelpCircle /> },
  { to: '/history', label: 'History', icon: <FiClock /> },
  { to: '/profile', label: 'Profile', icon: <FiUser /> },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="d-flex min-vh-100">
      {sidebarOpen && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-lg-none"
          style={{ zIndex: 1025 }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`ss-sidebar d-flex flex-column p-3 ${sidebarOpen ? 'open' : ''}`}>
        <div className="d-flex align-items-center gap-2 px-2 py-2 mb-4">
          <div
            className="rounded-3 d-flex align-items-center justify-content-center text-white"
            style={{ width: 38, height: 38, backgroundColor: 'var(--ss-indigo)' }}
          >
            <FiBookOpen size={20} />
          </div>
          <div>
            <div className="fw-bold lh-sm">Snap &amp; Study</div>
            <small className="text-muted">AI Learning Assistant</small>
          </div>
        </div>

        <nav className="nav flex-column gap-1 flex-grow-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `ss-nav-link ${isActive ? 'active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-top pt-3 mt-3">
          <div className="d-flex align-items-center justify-content-between px-2 mb-3">
            <div className="text-truncate me-2">
              <div className="fw-semibold small text-truncate">{user?.name}</div>
              <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                {user?.email}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={toggleTheme}
              title="Toggle theme"
              aria-label="Toggle light or dark mode"
            >
              {theme === 'light' ? <FiMoon /> : <FiSun />}
            </button>
          </div>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm w-100 d-flex align-items-center justify-content-center gap-2"
            onClick={handleLogout}
          >
            <FiLogOut />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="flex-grow-1 d-flex flex-column min-w-0">
        <header className="d-lg-none d-flex align-items-center justify-content-between px-3 py-2 border-bottom bg-body">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <FiMenu size={18} />
          </button>
          <span className="fw-bold">Snap &amp; Study</span>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <FiMoon /> : <FiSun />}
          </button>
        </header>

        <main className="flex-grow-1 p-3 p-md-4 container-fluid" style={{ maxWidth: 1280 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
