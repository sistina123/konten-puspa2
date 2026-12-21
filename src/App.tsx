import { useEffect, useMemo, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { IdeaBankView } from './components/IdeaBankView';
import { AIGeneratorView, type AIPreset } from './components/AIGeneratorView';
import { CalendarView } from './components/CalendarView';
import { StatusTrackerView } from './components/StatusTrackerView';
import { ContentFormModal } from './components/ContentFormModal';
import { ContentDetailModal } from './components/ContentDetailModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ToastContainer, type ToastItem, type ToastType } from './components/Toast';
import { buildSeedActivity, buildSeedItems } from './data/seed';
import {
  type ActivityEntry,
  type AutoPlanItem,
  type ContentItem,
  type ContentStatus,
  type GeneratedIdea,
  type NavPage,
} from './types/content';
import { formatIndonesianDate, generateId } from './utils/date';
import { buildAutoScheduleForUnscheduled } from './utils/recommendations';

const STORAGE_ITEMS_KEY = 'content_planner_items_v1';
const STORAGE_ACTIVITY_KEY = 'content_planner_activity_v1';

const PAGE_TITLES: Record<NavPage, string> = {
  dashboard: 'Dashboard',
  ideas: 'Bank Ide Konten',
  ai: 'AI Idea Generator',
  calendar: 'Content Calendar',
  tracker: 'Status Tracker',
};

function loadInitialItems(): ContentItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_ITEMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to seed data if storage is unavailable or corrupted
  }
  return buildSeedItems();
}

