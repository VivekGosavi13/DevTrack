import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { PriorityBadge, StatusBadge } from '../components/common/Badge.jsx';
import TaskList from '../components/tasks/TaskList.jsx';
import Pagination from '../components/common/Pagination.jsx';
import { KanbanCardBody } from '../components/kanban/KanbanCard.jsx';

const task = {
  id: 't1',
  title: 'Build the checkout flow',
  description: 'Wire the cart to Stripe',
  status: 'In Progress',
  priority: 'High',
  dueDate: new Date(Date.now() + 2 * 86400000).toISOString(),
  tags: ['backend', 'payments'],
  isOverdue: false,
  project: { id: 'p1', name: 'E-commerce Web Application', color: '#16A34A' },
};

describe('Task components', () => {
  it('renders priority and status badges with their labels', () => {
    render(
      <div>
        <PriorityBadge priority="Urgent" />
        <StatusBadge status="In Review" />
      </div>
    );

    expect(screen.getByText('Urgent')).toBeInTheDocument();
    expect(screen.getByText('In Review')).toBeInTheDocument();
  });

  it('renders a task row with project, status and priority', () => {
    render(
      <MemoryRouter>
        <TaskList tasks={[task]} onOpen={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} />
      </MemoryRouter>
    );

    expect(screen.getAllByText('Build the checkout flow').length).toBeGreaterThan(0);
    expect(screen.getAllByText('E-commerce Web Application').length).toBeGreaterThan(0);
    expect(screen.getAllByText('In Progress').length).toBeGreaterThan(0);
    expect(screen.getAllByText('High').length).toBeGreaterThan(0);
  });

  it('renders the empty state when there are no tasks', () => {
    render(
      <MemoryRouter>
        <TaskList tasks={[]} onOpen={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByText('No tasks found')).toBeInTheDocument();
  });

  it('renders pagination details', () => {
    render(<Pagination meta={{ page: 2, limit: 10, total: 24, totalPages: 3, hasNextPage: true, hasPrevPage: true }} onPageChange={vi.fn()} />);

    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /previous/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /next/i })).toBeEnabled();
  });

  it('renders a kanban card body with project and due date', () => {
    render(
      <MemoryRouter>
        <KanbanCardBody task={task} />
      </MemoryRouter>
    );

    expect(screen.getByText('Build the checkout flow')).toBeInTheDocument();
    expect(screen.getByText('E-commerce Web Application')).toBeInTheDocument();
    expect(screen.getByText('payments')).toBeInTheDocument();
  });
});
