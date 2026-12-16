import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  Menu,
  PackageX,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { useMIS } from '../context/MISContext';
import { DateRangePreset, NavSection } from '../types/mis';
import { formatDateDDMMYYYY, formatINR } from '../utils/formatters';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Executive Overview',
  sales: 'Sales & Revenue Analytics',
  hr: 'HR & Employee MIS',
  inventory: 'Inventory & Operations Management',
  reports: 'Reports & Export Center',
  data: 'Data Management',
  settings: 'System Settings',
};

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu }) => {
  const {
    activeSection,
    setActiveSection,
    dateFilter,
    setDateFilter,
    dateBounds,
    globalSearch,
    setGlobalSearch,
    sales,
    employees,
    inventory,
    settings,
  } = useMIS();

  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Real operational alerts computed directly from live datasets
  const notifications = useMemo(() => {
    const outOfStock = inventory.filter((i) => i.stockStatus === 'Out of Stock');
    const lowStock = inventory.filter((i) => i.stockStatus === 'Low Stock');
    const onLeave = employees.filter((e) => e.employmentStatus === 'On Leave');
    const processingOrders = sales.filter((s) => s.orderStatus === 'Processing');

    const items: Array<{
      id: string;
      title: string;
      detail: string;
      severity: 'critical' | 'warning' | 'info';
      target: NavSection;
    }> = [];

    if (outOfStock.length > 0) {
      items.push({
        id: 'notif-oos',
        title: `${outOfStock.length} Out-of-Stock Products`,
        detail: outOfStock.slice(0, 2).map((i) => i.productName).join(', '),
        severity: 'critical',
        target: 'inventory',
      });
    }
    if (lowStock.length > 0) {
      items.push({
        id: 'notif-low',
        title: `${lowStock.length} Low-Stock Reorder Alerts`,
        detail: `${lowStock[0].productName} (${lowStock[0].availableQuantity} left)`,
        severity: 'warning',
        target: 'inventory',
      });
    }
    if (processingOrders.length > 0) {
      items.push({
        id: 'notif-proc',
        title: `${processingOrders.length} Orders in Processing`,
        detail: `Total value ${formatINR(
          processingOrders.reduce((s, o) => s + o.totalRevenue, 0),
          true
        )}`,
        severity: 'info',
        target: 'sales',
      });
    }
    if (onLeave.length > 0) {
      items.push({
        id: 'notif-leave',
        title: `${onLeave.length} Employees Currently on Leave`,
        detail: onLeave.slice(0, 2).map((e) => e.employeeName).join(', '),
        severity: 'info',
        target: 'hr',
      });
    }

    return items;
  }, [inventory, employees, sales]);

  // Global search results across Sales, Employees, Inventory
  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (q.length < 2) return null;

    const matchedSales = sales
      .filter(
        (s) =>
          s.orderId.toLowerCase().includes(q) ||
          s.customerName.toLowerCase().includes(q) ||
          s.product.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const matchedEmployees = employees
      .filter(
        (e) =>
          e.employeeId.toLowerCase().includes(q) ||
          e.employeeName.toLowerCase().includes(q) ||
          e.department.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const matchedInventory = inventory
      .filter(
        (i) =>
          i.productId.toLowerCase().includes(q) ||
          i.productName.toLowerCase().includes(q) ||
          i.supplier.toLowerCase().includes(q)
      )
      .slice(0, 4);

    return { matchedSales, matchedEmployees, matchedInventory };
  }, [globalSearch, sales, employees, inventory]);

  const handlePresetChange = (preset: DateRangePreset) => {
    if (preset === 'custom') {
      setDateFilter({
        preset: 'custom',
        startDate: dateBounds.startDate,
        endDate: dateBounds.endDate,
      });
    } else {
      setDateFilter({
        ...dateFilter,
        preset,
      });
    }
  };

  return (
    <header className="bg-white border-b border-slate-200 px-4 lg:px-6 py-3 shrink-0 z-30">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Mobile Menu + Page Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight truncate">
              {SECTION_TITLES[activeSection]}
            </h1>
            <p className="text-xs text-slate-500 truncate">
              Reporting Period: {formatDateDDMMYYYY(dateBounds.startDate)} to {formatDateDDMMYYYY(dateBounds.endDate)}
            </p>
          </div>
        </div>

        {/* Right Controls: Date Filter, Global Search, Notifications, Admin Profile */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Global Date Range Selector */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
            <Calendar className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
            <select
              aria-label="Global reporting date range"
              value={dateFilter.preset}
              onChange={(e) => handlePresetChange(e.target.value as DateRangePreset)}
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="6m">Last 6 Months</option>
              <option value="ytd">Year to Date (2026)</option>
              <option value="all">All Time</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>

          {dateFilter.preset === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs">
              <input
                type="date"
                aria-label="Start date"
                value={dateFilter.startDate}
                onChange={(e) => setDateFilter({ ...dateFilter, startDate: e.target.value })}
                className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 bg-white font-mono-num"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                aria-label="End date"
                value={dateFilter.endDate}
                onChange={(e) => setDateFilter({ ...dateFilter, endDate: e.target.value })}
                className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 bg-white font-mono-num"
              />
            </div>
          )}

          {/* Global Search */}
          <div ref={searchRef} className="relative">
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 w-48 sm:w-60 focus-within:border-blue-500 focus-within:bg-white transition-colors">
              <Search className="w-4 h-4 text-slate-400 shrink-0 mr-2" aria-hidden="true" />
              <input
                type="text"
                value={globalSearch}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search orders, staff, SKUs..."
                aria-label="Global search across orders, employees, and inventory"
                className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="text-slate-400 hover:text-slate-600 ml-1"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {searchOpen && searchResults && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-50 max-h-96 overflow-y-auto">
                <div className="text-xs font-semibold text-slate-500 pb-2 border-b border-slate-100">
                  Quick Search Results
                </div>
                {searchResults.matchedSales.length === 0 &&
                searchResults.matchedEmployees.length === 0 &&
                searchResults.matchedInventory.length === 0 ? (
                  <p className="py-4 text-xs text-slate-500 text-center">No matching records found.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {searchResults.matchedSales.length > 0 && (
                      <div className="py-2">
                        <div className="text-[11px] font-semibold text-slate-400 mb-1">Sales Orders</div>
                        {searchResults.matchedSales.map((s) => (
                          <button
                            key={s.orderId}
                            type="button"
                            onClick={() => {
                              setActiveSection('sales');
                              setSearchOpen(false);
                            }}
                            className="w-full text-left px-2 py-1.5 rounded-md hover:bg-slate-50 flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="truncate">
                              <span className="font-mono-num font-semibold text-blue-600">{s.orderId}</span>{' '}
                              <span className="text-slate-700">{s.customerName}</span>
                            </span>
                            <span className="font-mono-num text-slate-600 shrink-0">
                              {formatINR(s.totalRevenue)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.matchedEmployees.length > 0 && (
                      <div className="py-2">
                        <div className="text-[11px] font-semibold text-slate-400 mb-1">Employees</div>
                        {searchResults.matchedEmployees.map((e) => (
                          <button
                            key={e.employeeId}
                            type="button"
                            onClick={() => {
                              setActiveSection('hr');
                              setSearchOpen(false);
                            }}
                            className="w-full text-left px-2 py-1.5 rounded-md hover:bg-slate-50 flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="truncate">
                              <span className="font-mono-num font-semibold text-slate-900">{e.employeeId}</span>{' '}
                              <span className="text-slate-700">{e.employeeName}</span>
                            </span>
                            <span className="text-slate-500 shrink-0">{e.department}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.matchedInventory.length > 0 && (
                      <div className="py-2">
                        <div className="text-[11px] font-semibold text-slate-400 mb-1">Inventory SKUs</div>
                        {searchResults.matchedInventory.map((i) => (
                          <button
                            key={i.productId}
                            type="button"
                            onClick={() => {
                              setActiveSection('inventory');
                              setSearchOpen(false);
                            }}
                            className="w-full text-left px-2 py-1.5 rounded-md hover:bg-slate-50 flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="truncate">
                              <span className="font-mono-num font-semibold text-slate-900">{i.productId}</span>{' '}
                              <span className="text-slate-700">{i.productName}</span>
                            </span>
                            <span className="font-mono-num text-slate-600 shrink-0">
                              Qty: {i.availableQuantity}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notifications Bell */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
              aria-label={`Operational alerts (${notifications.length})`}
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center font-mono-num">
                  {notifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-50">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-xs font-semibold text-slate-900">Operational Alerts</span>
                  <span className="text-xs text-slate-500 font-mono-num">{notifications.length} active</span>
                </div>
                {notifications.length === 0 ? (
                  <p className="py-4 text-xs text-slate-500 text-center">All operations nominal.</p>
                ) : (
                  <div className="divide-y divide-slate-100 mt-1">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setActiveSection(n.target);
                          setNotifOpen(false);
                        }}
                        className="w-full text-left py-2.5 px-2 hover:bg-slate-50 rounded-md flex items-start gap-2.5 transition-colors"
                      >
                        {n.severity === 'critical' ? (
                          <PackageX className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        ) : n.severity === 'warning' ? (
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        ) : (
                          <UserCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-800">{n.title}</div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">{n.detail}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Admin User Profile */}
          <button
            type="button"
            onClick={() => setActiveSection('settings')}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
            title="Account & System Settings"
          >
            <div className="w-7 h-7 rounded-md bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {settings.adminName.slice(0, 2).toUpperCase()}
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-semibold text-slate-900 leading-tight">{settings.adminName}</div>
              <div className="text-[10px] text-slate-500 leading-tight">{settings.adminRole}</div>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};
