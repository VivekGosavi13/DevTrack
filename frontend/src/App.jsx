import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

import AppRoutes from './routes/AppRoutes.jsx';

const TITLES = {
  '/': 'Overview',
  '/projects': 'My Projects',
  '/tasks': 'My Tasks',
  '/kanban': 'Kanban Board',
  '/activity': 'Activity',
  '/settings': 'Settings',
  '/login': 'Sign in',
  '/register': 'Create account',
};

export default function App() {
  const location = useLocation();

  useEffect(() => {
    const base = TITLES[location.pathname];
    document.title = base ? `${base} · DevTrack` : 'DevTrack · Your Personal Developer Workspace';
  }, [location.pathname]);

  return <AppRoutes />;
}
