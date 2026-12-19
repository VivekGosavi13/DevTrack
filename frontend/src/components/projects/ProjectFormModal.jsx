import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import Input from '../common/Input.jsx';
import Select from '../common/Select.jsx';
import Textarea from '../common/Textarea.jsx';
import { PROJECT_COLORS, PROJECT_STATUSES } from '../../utils/constants.js';
import { toDateInput } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';
import * as projectService from '../../services/project.service.js';

const EMPTY = {
  name: '',
  description: '',
  color: PROJECT_COLORS[0],
  status: 'Planning',
  startDate: '',
  dueDate: '',
};

export default function ProjectFormModal({ open, onClose, project = null, onSaved }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(project?.id);

  useEffect(() => {
    if (!open) return;
    if (project) {
      setValues({
        name: project.name || '',
        description: project.description || '',
        color: project.color || PROJECT_COLORS[0],
        status: project.status === 'Archived' ? 'Active' : project.status || 'Planning',
        startDate: toDateInput(project.startDate),
        dueDate: toDateInput(project.dueDate),
      });
    } else {
      setValues(EMPTY);
    }
    setErrors({});
  }, [open, project]);

  const update = (field) => (event) => {
    const value = event.target.value;
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!values.name.trim()) next.name = 'Project name is required';
    else if (values.name.trim().length < 2) next.name = 'Use at least 2 characters';
    if (values.startDate && values.dueDate && new Date(values.dueDate) < new Date(values.startDate)) {
      next.dueDate = 'Target date cannot be before the start date';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim(),
        color: values.color,
        status: values.status,
        startDate: values.startDate || null,
        dueDate: values.dueDate || null,
      };

      const saved = isEdit ? await projectService.updateProject(project.id, payload) : await projectService.createProject(payload);
      toast.success(isEdit ? 'Project updated' : 'Project created');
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
      title={isEdit ? 'Edit project' : 'New project'}
      description={isEdit ? 'Update the project details.' : 'Group related tasks under one project.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="project-form" loading={saving}>
            {isEdit ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input label="Project name" required value={values.name} onChange={update('name')} error={errors.name} placeholder="Personal Portfolio Website" maxLength={120} />

        <Textarea
          label="Description"
          value={values.description}
          onChange={update('description')}
          error={errors.description}
          rows={3}
          maxLength={2000}
          placeholder="What is this project for?"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Status"
            value={values.status}
            onChange={update('status')}
            options={PROJECT_STATUSES.filter((status) => status !== 'Archived').map((status) => ({ value: status, label: status }))}
          />
          <div>
            <span className="label">Color</span>
            <div className="flex flex-wrap gap-2 pt-1">
              {PROJECT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setValues((current) => ({ ...current, color }))}
                  aria-label={`Use color ${color}`}
                  aria-pressed={values.color === color}
                  className={cn(
                    'h-6 w-6 rounded-full border transition-transform',
                    values.color === color ? 'scale-110 border-ink ring-2 ring-offset-2 ring-offset-surface' : 'border-transparent hover:scale-105'
                  )}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Start date" type="date" value={values.startDate} onChange={update('startDate')} error={errors.startDate} />
          <Input label="Target completion" type="date" value={values.dueDate} onChange={update('dueDate')} error={errors.dueDate} />
        </div>
      </form>
    </Modal>
  );
}
