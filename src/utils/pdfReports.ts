import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { EmployeeRecord, InventoryRecord, ReportType, SalesRecord } from '../types/mis';
import {
  computeCategoryBreakdown,
  computeDepartmentBreakdown,
  computeHRSummary,
  computeInventoryCategoryBreakdown,
  computeInventorySummary,
  computeMonthlyTrend,
  computeRegionBreakdown,
  computeSalesSummary,
} from './analytics';
import { formatDateDDMMYYYY, formatINRForPDF, formatPercent } from './formatters';

export interface PDFReportPayload {
  reportType: ReportType;
  companyName: string;
  periodLabel: string;
  startDate: string;
  endDate: string;
  sales: SalesRecord[];
  employees: EmployeeRecord[];
  inventory: InventoryRecord[];
  departmentFilter?: string;
  categoryFilter?: string;
}

const REPORT_TITLES: Record<ReportType, string> = {
  monthly_sales: 'Monthly Sales Performance Report',
  revenue_profit: 'Revenue & Profitability Analysis Report',
  employee_attendance: 'Employee Attendance & Leave MIS Report',
  payroll_summary: 'Departmental Payroll Summary Report',
  inventory_status: 'Inventory Valuation & Stock Status Report',
  low_stock: 'Critical & Low Stock Replenishment Report',
  overall_business: 'Consolidated Executive Business Performance Report',
};

function drawHorizontalBarChart(
  doc: jsPDF,
  title: string,
  items: Array<{ label: string; value: number; valueFormatted: string }>,
  startY: number
): number {
  if (items.length === 0) return startY;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 14, startY);

  const maxVal = Math.max(...items.map((i) => i.value), 1);
  let y = startY + 6;
  const barMaxWidth = 92;
  const labelWidth = 48;

  items.slice(0, 6).forEach((item) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    const clippedLabel = item.label.length > 24 ? item.label.slice(0, 22) + '..' : item.label;
    doc.text(clippedLabel, 14, y + 3.8);

    // Track
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(14 + labelWidth, y, barMaxWidth, 4.8, 1, 1, 'F');

    // Fill
    const w = Math.max(2, (item.value / maxVal) * barMaxWidth);
    doc.setFillColor(37, 99, 235);
    doc.roundedRect(14 + labelWidth, y, w, 4.8, 1, 1, 'F');

    // Value label
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(item.valueFormatted, 14 + labelWidth + barMaxWidth + 4, y + 3.8);

    y += 7.5;
  });

  return y + 4;
}

