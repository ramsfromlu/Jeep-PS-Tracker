import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError } from '../lib/api';
import { categoryLabel, formatDateTime } from '../lib/format';
import type { Report } from '../types';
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

type StatusFilter = '' | 'open' | 'reviewing' | 'resolved';

export function ReportsPage(): ReactNode {
  const [reports, setReports] = useState<Report[]>([]);
  const [status, setStatus] = useState<StatusFilter>('open');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<Report | null>(null);
  const [nextStatus, setNextStatus] = useState<'open' | 'reviewing' | 'resolved'>('reviewing');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const path = status ? `/admin/reports?status=${status}` : '/admin/reports';
      setReports(await api<Report[]>(path));
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const result = { open: 0, reviewing: 0, resolved: 0 };
    for (const report of reports) result[report.status] += 1;
    return result;
  }, [reports]);

  function openReport(report: Report): void {
    setSelected(report);
    setNextStatus(report.status === 'open' ? 'reviewing' : 'resolved');
    setNote(report.adminNote ?? '');
  }

  async function save(): Promise<void> {
    if (!selected) return;
    setSaving(true);
    try {
      await api<Report>(`/admin/reports/${selected.id}`, {
        method: 'PATCH',
        body: { status: nextStatus, adminNote: note.trim() || undefined },
      });
      setNotice('Report updated.');
      setSelected(null);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not update the report');
    } finally {
      setSaving(false);
    }
  }

  if (loading && reports.length === 0) return <Spinner label="Loading reports" />;

  return (
    <div className="stack">
      {error ? <ErrorNote message={error} /> : null}
      {notice ? <SuccessNote message={notice} /> : null}

      <div className="toolbar">
        <div className="toolbar__group">
          <Select value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)}>
            <option value="">All reports</option>
            <option value="open">Open</option>
            <option value="reviewing">Reviewing</option>
            <option value="resolved">Resolved</option>
          </Select>
          <span className="muted small">
            {counts.open} open · {counts.reviewing} reviewing · {counts.resolved} resolved
          </span>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void load()}>
          <Icon name="refresh" size={16} /> Refresh
        </Button>
      </div>

      <Card title="Student reports" subtitle="Triage complaints and leave a resolution note.">
        {reports.length === 0 ? (
          <p className="muted">No reports match this filter.</p>
        ) : (
          <div className="report-grid">
            {reports.map((report) => (
              <article key={report.id} className="report-card">
                <header>
                  <span className="pill">{categoryLabel(report.category)}</span>
                  <Badge status={report.status} />
                </header>
                <p>{report.description}</p>
                <dl className="detail-grid detail-grid--tight">
                  <div>
                    <dt>Reporter</dt>
                    <dd>{report.reporterName ?? report.reporterId.slice(0, 8)}</dd>
                  </div>
                  <div>
                    <dt>Driver</dt>
                    <dd>{report.driverName ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>Jeepney</dt>
                    <dd>{report.plateNo ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>Submitted</dt>
                    <dd>{formatDateTime(report.createdAt)}</dd>
                  </div>
                </dl>
                {report.adminNote ? <p className="report-note">Admin: {report.adminNote}</p> : null}
                <div className="row-actions">
                  <Button size="sm" variant="secondary" onClick={() => openReport(report)}>
                    Review
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={selected !== null}
        title={selected ? `Report · ${categoryLabel(selected.category)}` : 'Report'}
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
                <dt>Reported driver</dt>
                <dd>{selected.driverName ?? '—'}</dd>
              </div>
              <div>
                <dt>Jeepney</dt>
                <dd>{selected.plateNo ?? '—'}</dd>
              </div>
              <div>
                <dt>Submitted</dt>
                <dd>{formatDateTime(selected.createdAt)}</dd>
              </div>
              <div>
                <dt>Current status</dt>
                <dd>{selected.status}</dd>
              </div>
            </dl>
            <Field label="Set status">
              <Select
                value={nextStatus}
                onChange={(event) => setNextStatus(event.target.value as typeof nextStatus)}
              >
                <option value="open">Open</option>
                <option value="reviewing">Reviewing</option>
                <option value="resolved">Resolved</option>
              </Select>
            </Field>
            <Field label="Admin note" hint="Visible in the student app when the report is updated.">
              <Textarea
                rows={4}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={2000}
                placeholder="What action did you take?"
              />
            </Field>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
