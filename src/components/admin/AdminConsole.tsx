import React, { useEffect, useMemo, useState } from 'react';
import { Copy, ExternalLink, Palette, Plus, Sparkles, Trash2, Users, X } from 'lucide-react';
import { User } from 'firebase/auth';
import { CommercialOrder, DesignId, DesignTemplate, EventType, InvitationDoc, PlanTier } from '../../types/invitation';
import { DESIGN_CATALOG, DESIGN_IDS, PLAN_DEFINITIONS, formatMmk } from '../../utils/plans';
import {
  deleteInvitation,
  extendOrderExpiry,
  fetchAllAdminDesigns,
  fetchAllAdminOrders,
  fetchInvitationById,
  findCoupleInvitations,
  provisionCoupleTenant,
  purgeExpiredInvitations,
  seedFiveDemoCouples,
  toggleOrderPaidStatus,
  updateInvitationStatusAndPlan,
} from '../../services/firestoreService';
import { ADMIN_EMAIL } from '../../firebase';
import { userFacingError } from '../../utils/userFacingError';
import { DesignBuilderTab } from './DesignBuilderTab';
import { AdminQueue } from './AdminQueue';
import { ConfirmModal } from '../ConfirmModal';
import { getRetentionSummary, isTimestampExpired, yangonDateKey, yangonEndOfDayMs } from '../../utils/retention';
import { PaperBone } from '../loading/PaperLoading';

interface AdminConsoleProps {
  user: User;
  onNavigate: (path: string) => void;
  onEditInvitation: (invitationId: string) => void;
  onSignOut: () => void;
}

