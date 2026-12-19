import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import Input from '../common/Input.jsx';
import Select from '../common/Select.jsx';
import Textarea from '../common/Textarea.jsx';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../utils/constants.js';
import { toDateInput } from '../../utils/format.js';
import * as taskService from '../../services/task.service.js';
import * as projectService from '../../services/project.service.js';

const EMPTY = {
  title: '',
  description: '',
  project: '',
  status: 'To Do',
  priority: 'Medium',
  dueDate: '',
  tags: '',
};

export default function TaskFormModal({ open, onClose, task = null, defaults = null, onSaved }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [projects, setProjects] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loadingProjects, setLoadingProjects] = useState(false);

  const isEdit = Boolean(task?.id);

  useEffect(() => {
    if (!open) return;

    setValues(
      task
        ? {
            title: task.title || '',
            description: task.description || '',
            project: task.project?.id || '',
            status: task.status || 'To Do',
            priority: task.priority || 'Medium',
            dueDate: toDateInput(task.dueDate),
            tags: (task.tags || []).join(', '),
          }
        : {
            ...EMPTY,
            project: defaults?.project || '',
            status: defaults?.status || 'To Do',
            priority: defaults?.priority || 'Medium',
            dueDate: defaults?.dueDate ? toDateInput(defaults.dueDate) : '',
          }
    );
    setErrors({});
  }, [open, task, defaults]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    (async () => {
      setLoadingProjects(true);
      try {
        const options = await projectService.listProjectOptions();
        if (!cancelled) setProjects(options);
      } catch (error) {
        if (!cancelled) toast.error(error.message);
      } finally {
        if (!cancelled) setLoadingProjects(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open]);

  const update = (field) => (event) => {
    const value = event.target.value;
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!values.title.trim()) next.title = 'Task title is required';
    else if (values.title.trim().length < 2) next.title = 'Use at least 2 characters';
    if (!values.project) next.project = 'Choose a project';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const tags = values.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean)
        .slice(0, 10);

      const payload = {
        title: values.title.trim(),
        description: values.description.trim(),
        project: values.project,
        status: values.status,
        priority: values.priority,
        dueDate: values.dueDate || null,
        tags,
      };

      const saved = isEdit ? await taskService.updateTask(task.id, payload) : await taskService.createTask(payload);
      toast.success(isEdit ? 'Task updated' : 'Task created');
      onSaved?.(saved);
      onClose();
    } catch (error) {
      if (error.fieldErrors?.length) {
        setErrors(Object.fromEntries(error.fieldErrors.map((item) => [item.field, item.message])));
      }
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit task' : 'New task'}
      description={isEdit ? 'Update the task details.' : 'Add a task to one of your projects.'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="task-form" loading={saving}>
            {isEdit ? 'Save changes' : 'Create task'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input label="Task title" required value={values.title} onChange={update('title')} error={errors.title} placeholder="Wire up the checkout API" maxLength={160} />

        <Textarea label="Description" value={values.description} onChange={update('description')} rows={3} maxLength={4000} placeholder="What needs to happen?" />

        <Select
          label="Project"
          required
          value={values.project}
          onChange={update('project')}
          error={errors.project}
          placeholder={loadingProjects ? 'Loading projects...' : projects.length ? 'Select a project' : 'Create a project first'}
          options={projects.map((project) => ({ value: project.id, label: project.name }))}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Select label="Status" value={values.status} onChange={update('status')} options={TASK_STATUSES.map((status) => ({ value: status, label: status }))} />
          <Select label="Priority" value={values.priority} onChange={update('priority')} options={TASK_PRIORITIES.map((priority) => ({ value: priority, label: priority }))} />
          <Input label="Due date" type="date" value={values.dueDate} onChange={update('dueDate')} error={errors.dueDate} />
        </div>

        <Input label="Tags" value={values.tags} onChange={update('tags')} hint="Comma separated, up to 10 tags" placeholder="frontend, api" />
      </form>
    </Modal>
  );
}
