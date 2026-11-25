import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { api, ApiError } from '../lib/api';
import type { Stop } from '../types';
import { LiveMap, type MapMarker } from '../components/LiveMap';
import { LocationPicker } from '../components/LocationPicker';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ErrorNote,
  Field,
  Input,
  Modal,
  Spinner,
  SuccessNote,
  useConfirm,
} from '../components/ui';
import { Icon } from '../components/Icon';

interface StopForm {
  name: string;
  lat: string;
  lng: string;
  isActive: boolean;
}

const emptyForm: StopForm = { name: '', lat: '14.5980', lng: '121.0110', isActive: true };

export function StopsPage(): ReactNode {
  const [stops, setStops] = useState<Stop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Stop | null>(null);
  const [form, setForm] = useState<StopForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [coordinateError, setCoordinateError] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const confirm = useConfirm();

  const load = useCallback(async () => {
    try {
      setStops(await api<Stop[]>('/stops'));
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load stops');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return stops;
    return stops.filter((stop) => stop.name.toLowerCase().includes(needle));
  }, [stops, query]);

  const selected = stops.find((stop) => stop.id === selectedId) ?? null;

  const markers = useMemo<MapMarker[]>(
    () =>
      filtered.map((stop) => ({
        id: stop.id,
        lat: stop.lat,
        lng: stop.lng,
        label: stop.name,
        subtitle: stop.isActive ? 'Active stop' : 'Disabled',
        color: stop.isActive ? '#38bdf8' : '#64748b',
        onClick: () => setSelectedId(stop.id),
      })),
    [filtered],
  );

  function openCreate(lat?: number, lng?: number): void {
    setEditing(null);
    setForm({
      name: '',
      lat: (lat ?? 14.598).toFixed(6),
      lng: (lng ?? 121.011).toFixed(6),
      isActive: true,
    });
    setFormError('');
    setCoordinateError('');
    setOpen(true);
  }

  function openEdit(stop: Stop): void {
    setEditing(stop);
    setForm({
      name: stop.name,
      lat: String(stop.lat),
      lng: String(stop.lng),
      isActive: stop.isActive,
    });
    setFormError('');
    setCoordinateError('');
    setOpen(true);
  }

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      setCoordinateError('Enter a valid latitude (-90 to 90) and longitude (-180 to 180).');
      setSaving(false);
      return;
    }
    try {
      const payload = {
        name: form.name.trim(),
        lat,
        lng,
        isActive: form.isActive,
      };
      if (editing) {
        await api<Stop>(`/stops/${editing.id}`, { method: 'PATCH', body: payload });
        setNotice('Stop updated.');
      } else {
        const created = await api<Stop>('/stops', { method: 'POST', body: payload });
        setSelectedId(created.id);
        setNotice('Stop created.');
      }
      setOpen(false);
      await load();
    } catch (caught) {
      setFormError(caught instanceof ApiError ? caught.message : 'Could not save the stop');
    } finally {
      setSaving(false);
    }
  }

  async function disable(stop: Stop): Promise<void> {
    try {
      await api<Stop>(`/stops/${stop.id}`, { method: 'DELETE' });
      setNotice(`${stop.name} disabled.`);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not disable the stop');
    }
  }

  async function confirmDelete(): Promise<void> {
    if (!selected || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await api<unknown>(`/admin/stops/${selected.id}`, { method: 'DELETE' });
      setStops((current) => current.filter((stop) => stop.id !== selected.id));
      setSelectedId(null);
      setDeleteOpen(false);
      setNotice('Stop deleted.');
    } catch (caught) {
      const message =
        caught instanceof ApiError
          ? caught.message
          : caught instanceof Error
            ? caught.message
            : 'Could not delete the stop';
      const routes = (caught instanceof ApiError ? (caught.details as { routes?: Array<{ name: string }> } | undefined)?.routes : undefined) ?? [];
      if (routes.length > 0) {
        setDeleteError(`This stop is used by: ${routes.map((route) => route.name).join(', ')}. Remove it from those routes first, or use Disable instead.`);
      } else {
        setDeleteError(message);
      }
    } finally {
      setDeleting(false);
    }
  }

  if (loading) return <Spinner label="Loading stops" />;

  return (
    <div className="stack">
      {error ? <ErrorNote message={error} /> : null}
      {notice ? <SuccessNote message={notice} /> : null}

      <div className="grid grid--map">
        <Card
          title="Stops"
          subtitle="Click the map to place a new stop, or edit coordinates below."
          action={
            <Button onClick={() => openCreate()}>
              <Icon name="plus" size={16} /> New stop
            </Button>
          }
        >
          <div className="toolbar toolbar--tight">
            <Input
              placeholder="Search stops…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <span className="muted small">{filtered.length} shown</span>
          </div>

          {filtered.length === 0 ? (
            <p className="muted">No stops match this search.</p>
          ) : (
            <ul className="fleet-list fleet-list--scroll">
              {filtered.map((stop) => (
                <li key={stop.id}>
                  <button
                    type="button"
                    className={`fleet${selectedId === stop.id ? ' fleet--active' : ''}`}
                    onClick={() => setSelectedId(stop.id)}
                  >
                    <span className="fleet__dot" style={{ background: stop.isActive ? '#38bdf8' : '#64748b' }} />
                    <span className="fleet__main">
                      <strong>{stop.name}</strong>
                      <small>
                        {stop.lat.toFixed(5)}, {stop.lng.toFixed(5)}
                      </small>
                    </span>
                    <Badge status={stop.isActive ? 'active' : 'offline'} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="stack">
          <Card>
            <LiveMap
              markers={markers}
              height="440px"
              fit={!selected}
              center={selected ? [selected.lat, selected.lng] : undefined}
              zoom={selected ? 17 : 14}
              onPick={(lat, lng) => openCreate(lat, lng)}
            />
            <p className="muted small">Tip: click anywhere on the map to pre-fill a new stop.</p>
          </Card>

          {selected ? (
            <Card title={selected.name} subtitle="Stop details">
              <dl className="detail-grid">
                <div>
                  <dt>Coordinates</dt>
                  <dd>
                    {selected.lat.toFixed(6)}, {selected.lng.toFixed(6)}
                  </dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>{selected.isActive ? 'Active' : 'Disabled'}</dd>
                </div>
              </dl>
              <div className="row-actions">
                <Button size="sm" variant="secondary" onClick={() => openEdit(selected)}>
                  Edit stop
                </Button>
                {selected.isActive ? (
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      confirm.ask({
                        title: 'Disable stop',
                        message: `Disable ${selected.name}? Existing routes will keep the stop but students won't see it.`,
                        confirmLabel: 'Disable',
                        danger: true,
                        onConfirm: () => disable(selected),
                      })
                    }
                  >
                    Disable
                  </Button>
                ) : null}
                 <Button
                   variant="danger"
                   onClick={() => {
                     setDeleteError('');
                     setDeleteOpen(true);
                   }}
                 >
                   Delete
                 </Button>
               </div>
            </Card>
          ) : null}
        </div>
      </div>

      <Modal
        open={open}
        title={editing ? `Edit ${editing.name}` : 'New stop'}
        onClose={() => setOpen(false)}
        wide
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="stop-form" loading={saving}>
              {editing ? 'Save changes' : 'Create stop'}
            </Button>
          </>
        }
      >
        <form id="stop-form" className="stack" onSubmit={(event) => void submit(event)}>
          {formError ? <ErrorNote message={formError} /> : null}
          <Field label="Stop name">
            <Input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              required
              minLength={2}
            />
          </Field>
          <div className="form-grid">
            <Field label="Latitude">
              <Input
                type="number"
                step="0.000001"
                min={-90}
                max={90}
                value={form.lat}
                onChange={(event) => {
                   const next = event.target.value;
                   setForm((current) => ({ ...current, lat: next }));
                   const parsed = Number(next);
                   if (!Number.isFinite(parsed) || parsed < -90 || parsed > 90) {
                     setCoordinateError('Latitude must be between -90 and 90.');
                   } else {
                     setCoordinateError('');
                   }
                 }}
                required
              />
            </Field>
            <Field label="Longitude">
              <Input
                type="number"
                step="0.000001"
                min={-180}
                max={180}
                value={form.lng}
                onChange={(event) => {
                   const next = event.target.value;
                   setForm((current) => ({ ...current, lng: next }));
                   const parsed = Number(next);
                   if (!Number.isFinite(parsed) || parsed < -180 || parsed > 180) {
                     setCoordinateError('Longitude must be between -180 and 180.');
                   } else {
                     setCoordinateError('');
                   }
                 }}
                required
              />
            </Field>
          </div>
          <Field label="Active">
            <label className="switch">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
              />
              <span>Visible to students</span>
            </label>
          </Field>
           {coordinateError ? <p className="note note--error">{coordinateError}</p> : null}
           <LocationPicker
             value={
               Number.isFinite(Number(form.lat)) &&
               Number(form.lat) >= -90 &&
               Number(form.lat) <= 90 &&
               Number.isFinite(Number(form.lng)) &&
               Number(form.lng) >= -180 &&
               Number(form.lng) <= 180
                 ? { lat: Number(form.lat), lng: Number(form.lng) }
                 : { lat: 14.598, lng: 121.011 }
             }
             onChange={(lat, lng) =>
               setForm((current) => ({ ...current, lat: lat.toFixed(6), lng: lng.toFixed(6) }))
             }
             onSelect={(result) => {
               setForm((current) => (current.name.trim() ? current : { ...current, name: result.name }));
             }}
             height="320px"
           />
        </form>
      </Modal>
      <Modal
        open={deleteOpen}
        title="Delete stop?"
        onClose={() => {
          if (!deleting) setDeleteOpen(false);
        }}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void confirmDelete()} loading={deleting} disabled={deleting}>
              Delete
            </Button>
          </>
        }
      >
        {deleteError ? <p className="note note--error">{deleteError}</p> : null}
        <p>
          Delete <strong>{selected?.name}</strong>?
        </p>
        <p className="muted small">
          Coordinates: {selected?.lat.toFixed(6)}, {selected?.lng.toFixed(6)}
        </p>
        <p className="note note--error">
          This cannot be undone. Students' favorites and alerts for this stop will be removed.
        </p>
      </Modal>

      <ConfirmDialog {...confirm.dialog} />
    </div>
  );
}
