import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const UIContext = createContext(null);

/**
 * App-wide UI state for the global "Create" actions. Any page can open the
 * project or task form without owning it, and every page can listen for
 * `dataVersion` to refetch after a global change.
 */
export function UIProvider({ children }) {
  const [projectForm, setProjectForm] = useState({ open: false, project: null });
  const [taskForm, setTaskForm] = useState({ open: false, task: null, defaults: null });
  const [dataVersion, setDataVersion] = useState(0);

  const openProjectForm = useCallback((project = null) => setProjectForm({ open: true, project }), []);
  const closeProjectForm = useCallback(() => setProjectForm({ open: false, project: null }), []);

  const openTaskForm = useCallback((task = null, defaults = null) => setTaskForm({ open: true, task, defaults }), []);
  const closeTaskForm = useCallback(() => setTaskForm({ open: false, task: null, defaults: null }), []);

  const notifyDataChanged = useCallback(() => setDataVersion((version) => version + 1), []);

  const value = useMemo(
    () => ({
      projectForm,
      openProjectForm,
      closeProjectForm,
      taskForm,
      openTaskForm,
      closeTaskForm,
      dataVersion,
      notifyDataChanged,
    }),
    [projectForm, openProjectForm, closeProjectForm, taskForm, openTaskForm, closeTaskForm, dataVersion, notifyDataChanged]
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI() {
  const context = useContext(UIContext);
  if (!context) throw new Error('useUI must be used inside a UIProvider');
  return context;
}
