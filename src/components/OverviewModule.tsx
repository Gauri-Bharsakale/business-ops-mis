import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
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
import { AlertTriangle, CheckCircle2, Info, ArrowRight } from 'lucide-react';
import { useMIS } from '../context/MISContext';
import {
  computeCategoryBreakdown,
  computeDepartmentBreakdown,
  computeInventorySummary,
  computeMonthlyTrend,
  computePercentChange,
  computeRegionBreakdown,
  computeSalesSummary,
  generateManagementInsights,
} from '../utils/analytics';
import { formatINR, formatNumber, formatPercent } from '../utils/formatters';
import { KPICard } from './KPICard';

const CHART_COLORS = ['#2563EB', '#0EA5E9', '#10B981', '#F59E0B', '#6366F1', '#8B5CF6'];

export const OverviewModule: React.FC = () => {
  const {
    filteredSales,
    previousPeriodSales,
    sales,
    employees,
    inventory,
    dateFilter,
    setActiveSection,
  } = useMIS();

  const salesSummary = useMemo(() => computeSalesSummary(filteredSales), [filteredSales]);
  const prevSalesSummary = useMemo(() => computeSalesSummary(previousPeriodSales), [previousPeriodSales]);

  const invSummary = useMemo(() => computeInventorySummary(inventory), [inventory]);

  const monthlyTrend = useMemo(
    () => computeMonthlyTrend(filteredSales, sales, employees),
    [filteredSales, sales, employees]
  );

  const categoryData = useMemo(() => computeCategoryBreakdown(filteredSales).slice(0, 7), [filteredSales]);
  const regionData = useMemo(() => computeRegionBreakdown(filteredSales), [filteredSales]);
  const deptData = useMemo(() => computeDepartmentBreakdown(employees), [employees]);

  const inventoryDonutData = useMemo(
    () => [
      { name: 'In Stock', value: invSummary.inStockCount, color: '#16A34A' },
      { name: 'Low Stock', value: invSummary.lowStockCount, color: '#D97706' },
      { name: 'Out of Stock', value: invSummary.outOfStockCount, color: '#DC2626' },
    ],
    [invSummary]
  );

  const insights = useMemo(
    () =>
      generateManagementInsights(
        filteredSales,
        previousPeriodSales,
        employees,
        inventory,
        dateFilter.preset === 'all'
      ),
    [filteredSales, previousPeriodSales, employees, inventory, dateFilter.preset]
  );

  const revChange = computePercentChange(salesSummary.totalRevenue, prevSalesSummary.totalRevenue);
  const ordChange = computePercentChange(salesSummary.totalOrders, prevSalesSummary.totalOrders);
  const profChange = computePercentChange(salesSummary.totalProfit, prevSalesSummary.totalProfit);
  const marginChange =
    prevSalesSummary.profitMargin > 0
      ? salesSummary.profitMargin - prevSalesSummary.profitMargin
      : null;
  const aovChange = computePercentChange(salesSummary.avgOrderValue, prevSalesSummary.avgOrderValue);

  // Employee headcount growth vs 90 days ago
  const recentJoiners = employees.filter((e) => e.joiningDate >= '2026-07-01').length;
  const empChange = employees.length > recentJoiners
    ? (recentJoiners / (employees.length - recentJoiners)) * 100
    : 0;

  // Low stock ratio change indicator vs healthy target (0%)
  const healthyRatio =
    invSummary.totalProducts > 0
      ? ((invSummary.inStockCount / invSummary.totalProducts) * 100)
      : 100;

  return (
    <div className="space-y-6">
      {/* 8 Executive KPI Cards */}
      <section aria-label="Executive Key Performance Indicators">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            label="Total Revenue"
            value={formatINR(salesSummary.totalRevenue, true)}
            comparisonText={`Prev: ${formatINR(prevSalesSummary.totalRevenue, true)}`}
            changePercent={revChange}
            positiveIsGood
            onClick={() => setActiveSection('sales')}
            actionHint="Sales →"
          />
          <KPICard
            label="Total Orders"
            value={formatNumber(salesSummary.totalOrders)}
            comparisonText={`Prev: ${formatNumber(prevSalesSummary.totalOrders)} orders`}
            changePercent={ordChange}
            positiveIsGood
            onClick={() => setActiveSection('sales')}
            actionHint="Orders →"
          />
          <KPICard
            label="Total Profit"
            value={formatINR(salesSummary.totalProfit, true)}
            comparisonText={`Prev: ${formatINR(prevSalesSummary.totalProfit, true)}`}
            changePercent={profChange}
            positiveIsGood
            onClick={() => setActiveSection('sales')}
          />
          <KPICard
            label="Profit Margin"
            value={formatPercent(salesSummary.profitMargin)}
            comparisonText={`Prev: ${formatPercent(prevSalesSummary.profitMargin)}`}
            changePercent={marginChange}
            positiveIsGood
          />
          <KPICard
            label="Average Order Value"
            value={formatINR(salesSummary.avgOrderValue)}
            comparisonText={`Prev: ${formatINR(prevSalesSummary.avgOrderValue)}`}
            changePercent={aovChange}
            positiveIsGood
          />
          <KPICard
            label="Total Employees"
            value={formatNumber(employees.length)}
            comparisonText={`${employees.filter((e) => e.employmentStatus === 'Active').length} Active · ${employees.filter((e) => e.employmentStatus === 'On Leave').length} Leave`}
            changePercent={empChange}
            positiveIsGood
            onClick={() => setActiveSection('hr')}
            actionHint="HR MIS →"
          />
          <KPICard
            label="Total Inventory Value"
            value={formatINR(invSummary.totalValue, true)}
            comparisonText={`${formatNumber(invSummary.totalUnits)} units · ${invSummary.totalProducts} SKUs`}
            changePercent={healthyRatio - 80}
            positiveIsGood
            onClick={() => setActiveSection('inventory')}
            actionHint="Stock →"
          />
          <KPICard
            label="Low Stock Items"
            value={formatNumber(invSummary.attentionCount)}
            comparisonText={`${invSummary.outOfStockCount} Out · ${invSummary.lowStockCount} Low`}
            changePercent={
              invSummary.totalProducts > 0
                ? -((invSummary.attentionCount / invSummary.totalProducts) * 100)
                : 0
            }
            positiveIsGood
            onClick={() => setActiveSection('inventory')}
            actionHint="Alerts →"
          />
        </div>
      </section>

      {/* Row 1 Charts: A. Revenue Overview & B. Sales Performance by Category */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* A. Revenue Overview */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Revenue Overview</h2>
              <p className="text-xs text-slate-500">Monthly revenue trend vs prior month baseline</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('sales')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              Sales Details <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-72">
            {monthlyTrend.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No transactions in selected date range.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrend} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => formatINR(v, true)}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={72}
                  />
                  <Tooltip
                    formatter={(val) => formatINR(Number(val ?? 0))}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    name="Current Revenue"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#2563EB' }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="previousRevenue"
                    name="Prior Period Baseline"
                    stroke="#94A3B8"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* B. Sales Performance by Category */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Sales by Product Category</h2>
            <p className="text-xs text-slate-500">Top revenue-generating categories in selected period</p>
          </div>
          <div className="h-72">
            {categoryData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No category data available.
              </div>
            ) : (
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
                    formatter={(val) => formatINR(Number(val ?? 0))}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="revenue" name="Category Revenue" fill="#2563EB" radius={[0, 4, 4, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* Row 2 Charts: C. Regional Performance, D. Department Overview, E. Inventory Status */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {/* C. Regional Performance */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-slate-900">Regional Performance</h2>
            <p className="text-xs text-slate-500">Revenue contribution across 5 Indian regions</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="region" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatINR(v, true)}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={64}
                />
                <Tooltip
                  formatter={(val) => formatINR(Number(val ?? 0))}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
                />
                <Bar dataKey="revenue" name="Regional Revenue" radius={[4, 4, 0, 0]} barSize={32}>
                  {regionData.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* D. Department Overview */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Department Headcount</h2>
              <p className="text-xs text-slate-500">Distribution of {employees.length} employees</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('hr')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              HR MIS →
            </button>
          </div>
          <div className="h-60 flex items-center">
            <div className="w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={deptData}
                    dataKey="count"
                    nameKey="department"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={72}
                    paddingAngle={2}
                  >
                    {deptData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => `${val ?? 0} staff`}
                    contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 space-y-2 pl-2">
              {deptData.map((d, idx) => (
                <div key={d.department} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-700 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    <span className="truncate">{d.department}</span>
                  </span>
                  <span className="font-mono-num font-semibold text-slate-900">{d.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* E. Inventory Status */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 md:col-span-2 xl:col-span-1">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Inventory Stock Status</h2>
              <p className="text-xs text-slate-500">Live threshold breakdown ({invSummary.totalProducts} SKUs)</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('inventory')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              Inventory →
            </button>
          </div>
          <div className="h-60 flex items-center">
            <div className="w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={inventoryDonutData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={72}
                    paddingAngle={2}
                  >
                    {inventoryDonutData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => `${val ?? 0} SKUs`}
                    contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 space-y-3 pl-2">
              {inventoryDonutData.map((d) => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: d.color }} />
                    <span>{d.name}</span>
                  </span>
                  <span className="font-mono-num font-semibold text-slate-900">{d.value}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                Stock Compliance:{' '}
                <span className="font-mono-num font-semibold text-slate-800">
                  {formatPercent(healthyRatio)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Row 3: F. Business Performance (Revenue vs Expenses vs Profit) + Management Insights */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* F. Business Performance */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Business Performance Comparison</h2>
            <p className="text-xs text-slate-500">
              Monthly revenue vs operating expenses (COGS + payroll allocation) vs gross profit
            </p>
          </div>
          <div className="h-72">
            {monthlyTrend.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No financial records in selected date range.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={monthlyTrend} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => formatINR(v, true)}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={72}
                  />
                  <Tooltip
                    formatter={(val) => formatINR(Number(val ?? 0))}
                    contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="revenue" name="Revenue" fill="#2563EB" radius={[4, 4, 0, 0]} barSize={16} />
                  <Bar dataKey="expenses" name="Operating Expenses" fill="#94A3B8" radius={[4, 4, 0, 0]} barSize={16} />
                  <Line
                    type="monotone"
                    dataKey="profit"
                    name="Gross Profit"
                    stroke="#16A34A"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#16A34A' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Management Insights Engine */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Management Insights</h2>
              <p className="text-xs text-slate-500">Live analytical findings calculated from active data</p>
            </div>
            <span className="text-xs font-mono-num text-slate-500">{insights.length} findings</span>
          </div>

          <div className="divide-y divide-slate-100 flex-1 overflow-y-auto">
            {insights.map((ins) => (
              <button
                key={ins.id}
                type="button"
                onClick={() =>
                  setActiveSection(
                    ins.module === 'sales' ? 'sales' : ins.module === 'hr' ? 'hr' : 'inventory'
                  )
                }
                className="w-full text-left py-3 px-1 hover:bg-slate-50/70 transition-colors flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {ins.status === 'positive' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : ins.status === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 leading-snug">{ins.title}</div>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{ins.description}</p>
                  </div>
                </div>
                <div className="text-right shrink-0 pl-2">
                  <div
                    className={`text-xs font-bold font-mono-num tabular-nums ${
                      ins.status === 'positive'
                        ? 'text-emerald-600'
                        : ins.status === 'warning'
                        ? 'text-amber-600'
                        : 'text-blue-600'
                    }`}
                  >
                    {ins.metricValue}
                  </div>
                  <div className="text-[10px] text-slate-400 whitespace-nowrap">{ins.metricLabel}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
