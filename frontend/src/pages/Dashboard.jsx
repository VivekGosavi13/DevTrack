import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlarmClock,
  CalendarClock,
  CheckCircle2,
  CircleDot,
  Columns3,
  FolderKanban,
  FolderPlus,
  ListChecks,
  Plus,
  Timer,
  TrendingUp,
} from 'lucide-react';

import Button from '../components/common/Button.jsx';
import PageHeading from '../components/common/PageHeading.jsx';
import StatCard from '../components/dashboard/StatCard.jsx';
import CompletionChart from '../components/dashboard/CompletionChart.jsx';
import ProjectProgressList from '../components/dashboard/ProjectProgressList.jsx';
import UpcomingDeadlines from '../components/dashboard/UpcomingDeadlines.jsx';
import RecentActivity from '../components/dashboard/RecentActivity.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import { SkeletonStatGrid } from '../components/common/Skeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import * as dashboardService from '../services/dashboard.service.js';
import { greeting, todayLong } from '../utils/format.js';

const EMPTY_STATS = {
  totalProjects: 0,
  activeProjects: 0,
  completedProjects: 0,
  totalTasks: 0,
  pendingTasks: 0,
  inProgressTasks: 0,
  reviewTasks: 0,
  completedTasks: 0,
  overdueTasks: 0,
  upcomingDeadlines: 0,
};

function productivityMessage(stats) {
  if (stats.overdueTasks > 0) {
    return `${stats.overdueTasks} task${stats.overdueTasks === 1 ? ' is' : 's are'} overdue. Clearing those first usually pays off.`;
  }
  if (stats.inProgressTasks > 0) {
    return `${stats.inProgressTasks} task${stats.inProgressTasks === 1 ? '' : 's'} in progress. Finish one before starting the next.`;
  }
  if (stats.pendingTasks > 0) {
    return `${stats.pendingTasks} task${stats.pendingTasks === 1 ? '' : 's'} waiting. Pick the smallest one and start.`;
  }
  if (stats.completedTasks > 0) {
    return 'Everything is clear. A good moment to plan the next piece of work.';
  }
  return 'Nothing tracked yet. Create a project and add your first task.';
}

export default function Dashboard() {
  const { user } = useAuth();
  const { openProjectForm, openTaskForm, dataVersion } = useUI();

  const [stats, setStats] = useState(EMPTY_STATS);
  const [chart, setChart] = useState([]);
  const [progress, setProgress] = useState({ items: [], total: 0 });
  const [upcoming, setUpcoming] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, chartData, progressData, upcomingData, activityData] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getChart(),
        dashboardService.getProjectProgress(),
        dashboardService.getUpcomingTasks(),
        dashboardService.getRecentActivity(),
      ]);
      setStats(statsData);
      setChart(chartData);
      setProgress(progressData);
      setUpcoming(upcomingData);
      setActivity(activityData);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  const isBrandNew = !loading && !error && stats.totalProjects === 0 && stats.totalTasks === 0;

  return (
    <div>
      <PageHeading
        title={`${greeting()}, ${user?.name?.split(' ')[0] || 'developer'}`}
        subtitle={todayLong()}
        actions={
          <>
            <Button variant="secondary" icon={FolderPlus} onClick={() => openProjectForm()}>
              New project
            </Button>
            <Button icon={Plus} onClick={() => openTaskForm()}>
              New task
            </Button>
          </>
        }
      />

      {error ? (
        <ErrorState message={error.message} onRetry={load} />
      ) : isBrandNew ? (
        <div className="card p-8">
          <div className="mx-auto max-w-xl text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-50 text-accent">
              <TrendingUp className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-semibold text-ink">Your workspace is empty</h2>
            <p className="mt-1 text-sm text-muted">
              DevTrack fills up as you work. Three steps and the dashboard starts showing real numbers.
            </p>
          </div>

          <ol className="mx-auto mt-8 grid max-w-2xl gap-3 sm:grid-cols-3">
            {[
              { step: '1', title: 'Create a project', text: 'Group the work you are building.', icon: FolderKanban },
              { step: '2', title: 'Add tasks', text: 'Break it into pieces with due dates.', icon: ListChecks },
              { step: '3', title: 'Work the board', text: 'Drag tasks across the Kanban columns.', icon: Columns3 },
            ].map(({ step, title, text, icon: Icon }) => (
              <li key={step} className="rounded-lg border border-line bg-canvas/50 p-4 text-left">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-2xs font-semibold text-white">{step}</span>
                  <Icon className="h-4 w-4 text-muted" aria-hidden="true" />
                </div>
                <p className="mt-2 text-sm font-medium text-ink">{title}</p>
                <p className="mt-0.5 text-xs text-muted">{text}</p>
              </li>
            ))}
          </ol>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <Button icon={FolderPlus} onClick={() => openProjectForm()}>
              Create your first project
            </Button>
            <Button variant="secondary" icon={Plus} onClick={() => openTaskForm()}>
              Add a task
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted">{productivityMessage(stats)}</p>

          {loading ? (
            <SkeletonStatGrid />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              <StatCard label="Total projects" value={stats.totalProjects} icon={FolderKanban} to="/projects" />
              <StatCard label="Active projects" value={stats.activeProjects} icon={Timer} tone="accent" to="/projects?status=Active" />
              <StatCard label="Completed projects" value={stats.completedProjects} icon={CheckCircle2} tone="success" to="/projects?status=Completed" />
              <StatCard label="Total tasks" value={stats.totalTasks} icon={ListChecks} to="/tasks" />
              <StatCard label="Pending tasks" value={stats.pendingTasks} icon={CircleDot} to="/tasks?status=To+Do" />
              <StatCard label="In progress" value={stats.inProgressTasks} icon={Timer} tone="accent" to="/tasks?status=In+Progress" />
              <StatCard label="In review" value={stats.reviewTasks} icon={CircleDot} to="/tasks?status=In+Review" />
              <StatCard label="Completed tasks" value={stats.completedTasks} icon={CheckCircle2} tone="success" to="/tasks?status=Done" />
              <StatCard label="Overdue tasks" value={stats.overdueTasks} icon={AlarmClock} tone="danger" to="/tasks?overdue=true" />
              <StatCard label="Due in 7 days" value={stats.upcomingDeadlines} icon={CalendarClock} tone="warning" to="/tasks?sort=dueDate" />
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <CompletionChart data={chart} loading={loading} />
            </div>
            <ProjectProgressList projects={progress.items} total={progress.total} loading={loading} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <UpcomingDeadlines tasks={upcoming} loading={loading} />
            <RecentActivity items={activity} loading={loading} />
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface p-3">
            <span className="mr-1 text-xs font-medium text-muted">Quick actions</span>
            <Button variant="secondary" size="sm" icon={FolderPlus} onClick={() => openProjectForm()}>
              New project
            </Button>
            <Button variant="secondary" size="sm" icon={Plus} onClick={() => openTaskForm()}>
              New task
            </Button>
            <Link
              to="/kanban"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-canvas"
            >
              <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
              Open Kanban
            </Link>
            <Link
              to="/tasks"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-canvas"
            >
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
              View all tasks
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
