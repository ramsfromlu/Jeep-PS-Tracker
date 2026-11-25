import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { api, ApiError } from '../lib/api';
import type { Driver, Jeepney, Route } from '../types';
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
import { QrCode } from '../components/QrCode';

interface JeepneyForm {
  plateNo: string;
  bodyNo: string;
  model: string;
  capacity: string;
  routeId: string;
  isActive: boolean;
}

const emptyForm: JeepneyForm = {
  plateNo: '',
  bodyNo: '',
  model: '',
  capacity: '18',
  routeId: '',
  isActive: true,
};

export function JeepneysPage(): ReactNode {
  const [jeepneys, setJeepneys] = useState<Jeepney[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const confirm = useConfirm();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Jeepney | null>(null);
  const [form, setForm] = useState<JeepneyForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [assigning, setAssigning] = useState<Jeepney | null>(null);
  const [assignDriverId, setAssignDriverId] = useState('');
  const [assigningBusy, setAssigningBusy] = useState(false);
  const [qrJeepney, setQrJeepney] = useState<Jeepney | null>(null);

  const load = useCallback(async () => {
    try {
      const [fleet, routeList, driverList] = await Promise.all([
        api<Jeepney[]>('/jeepneys'),
        api<Route[]>('/routes'),
        api<Driver[]>('/admin/drivers', { auth: true }),
      ]);
      setJeepneys(fleet);
      setRoutes(routeList);
      setDrivers(driverList);
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load jeepneys');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const assignableDrivers = useMemo(
    () => drivers.filter((driver) => driver.isApproved && driver.status === 'offline'),
    [drivers],
  );

  function openCreate(): void {
    setEditing(null);
    setForm(emptyForm);
    setFormError('');
    setOpen(true);
  }

  function openEdit(jeepney: Jeepney): void {
    setEditing(jeepney);
    setForm({
      plateNo: jeepney.plateNo,
      bodyNo: jeepney.bodyNo ?? '',
      model: jeepney.model ?? '',
      capacity: String(jeepney.capacity),
      routeId: jeepney.routeId ?? '',
      isActive: jeepney.isActive,
    });
    setFormError('');
    setOpen(true);
  }

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        plateNo: form.plateNo.trim(),
        bodyNo: form.bodyNo.trim() || null,
        model: form.model.trim() || null,
        capacity: Number(form.capacity),
        routeId: form.routeId || null,
        isActive: form.isActive,
      };
      if (editing) {
        await api<Jeepney>(`/jeepneys/${editing.id}`, { method: 'PATCH', body: payload });
        setNotice(`Jeepney ${payload.plateNo} updated.`);
      } else {
        await api<Jeepney>('/jeepneys', { method: 'POST', body: payload });
        setNotice(`Jeepney ${payload.plateNo} created.`);
      }
      setOpen(false);
      await load();
    } catch (caught) {
      setFormError(caught instanceof ApiError ? caught.message : 'Could not save the jeepney');
    } finally {
      setSaving(false);
    }
  }

  async function saveAssignment(): Promise<void> {
    if (!assigning) return;
    setAssigningBusy(true);
    try {
      await api<Jeepney>(`/jeepneys/${assigning.id}/assign`, {
        method: 'PATCH',
        body: { driverId: assignDriverId || null },
      });
      setNotice(assignDriverId ? 'Driver assigned.' : 'Driver unassigned.');
      setAssigning(null);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not assign the driver');
    } finally {
      setAssigningBusy(false);
    }
  }

  async function disable(jeepney: Jeepney): Promise<void> {
    try {
      await api<Jeepney>(`/jeepneys/${jeepney.id}`, { method: 'DELETE' });
      setNotice(`Jeepney ${jeepney.plateNo} disabled.`);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not disable the jeepney');
    }
  }

  if (loading) return <Spinner label="Loading fleet" />;

  return (
    <div className="stack">
      {error ? <ErrorNote message={error} /> : null}
      {notice ? <SuccessNote message={notice} /> : null}

      <Card
        title="Jeepney fleet"
        subtitle="Each jeepney belongs to one route and can have one assigned driver."
        action={
          <Button onClick={openCreate}>
            <Icon name="plus" size={16} /> New jeepney
          </Button>
        }
      >
        {jeepneys.length === 0 ? (
          <p className="muted">No jeepneys yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Plate</th>
                  <th>Body</th>
                  <th>Model</th>
                  <th>Route</th>
                  <th>Driver</th>
                  <th>Capacity</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {jeepneys.map((jeepney) => (
                  <tr key={jeepney.id}>
                    <td>
                      <strong>{jeepney.plateNo}</strong>
                    </td>
                    <td>{jeepney.bodyNo ?? '—'}</td>
                    <td className="cell-sub">{jeepney.model ?? '—'}</td>
                    <td>
                      {jeepney.route ? (
                        <span className="route-chip" style={{ borderColor: jeepney.route.color, color: jeepney.route.color }}>
                          {jeepney.route.code}
                        </span>
                      ) : (
                        <span className="muted">Unassigned</span>
                      )}
                    </td>
                    <td>
                      {jeepney.assignedDriver ? (
                        <div>
                          <strong>{jeepney.assignedDriver.displayName}</strong>
                          <small className="cell-sub">
                            <Badge status={jeepney.assignedDriver.status} />
                          </small>
                        </div>
                      ) : (
                        <span className="muted">No driver</span>
                      )}
                    </td>
                    <td>{jeepney.capacity}</td>
                    <td>
                      <Badge status={jeepney.isActive ? 'active' : 'offline'} />
                    </td>
                    <td className="cell-actions">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setAssigning(jeepney);
                          setAssignDriverId(jeepney.assignedDriver?.id ?? '');
                        }}
                      >
                        Assign
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => openEdit(jeepney)}>
                        Edit
                      </Button>
                      {jeepney.isActive ? (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            confirm.ask({
                              title: 'Disable jeepney',
                              message: `Disable jeepney ${jeepney.plateNo}?`,
                              confirmLabel: 'Disable',
                              danger: true,
                              onConfirm: () => disable(jeepney),
                            })
                          }
                        >
                          Disable
                        </Button>
                      ) : null}
                       <Button size="sm" variant="ghost" onClick={() => setQrJeepney(jeepney)}>QR</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={open}
        title={editing ? `Edit ${editing.plateNo}` : 'New jeepney'}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="jeepney-form" loading={saving}>
              {editing ? 'Save changes' : 'Create jeepney'}
            </Button>
          </>
        }
      >
        <form id="jeepney-form" className="form-grid" onSubmit={(event) => void submit(event)}>
          {formError ? <ErrorNote message={formError} /> : null}
          <Field label="Plate number">
            <Input
              value={form.plateNo}
              onChange={(event) => setForm({ ...form, plateNo: event.target.value })}
              required
              minLength={3}
            />
          </Field>
          <Field label="Body number">
            <Input
              value={form.bodyNo}
              onChange={(event) => setForm({ ...form, bodyNo: event.target.value })}
              placeholder="A-01"
            />
          </Field>
          <Field label="Model">
            <Input
              value={form.model}
              onChange={(event) => setForm({ ...form, model: event.target.value })}
              placeholder="Isuzu Elf"
            />
          </Field>
          <Field label="Capacity">
            <Input
              type="number"
              min={1}
              max={80}
              value={form.capacity}
              onChange={(event) => setForm({ ...form, capacity: event.target.value })}
              required
            />
          </Field>
          <Field label="Route">
            <Select
              value={form.routeId}
              onChange={(event) => setForm({ ...form, routeId: event.target.value })}
            >
              <option value="">Unassigned</option>
              {routes.map((route) => (
                <option key={route.id} value={route.id}>
                  {route.code} · {route.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Active">
            <label className="switch">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
              />
              <span>Available for duty</span>
            </label>
          </Field>
        </form>
      </Modal>

      <Modal
        open={assigning !== null}
        title={assigning ? `Assign driver · ${assigning.plateNo}` : 'Assign driver'}
        onClose={() => setAssigning(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAssigning(null)}>
              Cancel
            </Button>
            <Button onClick={() => void saveAssignment()} loading={assigningBusy}>
              Save assignment
            </Button>
          </>
        }
      >
        <div className="stack">
          <p className="muted small">
            Only approved drivers who are currently offline can be assigned. A driver can hold one
            jeepney at a time.
          </p>
          <Field label="Driver">
            <Select value={assignDriverId} onChange={(event) => setAssignDriverId(event.target.value)}>
              <option value="">No driver</option>
              {assignableDrivers.map((driver) => (
                <option key={driver.id} value={driver.id}>
                  {driver.displayName} · {driver.jeepney?.plateNo ?? 'no jeepney'}
                </option>
              ))}
            </Select>
          </Field>
          {assignableDrivers.length === 0 ? (
            <p className="muted small">
              There are no offline approved drivers available. Ask a driver to go offline first.
            </p>
          ) : null}
        </div>
      </Modal>
      <Modal
        open={qrJeepney !== null}
        title={qrJeepney ? `QR code � ${qrJeepney.plateNo}` : 'QR code'}
        onClose={() => setQrJeepney(null)}
      >
        {qrJeepney ? (
          <div className="stack" style={{ alignItems: 'center', gap: 12 }}>
            <QrCode value={`jeep:${qrJeepney.id}`} size={220} />
            <p className="muted small">
              {qrJeepney.plateNo} � {qrJeepney.route?.name ?? 'Unassigned'}
            </p>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog {...confirm.dialog} />
    </div>
  );
}
