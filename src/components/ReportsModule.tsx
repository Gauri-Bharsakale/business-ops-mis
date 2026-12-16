import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileSpreadsheet, FileText, Eye } from 'lucide-react';
import { useMIS } from '../context/MISContext';
import { CATEGORIES, DEPARTMENTS } from '../data/seedData';
import { ReportType } from '../types/mis';
import {
  computeCategoryBreakdown,
  computeDepartmentBreakdown,
  computeHRSummary,
  computeInventoryCategoryBreakdown,
  computeInventorySummary,
  computeMonthlyTrend,
  computeSalesSummary,
  filterSalesByDate,
} from '../utils/analytics';
import {
  downloadCSV,
  exportEmployeesToCSV,
  exportInventoryToCSV,
  exportSalesToCSV,
} from '../utils/csvHelper';
import { formatDateDDMMYYYY, formatINR, formatNumber, formatPercent } from '../utils/formatters';
import { generateAndDownloadPDF } from '../utils/pdfReports';

const REPORT_CATALOG: Array<{
  id: ReportType;
  title: string;
  description: string;
  filterMode: 'category' | 'department' | 'none';
}> = [
  {
    id: 'monthly_sales',
    title: '1. Monthly Sales Report',
    description: 'Month-by-month orders, units sold, revenue, cost, and gross margin.',
    filterMode: 'category',
  },
  {
    id: 'revenue_profit',
    title: '2. Revenue & Profit Report',
    description: 'Category profitability breakdown with margins and order volumes.',
    filterMode: 'category',
  },
  {
    id: 'employee_attendance',
    title: '3. Employee Attendance Report',
    description: 'Staff-level attendance percentage, working days, present days, and leaves.',
    filterMode: 'department',
  },
  {
    id: 'payroll_summary',
    title: '4. Payroll Summary',
    description: 'Department-wise headcount, average salary, and monthly payroll expenditure.',
    filterMode: 'department',
  },
  {
    id: 'inventory_status',
    title: '5. Inventory Status Report',
    description: 'Complete SKU valuation, unit costs, available stock, and threshold status.',
    filterMode: 'category',
  },
  {
    id: 'low_stock',
    title: '6. Low Stock Report',
    description: 'Critical Out-of-Stock and Low-Stock products requiring immediate procurement.',
    filterMode: 'category',
  },
  {
    id: 'overall_business',
    title: '7. Overall Business Performance Report',
    description: 'Consolidated executive MIS packet spanning Sales, HR, and Inventory.',
    filterMode: 'none',
  },
];

