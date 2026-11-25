import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { api, ApiError } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { Announcement, Route } from '../types';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ErrorNote,
  Field,
  Input,
  Modal,
  Select,
  Spinner,
  SuccessNote,
  Textarea,
  useConfirm,
} from '../components/ui';
import { Icon } from '../components/Icon';

interface AnnouncementForm {
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'urgent';
  routeId: string;
  endsAt: string;
}

const EMPTY_FORM: AnnouncementForm = {
  title: '',
  message: '',
  severity: 'info',
  routeId: '',
  endsAt: '',
};

function toLocalInput(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function AnnouncementsPage(): ReactNode {
  const [items, setItems] = useState<Announcement[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [form, setForm] = useState<AnnouncementForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const confirm = useConfirm();

  const load = useCallback(async () => {
    try {
      const [announcementList, routeList] = await Promise.all([
        api<Announcement[]>('/announcements/all'),
        api<Route[]>('/routes?active=true'),
      ]);
      setItems(announcementList);
      setRoutes(routeList);
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load announcements');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate(): void {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setOpen(true);
  }

  function openEdit(item: Announcement): void {
    setEditing(item);
    setForm({
      title: item.title,
      message: item.message,
      severity: item.severity,
      routeId: item.routeId ?? '',
      endsAt: toLocalInput(item.endsAt),
    });
    setFormError('');
    setOpen(true);
  }

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (form.title.trim().length < 2 || form.message.trim().length < 2) {
      setFormError('Add a title and message.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        title: form.title.trim(),
        message: form.message.trim(),
        severity: form.severity,
        routeId: form.routeId || null,
        ...(form.endsAt ? { endsAt: new Date(form.endsAt).toISOString() } : {}),
      };
      if (editing) {
        await api<Announcement>(`/announcements/${editing.id}`, { method: 'PATCH', body: payload });
        setNotice('Announcement updated.');
      } else {
        await api<Announcement>('/announcements', { method: 'POST', body: payload });
        setNotice('Announcement published.');
      }
      setOpen(false);
      await load();
    } catch (caught) {
      setFormError(caught instanceof ApiError ? caught.message : 'Could not save the announcement');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(item: Announcement): Promise<void> {
    try {
      await api(`/announcements/${item.id}`, {
        method: 'PATCH',
        body: { isActive: !item.isActive },
      });
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update the announcement');
    }
  }

  async function remove(item: Announcement): Promise<void> {
    try {
      await api<void>(`/announcements/${item.id}`, { method: 'DELETE' });
      setNotice('Announcement deleted.');
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete the announcement');
    }
  }

  if (loading) return <Spinner label="Loading announcements" />;

  return (
    <div className="stack">
      {error ? <ErrorNote message={error} /> : null}
      {notice ? <SuccessNote message={notice} /> : null}

      <div className="toolbar">
        <p className="muted small">
          Announcements appear in the student app. Leave the route empty to broadcast to everyone.
        </p>
        <Button onClick={openCreate}>
          <Icon name="plus" size={16} /> New announcement
        </Button>
      </div>

      <Card title="Announcements" subtitle="Service updates, advisories and delays.">
        {items.length === 0 ? (
          <p className="muted">No announcements yet.</p>
        ) : (
          <div className="report-grid">
            {items.map((item) => (
              <article key={item.id} className="report-card">
                <header>
                  <span className="pill">{item.routeName ?? 'All routes'}</span>
                  <Badge status={item.isActive ? 'active' : 'inactive'} />
                </header>
                <strong>{item.title}</strong>
                <p>{item.message}</p>
                <dl className="detail-grid detail-grid--tight">
                  <div>
                    <dt>Severity</dt>
                    <dd>{item.severity}</dd>
                  </div>
                  <div>
                    <dt>Ends</dt>
                    <dd>{formatDateTime(item.endsAt)}</dd>
                  </div>
                  <div>
                    <dt>Created</dt>
                    <dd>{formatDateTime(item.createdAt)}</dd>
                  </div>
                </dl>
                <div className="row-actions">
                  <Button size="sm" variant="secondary" onClick={() => openEdit(item)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => void toggleActive(item)}>
                    {item.isActive ? 'Archive' : 'Publish'}
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      confirm.ask({
                        title: 'Delete announcement',
                        message: `Delete “${item.title}”?`,
                        confirmLabel: 'Delete',
                        danger: true,
                        onConfirm: () => remove(item),
                      })
                    }
                  >
                    Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={open}
        title={editing ? 'Edit announcement' : 'New announcement'}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="announcement-form" loading={saving}>
              {editing ? 'Save changes' : 'Publish'}
            </Button>
          </>
        }
      >
        <form
          id="announcement-form"
          className="form-grid"
          onSubmit={(event) => void submit(event)}
        >
          {formError ? <ErrorNote message={formError} /> : null}
          <Field label="Title">
            <Input
              value={form.title}
              maxLength={160}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
            />
          </Field>
          <Field label="Message">
            <Textarea
              rows={5}
              maxLength={2000}
              value={form.message}
              onChange={(event) => setForm({ ...form, message: event.target.value })}
            />
          </Field>
          <div className="form-grid form-grid--two">
            <Field label="Severity">
              <Select
                value={form.severity}
                onChange={(event) =>
                  setForm({ ...form, severity: event.target.value as AnnouncementForm['severity'] })
                }
              >
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="urgent">Urgent</option>
              </Select>
            </Field>
            <Field label="Route" hint="Leave empty to broadcast to all students.">
              <Select
                value={form.routeId}
                onChange={(event) => setForm({ ...form, routeId: event.target.value })}
              >
                <option value="">All routes</option>
                {routes.map((route) => (
                  <option key={route.id} value={route.id}>
                    {route.code} · {route.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Ends at" hint="Defaults to 7 days from publishing.">
            <Input
              type="datetime-local"
              value={form.endsAt}
              onChange={(event) => setForm({ ...form, endsAt: event.target.value })}
            />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog {...confirm.dialog} />
    </div>
  );
}