export function generateAndDownloadPDF(payload: PDFReportPayload) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const title = REPORT_TITLES[payload.reportType];
  const generatedDate = formatDateDDMMYYYY('2026-12-15');

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 30, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text(payload.companyName.toUpperCase(), 14, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(191, 219, 254);
  doc.text(title, 14, 19.5);

  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Period: ${formatDateDDMMYYYY(payload.startDate)} to ${formatDateDDMMYYYY(payload.endDate)} (${payload.periodLabel})`, 14, 25.5);
  doc.text(`Generated: ${generatedDate}`, pageWidth - 14, 25.5, { align: 'right' });

  let cursorY = 38;

  // Compute live summaries
  const salesSummary = computeSalesSummary(payload.sales);
  const hrSummary = computeHRSummary(payload.employees);
  const invSummary = computeInventorySummary(payload.inventory);

  // KPI Strip (4 boxes)
  let kpis: Array<{ label: string; val: string }> = [];
  let observations: string[] = [];

  if (payload.reportType === 'monthly_sales' || payload.reportType === 'revenue_profit') {
    kpis = [
      { label: 'Total Revenue', val: formatINRForPDF(salesSummary.totalRevenue) },
      { label: 'Total Profit', val: formatINRForPDF(salesSummary.totalProfit) },
      { label: 'Profit Margin', val: formatPercent(salesSummary.profitMargin) },
      { label: 'Total Orders', val: String(salesSummary.totalOrders) },
    ];
    const topCat = computeCategoryBreakdown(payload.sales)[0];
    const topReg = computeRegionBreakdown(payload.sales)[0];
    observations = [
      `Total gross revenue reached ${formatINRForPDF(salesSummary.totalRevenue)} across ${salesSummary.totalOrders} orders with an average order value of ${formatINRForPDF(salesSummary.avgOrderValue)}.`,
      topCat
        ? `${topCat.category} was the highest-grossing category at ${formatINRForPDF(topCat.revenue)} (${formatPercent(topCat.margin)} margin).`
        : 'No category breakdown available for selected filters.',
      topReg
        ? `${topReg.region} region led geographic performance contributing ${formatPercent(topReg.share)} of total revenue.`
        : 'No regional activity recorded in this period.',
    ];
  } else if (payload.reportType === 'employee_attendance' || payload.reportType === 'payroll_summary') {
    kpis = [
      { label: 'Total Employees', val: String(hrSummary.totalEmployees) },
      { label: 'Active Staff', val: String(hrSummary.activeEmployees) },
      { label: 'Avg Attendance', val: formatPercent(hrSummary.avgAttendance) },
      { label: 'Monthly Payroll', val: formatINRForPDF(hrSummary.totalMonthlyPayroll) },
    ];
    const depts = computeDepartmentBreakdown(payload.employees);
    const highestPay = [...depts].sort((a, b) => b.totalSalary - a.totalSalary)[0];
    const highestAtt = [...depts].sort((a, b) => b.avgAttendance - a.avgAttendance)[0];
    observations = [
      `Active workforce stands at ${hrSummary.activeEmployees} out of ${hrSummary.totalEmployees} total employees (${hrSummary.onLeaveEmployees} currently on leave).`,
      highestPay
        ? `${highestPay.department} accounts for the largest monthly payroll allocation at ${formatINRForPDF(highestPay.totalSalary)}.`
        : 'No departmental payroll data available.',
      highestAtt
        ? `${highestAtt.department} achieved the highest departmental attendance rate at ${formatPercent(highestAtt.avgAttendance)}.`
        : 'No attendance data available.',
    ];
  } else if (payload.reportType === 'inventory_status' || payload.reportType === 'low_stock') {
    kpis = [
      { label: 'Total SKUs', val: String(invSummary.totalProducts) },
      { label: 'Total Stock Units', val: invSummary.totalUnits.toLocaleString('en-IN') },
      { label: 'Inventory Value', val: formatINRForPDF(invSummary.totalValue) },
      { label: 'Restock Alerts', val: `${invSummary.outOfStockCount} Out / ${invSummary.lowStockCount} Low` },
    ];
    const topInvCat = computeInventoryCategoryBreakdown(payload.inventory)[0];
    observations = [
      `Total catalog valuation stands at ${formatINRForPDF(invSummary.totalValue)} across ${invSummary.totalUnits.toLocaleString('en-IN')} units from ${invSummary.totalSuppliers} suppliers.`,
      `${invSummary.outOfStockCount} products are Out of Stock and ${invSummary.lowStockCount} products are at or below minimum stock thresholds.`,
      topInvCat
        ? `${topInvCat.category} represents the highest capital concentration at ${formatINRForPDF(topInvCat.value)}.`
        : 'No inventory category data available.',
    ];
  } else {
    kpis = [
      { label: 'Total Revenue', val: formatINRForPDF(salesSummary.totalRevenue) },
      { label: 'Net Profit (Margin)', val: `${formatINRForPDF(salesSummary.totalProfit)} (${formatPercent(salesSummary.profitMargin)})` },
      { label: 'Workforce / Att.', val: `${hrSummary.totalEmployees} (${formatPercent(hrSummary.avgAttendance)})` },
      { label: 'Inventory Value', val: formatINRForPDF(invSummary.totalValue) },
    ];
    observations = [
      `Sales generated ${formatINRForPDF(salesSummary.totalRevenue)} across ${salesSummary.totalOrders} orders with ${formatPercent(salesSummary.profitMargin)} gross margin.`,
      `HR manages ${hrSummary.totalEmployees} employees across ${hrSummary.departmentCount} departments with a monthly payroll of ${formatINRForPDF(hrSummary.totalMonthlyPayroll)}.`,
      `Inventory holds ${invSummary.totalUnits.toLocaleString('en-IN')} units valued at ${formatINRForPDF(invSummary.totalValue)}; ${invSummary.attentionCount} SKUs require restocking.`,
    ];
  }

  // Render 4 KPI Cards
  const cardWidth = (pageWidth - 28 - 9) / 4;
  kpis.forEach((k, i) => {
    const x = 14 + i * (cardWidth + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, cursorY, cardWidth, 18, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(k.label, x + 3, cursorY + 6);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(k.val, x + 3, cursorY + 13.5, { maxWidth: cardWidth - 6 });
  });

  cursorY += 25;

  // Analytical Observations Box
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Analytical Observations', 14, cursorY);
  cursorY += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  observations.forEach((obs) => {
    const lines = doc.splitTextToSize(`• ${obs}`, pageWidth - 28);
    doc.text(lines, 14, cursorY);
    cursorY += lines.length * 4.2 + 1.5;
  });
  cursorY += 4;

  // Visual Chart inside PDF
  if (payload.reportType === 'monthly_sales' || payload.reportType === 'revenue_profit' || payload.reportType === 'overall_business') {
    const cats = computeCategoryBreakdown(payload.sales).map((c) => ({
      label: c.category,
      value: c.revenue,
      valueFormatted: formatINRForPDF(c.revenue),
    }));
    cursorY = drawHorizontalBarChart(doc, 'Top Revenue Categories', cats, cursorY);
  } else if (payload.reportType === 'employee_attendance' || payload.reportType === 'payroll_summary') {
    const depts = computeDepartmentBreakdown(payload.employees).map((d) => ({
      label: d.department,
      value: payload.reportType === 'payroll_summary' ? d.totalSalary : d.avgAttendance,
      valueFormatted: payload.reportType === 'payroll_summary' ? formatINRForPDF(d.totalSalary) : formatPercent(d.avgAttendance),
    }));
    cursorY = drawHorizontalBarChart(
      doc,
      payload.reportType === 'payroll_summary' ? 'Departmental Payroll Allocation' : 'Departmental Attendance Rate',
      depts,
      cursorY
    );
  } else {
    const invCats = computeInventoryCategoryBreakdown(payload.inventory).map((c) => ({
      label: c.category,
      value: c.value,
      valueFormatted: formatINRForPDF(c.value),
    }));
    cursorY = drawHorizontalBarChart(doc, 'Inventory Capital by Category', invCats, cursorY);
  }

  // Detailed Table
  if (payload.reportType === 'monthly_sales') {
    const monthly = computeMonthlyTrend(payload.sales, payload.sales, payload.employees);
    autoTable(doc, {
      startY: cursorY,
      head: [['Month', 'Orders', 'Units Sold', 'Revenue', 'Cost', 'Gross Profit', 'Margin']],
      body: monthly.map((m) => [
        m.month,
        String(m.orders),
        String(m.units),
        formatINRForPDF(m.revenue),
        formatINRForPDF(m.cost),
        formatINRForPDF(m.profit),
        formatPercent(m.revenue > 0 ? (m.profit / m.revenue) * 100 : 0),
      ]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [15, 23, 42], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  } else if (payload.reportType === 'revenue_profit') {
    const cats = computeCategoryBreakdown(payload.sales);
    autoTable(doc, {
      startY: cursorY,
      head: [['Category', 'Orders', 'Units', 'Revenue', 'Cost', 'Profit', 'Margin %']],
      body: cats.map((c) => [
        c.category,
        String(c.orders),
        String(c.units),
        formatINRForPDF(c.revenue),
        formatINRForPDF(c.cost),
        formatINRForPDF(c.profit),
        formatPercent(c.margin),
      ]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [15, 23, 42], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  } else if (payload.reportType === 'employee_attendance') {
    autoTable(doc, {
      startY: cursorY,
      head: [['ID', 'Employee Name', 'Department', 'Status', 'Working', 'Present', 'Leave', 'Attendance']],
      body: payload.employees.map((e) => [
        e.employeeId,
        e.employeeName,
        e.department,
        e.employmentStatus,
        String(e.workingDays),
        String(e.presentDays),
        String(e.leaveDays),
        formatPercent(e.attendancePercentage),
      ]),
      styles: { fontSize: 7.5, cellPadding: 2.2 },
      headStyles: { fillColor: [15, 23, 42], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  } else if (payload.reportType === 'payroll_summary') {
    const depts = computeDepartmentBreakdown(payload.employees);
    autoTable(doc, {
      startY: cursorY,
      head: [['Department', 'Headcount', 'Avg Attendance', 'Avg Salary', 'Total Monthly Payroll']],
      body: depts.map((d) => [
        d.department,
        String(d.count),
        formatPercent(d.avgAttendance),
        formatINRForPDF(d.avgSalary),
        formatINRForPDF(d.totalSalary),
      ]),
      styles: { fontSize: 8.5, cellPadding: 2.8 },
      headStyles: { fillColor: [15, 23, 42], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  } else if (payload.reportType === 'inventory_status') {
    autoTable(doc, {
      startY: cursorY,
      head: [['SKU', 'Product Name', 'Category', 'Qty', 'Min', 'Unit Cost', 'Value', 'Status']],
      body: payload.inventory.map((i) => [
        i.productId,
        i.productName,
        i.category,
        String(i.availableQuantity),
        String(i.minimumStockLevel),
        formatINRForPDF(i.unitCost),
        formatINRForPDF(i.inventoryValue),
        i.stockStatus,
      ]),
      styles: { fontSize: 7.2, cellPadding: 2 },
      headStyles: { fillColor: [15, 23, 42], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  } else if (payload.reportType === 'low_stock') {
    const lowItems = payload.inventory
      .filter((i) => i.stockStatus !== 'In Stock')
      .sort((a, b) => a.availableQuantity - b.availableQuantity);
    autoTable(doc, {
      startY: cursorY,
      head: [['SKU', 'Product Name', 'Category', 'Supplier', 'Available', 'Min Level', 'Deficit', 'Status']],
      body:
        lowItems.length > 0
          ? lowItems.map((i) => [
              i.productId,
              i.productName,
              i.category,
              i.supplier,
              String(i.availableQuantity),
              String(i.minimumStockLevel),
              String(Math.max(0, i.minimumStockLevel - i.availableQuantity + 5)),
              i.stockStatus,
            ])
          : [['—', 'All inventory items are adequately stocked', '—', '—', '—', '—', '—', 'Healthy']],
      styles: { fontSize: 7.5, cellPadding: 2.2 },
      headStyles: { fillColor: [15, 23, 42], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  } else {
    // Overall business consolidated table: Top 15 recent transactions + dept summary
    autoTable(doc, {
      startY: cursorY,
      head: [['Department', 'Staff', 'Avg Attendance', 'Monthly Payroll', 'Total Leave Days']],
      body: computeDepartmentBreakdown(payload.employees).map((d) => [
        d.department,
        String(d.count),
        formatPercent(d.avgAttendance),
        formatINRForPDF(d.totalSalary),
        String(d.totalLeaveDays),
      ]),
      styles: { fontSize: 8, cellPadding: 2.4 },
      headStyles: { fillColor: [15, 23, 42], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  }

  // Page Footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `${payload.companyName} — Confidential MIS Report`,
      14,
      doc.internal.pageSize.getHeight() - 8
    );
    doc.text(
      `Page ${p} of ${totalPages}`,
      pageWidth - 14,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'right' }
    );
  }

  const fileSlug = `${payload.reportType}_${payload.startDate}_to_${payload.endDate}.pdf`;
  doc.save(fileSlug);
}