export const AdminConsole: React.FC<AdminConsoleProps> = ({
  user,
  onNavigate,
  onEditInvitation,
  onSignOut,
}) => {
  const [activeSection, setActiveSection] = useState<'queue' | 'tenants' | 'designs'>('queue');
  const [orders, setOrders] = useState<CommercialOrder[]>([]);
  const [invitations, setInvitations] = useState<InvitationDoc[]>([]);
  const [customDesigns, setCustomDesigns] = useState<DesignTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');

  // Create drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [slug, setSlug] = useState('');
  const [coupleName, setCoupleName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [plan, setPlan] = useState<PlanTier>('standard');
  const [priceMmk, setPriceMmk] = useState<number>(PLAN_DEFINITIONS.standard.priceMmk);
  const [designId, setDesignId] = useState<DesignId>('shwe-maroon');
  const [eventType, setEventType] = useState<EventType>('wedding');
  const [expiresDate, setExpiresDate] = useState(() =>
    yangonDateKey(Date.now() + 180 * 24 * 60 * 60 * 1000)
  );
  const [creating, setCreating] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [purgingExpired, setPurgingExpired] = useState(false);
  const [purgeConfirmOpen, setPurgeConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CommercialOrder | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadDesigns = async () => {
    const list = await fetchAllAdminDesigns();
    setCustomDesigns(list);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordList, invList, designList] = await Promise.all([
        fetchAllAdminOrders(),
        findCoupleInvitations(user, true),
        fetchAllAdminDesigns(),
      ]);
      setOrders(ordList);
      setInvitations(invList);
      setCustomDesigns(designList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.uid]);

  const handlePlanChange = (nextPlan: PlanTier) => {
    setPlan(nextPlan);
    setPriceMmk(PLAN_DEFINITIONS[nextPlan].priceMmk);
    if (nextPlan === 'basic') {
      setDesignId('shwe-maroon');
    }
  };

  const handleCreateCouple = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug.trim() || !loginEmail.trim() || !coupleName.trim()) return;
    setCreating(true);
    setNotice('');
    try {
      const customTemplate = customDesigns.find((d) => d.id === designId);
      const expiresMs = yangonEndOfDayMs(expiresDate);
      await provisionCoupleTenant({
        slug,
        loginEmail,
        coupleName,
        plan,
        priceMmk,
        expiresAtIso: expiresMs ? new Date(expiresMs).toISOString() : new Date(expiresDate).toISOString(),
        designId,
        customDesignTemplate: customTemplate,
        eventType,
      });
      setDrawerOpen(false);
      setSlug('');
      setCoupleName('');
      setLoginEmail('');
      setNotice('Invitation provisioned! The host can now sign in with Google or Email to edit their card.');
      await loadData();
    } catch (err) {
      setNotice(userFacingError(err, 'Failed to create invitation.'));
    } finally {
      setCreating(false);
    }
  };

  const handleSeedFiveDemos = async () => {
    setSeeding(true);
    setNotice('');
    try {
      const added = await seedFiveDemoCouples(user.uid, user.email || ADMIN_EMAIL);
      setNotice(
        added > 0
          ? `Seeded ${added} showcase demo invitation(s) into Firestore!`
          : 'All 5 showcase wedding demos are already provisioned in Firestore.'
      );
      await loadData();
    } catch (err) {
      setNotice(userFacingError(err, 'Demo seeding failed.'));
    } finally {
      setSeeding(false);
    }
  };

  const handleDuplicate = async (ord: CommercialOrder) => {
    setNotice('');
    try {
      const sourceInv =
        invitations.find((i) => i.id === ord.invitationId) ||
        (await fetchInvitationById(ord.invitationId));
      if (!sourceInv) {
        setNotice(`Could not find source invitation for /${ord.slug} to duplicate.`);
        return;
      }
      const nextSlug = `${ord.slug}-copy-${Math.random().toString(36).slice(2, 5)}`;
      const customTemplate = customDesigns.find((d) => d.id === sourceInv.designId);
      await provisionCoupleTenant({
        slug: nextSlug,
        loginEmail: ord.loginEmail,
        coupleName: `${ord.coupleName} (Copy)`,
        plan: ord.plan,
        priceMmk: ord.priceMmk,
        expiresAtIso: ord.expiresAt,
        designId: sourceInv.designId,
        customDesignTemplate: customTemplate,
        templateSource: sourceInv,
      });
      setNotice(`Duplicated /${ord.slug} to /${nextSlug}`);
      await loadData();
    } catch (err) {
      setNotice(userFacingError(err, `Failed to duplicate /${ord.slug}.`));
    }
  };

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.slug.toLowerCase().includes(q) ||
        o.coupleName.toLowerCase().includes(q) ||
        o.loginEmail.toLowerCase().includes(q)
    );
  }, [orders, search]);

  const totalRevenue = useMemo(
    () => orders.filter((o) => o.paid).reduce((sum, o) => sum + o.priceMmk, 0),
    [orders]
  );

  const expiredInvitations = useMemo(
    () => invitations.filter((inv) => isTimestampExpired(inv.expiresAt)),
    [invitations]
  );

  const handlePurgeExpired = async () => {
    if (purgingExpired || expiredInvitations.length === 0) return;
    setPurgingExpired(true);
    setNotice('');
    try {
      const removed = await purgeExpiredInvitations(invitations, orders);
      setNotice(`Removed ${removed} expired invitation link(s) past the post-event window.`);
      setPurgeConfirmOpen(false);
      await loadData();
    } catch (err) {
      setNotice(userFacingError(err, 'Failed to purge expired links.'));
    } finally {
      setPurgingExpired(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FB] text-slate-900 font-arbitra-body">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-2 font-bold text-[#0F2B5B] cursor-pointer whitespace-nowrap shrink-0"
            >
              <img src="/assets/aistudio/arbitra_9869167d.png" alt="Arbitra" className="w-7 h-7 object-contain" />
              <span>Arbitra Admin</span>
            </button>

            <nav className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveSection('queue')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  activeSection === 'queue' ? 'bg-white text-[#0F2B5B] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Queue
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('tenants')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeSection === 'tenants' ? 'bg-white text-[#0F2B5B] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Tenants &amp; Orders</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('designs')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeSection === 'designs' ? 'bg-white text-[#0F2B5B] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Design Studio ({customDesigns.length})</span>
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleSeedFiveDemos}
              disabled={seeding}
              className="hidden sm:inline-flex px-3.5 py-2 rounded-lg border border-[#0F2B5B]/30 text-xs font-semibold text-[#0F2B5B] hover:bg-slate-50 items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{seeding ? 'Seeding...' : 'Seed 5 wedding demos'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="px-4 py-2 rounded-lg bg-[#0F2B5B] text-white text-xs sm:text-sm font-semibold hover:bg-[#173A78] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Create invitation</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer whitespace-nowrap"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-6 space-y-6">
        {notice && (
          <div className="rounded-lg border border-[#0F2B5B]/20 bg-white px-4 py-3 text-sm text-[#0F2B5B]">
            {notice}
          </div>
        )}

        {activeSection === 'designs' ? (
          <DesignBuilderTab
            user={user}
            designs={customDesigns}
            onRefreshDesigns={loadDesigns}
            onPreviewLive={(id) => onNavigate(`/shwe-aung-may?design=${id}`)}
          />
        ) : activeSection === 'queue' ? (
          <AdminQueue orders={orders} invitations={invitations} onChanged={loadData} />
        ) : (
          <>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-medium text-slate-500">Provisioned invitations</p>
            <p className="mt-2 text-3xl font-bold text-[#0F2B5B] tabular-nums">{orders.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-medium text-slate-500">Paid Orders</p>
            <p className="mt-2 text-3xl font-bold text-emerald-700 tabular-nums">
              {orders.filter((o) => o.paid).length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-medium text-slate-500">Collected Revenue</p>
            <p className="mt-2 text-3xl font-bold text-[#0F2B5B] tabular-nums">{formatMmk(totalRevenue)}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#0F2B5B]">Invitation tenants &amp; MMK orders</h2>
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              {expiredInvitations.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPurgeConfirmOpen(true)}
                  disabled={purgingExpired}
                  className="px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {purgingExpired ? 'Removing expired…' : `Remove expired (${expiredInvitations.length})`}
                </button>
              )}
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search slug, host, or email..."
                className="min-h-[40px] w-full sm:w-72 px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0F2B5B]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-medium">Slug &amp; host</th>
                  <th className="py-3 px-4 font-medium">Login Email</th>
                  <th className="py-3 px-4 font-medium">Plan</th>
                  <th className="py-3 px-4 font-medium text-right">Price</th>
                  <th className="py-3 px-4 font-medium">Payment</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Expires</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-6 px-4">
                      <div className="space-y-2" role="status" aria-live="polite" aria-label="Loading tenants">
                        {Array.from({ length: 4 }).map((_, index) => (
                          <div key={index} className="paper-load-table__row">
                            <PaperBone className="paper-load-table__cell" />
                            <PaperBone className="paper-load-table__cell" />
                            <PaperBone className="paper-load-table__cell paper-load-table__cell--short" />
                          </div>
                        ))}
                        <p className="paper-load-label pt-2">Loading tenants…</p>
                      </div>
                    </td>
                  </tr>
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-sm text-slate-500">
                      No invitations provisioned yet. Click Create invitation or Seed 5 wedding demos.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((ord) => {
                    const inv = invitations.find((i) => i.id === ord.invitationId);
                    const status = inv?.status || 'active';
                    return (
                      <tr key={ord.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#0F2B5B]">/{ord.slug}</div>
                          <div className="text-xs text-slate-500">{ord.coupleName}</div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{ord.loginEmail}</td>
                        <td className="py-3 px-4">
                          <select
                            value={ord.plan}
                            onChange={async (e) => {
                              const nextPlan = e.target.value as PlanTier;
                              await updateInvitationStatusAndPlan(ord.id, ord.invitationId, ord.slug, { plan: nextPlan });
                              await loadData();
                            }}
                            className="text-xs border border-slate-300 rounded px-2 py-1 bg-white capitalize"
                          >
                            <option value="basic">Basic</option>
                            <option value="standard">Standard</option>
                            <option value="premium">Premium</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right font-medium tabular-nums">
                          {formatMmk(ord.priceMmk)}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={async () => {
                              await toggleOrderPaidStatus(ord.id, !ord.paid);
                              setOrders((prev) =>
                                prev.map((o) => (o.id === ord.id ? { ...o, paid: !o.paid } : o))
                              );
                            }}
                            className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                              ord.paid
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {ord.paid ? 'Paid' : 'Unpaid'}
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={async () => {
                              if (status === 'deleted') return;
                              const nextStatus = status === 'active' ? 'paused' : 'active';
                              await updateInvitationStatusAndPlan(ord.id, ord.invitationId, ord.slug, {
                                status: nextStatus,
                              });
                              await loadData();
                            }}
                            disabled={status === 'deleted'}
                            className={`text-xs font-semibold capitalize ${
                              status === 'deleted'
                                ? 'text-rose-700 cursor-default'
                                : status === 'active'
                                  ? 'text-emerald-700 cursor-pointer'
                                  : 'text-slate-500 cursor-pointer'
                            }`}
                          >
                            {status}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                          {(() => {
                            const retention = inv ? getRetentionSummary(inv) : null;
                            const expired = retention ? retention.isExpired : isTimestampExpired(ord.expiresAt);
                            return (
                              <div>
                                <span>{ord.expiresAt.slice(0, 10)}</span>
                                {expired ? (
                                  <span className="block text-[11px] font-semibold text-rose-700">Expired · Ready to remove</span>
                                ) : retention?.phase === 'post_event_window' ? (
                                  <span className="block text-[11px] font-medium text-amber-700">
                                    {retention.daysRemainingBeforeRemoval}d left post-event
                                  </span>
                                ) : null}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await extendOrderExpiry(ord.id, ord.invitationId, ord.slug, ord.expiresAt, 30);
                                await loadData();
                              }}
                              className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              +30d
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicate(ord)}
                              className="p-1.5 rounded border border-slate-300 text-slate-600 hover:bg-slate-50 cursor-pointer"
                              title="Duplicate Invitation"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditInvitation(ord.invitationId)}
                              className="px-2.5 py-1 rounded bg-[#0F2B5B] text-white text-xs font-semibold cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigate(`/${ord.slug}`)}
                              className="p-1.5 rounded border border-slate-300 text-slate-600 hover:bg-slate-50 cursor-pointer"
                              title="Open Invitation"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(ord)}
                              className="p-1.5 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                              title="Delete invitation"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
          </>
        )}
      </main>

      {/* Create invitation drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-md bg-white h-full overflow-y-auto p-6 sm:p-8 shadow-2xl border-l border-slate-200">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-[#0F2B5B]">Provision Invitation</h2>
                <p className="text-xs text-slate-500">Creates the invitation, slug route, access mapping, and order.</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCouple} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">URL Slug</label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                  placeholder="kyaw-su-2026"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
                <p className="mt-1 text-[11px] text-slate-400">invitations.arbitra.asia/{slug || 'your-slug'}</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Event type</label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value as EventType)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="wedding">Wedding</option>
                  <option value="birthday">Birthday</option>
                  <option value="party">Party</option>
                  <option value="corporate">Corporate</option>
                  <option value="general">General</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Host display name</label>
                <input
                  type="text"
                  required
                  value={coupleName}
                  onChange={(e) => setCoupleName(e.target.value)}
                  placeholder="Kyaw Zin & Su Myat"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Host login email (Google or Email)</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="host@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Plan Tier</label>
                  <select
                    value={plan}
                    onChange={(e) => handlePlanChange(e.target.value as PlanTier)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="basic">Basic</option>
                    <option value="standard">Standard</option>
                    <option value="premium">Premium</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Price (MMK)</label>
                  <input
                    type="number"
                    required
                    value={priceMmk}
                    onChange={(e) => setPriceMmk(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Starting Design</label>
                <select
                  value={designId}
                  onChange={(e) => setDesignId(e.target.value as DesignId)}
                  disabled={plan === 'basic'}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white disabled:bg-slate-50"
                >
                  <optgroup label="Signature Silk Editions">
                    {DESIGN_IDS.map((id) => (
                      <option key={id} value={id}>
                        {DESIGN_CATALOG[id].nameEn}
                      </option>
                    ))}
                  </optgroup>
                  {customDesigns.length > 0 && (
                    <optgroup label="Custom Admin Editions">
                      {customDesigns.map((cd) => (
                        <option key={cd.id} value={cd.id}>
                          {cd.nameEn} ({cd.status})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Hosting Expiry Date</label>
                <input
                  type="date"
                  required
                  value={expiresDate}
                  onChange={(e) => setExpiresDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[#0F2B5B] text-white text-sm font-semibold hover:bg-[#173A78] cursor-pointer disabled:opacity-50"
              >
                {creating ? 'Provisioning...' : 'Provision invitation'}
              </button>
            </form>
          </div>
        </div>
      )}
      {deleteTarget && (
        <ConfirmModal
          title={`Delete /${deleteTarget.slug}?`}
          message="This permanently removes the invitation, slug, access record, guests, RSVPs, wishes, media, and order. This cannot be undone."
          confirmLabel="Delete permanently"
          destructive
          busy={deleting}
          requireMatch={deleteTarget.slug}
          requireMatchLabel={`Type "${deleteTarget.slug}" to confirm deletion:`}
          onConfirm={async () => {
            setDeleting(true);
            try {
              await deleteInvitation({
                invitationId: deleteTarget.invitationId,
                slug: deleteTarget.slug,
                orderId: deleteTarget.id,
              });
              setNotice(`Deleted /${deleteTarget.slug}.`);
              setDeleteTarget(null);
              await loadData();
            } catch (err) {
              setNotice(userFacingError(err, 'Delete failed.'));
            } finally {
              setDeleting(false);
            }
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
      {purgeConfirmOpen && (
        <ConfirmModal
          title={`Remove ${expiredInvitations.length} expired invitation(s)?`}
          message="This permanently removes all invitations whose 15–20 day post-event retention window has ended, freeing their URLs and clearing their subcollections."
          confirmLabel="Remove all expired"
          destructive
          busy={purgingExpired}
          onConfirm={handlePurgeExpired}
          onCancel={() => setPurgeConfirmOpen(false)}
        />
      )}
    </div>
  );
};
