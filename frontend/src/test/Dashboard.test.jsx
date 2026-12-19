import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const stats = {
  totalProjects: 3,
  activeProjects: 2,
  completedProjects: 1,
  totalTasks: 14,
  pendingTasks: 5,
  inProgressTasks: 4,
  reviewTasks: 2,
  completedTasks: 3,
  overdueTasks: 1,
  upcomingDeadlines: 2,
};

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ user: { id: '1', name: 'Test Developer', email: 'test@example.com' }, loading: false }),
}));

vi.mock('../context/UIContext.jsx', () => ({
  useUI: () => ({
    openProjectForm: vi.fn(),
    openTaskForm: vi.fn(),
    dataVersion: 0,
    notifyDataChanged: vi.fn(),
  }),
}));

vi.mock('../services/dashboard.service.js', () => ({
  getStats: vi.fn(() => Promise.resolve(stats)),
  getChart: vi.fn(() =>
    Promise.resolve([
      { date: '2026-12-12', label: 'Sat', completed: 0 },
      { date: '2026-12-13', label: 'Sun', completed: 1 },
      { date: '2026-12-14', label: 'Mon', completed: 0 },
      { date: '2026-12-15', label: 'Tue', completed: 2 },
      { date: '2026-12-16', label: 'Wed', completed: 0 },
      { date: '2026-12-17', label: 'Thu', completed: 1 },
      { date: '2026-12-18', label: 'Fri', completed: 1 },
    ])
  ),
  getProjectProgress: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 'p1', name: 'Personal Portfolio Website', color: '#6366F1', status: 'Active', progress: 60, taskCount: 5, completedTaskCount: 3 },
      ],
      total: 1,
    })
  ),
  getUpcomingTasks: vi.fn(() =>
    Promise.resolve([
      {
        id: 't1',
        title: 'Set up Stripe test checkout',
        status: 'In Progress',
        priority: 'Urgent',
        dueDate: new Date(Date.now() + 86400000).toISOString(),
        project: { id: 'p1', name: 'E-commerce Web Application', color: '#16A34A' },
      },
    ])
  ),
  getRecentActivity: vi.fn(() =>
    Promise.resolve([
      { id: 'a1', action: 'task.completed', entityType: 'task', entityId: 't1', description: 'Task "Design hero" completed', createdAt: new Date().toISOString() },
    ])
  ),
}));

const { default: Dashboard } = await import('../pages/Dashboard.jsx');

describe('Dashboard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders the greeting with the user first name', async () => {
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Test/);
  });

  it('renders the ten statistics from the API', async () => {
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText('Total projects')).toBeInTheDocument());

    const labels = [
      'Total projects',
      'Active projects',
      'Completed projects',
      'Total tasks',
      'Pending tasks',
      'In progress',
      'In review',
      'Completed tasks',
      'Overdue tasks',
      'Due in 7 days',
    ];

    for (const label of labels) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }

    expect(screen.getAllByText('14').length).toBeGreaterThan(0);
    expect(screen.getAllByText('3').length).toBeGreaterThan(0);
  });

  it('renders project progress and upcoming deadlines', async () => {
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText('Project progress')).toBeInTheDocument());
    expect(screen.getByText('Personal Portfolio Website')).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();
    expect(screen.getByText('Set up Stripe test checkout')).toBeInTheDocument();
    expect(screen.getByText('Task "Design hero" completed')).toBeInTheDocument();
  });

  it('shows the empty state for a brand new account', async () => {
    const service = await import('../services/dashboard.service.js');
    service.getStats.mockResolvedValueOnce({ ...stats, totalProjects: 0, totalTasks: 0 });
    service.getProjectProgress.mockResolvedValueOnce({ items: [], total: 0 });
    service.getUpcomingTasks.mockResolvedValueOnce([]);
    service.getRecentActivity.mockResolvedValueOnce([]);

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(await screen.findByText('Your workspace is empty')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create your first project/i })).toBeInTheDocument();
  });
});
