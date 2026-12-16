import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  computeStockStatus,
  generateSeedEmployees,
  generateSeedInventory,
  generateSeedSales,
} from '../data/seedData';
import {
  AppSettings,
  DateRangeFilter,
  EmployeeRecord,
  InventoryRecord,
  NavSection,
  SalesRecord,
} from '../types/mis';
import { filterSalesByDate, REFERENCE_TODAY, resolveDateRangeBounds } from '../utils/analytics';

const STORAGE_KEYS = {
  sales: 'nexa_mis_sales_v1',
  employees: 'nexa_mis_employees_v1',
  inventory: 'nexa_mis_inventory_v1',
  settings: 'nexa_mis_settings_v1',
};

const DEFAULT_SETTINGS: AppSettings = {
  companyName: 'NexaBusiness Analytics',
  fiscalYearStart: 'April',
  defaultRowsPerPage: 12,
  adminName: 'Admin',
  adminRole: 'MIS Director',
  adminEmail: 'admin@nexabusiness.in',
  lowStockWarningBuffer: 0,
};

const DEFAULT_DATE_FILTER: DateRangeFilter = {
  preset: 'ytd',
  startDate: '2026-01-01',
  endDate: REFERENCE_TODAY,
};

function loadFromStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    const parsed = JSON.parse(raw);
    return parsed as T;
  } catch {
    return fallback();
  }
}

interface MISContextValue {
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  sales: SalesRecord[];
  employees: EmployeeRecord[];
  inventory: InventoryRecord[];
  settings: AppSettings;
  dateFilter: DateRangeFilter;
  setDateFilter: (filter: DateRangeFilter) => void;
  dateBounds: ReturnType<typeof resolveDateRangeBounds>;
  filteredSales: SalesRecord[];
  previousPeriodSales: SalesRecord[];
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  addEmployee: (emp: EmployeeRecord) => void;
  updateEmployee: (emp: EmployeeRecord) => void;
  addInventoryItem: (item: InventoryRecord) => void;
  updateInventoryItem: (item: InventoryRecord) => void;
  adjustStockQuantity: (productId: string, newQuantity: number) => void;
  importSalesRecords: (rows: SalesRecord[], mode: 'append' | 'replace') => number;
  importEmployeeRecords: (rows: EmployeeRecord[], mode: 'append' | 'replace') => number;
  importInventoryRecords: (rows: InventoryRecord[], mode: 'append' | 'replace') => number;
  updateSettings: (next: Partial<AppSettings>) => void;
  resetDemoData: () => void;
}

const MISContext = createContext<MISContextValue | null>(null);

