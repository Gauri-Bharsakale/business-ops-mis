import React from 'react';
import {
  BarChart3,
  Database,
  FileText,
  LayoutDashboard,
  Package,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useMIS } from '../context/MISContext';
import { NavSection } from '../types/mis';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'sales', label: 'Sales Analytics', icon: BarChart3 },
  { id: 'hr', label: 'HR & Employee MIS', icon: Users },
  { id: 'inventory', label: 'Inventory Management', icon: Package },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'data', label: 'Data Management', icon: Database },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { activeSection, setActiveSection, settings, inventory } = useMIS();

  const alertCount = inventory.filter((i) => i.stockStatus !== 'In Stock').length;

  const handleSelect = (id: NavSection) => {
    setActiveSection(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#0F172A] text-slate-200 w-64 select-none">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md"
        >
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M4 18V10" strokeLinecap="round" />
              <path d="M10 18V6" strokeLinecap="round" />
              <path d="M16 18V12" strokeLinecap="round" />
              <path d="M21 18H3" strokeLinecap="round" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-white tracking-tight truncate">
              {settings.companyName}
            </div>
            <div className="text-[11px] text-slate-400 truncate">Enterprise MIS</div>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'inventory' && alertCount > 0 && (
                <span
                  className={`text-xs font-mono-num tabular-nums ${
                    isActive ? 'text-blue-100' : 'text-amber-400'
                  }`}
                >
                  {alertCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Fiscal Summary */}
      <div className="p-4 border-t border-slate-800/80 text-xs text-slate-400 space-y-1 shrink-0">
        <div className="flex items-center justify-between">
          <span>Fiscal Cycle</span>
          <span className="text-slate-200 font-medium">FY 2026–27</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Currency</span>
          <span className="text-slate-200 font-mono-num">INR (₹)</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:shrink-0 border-r border-slate-800">{navContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/60" onClick={onCloseMobile} aria-hidden="true" />
          <div className="relative z-10 flex h-full">{navContent}</div>
        </div>
      )}
    </>
  );
};
