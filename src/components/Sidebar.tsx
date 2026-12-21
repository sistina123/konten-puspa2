import {
  LayoutDashboard,
  Lightbulb,
  Wand2,
  CalendarDays,
  KanbanSquare,
  Layers,
  X,
} from 'lucide-react';
import { type NavPage } from '../types/content';

interface SidebarProps {
  activePage: NavPage;
  onSelect: (page: NavPage) => void;
  totalIdeas: number;
  scheduledCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavPage;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'ideas', label: 'Bank Ide Konten', icon: Lightbulb },
  { id: 'ai', label: 'AI Idea Generator', icon: Wand2 },
  { id: 'calendar', label: 'Content Calendar', icon: CalendarDays },
  { id: 'tracker', label: 'Status Tracker', icon: KanbanSquare },
];

export function Sidebar({
  activePage,
  onSelect,
  totalIdeas,
  scheduledCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleNav = (page: NavPage) => {
    onSelect(page);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-100">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="flex items-center gap-2.5 text-left focus:outline-none"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shrink-0">
            <Layers className="h-4.5 w-4.5" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Content Planner
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu navigasi"
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Menu utama">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 ${
                    active ? 'text-blue-600' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'ideas' && (
                <span className="font-mono text-xs tabular-nums text-slate-400">
                  {totalIdeas}
                </span>
              )}
              {item.id === 'calendar' && (
                <span className="font-mono text-xs tabular-nums text-slate-400">
                  {scheduledCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-100 p-4">
        <div className="rounded-xl bg-slate-50 p-3.5">
          <p className="text-xs font-semibold text-slate-800">Butuh Inspirasi Cepat?</p>
          <p className="mt-1 text-xs text-slate-500 leading-relaxed">
            Dapatkan 3 ide konten segar otomatis langsung dari AI Idea Generator.
          </p>
          <button
            type="button"
            onClick={() => handleNav('ai')}
            className="mt-3 w-full rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            Buka AI Idea Generator
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] z-50 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