export const MISProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [sales, setSales] = useState<SalesRecord[]>(() => loadFromStorage(STORAGE_KEYS.sales, generateSeedSales));
  const [employees, setEmployees] = useState<EmployeeRecord[]>(() =>
    loadFromStorage(STORAGE_KEYS.employees, generateSeedEmployees)
  );
  const [inventory, setInventory] = useState<InventoryRecord[]>(() =>
    loadFromStorage(STORAGE_KEYS.inventory, generateSeedInventory)
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadFromStorage(STORAGE_KEYS.settings, () => DEFAULT_SETTINGS)
  );
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>(DEFAULT_DATE_FILTER);
  const [globalSearch, setGlobalSearch] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(sales));
    } catch {
      // ignore storage quota edge cases
    }
  }, [sales]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.employees, JSON.stringify(employees));
    } catch {
      // ignore
    }
  }, [employees]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(inventory));
    } catch {
      // ignore
    }
  }, [inventory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  const dateBounds = useMemo(() => resolveDateRangeBounds(dateFilter, sales), [dateFilter, sales]);

  const filteredSales = useMemo(
    () => filterSalesByDate(sales, dateBounds.startDate, dateBounds.endDate),
    [sales, dateBounds.startDate, dateBounds.endDate]
  );

  const previousPeriodSales = useMemo(
    () => filterSalesByDate(sales, dateBounds.prevStartDate, dateBounds.prevEndDate),
    [sales, dateBounds.prevStartDate, dateBounds.prevEndDate]
  );

  const addEmployee = useCallback((emp: EmployeeRecord) => {
    const attendancePercentage =
      emp.workingDays > 0 ? Number(((emp.presentDays / emp.workingDays) * 100).toFixed(1)) : 0;
    const normalized: EmployeeRecord = {
      ...emp,
      attendancePercentage,
      leaveDays: Math.max(0, emp.workingDays - emp.presentDays),
    };
    setEmployees((prev) => [normalized, ...prev]);
  }, []);

  const updateEmployee = useCallback((emp: EmployeeRecord) => {
    const attendancePercentage =
      emp.workingDays > 0 ? Number(((emp.presentDays / emp.workingDays) * 100).toFixed(1)) : 0;
    const normalized: EmployeeRecord = {
      ...emp,
      attendancePercentage,
      leaveDays: Math.max(0, emp.workingDays - emp.presentDays),
    };
    setEmployees((prev) => prev.map((e) => (e.employeeId === normalized.employeeId ? normalized : e)));
  }, []);

  const addInventoryItem = useCallback((item: InventoryRecord) => {
    const normalized: InventoryRecord = {
      ...item,
      inventoryValue: item.availableQuantity * item.unitCost,
      stockStatus: computeStockStatus(item.availableQuantity, item.minimumStockLevel),
    };
    setInventory((prev) => [normalized, ...prev]);
  }, []);

  const updateInventoryItem = useCallback((item: InventoryRecord) => {
    const normalized: InventoryRecord = {
      ...item,
      inventoryValue: item.availableQuantity * item.unitCost,
      stockStatus: computeStockStatus(item.availableQuantity, item.minimumStockLevel),
      lastUpdated: REFERENCE_TODAY,
    };
    setInventory((prev) => prev.map((i) => (i.productId === normalized.productId ? normalized : i)));
  }, []);

  const adjustStockQuantity = useCallback((productId: string, newQuantity: number) => {
    const qty = Math.max(0, Math.round(newQuantity));
    setInventory((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        return {
          ...item,
          availableQuantity: qty,
          inventoryValue: qty * item.unitCost,
          stockStatus: computeStockStatus(qty, item.minimumStockLevel),
          lastUpdated: REFERENCE_TODAY,
        };
      })
    );
  }, []);

  const importSalesRecords = useCallback((rows: SalesRecord[], mode: 'append' | 'replace') => {
    if (mode === 'replace') {
      setSales(rows);
      return rows.length;
    }
    let added = 0;
    setSales((prev) => {
      const existingIds = new Set(prev.map((r) => r.orderId));
      const uniqueNew = rows.filter((r) => !existingIds.has(r.orderId));
      added = uniqueNew.length;
      return [...uniqueNew, ...prev].sort((a, b) => b.orderDate.localeCompare(a.orderDate));
    });
    return added;
  }, []);

  const importEmployeeRecords = useCallback((rows: EmployeeRecord[], mode: 'append' | 'replace') => {
    if (mode === 'replace') {
      setEmployees(rows);
      return rows.length;
    }
    let added = 0;
    setEmployees((prev) => {
      const existingIds = new Set(prev.map((r) => r.employeeId));
      const uniqueNew = rows.filter((r) => !existingIds.has(r.employeeId));
      added = uniqueNew.length;
      return [...uniqueNew, ...prev];
    });
    return added;
  }, []);

  const importInventoryRecords = useCallback((rows: InventoryRecord[], mode: 'append' | 'replace') => {
    if (mode === 'replace') {
      setInventory(rows);
      return rows.length;
    }
    let added = 0;
    setInventory((prev) => {
      const existingIds = new Set(prev.map((r) => r.productId));
      const uniqueNew = rows.filter((r) => !existingIds.has(r.productId));
      added = uniqueNew.length;
      return [...uniqueNew, ...prev];
    });
    return added;
  }, []);

  const updateSettings = useCallback((next: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...next }));
  }, []);

  const resetDemoData = useCallback(() => {
    const freshSales = generateSeedSales();
    const freshEmployees = generateSeedEmployees();
    const freshInventory = generateSeedInventory();
    setSales(freshSales);
    setEmployees(freshEmployees);
    setInventory(freshInventory);
    setSettings(DEFAULT_SETTINGS);
    setDateFilter(DEFAULT_DATE_FILTER);
    setGlobalSearch('');
  }, []);

  return (
    <MISContext.Provider
      value={{
        activeSection,
        setActiveSection,
        sales,
        employees,
        inventory,
        settings,
        dateFilter,
        setDateFilter,
        dateBounds,
        filteredSales,
        previousPeriodSales,
        globalSearch,
        setGlobalSearch,
        addEmployee,
        updateEmployee,
        addInventoryItem,
        updateInventoryItem,
        adjustStockQuantity,
        importSalesRecords,
        importEmployeeRecords,
        importInventoryRecords,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </MISContext.Provider>
  );
};

export function useMIS() {
  const ctx = useContext(MISContext);
  if (!ctx) throw new Error('useMIS must be used within MISProvider');
  return ctx;
}
