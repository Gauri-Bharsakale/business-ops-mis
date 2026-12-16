import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  PackagePlus,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useMIS } from '../context/MISContext';
import { CATEGORIES, computeStockStatus } from '../data/seedData';
import { InventoryRecord, ProductCategory } from '../types/mis';
import {
  computeInventoryCategoryBreakdown,
  computeInventorySummary,
  computeStockMovementTrend,
  REFERENCE_TODAY,
} from '../utils/analytics';
import { exportInventoryToCSV } from '../utils/csvHelper';
import { formatDateDDMMYYYY, formatINR, formatNumber } from '../utils/formatters';
import { KPICard } from './KPICard';

type InvSortField =
  | 'productId'
  | 'productName'
  | 'category'
  | 'supplier'
  | 'availableQuantity'
  | 'minimumStockLevel'
  | 'unitCost'
  | 'inventoryValue'
  | 'stockStatus'
  | 'lastUpdated';

export const InventoryModule: React.FC = () => {
  const {
    inventory,
    sales,
    addInventoryItem,
    updateInventoryItem,
    adjustStockQuantity,
    settings,
  } = useMIS();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [sortField, setSortField] = useState<InvSortField>('productId');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  // Add/Edit Product Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryRecord | null>(null);
  const [formState, setFormState] = useState({
    productId: '',
    productName: '',
    category: 'Electronics' as ProductCategory,
    supplier: '',
    availableQuantity: '25',
    minimumStockLevel: '10',
    unitCost: '5000',
  });
  const [formError, setFormError] = useState('');

  // Quick Stock Update Modal
  const [stockModalItem, setStockModalItem] = useState<InventoryRecord | null>(null);
  const [newStockInput, setNewStockInput] = useState('0');

  const summary = useMemo(() => computeInventorySummary(inventory), [inventory]);
  const categoryBreakdown = useMemo(() => computeInventoryCategoryBreakdown(inventory), [inventory]);
  const stockMovement = useMemo(() => computeStockMovementTrend(sales, inventory), [sales, inventory]);

  const stockDistribution = useMemo(
    () => [
      { name: 'In Stock', value: summary.inStockCount, color: '#16A34A' },
      { name: 'Low Stock', value: summary.lowStockCount, color: '#D97706' },
      { name: 'Out of Stock', value: summary.outOfStockCount, color: '#DC2626' },
    ],
    [summary]
  );

  const restockAlerts = useMemo(
    () =>
      inventory
        .filter((i) => i.stockStatus !== 'In Stock')
        .sort((a, b) => a.availableQuantity - b.availableQuantity),
    [inventory]
  );

  const filteredInventory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && item.stockStatus !== statusFilter) return false;
      if (
        q &&
        !item.productId.toLowerCase().includes(q) &&
        !item.productName.toLowerCase().includes(q) &&
        !item.supplier.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [inventory, categoryFilter, statusFilter, search]);

  const sortedInventory = useMemo(() => {
    const copy = [...filteredInventory];
    copy.sort((a, b) => {
      const va = a[sortField];
      const vb = b[sortField];
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va;
      }
      return sortDir === 'asc'
        ? String(va).localeCompare(String(vb))
        : String(vb).localeCompare(String(va));
    });
    return copy;
  }, [filteredInventory, sortField, sortDir]);

  const rowsPerPage = settings.defaultRowsPerPage || 12;
  const totalPages = Math.max(1, Math.ceil(sortedInventory.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const paginatedInventory = useMemo(() => {
    const startIdx = (safePage - 1) * rowsPerPage;
    return sortedInventory.slice(startIdx, startIdx + rowsPerPage);
  }, [sortedInventory, safePage, rowsPerPage]);

  const toggleSort = (field: InvSortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
    setPage(1);
  };

  const openAddModal = () => {
    setEditingItem(null);
    setFormError('');
    setFormState({
      productId: `PRD-${5001 + inventory.length}`,
      productName: '',
      category: 'Electronics',
      supplier: '',
      availableQuantity: '25',
      minimumStockLevel: '10',
      unitCost: '5000',
    });
    setModalOpen(true);
  };

  const openEditModal = (item: InventoryRecord) => {
    setEditingItem(item);
    setFormError('');
    setFormState({
      productId: item.productId,
      productName: item.productName,
      category: item.category,
      supplier: item.supplier,
      availableQuantity: String(item.availableQuantity),
      minimumStockLevel: String(item.minimumStockLevel),
      unitCost: String(item.unitCost),
    });
    setModalOpen(true);
  };

  const handleSaveProduct = (ev: React.FormEvent) => {
    ev.preventDefault();
    const id = formState.productId.trim();
    const name = formState.productName.trim();
    const supplier = formState.supplier.trim();
    const qty = Number(formState.availableQuantity);
    const min = Number(formState.minimumStockLevel);
    const cost = Number(formState.unitCost);

    if (!id || !name || !supplier) {
      setFormError('Product ID, Name, and Supplier are required.');
      return;
    }
    if (!editingItem && inventory.some((i) => i.productId.toLowerCase() === id.toLowerCase())) {
      setFormError(`Product ID "${id}" already exists.`);
      return;
    }
    if (!Number.isFinite(qty) || qty < 0) {
      setFormError('Available Quantity must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(min) || min < 0) {
      setFormError('Minimum Stock Level must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(cost) || cost <= 0) {
      setFormError('Unit Cost must be greater than 0.');
      return;
    }

    const qtyInt = Math.round(qty);
    const minInt = Math.round(min);
    const costInt = Math.round(cost);

    const record: InventoryRecord = {
      productId: id,
      productName: name,
      category: formState.category,
      supplier,
      availableQuantity: qtyInt,
      minimumStockLevel: minInt,
      unitCost: costInt,
      inventoryValue: qtyInt * costInt,
      stockStatus: computeStockStatus(qtyInt, minInt),
      lastUpdated: REFERENCE_TODAY,
    };

    if (editingItem) {
      updateInventoryItem(record);
    } else {
      addInventoryItem(record);
    }
    setModalOpen(false);
  };

  const openStockUpdateModal = (item: InventoryRecord) => {
    setStockModalItem(item);
    setNewStockInput(String(Math.max(item.availableQuantity, item.minimumStockLevel + 15)));
  };

  const handleApplyStockUpdate = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!stockModalItem) return;
    const qty = Number(newStockInput);
    if (!Number.isFinite(qty) || qty < 0) return;
    adjustStockQuantity(stockModalItem.productId, qty);
    setStockModalItem(null);
  };

  return (
    <div className="space-y-6">
      {/* 6 Inventory KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KPICard
          label="Total Products"
          value={formatNumber(summary.totalProducts)}
          comparisonText={`${CATEGORIES.length} active categories`}
          changePercent={null}
        />
        <KPICard
          label="Total Stock Units"
          value={formatNumber(summary.totalUnits)}
          comparisonText={`Avg ${Math.round(summary.totalUnits / Math.max(1, summary.totalProducts))} per SKU`}
          changePercent={null}
        />
        <KPICard
          label="Total Inventory Value"
          value={formatINR(summary.totalValue, true)}
          comparisonText="At unit cost valuation"
          changePercent={null}
        />
        <KPICard
          label="Low Stock Items"
          value={formatNumber(summary.lowStockCount)}
          comparisonText="Qty ≤ Min threshold"
          changePercent={null}
          positiveIsGood={false}
          onClick={() => {
            setStatusFilter('Low Stock');
            setPage(1);
          }}
        />
        <KPICard
          label="Out-of-Stock Items"
          value={formatNumber(summary.outOfStockCount)}
          comparisonText="Zero units on hand"
          changePercent={null}
          positiveIsGood={false}
          onClick={() => {
            setStatusFilter('Out of Stock');
            setPage(1);
          }}
        />
        <KPICard
          label="Total Suppliers"
          value={formatNumber(summary.totalSuppliers)}
          comparisonText="Verified vendor network"
          changePercent={null}
        />
      </section>

      {/* Analytics Row: Category Value, Stock Distribution, Monthly Movement */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Category-wise Inventory Value</h3>
          <p className="text-xs text-slate-500 mb-3">Capital locked across top inventory categories</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryBreakdown.slice(0, 7)}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatINR(v, true)}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={122}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v) => formatINR(Number(v ?? 0))}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
                />
                <Bar dataKey="value" name="Inventory Value" fill="#2563EB" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Monthly Stock Movement</h3>
          <p className="text-xs text-slate-500 mb-3">Inbound replenishment vs outbound sales units</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockMovement} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={40} />
                <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="inbound" name="Inbound Units" fill="#16A34A" radius={[4, 4, 0, 0]} barSize={16} />
                <Bar dataKey="outbound" name="Outbound Sold" fill="#0EA5E9" radius={[4, 4, 0, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <h3 className="text-sm font-semibold text-slate-900">Stock Distribution</h3>
          <p className="text-xs text-slate-500 mb-2">SKU health breakdown</p>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stockDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={38}
                  outerRadius={62}
                  paddingAngle={2}
                >
                  {stockDistribution.map((d, idx) => (
                    <Cell key={idx} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => `${v ?? 0} SKUs`} contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
            {stockDistribution.map((d) => (
              <div key={d.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: d.color }} />
                  <span>{d.name}</span>
                </span>
                <span className="font-mono-num font-semibold text-slate-900">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Low-Stock & Out-of-Stock Alerts Panel */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Restock Alerts ({restockAlerts.length} SKUs below safety threshold)
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Out of Stock = 0 units · Low Stock ≤ Minimum Stock Level
          </span>
        </div>

        {restockAlerts.length === 0 ? (
          <p className="py-4 text-xs text-emerald-700 font-medium">
            All catalog products are currently above their minimum stock thresholds.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 pt-3">
            {restockAlerts.slice(0, 9).map((item) => (
              <div
                key={item.productId}
                className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50/70"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">{item.productName}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-mono-num">
                    {item.productId} · Avail:{' '}
                    <strong className={item.availableQuantity === 0 ? 'text-rose-600' : 'text-amber-700'}>
                      {item.availableQuantity}
                    </strong>{' '}
                    / Min: {item.minimumStockLevel}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openStockUpdateModal(item)}
                  className="px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded-md whitespace-nowrap shrink-0"
                >
                  Restock
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Inventory Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Inventory & Warehouse Ledger</h2>
              <p className="text-xs text-slate-500">
                {sortedInventory.length} SKUs matching filters · Changes update valuation & alerts immediately
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => exportInventoryToCSV(sortedInventory)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" /> Add Product
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search SKU ID, Product, or Supplier..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <select
              aria-label="Filter inventory by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter inventory by stock status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="All">All Stock Statuses</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                {(
                  [
                    ['productId', 'Product ID', 'left'],
                    ['productName', 'Product Name', 'left'],
                    ['category', 'Category', 'left'],
                    ['supplier', 'Supplier', 'left'],
                    ['availableQuantity', 'Available Qty', 'right'],
                    ['minimumStockLevel', 'Min Level', 'right'],
                    ['unitCost', 'Unit Cost', 'right'],
                    ['inventoryValue', 'Inventory Value', 'right'],
                    ['stockStatus', 'Stock Status', 'left'],
                    ['lastUpdated', 'Last Updated', 'left'],
                  ] as Array<[InvSortField, string, 'left' | 'right']>
                ).map(([field, label, align]) => (
                  <th
                    key={field}
                    className={`py-2.5 px-3 whitespace-nowrap ${align === 'right' ? 'text-right' : 'text-left'}`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(field)}
                      className={`inline-flex items-center gap-1 hover:text-slate-900 ${
                        align === 'right' ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>{label}</span>
                      <ArrowUpDown
                        className={`w-3 h-3 ${sortField === field ? 'text-blue-600' : 'text-slate-400'}`}
                      />
                    </button>
                  </th>
                ))}
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedInventory.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-slate-500">
                    No inventory products match your current filters.
                  </td>
                </tr>
              ) : (
                paginatedInventory.map((item) => (
                  <tr key={item.productId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 font-mono-num font-medium text-blue-700 whitespace-nowrap">
                      {item.productId}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900 max-w-[200px] truncate">
                      {item.productName}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{item.category}</td>
                    <td className="py-2.5 px-3 text-slate-600 max-w-[160px] truncate">{item.supplier}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-slate-900">
                      {item.availableQuantity}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-500">
                      {item.minimumStockLevel}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-700 whitespace-nowrap">
                      {formatINR(item.unitCost)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-slate-900 whitespace-nowrap">
                      {formatINR(item.inventoryValue)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          item.stockStatus === 'In Stock'
                            ? 'text-emerald-700'
                            : item.stockStatus === 'Low Stock'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {item.stockStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-500 whitespace-nowrap">
                      {formatDateDDMMYYYY(item.lastUpdated)}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        onClick={() => openStockUpdateModal(item)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded"
                        title="Update stock quantity"
                      >
                        <PackagePlus className="w-3.5 h-3.5" /> Stock
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded"
                        title="Edit product details"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span className="font-mono-num">
            Page {safePage} of {totalPages} · {sortedInventory.length} products
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Add/Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {editingItem ? `Edit Product (${editingItem.productId})` : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Product ID</label>
                  <input
                    type="text"
                    disabled={Boolean(editingItem)}
                    value={formState.productId}
                    onChange={(e) => setFormState({ ...formState, productId: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono-num disabled:bg-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value as ProductCategory })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Product Name</label>
                  <input
                    type="text"
                    value={formState.productName}
                    onChange={(e) => setFormState({ ...formState, productName: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Supplier</label>
                  <input
                    type="text"
                    value={formState.supplier}
                    onChange={(e) => setFormState({ ...formState, supplier: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Available Quantity</label>
                  <input
                    type="number"
                    min="0"
                    value={formState.availableQuantity}
                    onChange={(e) => setFormState({ ...formState, availableQuantity: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono-num"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Minimum Stock Level</label>
                  <input
                    type="number"
                    min="0"
                    value={formState.minimumStockLevel}
                    onChange={(e) => setFormState({ ...formState, minimumStockLevel: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono-num"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Unit Cost (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={formState.unitCost}
                    onChange={(e) => setFormState({ ...formState, unitCost: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono-num"
                    required
                  />
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  {editingItem ? 'Save Product' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Stock Update Modal */}
      {stockModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Update Stock Quantity</h3>
              <button
                type="button"
                onClick={() => setStockModalItem(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleApplyStockUpdate} className="p-5 space-y-4">
              <div className="text-xs text-slate-600 space-y-1">
                <div className="font-semibold text-slate-900">{stockModalItem.productName}</div>
                <div className="font-mono-num">
                  {stockModalItem.productId} · Current: {stockModalItem.availableQuantity} · Min:{' '}
                  {stockModalItem.minimumStockLevel}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  New Available Quantity
                </label>
                <input
                  type="number"
                  min="0"
                  value={newStockInput}
                  onChange={(e) => setNewStockInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  required
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStockModalItem(null)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  Update Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