export const ReportsModule: React.FC = () => {
  const { sales, employees, inventory, settings, dateBounds } = useMIS();

  const [selectedReport, setSelectedReport] = useState<ReportType>('monthly_sales');
  const [startDate, setStartDate] = useState(dateBounds.startDate);
  const [endDate, setEndDate] = useState(dateBounds.endDate);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [departmentFilter, setDepartmentFilter] = useState<string>('All');
  const [previewGeneratedAt, setPreviewGeneratedAt] = useState<string>('2026-12-15');

  useEffect(() => {
    setStartDate(dateBounds.startDate);
    setEndDate(dateBounds.endDate);
  }, [dateBounds.startDate, dateBounds.endDate]);

  const activeMeta = REPORT_CATALOG.find((r) => r.id === selectedReport)!;

  // Filtered datasets for the selected report
  const reportSales = useMemo(() => {
    const dated = filterSalesByDate(sales, startDate, endDate);
    if (activeMeta.filterMode === 'category' && categoryFilter !== 'All') {
      return dated.filter((s) => s.category === categoryFilter);
    }
    return dated;
  }, [sales, startDate, endDate, activeMeta.filterMode, categoryFilter]);

  const reportEmployees = useMemo(() => {
    if (activeMeta.filterMode === 'department' && departmentFilter !== 'All') {
      return employees.filter((e) => e.department === departmentFilter);
    }
    return employees;
  }, [employees, activeMeta.filterMode, departmentFilter]);

  const reportInventory = useMemo(() => {
    let list = inventory;
    if (activeMeta.filterMode === 'category' && categoryFilter !== 'All') {
      list = list.filter((i) => i.category === categoryFilter);
    }
    if (selectedReport === 'low_stock') {
      list = list.filter((i) => i.stockStatus !== 'In Stock');
    }
    return list;
  }, [inventory, activeMeta.filterMode, categoryFilter, selectedReport]);

  const salesSummary = useMemo(() => computeSalesSummary(reportSales), [reportSales]);
  const hrSummary = useMemo(() => computeHRSummary(reportEmployees), [reportEmployees]);
  const invSummary = useMemo(() => computeInventorySummary(reportInventory), [reportInventory]);

  const monthlyTrend = useMemo(
    () => computeMonthlyTrend(reportSales, sales, reportEmployees),
    [reportSales, sales, reportEmployees]
  );
  const categoryBreakdown = useMemo(() => computeCategoryBreakdown(reportSales), [reportSales]);
  const deptBreakdown = useMemo(() => computeDepartmentBreakdown(reportEmployees), [reportEmployees]);
  const invCategoryBreakdown = useMemo(
    () => computeInventoryCategoryBreakdown(reportInventory),
    [reportInventory]
  );

  const handleGeneratePreview = () => {
    setPreviewGeneratedAt('2026-12-15');
  };

  const handleDownloadCSV = () => {
    if (selectedReport === 'monthly_sales') {
      downloadCSV(
        `monthly_sales_${startDate}_to_${endDate}.csv`,
        monthlyTrend.map((m) => ({
          Month: m.month,
          Orders: m.orders,
          'Units Sold': m.units,
          'Revenue (INR)': m.revenue,
          'Cost (INR)': m.cost,
          'Gross Profit (INR)': m.profit,
        }))
      );
    } else if (selectedReport === 'revenue_profit') {
      exportSalesToCSV(reportSales, `revenue_profit_transactions_${startDate}_to_${endDate}.csv`);
    } else if (selectedReport === 'employee_attendance') {
      exportEmployeesToCSV(reportEmployees, `employee_attendance_mis.csv`);
    } else if (selectedReport === 'payroll_summary') {
      downloadCSV(
        `payroll_summary_mis.csv`,
        deptBreakdown.map((d) => ({
          Department: d.department,
          Headcount: d.count,
          'Avg Attendance (%)': d.avgAttendance,
          'Avg Monthly Salary (INR)': d.avgSalary,
          'Total Monthly Payroll (INR)': d.totalSalary,
        }))
      );
    } else if (selectedReport === 'inventory_status' || selectedReport === 'low_stock') {
      exportInventoryToCSV(reportInventory, `${selectedReport}_mis.csv`);
    } else {
      downloadCSV(
        `overall_business_performance_${startDate}_to_${endDate}.csv`,
        [
          {
            'Reporting Period': `${formatDateDDMMYYYY(startDate)} to ${formatDateDDMMYYYY(endDate)}`,
            'Total Revenue (INR)': salesSummary.totalRevenue,
            'Total Profit (INR)': salesSummary.totalProfit,
            'Profit Margin (%)': Number(salesSummary.profitMargin.toFixed(1)),
            'Total Orders': salesSummary.totalOrders,
            'Total Employees': hrSummary.totalEmployees,
            'Avg Attendance (%)': Number(hrSummary.avgAttendance.toFixed(1)),
            'Monthly Payroll (INR)': hrSummary.totalMonthlyPayroll,
            'Total Inventory Value (INR)': invSummary.totalValue,
            'Restock Alert SKUs': invSummary.attentionCount,
          },
        ]
      );
    }
  };

  const handleDownloadPDF = () => {
    generateAndDownloadPDF({
      reportType: selectedReport,
      companyName: settings.companyName,
      periodLabel: dateBounds.label,
      startDate,
      endDate,
      sales: reportSales,
      employees: reportEmployees,
      inventory: selectedReport === 'low_stock' ? inventory : reportInventory,
      departmentFilter,
      categoryFilter,
    });
  };

  // Dynamic Chart Data for Preview
  const previewChartData = useMemo(() => {
    if (selectedReport === 'monthly_sales') {
      return monthlyTrend.map((m) => ({ name: m.month, value: m.revenue }));
    }
    if (selectedReport === 'revenue_profit' || selectedReport === 'overall_business') {
      return categoryBreakdown.slice(0, 6).map((c) => ({ name: c.category, value: c.revenue }));
    }
    if (selectedReport === 'employee_attendance') {
      return deptBreakdown.map((d) => ({ name: d.department, value: d.avgAttendance }));
    }
    if (selectedReport === 'payroll_summary') {
      return deptBreakdown.map((d) => ({ name: d.department, value: d.totalSalary }));
    }
    return invCategoryBreakdown.slice(0, 6).map((c) => ({ name: c.category, value: c.value }));
  }, [selectedReport, monthlyTrend, categoryBreakdown, deptBreakdown, invCategoryBreakdown]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Left Configuration Panel */}
      <aside className="xl:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Report Builder</h2>
            <p className="text-xs text-slate-500">Select an MIS template and configure parameters</p>
          </div>

          <div className="space-y-1.5">
            {REPORT_CATALOG.map((r) => {
              const active = r.id === selectedReport;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedReport(r.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    active
                      ? 'border-blue-600 bg-blue-50/70'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className={`text-xs font-semibold ${active ? 'text-blue-700' : 'text-slate-900'}`}>
                    {r.title}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{r.description}</div>
                </button>
              );
            })}
          </div>

          {/* Filters */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg font-mono-num"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg font-mono-num"
                />
              </div>
            </div>

            {activeMeta.filterMode === 'category' && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Product Category Filter
                </label>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="All">All Categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeMeta.filterMode === 'department' && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Department Filter
                </label>
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="All">All Departments</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleGeneratePreview}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <Eye className="w-3.5 h-3.5" /> Refresh Report Preview
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCSV}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPDF}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Live Report Document Preview */}
      <section className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
        {/* Document Header */}
        <div className="bg-[#0F172A] text-white px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold tracking-wide text-blue-300">{settings.companyName}</div>
            <h2 className="text-lg font-bold mt-0.5">
              {activeMeta.title.replace(/^\d+\.\s*/, '')}
            </h2>
            <p className="text-xs text-slate-300 mt-1 font-mono-num">
              Reporting Period: {formatDateDDMMYYYY(startDate)} to {formatDateDDMMYYYY(endDate)} · Generated:{' '}
              {formatDateDDMMYYYY(previewGeneratedAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadPDF}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white hover:bg-slate-100 rounded-lg whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" /> Export PDF
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Preview KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {selectedReport === 'monthly_sales' || selectedReport === 'revenue_profit' ? (
              <>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Total Revenue</div>
                  <div className="text-base font-bold font-mono-num text-slate-900 mt-1">
                    {formatINR(salesSummary.totalRevenue, true)}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Total Profit</div>
                  <div className="text-base font-bold font-mono-num text-emerald-700 mt-1">
                    {formatINR(salesSummary.totalProfit, true)}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Profit Margin</div>
                  <div className="text-base font-bold font-mono-num text-slate-900 mt-1">
                    {formatPercent(salesSummary.profitMargin)}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Total Orders</div>
                  <div className="text-base font-bold font-mono-num text-slate-900 mt-1">
                    {formatNumber(salesSummary.totalOrders)}
                  </div>
                </div>
              </>
            ) : selectedReport === 'employee_attendance' || selectedReport === 'payroll_summary' ? (
              <>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Employees</div>
                  <div className="text-base font-bold font-mono-num text-slate-900 mt-1">
                    {hrSummary.totalEmployees}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Active Staff</div>
                  <div className="text-base font-bold font-mono-num text-emerald-700 mt-1">
                    {hrSummary.activeEmployees}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Avg Attendance</div>
                  <div className="text-base font-bold font-mono-num text-slate-900 mt-1">
                    {formatPercent(hrSummary.avgAttendance)}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Monthly Payroll</div>
                  <div className="text-base font-bold font-mono-num text-blue-700 mt-1">
                    {formatINR(hrSummary.totalMonthlyPayroll, true)}
                  </div>
                </div>
              </>
            ) : selectedReport === 'inventory_status' || selectedReport === 'low_stock' ? (
              <>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">SKUs Included</div>
                  <div className="text-base font-bold font-mono-num text-slate-900 mt-1">
                    {invSummary.totalProducts}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Total Units</div>
                  <div className="text-base font-bold font-mono-num text-slate-900 mt-1">
                    {formatNumber(invSummary.totalUnits)}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Valuation</div>
                  <div className="text-base font-bold font-mono-num text-blue-700 mt-1">
                    {formatINR(invSummary.totalValue, true)}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Restock Alerts</div>
                  <div className="text-base font-bold font-mono-num text-amber-700 mt-1">
                    {invSummary.attentionCount}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Period Revenue</div>
                  <div className="text-base font-bold font-mono-num text-slate-900 mt-1">
                    {formatINR(salesSummary.totalRevenue, true)}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Gross Profit</div>
                  <div className="text-base font-bold font-mono-num text-emerald-700 mt-1">
                    {formatINR(salesSummary.totalProfit, true)}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Workforce / Att.</div>
                  <div className="text-base font-bold font-mono-num text-slate-900 mt-1">
                    {hrSummary.totalEmployees} ({formatPercent(hrSummary.avgAttendance)})
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-[11px] text-slate-500">Inventory Capital</div>
                  <div className="text-base font-bold font-mono-num text-blue-700 mt-1">
                    {formatINR(invSummary.totalValue, true)}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Preview Chart */}
          <div className="border border-slate-200 rounded-lg p-4">
            <div className="text-xs font-semibold text-slate-800 mb-3">Visual Breakdown</div>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={previewChartData} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) =>
                      selectedReport === 'employee_attendance' ? `${v}%` : formatINR(v, true)
                    }
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                  />
                  <Tooltip
                    formatter={(v) =>
                      selectedReport === 'employee_attendance' ? `${v ?? 0}%` : formatINR(Number(v ?? 0))
                    }
                    contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
                  />
                  <Bar dataKey="value" fill="#2563EB" radius={[4, 4, 0, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Preview Data Table (Top rows) */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
              Report Data Preview
            </div>
            <div className="overflow-x-auto max-h-72">
              {selectedReport === 'monthly_sales' && (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2 px-3">Month</th>
                      <th className="py-2 px-3 text-right">Orders</th>
                      <th className="py-2 px-3 text-right">Units</th>
                      <th className="py-2 px-3 text-right">Revenue</th>
                      <th className="py-2 px-3 text-right">Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {monthlyTrend.map((m) => (
                      <tr key={m.monthKey}>
                        <td className="py-2 px-3 font-medium text-slate-900">{m.month}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{m.orders}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{m.units}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{formatINR(m.revenue)}</td>
                        <td className="py-2 px-3 text-right font-mono-num text-emerald-600">{formatINR(m.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {selectedReport === 'revenue_profit' && (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2 px-3">Category</th>
                      <th className="py-2 px-3 text-right">Orders</th>
                      <th className="py-2 px-3 text-right">Revenue</th>
                      <th className="py-2 px-3 text-right">Cost</th>
                      <th className="py-2 px-3 text-right">Profit</th>
                      <th className="py-2 px-3 text-right">Margin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {categoryBreakdown.map((c) => (
                      <tr key={c.category}>
                        <td className="py-2 px-3 font-medium text-slate-900">{c.category}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{c.orders}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{formatINR(c.revenue)}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{formatINR(c.cost)}</td>
                        <td className="py-2 px-3 text-right font-mono-num text-emerald-600">{formatINR(c.profit)}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{formatPercent(c.margin)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {selectedReport === 'employee_attendance' && (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2 px-3">Emp ID</th>
                      <th className="py-2 px-3">Name</th>
                      <th className="py-2 px-3">Department</th>
                      <th className="py-2 px-3 text-right">Present</th>
                      <th className="py-2 px-3 text-right">Leave</th>
                      <th className="py-2 px-3 text-right">Attendance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reportEmployees.slice(0, 15).map((e) => (
                      <tr key={e.employeeId}>
                        <td className="py-2 px-3 font-mono-num text-blue-700">{e.employeeId}</td>
                        <td className="py-2 px-3 font-medium text-slate-900">{e.employeeName}</td>
                        <td className="py-2 px-3">{e.department}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{e.presentDays}/{e.workingDays}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{e.leaveDays}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{formatPercent(e.attendancePercentage)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {(selectedReport === 'payroll_summary' || selectedReport === 'overall_business') && (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2 px-3">Department</th>
                      <th className="py-2 px-3 text-right">Headcount</th>
                      <th className="py-2 px-3 text-right">Avg Attendance</th>
                      <th className="py-2 px-3 text-right">Avg Salary</th>
                      <th className="py-2 px-3 text-right">Monthly Payroll</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {deptBreakdown.map((d) => (
                      <tr key={d.department}>
                        <td className="py-2 px-3 font-medium text-slate-900">{d.department}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{d.count}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{formatPercent(d.avgAttendance)}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{formatINR(d.avgSalary)}</td>
                        <td className="py-2 px-3 text-right font-mono-num font-semibold">{formatINR(d.totalSalary)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {(selectedReport === 'inventory_status' || selectedReport === 'low_stock') && (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2 px-3">SKU</th>
                      <th className="py-2 px-3">Product Name</th>
                      <th className="py-2 px-3">Category</th>
                      <th className="py-2 px-3 text-right">Available</th>
                      <th className="py-2 px-3 text-right">Min Level</th>
                      <th className="py-2 px-3 text-right">Value</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reportInventory.slice(0, 15).map((i) => (
                      <tr key={i.productId}>
                        <td className="py-2 px-3 font-mono-num text-blue-700">{i.productId}</td>
                        <td className="py-2 px-3 font-medium text-slate-900">{i.productName}</td>
                        <td className="py-2 px-3">{i.category}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{i.availableQuantity}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{i.minimumStockLevel}</td>
                        <td className="py-2 px-3 text-right font-mono-num">{formatINR(i.inventoryValue)}</td>
                        <td className="py-2 px-3 font-medium">{i.stockStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
