import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError } from '../lib/api';
import { formatDateTime, relativeTime } from '../lib/format';
import type { Driver, Jeepney } from '../types';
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

type ApprovalTab = 'pending' | 'approved' | 'all';

export function DriversPage(): ReactNode {
  const [tab, setTab] = useState<ApprovalTab>('pending');
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [jeepneys, setJeepneys] = useState<Jeepney[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const confirm = useConfirm();

  const [approving, setApproving] = useState<Driver | null>(null);
  const [approveJeepneyId, setApproveJeepneyId] = useState('');
  const [approveBusy, setApproveBusy] = useState(false);

  const [assigning, setAssigning] = useState<Driver | null>(null);
  const [assignJeepneyId, setAssignJeepneyId] = useState('');
  const [assignBusy, setAssignBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [driverList, fleet] = await Promise.all([
        api<Driver[]>(`/admin/drivers?approval=${tab}`),
        api<Jeepney[]>('/jeepneys'),
      ]);
      setDrivers(driverList);
      setJeepneys(fleet);
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load drivers');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return drivers;
    return drivers.filter(
      (driver) =>
        driver.displayName.toLowerCase().includes(needle) ||
        driver.email.toLowerCase().includes(needle) ||
        (driver.jeepney?.plateNo ?? '').toLowerCase().includes(needle),
    );
  }, [drivers, query]);

  const activeJeepneys = jeepneys.filter((jeepney) => jeepney.isActive);

  async function approve(): Promise<void> {
    if (!approving) return;
    setApproveBusy(true);
    try {
      await api<Driver>(`/admin/drivers/${approving.id}/approve`, {
        method: 'POST',
        body: approveJeepneyId ? { jeepneyId: approveJeepneyId } : {},
      });
      setNotice(`${approving.displayName} approved.`);
      setApproving(null);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not approve the driver');
    } finally {
      setApproveBusy(false);
    }
  }

  async function reject(driver: Driver): Promise<void> {
    try {
      await api<{ ok: boolean }>(`/admin/drivers/${driver.id}/reject`, { method: 'POST', body: {} });
      setNotice(`${driver.displayName} rejected.`);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not reject the driver');
    }
  }

  async function forceOffline(driver: Driver): Promise<void> {
    try {
      await api<Driver>(`/admin/drivers/${driver.id}/force-offline`, { method: 'POST', body: {} });
      setNotice(`${driver.displayName} forced offline.`);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not force the driver offline');
    }
  }

  async function saveAssignment(): Promise<void> {
    if (!assigning) return;
    setAssignBusy(true);
    try {
      await api<Driver>(`/admin/drivers/${assigning.id}`, {
        method: 'PATCH',
        body: { jeepneyId: assignJeepneyId || null },
      });
      setNotice('Jeepney assignment updated.');
      setAssigning(null);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not update the assignment');
    } finally {
      setAssignBusy(false);
    }
  }

  return (
    <div className="stack">
      {error ? <ErrorNote message={error} /> : null}
      {notice ? <SuccessNote message={notice} /> : null}

      <div className="toolbar">
        <div className="tabs">
          {(['pending', 'approved', 'all'] as ApprovalTab[]).map((item) => (
            <button
              key={item}
              type="button"
              className={`tab${tab === item ? ' tab--active' : ''}`}
              onClick={() => setTab(item)}
            >
              {item === 'pending' ? 'Pending approval' : item === 'approved' ? 'Approved' : 'All drivers'}
            </button>
          ))}
        </div>
        <div className="toolbar__group">
          <Input
            placeholder="Search name, email or plate…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Button variant="secondary" size="sm" onClick={() => void load()}>
            <Icon name="refresh" size={16} /> Refresh
          </Button>
        </div>
      </div>

      <Card
        title="Driver accounts"
        subtitle="Approval activates the account. Duty status is controlled by the driver app or by force-offline."
      >
        {loading ? (
          <Spinner label="Loading drivers" />
        ) : filtered.length === 0 ? (
          <p className="muted">No drivers in this view.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Driver</th>
                  <th>Licence</th>
                  <th>Jeepney</th>
                  <th>Status</th>
                  <th>Approved</th>
                  <th>Last seen</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((driver) => (
                  <tr key={driver.id}>
                    <td>
                      <strong>{driver.displayName}</strong>
                      <small className="cell-sub">{driver.email}</small>
                      {driver.phone ? <small className="cell-sub">{driver.phone}</small> : null}
                    </td>
                    <td className="cell-sub">{driver.licenseNo ?? '—'}</td>
                    <td>
                      {driver.jeepney ? (
                        <>
                          <strong>{driver.jeepney.plateNo}</strong>
                          <small className="cell-sub">
                            {driver.jeepney.route?.code ?? 'No route'}
                          </small>
                        </>
                      ) : (
                        <span className="muted">Unassigned</span>
                      )}
                    </td>
                    <td>
                      <Badge status={driver.status} />
                      {driver.seatAvailability !== null ? (
                        <small className="cell-sub">{driver.seatAvailability} seats</small>
                      ) : null}
                    </td>
                    <td className="cell-sub">
                      {driver.isApproved ? formatDateTime(driver.approvedAt) : 'Pending'}
                    </td>
                    <td className="cell-sub">{relativeTime(driver.lastSeenAt)}</td>
                    <td className="cell-actions">
                      {!driver.isApproved ? (
                        <>
                          <Button
                            size="sm"
                            onClick={() => {
                              setApproving(driver);
                              setApproveJeepneyId(driver.jeepney?.id ?? '');
                            }}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() =>
                              confirm.ask({
                                title: 'Reject driver',
                                message: `Reject ${driver.displayName}? Their account will be deactivated.`,
                                confirmLabel: 'Reject driver',
                                danger: true,
                                onConfirm: () => reject(driver),
                              })
                            }
                          >
                            Reject
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setAssigning(driver);
                              setAssignJeepneyId(driver.jeepney?.id ?? '');
                            }}
                          >
                            Jeepney
                          </Button>
                          {driver.status !== 'offline' ? (
                            <Button
                              size="sm"
                              variant="warning"
                              onClick={() =>
                                confirm.ask({
                                  title: 'Force driver offline',
                                  message: `Force ${driver.displayName} offline?`,
                                  confirmLabel: 'Force offline',
                                  danger: true,
                                  onConfirm: () => forceOffline(driver),
                                })
                              }
                            >
                              Force offline
                            </Button>
                          ) : null}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={approving !== null}
        title={approving ? `Approve ${approving.displayName}` : 'Approve driver'}
        onClose={() => setApproving(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setApproving(null)}>
              Cancel
            </Button>
            <Button onClick={() => void approve()} loading={approveBusy}>
              Approve driver
            </Button>
          </>
        }
      >
        <div className="stack">
          <p className="muted small">
            Optionally assign an active jeepney now. The driver can also be assigned later from the
            fleet page.
          </p>
          <Field label="Jeepney">
            <Select value={approveJeepneyId} onChange={(event) => setApproveJeepneyId(event.target.value)}>
              <option value="">Assign later</option>
              {activeJeepneys.map((jeepney) => (
                <option key={jeepney.id} value={jeepney.id}>
                  {jeepney.plateNo} · {jeepney.route?.code ?? 'no route'}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Modal>

      <Modal
        open={assigning !== null}
        title={assigning ? `Jeepney for ${assigning.displayName}` : 'Assign jeepney'}
        onClose={() => setAssigning(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAssigning(null)}>
              Cancel
            </Button>
            <Button onClick={() => void saveAssignment()} loading={assignBusy}>
              Save
            </Button>
          </>
        }
      >
        <div className="stack">
          <p className="muted small">A jeepney can only be assigned to one driver at a time.</p>
          <Field label="Jeepney">
            <Select value={assignJeepneyId} onChange={(event) => setAssignJeepneyId(event.target.value)}>
              <option value="">No jeepney</option>
              {activeJeepneys.map((jeepney) => (
                <option key={jeepney.id} value={jeepney.id}>
                  {jeepney.plateNo} · {jeepney.route?.code ?? 'no route'}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Modal>

      <ConfirmDialog {...confirm.dialog} />
    </div>
  );
}
