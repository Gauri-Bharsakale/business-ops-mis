import React, { useMemo, useState } from 'react';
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
  Edit3,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useMIS } from '../context/MISContext';
import { DEPARTMENTS, EMPLOYMENT_STATUSES } from '../data/seedData';
import { Department, EmployeeRecord, EmploymentStatus } from '../types/mis';
import {
  computeDepartmentBreakdown,
  computeHRSummary,
  computeMonthlyAttendanceTrend,
} from '../utils/analytics';
import { exportEmployeesToCSV } from '../utils/csvHelper';
import { formatDateDDMMYYYY, formatINR, formatNumber, formatPercent } from '../utils/formatters';
import { KPICard } from './KPICard';

type EmpSortField =
  | 'employeeId'
  | 'employeeName'
  | 'department'
  | 'designation'
  | 'joiningDate'
  | 'employmentStatus'
  | 'monthlySalary'
  | 'attendancePercentage'
  | 'leaveDays';

export const HRModule: React.FC = () => {
  const { employees, addEmployee, updateEmployee, settings } = useMIS();

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [attendanceFilter, setAttendanceFilter] = useState<string>('All');
  const [sortField, setSortField] = useState<EmpSortField>('employeeId');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  // Add/Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<EmployeeRecord | null>(null);
  const [formState, setFormState] = useState({
    employeeId: '',
    employeeName: '',
    department: 'Operations' as Department,
    designation: '',
    joiningDate: '2026-12-15',
    employmentStatus: 'Active' as EmploymentStatus,
    monthlySalary: '55000',
    workingDays: '22',
    presentDays: '21',
  });
  const [formError, setFormError] = useState('');

  const hrSummary = useMemo(() => computeHRSummary(employees), [employees]);
  const deptBreakdown = useMemo(() => computeDepartmentBreakdown(employees), [employees]);
  const attendanceTrend = useMemo(() => computeMonthlyAttendanceTrend(employees), [employees]);

  const presentAbsentData = useMemo(() => {
    const totalPresent = employees.reduce((s, e) => s + e.presentDays, 0);
    const totalAbsent = employees.reduce((s, e) => s + Math.max(0, e.workingDays - e.presentDays), 0);
    return [
      { name: 'Present Days', value: totalPresent, color: '#16A34A' },
      { name: 'Leave / Absent Days', value: totalAbsent, color: '#F59E0B' },
    ];
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (deptFilter !== 'All' && e.department !== deptFilter) return false;
      if (statusFilter !== 'All' && e.employmentStatus !== statusFilter) return false;
      if (attendanceFilter === 'excellent' && e.attendancePercentage < 95) return false;
      if (attendanceFilter === 'good' && (e.attendancePercentage < 85 || e.attendancePercentage >= 95))
        return false;
      if (attendanceFilter === 'attention' && e.attendancePercentage >= 85) return false;
      if (
        q &&
        !e.employeeId.toLowerCase().includes(q) &&
        !e.employeeName.toLowerCase().includes(q) &&
        !e.designation.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [employees, deptFilter, statusFilter, attendanceFilter, search]);

  const sortedEmployees = useMemo(() => {
    const copy = [...filteredEmployees];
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
  }, [filteredEmployees, sortField, sortDir]);

  const rowsPerPage = settings.defaultRowsPerPage || 12;
  const totalPages = Math.max(1, Math.ceil(sortedEmployees.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const paginatedEmployees = useMemo(() => {
    const startIdx = (safePage - 1) * rowsPerPage;
    return sortedEmployees.slice(startIdx, startIdx + rowsPerPage);
  }, [sortedEmployees, safePage, rowsPerPage]);

  const toggleSort = (field: EmpSortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
    setPage(1);
  };

  const openAddModal = () => {
    const nextNum = 1001 + employees.length;
    setEditingEmp(null);
    setFormError('');
    setFormState({
      employeeId: `EMP-${nextNum}`,
      employeeName: '',
      department: 'Operations',
      designation: '',
      joiningDate: '2026-12-15',
      employmentStatus: 'Active',
      monthlySalary: '60000',
      workingDays: '22',
      presentDays: '21',
    });
    setModalOpen(true);
  };

  const openEditModal = (emp: EmployeeRecord) => {
    setEditingEmp(emp);
    setFormError('');
    setFormState({
      employeeId: emp.employeeId,
      employeeName: emp.employeeName,
      department: emp.department,
      designation: emp.designation,
      joiningDate: emp.joiningDate,
      employmentStatus: emp.employmentStatus,
      monthlySalary: String(emp.monthlySalary),
      workingDays: String(emp.workingDays),
      presentDays: String(emp.presentDays),
    });
    setModalOpen(true);
  };

  const handleSaveEmployee = (ev: React.FormEvent) => {
    ev.preventDefault();
    const id = formState.employeeId.trim();
    const name = formState.employeeName.trim();
    const designation = formState.designation.trim();
    const salary = Number(formState.monthlySalary);
    const workingDays = Number(formState.workingDays);
    const presentDays = Number(formState.presentDays);

    if (!id || !name || !designation) {
      setFormError('Employee ID, Name, and Designation are required.');
      return;
    }
    if (!editingEmp && employees.some((e) => e.employeeId.toLowerCase() === id.toLowerCase())) {
      setFormError(`Employee ID "${id}" already exists.`);
      return;
    }
    if (!Number.isFinite(salary) || salary <= 0) {
      setFormError('Monthly salary must be greater than 0.');
      return;
    }
    if (!Number.isFinite(workingDays) || workingDays < 1 || workingDays > 31) {
      setFormError('Working days must be between 1 and 31.');
      return;
    }
    if (!Number.isFinite(presentDays) || presentDays < 0 || presentDays > workingDays) {
      setFormError('Present days must be between 0 and working days.');
      return;
    }

    const record: EmployeeRecord = {
      employeeId: id,
      employeeName: name,
      department: formState.department,
      designation,
      joiningDate: formState.joiningDate,
      employmentStatus: formState.employmentStatus,
      monthlySalary: Math.round(salary),
      workingDays: Math.round(workingDays),
      presentDays: Math.round(presentDays),
      attendancePercentage: Number(((presentDays / workingDays) * 100).toFixed(1)),
      leaveDays: Math.round(workingDays - presentDays),
    };

    if (editingEmp) {
      updateEmployee(record);
    } else {
      addEmployee(record);
    }
    setModalOpen(false);
  };

  // Attendance & Salary summary metrics
  const totalLeaveDaysOrg = employees.reduce((s, e) => s + e.leaveDays, 0);
  const perfectAttendanceCount = employees.filter((e) => e.attendancePercentage >= 95).length;
  const lowAttendanceCount = employees.filter((e) => e.attendancePercentage < 85).length;

  return (
    <div className="space-y-6">
      {/* 6 HR KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KPICard
          label="Total Employees"
          value={formatNumber(hrSummary.totalEmployees)}
          comparisonText={`${hrSummary.inactiveEmployees} Inactive`}
          changePercent={null}
        />
        <KPICard
          label="Active Employees"
          value={formatNumber(hrSummary.activeEmployees)}
          comparisonText={`${formatPercent(
            hrSummary.totalEmployees > 0 ? (hrSummary.activeEmployees / hrSummary.totalEmployees) * 100 : 0
          )} of workforce`}
          changePercent={hrSummary.avgAttendance - 90}
        />
        <KPICard
          label="Avg Attendance Rate"
          value={formatPercent(hrSummary.avgAttendance)}
          comparisonText="Target benchmark: 92.0%"
          changePercent={hrSummary.avgAttendance - 92}
        />
        <KPICard
          label="Employees on Leave"
          value={formatNumber(hrSummary.onLeaveEmployees)}
          comparisonText={`${totalLeaveDaysOrg} total leave days`}
          changePercent={null}
          positiveIsGood={false}
        />
        <KPICard
          label="Departments"
          value={formatNumber(hrSummary.departmentCount)}
          comparisonText={`Avg ${(hrSummary.totalEmployees / Math.max(1, hrSummary.departmentCount)).toFixed(1)} per dept`}
          changePercent={null}
        />
        <KPICard
          label="Avg Monthly Salary"
          value={formatINR(hrSummary.avgMonthlySalary)}
          comparisonText={`Payroll: ${formatINR(hrSummary.totalMonthlyPayroll, true)}`}
          changePercent={null}
        />
      </section>

      {/* Attendance Summary Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold text-slate-900">Workforce Attendance & Payroll Summary</h2>
          <span className="text-xs font-mono-num text-slate-600">
            Total Monthly Payroll: <strong className="text-slate-900">{formatINR(hrSummary.totalMonthlyPayroll)}</strong>
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100 text-xs">
          <div>
            <div className="text-slate-500">High Attendance (≥95%)</div>
            <div className="text-base font-bold font-mono-num text-emerald-600 mt-0.5">
              {perfectAttendanceCount} staff
            </div>
          </div>
          <div>
            <div className="text-slate-500">Below Threshold (&lt;85%)</div>
            <div className="text-base font-bold font-mono-num text-rose-600 mt-0.5">
              {lowAttendanceCount} staff
            </div>
          </div>
          <div>
            <div className="text-slate-500">Total Leave Days Logged</div>
            <div className="text-base font-bold font-mono-num text-slate-900 mt-0.5">
              {totalLeaveDaysOrg} days
            </div>
          </div>
          <div>
            <div className="text-slate-500">Annualized Payroll Run-Rate</div>
            <div className="text-base font-bold font-mono-num text-blue-700 mt-0.5">
              {formatINR(hrSummary.totalMonthlyPayroll * 12, true)}
            </div>
          </div>
        </div>
      </section>

      {/* Attendance & Salary Analytics Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Monthly Attendance Trend */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Monthly Attendance Trend</h3>
          <p className="text-xs text-slate-500 mb-3">6-month workforce attendance % vs 92% target</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={attendanceTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[75, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={45} />
                <Tooltip formatter={(v) => `${v ?? 0}%`} contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="attendanceRate" name="Attendance %" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3.5 }} />
                <Line type="monotone" dataKey="targetRate" name="Target (92%)" stroke="#16A34A" strokeDasharray="4 4" strokeWidth={1.8} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department-wise Attendance & Leave Analysis */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Department Attendance & Leave Analysis</h3>
          <p className="text-xs text-slate-500 mb-3">Average attendance % and cumulative leave days by department</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptBreakdown} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={44} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar yAxisId="left" dataKey="avgAttendance" name="Attendance %" fill="#2563EB" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar yAxisId="right" dataKey="totalLeaveDays" name="Leave Days" fill="#F59E0B" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Present vs Absent Distribution */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Present vs Leave/Absent Distribution</h3>
          <p className="text-xs text-slate-500 mb-3">Aggregate man-days logged in current cycle</p>
          <div className="h-60 flex items-center">
            <div className="w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={presentAbsentData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={2}
                  >
                    {presentAbsentData.map((d, idx) => (
                      <Cell key={idx} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${v ?? 0} man-days`} contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 space-y-3 pl-3 text-xs">
              {presentAbsentData.map((d) => (
                <div key={d.name} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: d.color }} />
                    <span>{d.name}</span>
                  </span>
                  <span className="font-mono-num font-semibold text-slate-900">{formatNumber(d.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Salary Analytics: Department-wise Expenditure & Avg Salary */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Department Salary Expenditure & Average</h3>
          <p className="text-xs text-slate-500 mb-3">Total monthly payroll vs average salary by department</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptBreakdown} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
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
                <Bar dataKey="totalSalary" name="Monthly Payroll" fill="#0F172A" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="avgSalary" name="Avg Salary" fill="#0EA5E9" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Employee Directory Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Employee & Attendance Directory</h2>
              <p className="text-xs text-slate-500">
                {sortedEmployees.length} matching records · Add or edit staff to update live HR & payroll KPIs
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => exportEmployeesToCSV(sortedEmployees)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" /> Add Employee
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ID, Name, or Designation..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <select
              aria-label="Filter by department"
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by employment status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="All">All Statuses</option>
              {EMPLOYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by attendance band"
              value={attendanceFilter}
              onChange={(e) => {
                setAttendanceFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="All">All Attendance Rates</option>
              <option value="excellent">Excellent (≥ 95%)</option>
              <option value="good">Standard (85% – 94.9%)</option>
              <option value="attention">Low (&lt; 85%)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                {(
                  [
                    ['employeeId', 'Emp ID', 'left'],
                    ['employeeName', 'Employee Name', 'left'],
                    ['department', 'Department', 'left'],
                    ['designation', 'Designation', 'left'],
                    ['joiningDate', 'Joining Date', 'left'],
                    ['employmentStatus', 'Status', 'left'],
                    ['monthlySalary', 'Monthly Salary', 'right'],
                    ['attendancePercentage', 'Attendance %', 'right'],
                    ['leaveDays', 'Leave Days', 'right'],
                  ] as Array<[EmpSortField, string, 'left' | 'right']>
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
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedEmployees.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-500">
                    No employee records match your filters.
                  </td>
                </tr>
              ) : (
                paginatedEmployees.map((emp) => (
                  <tr key={emp.employeeId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 font-mono-num font-medium text-blue-700 whitespace-nowrap">
                      {emp.employeeId}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {emp.employeeName}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{emp.department}</td>
                    <td className="py-2.5 px-3 text-slate-600 max-w-[180px] truncate">{emp.designation}</td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-600 whitespace-nowrap">
                      {formatDateDDMMYYYY(emp.joiningDate)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          emp.employmentStatus === 'Active'
                            ? 'text-emerald-700'
                            : emp.employmentStatus === 'On Leave'
                            ? 'text-amber-700'
                            : emp.employmentStatus === 'Probation'
                            ? 'text-blue-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {emp.employmentStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-slate-900 whitespace-nowrap">
                      {formatINR(emp.monthlySalary)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono-num font-semibold whitespace-nowrap ${
                        emp.attendancePercentage >= 95
                          ? 'text-emerald-600'
                          : emp.attendancePercentage < 85
                          ? 'text-rose-600'
                          : 'text-slate-800'
                      }`}
                    >
                      {formatPercent(emp.attendancePercentage)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-700">{emp.leaveDays}</td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(emp)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors"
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
            Page {safePage} of {totalPages} · {sortedEmployees.length} employees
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

      {/* Add / Edit Employee Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {editingEmp ? `Edit Employee (${editingEmp.employeeId})` : 'Add New Employee'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEmployee} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Employee ID</label>
                  <input
                    type="text"
                    disabled={Boolean(editingEmp)}
                    value={formState.employeeId}
                    onChange={(e) => setFormState({ ...formState, employeeId: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono-num disabled:bg-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Employee Name</label>
                  <input
                    type="text"
                    value={formState.employeeName}
                    onChange={(e) => setFormState({ ...formState, employeeName: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                  <select
                    value={formState.department}
                    onChange={(e) => setFormState({ ...formState, department: e.target.value as Department })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Designation</label>
                  <input
                    type="text"
                    value={formState.designation}
                    onChange={(e) => setFormState({ ...formState, designation: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={formState.joiningDate}
                    onChange={(e) => setFormState({ ...formState, joiningDate: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono-num"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Employment Status</label>
                  <select
                    value={formState.employmentStatus}
                    onChange={(e) =>
                      setFormState({ ...formState, employmentStatus: e.target.value as EmploymentStatus })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    {EMPLOYMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Monthly Salary (₹)</label>
                  <input
                    type="number"
                    min="1000"
                    value={formState.monthlySalary}
                    onChange={(e) => setFormState({ ...formState, monthlySalary: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono-num"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Working Days</label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={formState.workingDays}
                      onChange={(e) => setFormState({ ...formState, workingDays: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono-num"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Present Days</label>
                    <input
                      type="number"
                      min="0"
                      max="31"
                      value={formState.presentDays}
                      onChange={(e) => setFormState({ ...formState, presentDays: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono-num"
                      required
                    />
                  </div>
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
                  {editingEmp ? 'Save Changes' : 'Create Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
