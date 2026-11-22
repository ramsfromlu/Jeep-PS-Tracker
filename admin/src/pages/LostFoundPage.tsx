import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { LostFoundItem } from '../types';
import {
  Badge,
  Button,
  Card,
  ErrorNote,
  Field,
  Modal,
  Select,
  Spinner,
  SuccessNote,
  Textarea,
} from '../components/ui';
import { Icon } from '../components/Icon';

type StatusFilter = '' | 'open' | 'claimed' | 'closed';

export function LostFoundPage(): ReactNode {
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [status, setStatus] = useState<StatusFilter>('open');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<LostFoundItem | null>(null);
  const [nextStatus, setNextStatus] = useState<'open' | 'claimed' | 'closed'>('claimed');
  const [response, setResponse] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const path = status ? `/lost-found?status=${status}` : '/lost-found';
      setItems(await api<LostFoundItem[]>(path));
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load lost & found reports');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  function openItem(item: LostFoundItem): void {
    setSelected(item);
    setNextStatus(item.status === 'open' ? 'claimed' : item.status);
    setResponse(item.response ?? '');
  }

  async function save(): Promise<void> {
    if (!selected) return;
    setSaving(true);
    try {
      await api<LostFoundItem>(`/lost-found/${selected.id}`, {
        method: 'PATCH',
        body: { status: nextStatus, response: response.trim() || null },
      });
      setNotice('Lost & found report updated.');
      setSelected(null);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not update the report');
    } finally {
      setSaving(false);
    }
  }

  if (loading && items.length === 0) return <Spinner label="Loading lost & found reports" />;

  return (
    <div className="stack">
      {error ? <ErrorNote message={error} /> : null}
      {notice ? <SuccessNote message={notice} /> : null}

      <div className="toolbar">
        <div className="toolbar__group">
          <Select value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)}>
            <option value="">All reports</option>
            <option value="open">Open</option>
            <option value="claimed">Claimed</option>
            <option value="closed">Closed</option>
          </Select>
          <span className="muted small">{items.length} shown</span>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void load()}>
          <Icon name="refresh" size={16} /> Refresh
        </Button>
      </div>

      <Card title="Lost & found" subtitle="Items students left inside a jeepney.">
        {items.length === 0 ? (
          <p className="muted">No reports match this filter.</p>
        ) : (
          <div className="report-grid">
            {items.map((item) => (
              <article key={item.id} className="report-card">
                <header>
                  <span className="pill">{item.routeCode ?? 'No route'}</span>
                  <Badge status={item.status} />
                </header>
                <strong>{item.plateNo ?? 'Jeepney not specified'}</strong>
                <p>{item.description}</p>
                <dl className="detail-grid detail-grid--tight">
                  <div>
                    <dt>Reporter</dt>
                    <dd>{item.reporterName ?? item.reporterId.slice(0, 8)}</dd>
                  </div>
                  <div>
                    <dt>Reported</dt>
                    <dd>{formatDateTime(item.createdAt)}</dd>
                  </div>
                </dl>
                {item.response ? <p className="report-note">Admin: {item.response}</p> : null}
                <div className="row-actions">
                  <Button size="sm" variant="secondary" onClick={() => openItem(item)}>
                    Respond
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={selected !== null}
        title="Respond to lost & found report"
        onClose={() => setSelected(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelected(null)}>
              Cancel
            </Button>
            <Button onClick={() => void save()} loading={saving}>
              Save update
            </Button>
          </>
        }
      >
        {selected ? (
          <div className="stack">
            <p>{selected.description}</p>
            <dl className="detail-grid">
              <div>
                <dt>Reporter</dt>
                <dd>{selected.reporterName ?? selected.reporterId.slice(0, 8)}</dd>
              </div>
              <div>
                <dt>Route</dt>
                <dd>{selected.routeName ?? '—'}</dd>
              </div>
              <div>
                <dt>Jeepney</dt>
                <dd>{selected.plateNo ?? '—'}</dd>
              </div>
              <div>
                <dt>Reported</dt>
                <dd>{formatDateTime(selected.createdAt)}</dd>
              </div>
            </dl>
            <Field label="Set status">
              <Select
                value={nextStatus}
                onChange={(event) => setNextStatus(event.target.value as typeof nextStatus)}
              >
                <option value="open">Open</option>
                <option value="claimed">Claimed</option>
                <option value="closed">Closed</option>
              </Select>
            </Field>
            <Field label="Response" hint="Shown to the student in the app.">
              <Textarea
                rows={4}
                maxLength={1000}
                value={response}
                onChange={(event) => setResponse(event.target.value)}
                placeholder="Where can the student claim the item?"
              />
            </Field>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
