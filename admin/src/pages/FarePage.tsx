import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { api, ApiError } from '../lib/api';
import type { FareRule, Route } from '../types';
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
  useConfirm,
} from '../components/ui';
import { Icon } from '../components/Icon';

interface FareForm {
  routeId: string;
  baseFare: string;
  perStopFare: string;
  studentDiscountPct: string;
  pwdDiscountPct: string;
  seniorDiscountPct: string;
}

const EMPTY_FORM: FareForm = {
  routeId: '',
  baseFare: '15',
  perStopFare: '0',
  studentDiscountPct: '20',
  pwdDiscountPct: '20',
  seniorDiscountPct: '20',
};

export function FarePage(): ReactNode {
  const [rules, setRules] = useState<FareRule[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FareRule | null>(null);
  const [form, setForm] = useState<FareForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const confirm = useConfirm();

  const load = useCallback(async () => {
    try {
      const [ruleList, routeList] = await Promise.all([
        api<FareRule[]>('/fare'),
        api<Route[]>('/routes?active=true'),
      ]);
      setRules(ruleList);
      setRoutes(routeList);
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load fare rules');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate(): void {
    setEditing(null);
    setForm({ ...EMPTY_FORM, routeId: routes[0]?.id ?? '' });
    setFormError('');
    setOpen(true);
  }

  function openEdit(rule: FareRule): void {
    setEditing(rule);
    setForm({
      routeId: rule.routeId,
      baseFare: String(Number(rule.baseFare)),
      perStopFare: String(Number(rule.perStopFare)),
      studentDiscountPct: String(rule.studentDiscountPct),
      pwdDiscountPct: String(rule.pwdDiscountPct),
      seniorDiscountPct: String(rule.seniorDiscountPct),
    });
    setFormError('');
    setOpen(true);
  }

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!form.routeId) {
      setFormError('Choose a route.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        routeId: form.routeId,
        baseFare: Number(form.baseFare),
        perStopFare: Number(form.perStopFare),
        studentDiscountPct: Number(form.studentDiscountPct),
        pwdDiscountPct: Number(form.pwdDiscountPct),
        seniorDiscountPct: Number(form.seniorDiscountPct),
      };
      if (editing) {
        await api<FareRule>(`/fare/${editing.id}`, { method: 'PATCH', body: payload });
        setNotice('Fare rule updated.');
      } else {
        await api<{ id: string }>('/fare', { method: 'POST', body: payload });
        setNotice('Fare rule created.');
      }
      setOpen(false);
      await load();
    } catch (caught) {
      setFormError(caught instanceof ApiError ? caught.message : 'Could not save the fare rule');
    } finally {
      setSaving(false);
    }
  }

  function requestRemove(rule: FareRule): void {
    const route = routes.find((item) => item.id === rule.routeId);
    confirm.ask({
      title: 'Delete fare rule',
      message: `Delete the fare rule for ${route?.code ?? 'this route'}?`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => remove(rule),
    });
  }

  async function remove(rule: FareRule): Promise<void> {
    try {
      await api<void>(`/fare/${rule.id}`, { method: 'DELETE' });
      setNotice('Fare rule deleted.');
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete the fare rule');
    }
  }

  if (loading) return <Spinner label="Loading fare rules" />;

  return (
    <div className="stack">
      {error ? <ErrorNote message={error} /> : null}
      {notice ? <SuccessNote message={notice} /> : null}

      <div className="toolbar">
        <p className="muted small">
          Base fare applies to every ride; each stop travelled adds the per-stop fare. Discounts
          apply to students, PWDs and seniors.
        </p>
        <Button onClick={openCreate}>
          <Icon name="plus" size={16} /> New fare rule
        </Button>
      </div>

      <Card title="Fare rules" subtitle="Used by the student fare calculator.">
        {rules.length === 0 ? (
          <p className="muted">No fare rules yet. Add one so students can estimate fares.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Route</th>
                  <th>Base fare</th>
                  <th>Per stop</th>
                  <th>Student</th>
                  <th>PWD</th>
                  <th>Senior</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rules.map((rule) => {
                  const route = routes.find((item) => item.id === rule.routeId);
                  return (
                    <tr key={rule.id}>
                      <td>
                        <strong>{route?.code ?? '—'}</strong>
                        <div className="cell-sub">{route?.name ?? rule.routeId.slice(0, 8)}</div>
                      </td>
                      <td>₱{Number(rule.baseFare).toFixed(2)}</td>
                      <td>₱{Number(rule.perStopFare).toFixed(2)}</td>
                      <td>{rule.studentDiscountPct}%</td>
                      <td>{rule.pwdDiscountPct}%</td>
                      <td>{rule.seniorDiscountPct}%</td>
                      <td>
                        <Badge status={rule.isActive ? 'active' : 'inactive'} />
                      </td>
                      <td>
                        <div className="row-actions">
                          <Button size="sm" variant="secondary" onClick={() => openEdit(rule)}>
                            Edit
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => requestRemove(rule)}>
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={open}
        title={editing ? 'Edit fare rule' : 'New fare rule'}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="fare-form" loading={saving}>
              {editing ? 'Save changes' : 'Create rule'}
            </Button>
          </>
        }
      >
        <form id="fare-form" className="form-grid" onSubmit={(event) => void submit(event)}>
          {formError ? <ErrorNote message={formError} /> : null}
          <Field label="Route">
            <Select
              value={form.routeId}
              onChange={(event) => setForm({ ...form, routeId: event.target.value })}
            >
              {routes.map((route) => (
                <option key={route.id} value={route.id}>
                  {route.code} · {route.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="form-grid form-grid--two">
            <Field label="Base fare (₱)">
              <Input
                type="number"
                min="0"
                step="0.25"
                value={form.baseFare}
                onChange={(event) => setForm({ ...form, baseFare: event.target.value })}
              />
            </Field>
            <Field label="Per stop (₱)">
              <Input
                type="number"
                min="0"
                step="0.25"
                value={form.perStopFare}
                onChange={(event) => setForm({ ...form, perStopFare: event.target.value })}
              />
            </Field>
          </div>
          <div className="form-grid form-grid--two">
            <Field label="Student discount (%)">
              <Input
                type="number"
                min="0"
                max="100"
                value={form.studentDiscountPct}
                onChange={(event) => setForm({ ...form, studentDiscountPct: event.target.value })}
              />
            </Field>
            <Field label="PWD discount (%)">
              <Input
                type="number"
                min="0"
                max="100"
                value={form.pwdDiscountPct}
                onChange={(event) => setForm({ ...form, pwdDiscountPct: event.target.value })}
              />
            </Field>
            <Field label="Senior discount (%)">
              <Input
                type="number"
                min="0"
                max="100"
                value={form.seniorDiscountPct}
                onChange={(event) => setForm({ ...form, seniorDiscountPct: event.target.value })}
              />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog {...confirm.dialog} />
    </div>
  );
}