function loadInitialActivity(): ActivityEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_ACTIVITY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to seed activity
  }
  return buildSeedActivity();
}

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [items, setItems] = useState<ContentItem[]>(loadInitialItems);
  const [activities, setActivities] = useState<ActivityEntry[]>(loadInitialActivity);

  // Cached AI recommendations so navigating across tabs keeps results intact
  const [cachedIdeas, setCachedIdeas] = useState<GeneratedIdea[]>([]);
  const [cachedPlan, setCachedPlan] = useState<AutoPlanItem[]>([]);
  const [aiPreset, setAiPreset] = useState<AIPreset | null>(null);

  // Modal states
  const [formModalState, setFormModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit' | 'schedule';
    initialItem: ContentItem | null;
    defaultDate: string;
  }>({
    open: false,
    mode: 'create',
    initialItem: null,
    defaultDate: '',
  });
  const [detailItemId, setDetailItemId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContentItem | null>(null);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVITY_KEY, JSON.stringify(activities.slice(0, 40)));
    } catch {
      // Ignore storage quota errors
    }
  }, [activities]);

  const notify = (message: string, type: ToastType = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const pushActivity = (
    action: ActivityEntry['action'],
    title: string,
    detail: string
  ) => {
    const entry: ActivityEntry = {
      id: generateId('act'),
      action,
      title,
      detail,
      timestamp: new Date().toISOString(),
    };
    setActivities((prev) => [entry, ...prev].slice(0, 40));
  };

  const unscheduledIdeas = useMemo(
    () => items.filter((item) => !item.publicationDate),
    [items]
  );

  const scheduledCount = useMemo(
    () => items.filter((item) => Boolean(item.publicationDate)).length,
    [items]
  );

  const detailItem = useMemo(
    () => (detailItemId ? items.find((i) => i.id === detailItemId) ?? null : null),
    [detailItemId, items]
  );

  // --- CRUD Handlers ---
  const handleFormSubmit = (payload: ContentItem, existingIdToUpdate?: string) => {
    if (existingIdToUpdate) {
      setItems((prev) =>
        prev.map((item) => (item.id === existingIdToUpdate ? payload : item))
      );
      if (formModalState.mode === 'schedule' && payload.publicationDate) {
        pushActivity(
          'scheduled',
          payload.title,
          `Dijadwalkan ${formatIndonesianDate(payload.publicationDate)} pukul ${
            payload.publicationTime || '09:00'
          }`
        );
        notify('Jadwal konten berhasil disimpan.');
      } else {
        pushActivity('updated', payload.title, `Perubahan disimpan (${payload.platform})`);
        notify('Konten berhasil diperbarui.');
      }
    } else {
      setItems((prev) => [payload, ...prev]);
      if (payload.publicationDate) {
        pushActivity(
          'scheduled',
          payload.title,
          `Ditambahkan & dijadwalkan ${formatIndonesianDate(payload.publicationDate)} pukul ${
            payload.publicationTime || '09:00'
          }`
        );
        notify('Jadwal baru berhasil ditambahkan ke kalender.');
      } else {
        pushActivity('created', payload.title, `Ditambahkan ke Bank Ide (${payload.platform})`);
        notify('Ide konten baru berhasil disimpan.');
      }
    }
  };

  const handleStatusChange = (id: string, nextStatus: ContentStatus) => {
    const target = items.find((i) => i.id === id);
    if (!target || target.status === nextStatus) return;

    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: nextStatus, updatedAt: new Date().toISOString() }
          : item
      )
    );
    pushActivity('status', target.title, `Status diperbarui menjadi ${nextStatus}`);
    notify(`Status diubah ke "${nextStatus}".`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setItems((prev) => prev.filter((item) => item.id !== target.id));
    if (detailItemId === target.id) setDetailItemId(null);
    setDeleteTarget(null);
    pushActivity('deleted', target.title, 'Dihapus dari daftar konten');
    notify('Konten berhasil dihapus.', 'info');
  };

  const handleSaveSingleAIIdea = (item: ContentItem) => {
    setItems((prev) => [item, ...prev]);
    pushActivity('ai_saved', item.title, `Disimpan dari AI Generator (${item.platform})`);
    notify(`"${item.title}" disimpan ke Bank Ide.`);
  };

  const handleSaveBatchAutoPlan = (newItems: ContentItem[]) => {
    setItems((prev) => [...newItems, ...prev]);
    pushActivity(
      'auto_plan',
      `${newItems.length} Konten Terjadwal Otomatis`,
      `Diterapkan ke Bank Ide dan Content Calendar`
    );
    notify(
      `${newItems.length} ide beserta jadwal publikasi berhasil diterapkan ke Bank Ide & Kalender.`,
      'success'
    );
  };

  const handleQuickScheduleItem = (id: string, date: string, time: string) => {
    const target = items.find((i) => i.id === id);
    if (!target) return;

    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              publicationDate: date,
              publicationTime: time,
              status: item.status === 'Ide' ? 'Draft' : item.status,
              updatedAt: new Date().toISOString(),
            }
          : item
      )
    );
    pushActivity(
      'scheduled',
      target.title,
      `Dijadwalkan otomatis ${formatIndonesianDate(date)} pukul ${time}`
    );
    notify(
      `"${target.title}" dijadwalkan untuk ${formatIndonesianDate(date)} pukul ${time}.`
    );
  };

  const handleAutoScheduleAll = () => {
    const suggestions = buildAutoScheduleForUnscheduled(items);
    if (suggestions.length === 0) {
      notify('Semua ide sudah memiliki jadwal tayang.', 'info');
      return;
    }

    const scheduleMap = new Map(
      suggestions.map((s) => [
        s.item.id,
        { date: s.recommendedDate, time: s.recommendedTime },
      ])
    );

    setItems((prev) =>
      prev.map((item) => {
        const assigned = scheduleMap.get(item.id);
        if (!assigned) return item;
        return {
          ...item,
          publicationDate: assigned.date,
          publicationTime: assigned.time,
          status: item.status === 'Ide' ? 'Draft' : item.status,
          updatedAt: new Date().toISOString(),
        };
      })
    );
    pushActivity(
      'scheduled',
      `${suggestions.length} Ide Dijadwalkan Otomatis`,
      'Mengisi slot kosong terdekat sesuai waktu optimal platform'
    );
    notify(
      `${suggestions.length} ide dari Bank Ide berhasil dijadwalkan otomatis ke kalender.`
    );
  };

  const openAIWithPreset = (preset: {
    topic: string;
    platform: string;
    goal: string;
  }) => {
    setAiPreset({ ...preset, key: Date.now() });
    setActivePage('ai');
  };

  // --- Modal Helpers ---
  const openCreateIdea = () =>
    setFormModalState({
      open: true,
      mode: 'create',
      initialItem: null,
      defaultDate: '',
    });

  const openEditItem = (item: ContentItem) =>
    setFormModalState({
      open: true,
      mode: 'edit',
      initialItem: item,
      defaultDate: item.publicationDate || '',
    });

  const openScheduleForItem = (item: ContentItem) =>
    setFormModalState({
      open: true,
      mode: 'schedule',
      initialItem: item,
      defaultDate: item.publicationDate || '',
    });

  const openScheduleForDate = (isoDate: string) =>
    setFormModalState({
      open: true,
      mode: 'schedule',
      initialItem: null,
      defaultDate: isoDate,
    });

  const openAIIdeas = () => {
    setActivePage('ai');
  };

  const todayDisplay = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <Sidebar
        activePage={activePage}
        onSelect={(page) => setActivePage(page)}
        totalIdeas={items.length}
        scheduledCount={scheduledCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400">Content Planner</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-semibold text-slate-900 truncate font-display">
                {PAGE_TITLES[activePage]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden md:inline text-xs text-slate-500 whitespace-nowrap">
              {todayDisplay}
            </span>
            <button
              type="button"
              onClick={openCreateIdea}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Ide Baru</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1440px] w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardView
              items={items}
              activities={activities}
              onNavigate={setActivePage}
              onAddIdea={openCreateIdea}
              onInspectItem={(item) => setDetailItemId(item.id)}
              onStatusChange={handleStatusChange}
              onQuickScheduleItem={handleQuickScheduleItem}
              onAutoScheduleAll={handleAutoScheduleAll}
              onOpenAIWithPreset={openAIWithPreset}
            />
          )}

          {activePage === 'ideas' && (
            <IdeaBankView
              items={items}
              onAddIdea={openCreateIdea}
              onEditIdea={openEditItem}
              onDeleteIdea={(item) => setDeleteTarget(item)}
              onScheduleIdea={openScheduleForItem}
              onInspectIdea={(item) => setDetailItemId(item.id)}
              onGoToAI={openAIIdeas}
            />
          )}

          {activePage === 'ai' && (
            <AIGeneratorView
              items={items}
              cachedIdeas={cachedIdeas}
              preset={aiPreset}
              onUpdateCachedIdeas={setCachedIdeas}
              onSaveSingleIdea={handleSaveSingleAIIdea}
              onNotify={notify}
            />
          )}

          {activePage === 'calendar' && (
            <CalendarView
              items={items}
              cachedPlan={cachedPlan}
              onUpdateCachedPlan={setCachedPlan}
              onSaveBatchPlan={handleSaveBatchAutoPlan}
              onAutoScheduleExisting={handleAutoScheduleAll}
              onAddScheduleForDate={openScheduleForDate}
              onInspectItem={(item) => setDetailItemId(item.id)}
              onNotify={notify}
            />
          )}

          {activePage === 'tracker' && (
            <StatusTrackerView
              items={items}
              onStatusChange={handleStatusChange}
              onInspectItem={(item) => setDetailItemId(item.id)}
              onEditItem={openEditItem}
              onDeleteItem={(item) => setDeleteTarget(item)}
              onAddIdea={openCreateIdea}
            />
          )}
        </main>
      </div>

      {/* Unified Modals */}
      <ContentFormModal
        open={formModalState.open}
        mode={formModalState.mode}
        initialItem={formModalState.initialItem}
        defaultDate={formModalState.defaultDate}
        unscheduledIdeas={unscheduledIdeas}
        onClose={() => setFormModalState((prev) => ({ ...prev, open: false }))}
        onSubmit={handleFormSubmit}
      />

      <ContentDetailModal
        item={detailItem}
        onClose={() => setDetailItemId(null)}
        onEdit={openEditItem}
        onDelete={(item) => setDeleteTarget(item)}
        onStatusChange={handleStatusChange}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Konten Ini?"
        description={
          deleteTarget
            ? `Konten "${deleteTarget.title}" akan dihapus secara permanen dari Bank Ide, Kalender, dan Status Tracker.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
