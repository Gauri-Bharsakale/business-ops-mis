import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useMIS } from '../context/MISContext';
import { CATEGORIES, ORDER_STATUSES, REGIONS } from '../data/seedData';
import { SalesRecord } from '../types/mis';
import {
  computeCategoryBreakdown,
  computeMonthlyTrend,
  computeOrderStatusBreakdown,
  computePercentChange,
  computeRegionBreakdown,
  computeSalesSummary,
  computeTopProducts,
} from '../utils/analytics';
import { exportSalesToCSV } from '../utils/csvHelper';
import { formatDateDDMMYYYY, formatINR, formatNumber, formatPercent } from '../utils/formatters';
import { KPICard } from './KPICard';

type SortField =
  | 'orderId'
  | 'orderDate'
  | 'customerName'
  | 'product'
  | 'category'
  | 'region'
  | 'quantity'
  | 'unitPrice'
  | 'totalRevenue'
  | 'cost'
  | 'profit'
  | 'orderStatus';

const STATUS_COLORS: Record<string, string> = {
  Delivered: '#16A34A',
  Shipped: '#2563EB',
  Processing: '#D97706',
  Returned: '#6366F1',
  Cancelled: '#DC2626',
};

export const SalesModule: React.FC = () => {
  const { filteredSales, previousPeriodSales, sales, employees, settings, dateBounds } = useMIS();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [localStart, setLocalStart] = useState(dateBounds.startDate);
  const [localEnd, setLocalEnd] = useState(dateBounds.endDate);
  const [sortField, setSortField] = useState<SortField>('orderDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLocalStart(dateBounds.startDate);
    setLocalEnd(dateBounds.endDate);
    setPage(1);
  }, [dateBounds.startDate, dateBounds.endDate]);

  const localFilteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (s.orderDate < localStart || s.orderDate > localEnd) return false;
      if (categoryFilter !== 'All' && s.category !== categoryFilter) return false;
      if (regionFilter !== 'All' && s.region !== regionFilter) return false;
      if (statusFilter !== 'All' && s.orderStatus !== statusFilter) return false;
      if (
        q &&
        !s.orderId.toLowerCase().includes(q) &&
        !s.customerName.toLowerCase().includes(q) &&
        !s.product.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [sales, localStart, localEnd, categoryFilter, regionFilter, statusFilter, search]);

  const sortedSales = useMemo(() => {
    const copy = [...localFilteredSales];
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
  }, [localFilteredSales, sortField, sortDir]);

  const rowsPerPage = settings.defaultRowsPerPage || 12;
  const totalPages = Math.max(1, Math.ceil(sortedSales.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const paginatedSales = useMemo(() => {
    const startIdx = (safePage - 1) * rowsPerPage;
    return sortedSales.slice(startIdx, startIdx + rowsPerPage);
  }, [sortedSales, safePage, rowsPerPage]);

  const summary = useMemo(() => computeSalesSummary(localFilteredSales), [localFilteredSales]);
  const prevSummary = useMemo(() => computeSalesSummary(previousPeriodSales), [previousPeriodSales]);

  const revGrowth = computePercentChange(summary.totalRevenue, prevSummary.totalRevenue);
  const unitsGrowth = computePercentChange(summary.totalUnits, prevSummary.totalUnits);
  const ordersGrowth = computePercentChange(summary.totalOrders, prevSummary.totalOrders);
  const profitGrowth = computePercentChange(summary.totalProfit, prevSummary.totalProfit);
  const aovGrowth = computePercentChange(summary.avgOrderValue, prevSummary.avgOrderValue);

  const monthlyTrend = useMemo(
    () => computeMonthlyTrend(localFilteredSales, sales, employees),
    [localFilteredSales, sales, employees]
  );
  const categoryData = useMemo(() => computeCategoryBreakdown(localFilteredSales), [localFilteredSales]);
  const regionData = useMemo(() => computeRegionBreakdown(localFilteredSales), [localFilteredSales]);
  const topProducts = useMemo(() => computeTopProducts(localFilteredSales, 5), [localFilteredSales]);
  const statusData = useMemo(() => computeOrderStatusBreakdown(localFilteredSales), [localFilteredSales]);

  // Dynamic Sales Performance Summary text
  const performanceNarrative = useMemo(() => {
    if (localFilteredSales.length === 0) {
      return 'No sales transactions match your current filter criteria. Broaden the date range or reset category/region filters to inspect performance trends.';
    }
    const topCat = categoryData[0];
    const bestMarginCat = [...categoryData].sort((a, b) => b.margin - a.margin)[0];
    const topRegion = regionData[0];
    const topProd = topProducts[0];
    const deliveredCount = localFilteredSales.filter((s) => s.orderStatus === 'Delivered').length;
    const fulfillmentRate = (deliveredCount / localFilteredSales.length) * 100;

    return `Across ${formatNumber(summary.totalOrders)} filtered transactions (${formatNumber(
      summary.totalUnits
    )} total units sold), gross revenue stands at ${formatINR(summary.totalRevenue)} with ${formatINR(
      summary.totalProfit
    )} net profit (${formatPercent(summary.profitMargin)} margin). ${
      topCat ? `${topCat.category} leads category revenue at ${formatINR(topCat.revenue, true)}` : ''
    }${
      bestMarginCat ? `, while ${bestMarginCat.category} achieved the highest profitability margin at ${formatPercent(bestMarginCat.margin)}.` : '.'
    } ${
      topRegion ? `${topRegion.region} region generated ${formatPercent(topRegion.share)} of regional volume.` : ''
    } ${
      topProd ? `Top-selling product is ${topProd.product} (${formatINR(topProd.revenue, true)}).` : ''
    } Order delivery completion stands at ${formatPercent(fulfillmentRate)}.`;
  }, [localFilteredSales, categoryData, regionData, topProducts, summary]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
    setPage(1);
  };

  const resetLocalFilters = () => {
    setSearch('');
    setCategoryFilter('All');
    setRegionFilter('All');
    setStatusFilter('All');
    setLocalStart(dateBounds.startDate);
    setLocalEnd(dateBounds.endDate);
    setPage(1);
  };

  // Sync note if global filter differs
  const isFilteredLocally =
    categoryFilter !== 'All' ||
    regionFilter !== 'All' ||
    statusFilter !== 'All' ||
    search.trim() !== '' ||
    localStart !== dateBounds.startDate ||
    localEnd !== dateBounds.endDate;

  return (
    <div className="space-y-6">
      {/* 6 Sales KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KPICard
          label="Total Sales (Units)"
          value={formatNumber(summary.totalUnits)}
          comparisonText={`Prev: ${formatNumber(prevSummary.totalUnits)} units`}
          changePercent={unitsGrowth}
        />
        <KPICard
          label="Total Revenue"
          value={formatINR(summary.totalRevenue, true)}
          comparisonText={`Prev: ${formatINR(prevSummary.totalRevenue, true)}`}
          changePercent={revGrowth}
        />
        <KPICard
          label="Total Orders"
          value={formatNumber(summary.totalOrders)}
          comparisonText={`Prev: ${formatNumber(prevSummary.totalOrders)}`}
          changePercent={ordersGrowth}
        />
        <KPICard
          label="Total Profit"
          value={formatINR(summary.totalProfit, true)}
          comparisonText={`Margin: ${formatPercent(summary.profitMargin)}`}
          changePercent={profitGrowth}
        />
        <KPICard
          label="Average Order Value"
          value={formatINR(summary.avgOrderValue)}
          comparisonText={`Prev: ${formatINR(prevSummary.avgOrderValue)}`}
          changePercent={aovGrowth}
        />
        <KPICard
          label="Sales Growth"
          value={revGrowth !== null ? `${revGrowth >= 0 ? '+' : ''}${formatPercent(revGrowth)}` : 'N/A'}
          comparisonText={`vs prior ${filteredSales.length} orders`}
          changePercent={revGrowth}
        />
      </section>

      {/* Sales Performance Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h2 className="text-sm font-semibold text-slate-900">Sales Performance Summary</h2>
          <span className="text-xs text-slate-500 font-mono-num">
            {formatDateDDMMYYYY(localStart)} – {formatDateDDMMYYYY(localEnd)} · {localFilteredSales.length} records
          </span>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">{performanceNarrative}</p>
      </section>

      {/* 6 Sales Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Monthly Revenue Trend */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Monthly Revenue Trend</h3>
          <p className="text-xs text-slate-500 mb-3">Revenue trajectory across selected months</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatINR(v, true)}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip
                  formatter={(v) => formatINR(Number(v ?? 0))}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
                />
                <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Category-wise Revenue */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Category-wise Revenue</h3>
          <p className="text-xs text-slate-500 mb-3">Gross revenue across product categories</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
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
                <Bar dataKey="revenue" name="Revenue" fill="#2563EB" radius={[0, 4, 4, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Region-wise Sales */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Region-wise Sales</h3>
          <p className="text-xs text-slate-500 mb-3">Regional revenue vs profit performance</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="region" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatINR(v, true)}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip
                  formatter={(v) => formatINR(Number(v ?? 0))}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="revenue" name="Revenue" fill="#2563EB" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="profit" name="Profit" fill="#16A34A" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Top 5 Products by Revenue */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Top 5 Products by Revenue</h3>
          <p className="text-xs text-slate-500 mb-3">Highest grossing SKUs in filtered orders</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProducts} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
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
                  dataKey="product"
                  width={150}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v) => formatINR(Number(v ?? 0))}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
                />
                <Bar dataKey="revenue" name="Product Revenue" fill="#0EA5E9" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Profitability by Category */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Profitability by Category</h3>
          <p className="text-xs text-slate-500 mb-3">Net profit generated per product category</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} margin={{ top: 8, right: 12, left: 0, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  height={56}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => formatINR(v, true)}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip
                  formatter={(v) => formatINR(Number(v ?? 0))}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
                />
                <Bar dataKey="profit" name="Net Profit" fill="#16A34A" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 6. Order Status Distribution */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Order Status Distribution</h3>
          <p className="text-xs text-slate-500 mb-3">Order counts by fulfillment stage</p>
          <div className="h-64 flex items-center">
            <div className="w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={2}
                  >
                    {statusData.map((entry, idx) => (
                      <Cell key={idx} fill={STATUS_COLORS[entry.status] || '#64748B'} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v) => `${v ?? 0} orders`}
                    contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 space-y-2.5 pl-3">
              {statusData.map((s) => (
                <div key={s.status} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: STATUS_COLORS[s.status] || '#64748B' }}
                    />
                    <span>{s.status}</span>
                  </span>
                  <span className="font-mono-num font-semibold text-slate-900">
                    {s.count} ({formatINR(s.revenue, true)})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Sales Data Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Sales Transactions Ledger</h2>
              <p className="text-xs text-slate-500">
                Showing {sortedSales.length} matching orders · Click column headers to sort
              </p>
            </div>
            <div className="flex items-center gap-2">
              {isFilteredLocally && (
                <button
                  type="button"
                  onClick={resetLocalFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => exportSalesToCSV(sortedSales, `sales_report_${localStart}_to_${localEnd}.csv`)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search Order ID, Customer, or Product..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <select
              aria-label="Filter by product category"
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
              aria-label="Filter by region"
              value={regionFilter}
              onChange={(e) => {
                setRegionFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="All">All Regions</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by order status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="All">All Statuses</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1">
              <input
                type="date"
                aria-label="Table filter start date"
                value={localStart}
                onChange={(e) => {
                  setLocalStart(e.target.value);
                  setPage(1);
                }}
                className="w-1/2 px-2 py-2 text-[11px] border border-slate-200 rounded-lg bg-white font-mono-num"
              />
              <input
                type="date"
                aria-label="Table filter end date"
                value={localEnd}
                onChange={(e) => {
                  setLocalEnd(e.target.value);
                  setPage(1);
                }}
                className="w-1/2 px-2 py-2 text-[11px] border border-slate-200 rounded-lg bg-white font-mono-num"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                {(
                  [
                    ['orderId', 'Order ID', 'left'],
                    ['orderDate', 'Order Date', 'left'],
                    ['customerName', 'Customer Name', 'left'],
                    ['product', 'Product', 'left'],
                    ['category', 'Category', 'left'],
                    ['region', 'Region', 'left'],
                    ['quantity', 'Qty', 'right'],
                    ['unitPrice', 'Unit Price', 'right'],
                    ['totalRevenue', 'Total Revenue', 'right'],
                    ['cost', 'Cost', 'right'],
                    ['profit', 'Profit', 'right'],
                    ['orderStatus', 'Status', 'left'],
                  ] as Array<[SortField, string, 'left' | 'right']>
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
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedSales.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-slate-500">
                    No sales records match your filters.{' '}
                    <button
                      type="button"
                      onClick={resetLocalFilters}
                      className="text-blue-600 font-medium hover:underline"
                    >
                      Clear filters
                    </button>
                  </td>
                </tr>
              ) : (
                paginatedSales.map((row: SalesRecord) => (
                  <tr key={row.orderId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 font-mono-num font-medium text-blue-700 whitespace-nowrap">
                      {row.orderId}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-600 whitespace-nowrap">
                      {formatDateDDMMYYYY(row.orderDate)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-900 font-medium max-w-[180px] truncate">
                      {row.customerName}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 max-w-[200px] truncate">{row.product}</td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{row.category}</td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{row.region}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-800">{row.quantity}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-700 whitespace-nowrap">
                      {formatINR(row.unitPrice)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-slate-900 whitespace-nowrap">
                      {formatINR(row.totalRevenue)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-600 whitespace-nowrap">
                      {formatINR(row.cost)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono-num font-semibold whitespace-nowrap ${
                        row.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {formatINR(row.profit)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${
                          row.orderStatus === 'Delivered'
                            ? 'text-emerald-700'
                            : row.orderStatus === 'Cancelled'
                            ? 'text-rose-700'
                            : row.orderStatus === 'Returned'
                            ? 'text-indigo-700'
                            : row.orderStatus === 'Processing'
                            ? 'text-amber-700'
                            : 'text-blue-700'
                        }`}
                      >
                        {row.orderStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span className="font-mono-num">
            Page {safePage} of {totalPages} · {sortedSales.length} total records
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
