import { useState } from 'react';
import { Outlet } from 'react-router-dom';

import Sidebar from './Sidebar.jsx';
import Header from './Header.jsx';
import ProjectFormModal from '../projects/ProjectFormModal.jsx';
import TaskFormModal from '../tasks/TaskFormModal.jsx';
import { UIProvider, useUI } from '../../context/UIContext.jsx';

function Shell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { projectForm, closeProjectForm, taskForm, closeTaskForm, notifyDataChanged } = useUI();

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenSidebar={() => setSidebarOpen(true)} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1180px]">
            <Outlet />
          </div>
        </main>
      </div>

      <ProjectFormModal
        open={projectForm.open}
        project={projectForm.project}
        onClose={closeProjectForm}
        onSaved={notifyDataChanged}
      />
      <TaskFormModal
        open={taskForm.open}
        task={taskForm.task}
        defaults={taskForm.defaults}
        onClose={closeTaskForm}
        onSaved={notifyDataChanged}
      />
    </div>
  );
}

export default function AppLayout() {
  return (
    <UIProvider>
      <Shell />
    </UIProvider>
  );
}
