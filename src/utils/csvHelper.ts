import Papa from 'papaparse';
import {
  CATEGORIES,
  computeStockStatus,
  DEPARTMENTS,
  EMPLOYMENT_STATUSES,
  ORDER_STATUSES,
  REGIONS,
} from '../data/seedData';
import {
  DatasetType,
  Department,
  EmployeeRecord,
  EmploymentStatus,
  InventoryRecord,
  OrderStatus,
  ProductCategory,
  Region,
  SalesRecord,
} from '../types/mis';
import { formatDateDDMMYYYY, parseFlexibleDate } from './formatters';

export function downloadCSV(filename: string, rows: Record<string, string | number>[]) {
  const csv = Papa.unparse(rows);
  // Prepend UTF-8 BOM so Excel opens INR & UTF-8 characters properly
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportSalesToCSV(records: SalesRecord[], filename = 'nexa_sales_report.csv') {
  const rows = records.map((r) => ({
    'Order ID': r.orderId,
    'Order Date': formatDateDDMMYYYY(r.orderDate),
    'Customer Name': r.customerName,
    Product: r.product,
    Category: r.category,
    Region: r.region,
    Quantity: r.quantity,
    'Unit Price (INR)': r.unitPrice,
    'Total Revenue (INR)': r.totalRevenue,
    'Cost (INR)': r.cost,
    'Profit (INR)': r.profit,
    'Order Status': r.orderStatus,
  }));
  downloadCSV(filename, rows);
}

export function exportEmployeesToCSV(records: EmployeeRecord[], filename = 'nexa_employees_mis.csv') {
  const rows = records.map((e) => ({
    'Employee ID': e.employeeId,
    'Employee Name': e.employeeName,
    Department: e.department,
    Designation: e.designation,
    'Joining Date': formatDateDDMMYYYY(e.joiningDate),
    'Employment Status': e.employmentStatus,
    'Monthly Salary (INR)': e.monthlySalary,
    'Working Days': e.workingDays,
    'Present Days': e.presentDays,
    'Attendance (%)': e.attendancePercentage,
    'Leave Days': e.leaveDays,
  }));
  downloadCSV(filename, rows);
}

export function exportInventoryToCSV(records: InventoryRecord[], filename = 'nexa_inventory_mis.csv') {
  const rows = records.map((i) => ({
    'Product ID': i.productId,
    'Product Name': i.productName,
    Category: i.category,
    Supplier: i.supplier,
    'Available Quantity': i.availableQuantity,
    'Minimum Stock Level': i.minimumStockLevel,
    'Unit Cost (INR)': i.unitCost,
    'Inventory Value (INR)': i.inventoryValue,
    'Stock Status': i.stockStatus,
    'Last Updated': formatDateDDMMYYYY(i.lastUpdated),
  }));
  downloadCSV(filename, rows);
}

export function downloadSampleTemplate(type: DatasetType) {
  if (type === 'sales') {
    downloadCSV('template_sales_import.csv', [
      {
        orderId: 'ORD-2026-9001',
        orderDate: '12-12-2026',
        customerName: 'Tata Precision Works',
        product: 'Enterprise Rack Server 2U',
        category: 'IT Hardware',
        region: 'West',
        quantity: 2,
        unitPrice: 145000,
        cost: 212000,
        orderStatus: 'Delivered',
      },
      {
        orderId: 'ORD-2026-9002',
        orderDate: '14-12-2026',
        customerName: 'BlueStar HVAC Solutions',
        product: 'Rotary Air Compressor 5HP',
        category: 'Industrial Equipment',
        region: 'South',
        quantity: 1,
        unitPrice: 64000,
        cost: 45500,
        orderStatus: 'Processing',
      },
    ]);
  } else if (type === 'employees') {
    downloadCSV('template_employees_import.csv', [
      {
        employeeId: 'EMP-2001',
        employeeName: 'Raghavendra Kulkarni',
        department: 'IT',
        designation: 'Senior Data Engineer',
        joiningDate: '15-03-2024',
        employmentStatus: 'Active',
        monthlySalary: 95000,
        workingDays: 22,
        presentDays: 21,
      },
      {
        employeeId: 'EMP-2002',
        employeeName: 'Meenakshi Iyer',
        department: 'Sales',
        designation: 'Enterprise Account Lead',
        joiningDate: '01-07-2023',
        employmentStatus: 'Active',
        monthlySalary: 82000,
        workingDays: 22,
        presentDays: 20,
      },
    ]);
  } else {
    downloadCSV('template_inventory_import.csv', [
      {
        productId: 'PRD-9001',
        productName: 'Industrial Laser Barcode Reader',
        category: 'Electronics',
        supplier: 'Bharat Opto Systems',
        availableQuantity: 42,
        minimumStockLevel: 15,
        unitCost: 4200,
        lastUpdated: '14-12-2026',
      },
      {
        productId: 'PRD-9002',
        productName: 'Steel-Toe Safety Boots Pack',
        category: 'Safety Gear',
        supplier: 'Kavach Safety Corp',
        availableQuantity: 8,
        minimumStockLevel: 12,
        unitCost: 9800,
        lastUpdated: '15-12-2026',
      },
    ]);
  }
}

export interface ValidationRowIssue {
  rowIndex: number; // 1-based data row
  identifier: string;
  reasons: string[];
  isDuplicate: boolean;
  raw: Record<string, string>;
}

export interface CSVValidationResult<T> {
  datasetType: DatasetType;
  totalRows: number;
  missingColumns: string[];
  validRecords: T[];
  invalidRows: ValidationRowIssue[];
  duplicateCount: number;
  headersFound: string[];
}

const REQUIRED_COLUMNS: Record<DatasetType, string[]> = {
  sales: ['orderId', 'orderDate', 'customerName', 'product', 'category', 'region', 'quantity', 'unitPrice', 'cost', 'orderStatus'],
  employees: ['employeeId', 'employeeName', 'department', 'designation', 'joiningDate', 'employmentStatus', 'monthlySalary', 'workingDays', 'presentDays'],
  inventory: ['productId', 'productName', 'category', 'supplier', 'availableQuantity', 'minimumStockLevel', 'unitCost'],
};

function normalizeHeaderMap(headers: string[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const h of headers) {
    const cleaned = h.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    map[cleaned] = h;
  }
  return map;
}

const HEADER_ALIASES: Record<string, string[]> = {
  orderId: ['orderid', 'id'],
  orderDate: ['orderdate', 'date'],
  customerName: ['customername', 'customer'],
  product: ['product', 'productname', 'item'],
  category: ['category'],
  region: ['region'],
  quantity: ['quantity', 'qty'],
  unitPrice: ['unitprice', 'unitpriceinr', 'price'],
  cost: ['cost', 'costinr'],
  orderStatus: ['orderstatus', 'status'],

  employeeId: ['employeeid', 'empid', 'id'],
  employeeName: ['employeename', 'name'],
  department: ['department', 'dept'],
  designation: ['designation', 'role', 'title'],
  joiningDate: ['joiningdate', 'joindate'],
  employmentStatus: ['employmentstatus', 'status'],
  monthlySalary: ['monthlysalary', 'monthlysalaryinr', 'salary'],
  workingDays: ['workingdays'],
  presentDays: ['presentdays'],

  productId: ['productid', 'id', 'sku'],
  productName: ['productname', 'product', 'name'],
  supplier: ['supplier', 'vendor'],
  availableQuantity: ['availablequantity', 'quantity', 'stock', 'qty'],
  minimumStockLevel: ['minimumstocklevel', 'minstock', 'minimumstock'],
  unitCost: ['unitcost', 'unitcostinr', 'cost'],
  lastUpdated: ['lastupdated', 'updated'],
};

function getField(row: Record<string, string>, headerMap: Record<string, string>, canonicalKey: string): string {
  const aliases = HEADER_ALIASES[canonicalKey] || [canonicalKey.toLowerCase()];
  for (const alias of aliases) {
    const actualHeader = headerMap[alias];
    if (actualHeader && row[actualHeader] !== undefined) {
      return String(row[actualHeader]).trim();
    }
  }
  return '';
}

function hasColumn(headerMap: Record<string, string>, canonicalKey: string): boolean {
  const aliases = HEADER_ALIASES[canonicalKey] || [canonicalKey.toLowerCase()];
  return aliases.some((a) => Boolean(headerMap[a]));
}

export function validateCSVContent(
  csvText: string,
  datasetType: DatasetType,
  existingIds: Set<string>
): CSVValidationResult<SalesRecord | EmployeeRecord | InventoryRecord> {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const headersFound = parsed.meta.fields || [];
  const headerMap = normalizeHeaderMap(headersFound);
  const required = REQUIRED_COLUMNS[datasetType];
  const missingColumns = required.filter((col) => !hasColumn(headerMap, col));

  if (missingColumns.length > 0) {
    return {
      datasetType,
      totalRows: parsed.data.length,
      missingColumns,
      validRecords: [],
      invalidRows: [],
      duplicateCount: 0,
      headersFound,
    };
  }

  const validRecords: Array<SalesRecord | EmployeeRecord | InventoryRecord> = [];
  const invalidRows: ValidationRowIssue[] = [];
  const seenInFile = new Set<string>();
  let duplicateCount = 0;

  parsed.data.forEach((rawRow, idx) => {
    const rowNumber = idx + 1;
    const reasons: string[] = [];
    let isDuplicate = false;

    if (datasetType === 'sales') {
      const orderId = getField(rawRow, headerMap, 'orderId');
      const orderDateRaw = getField(rawRow, headerMap, 'orderDate');
      const customerName = getField(rawRow, headerMap, 'customerName');
      const product = getField(rawRow, headerMap, 'product');
      const category = getField(rawRow, headerMap, 'category') as ProductCategory;
      const region = getField(rawRow, headerMap, 'region') as Region;
      const qtyNum = Number(getField(rawRow, headerMap, 'quantity'));
      const priceNum = Number(getField(rawRow, headerMap, 'unitPrice'));
      const costNum = Number(getField(rawRow, headerMap, 'cost'));
      const orderStatus = getField(rawRow, headerMap, 'orderStatus') as OrderStatus;

      if (!orderId) reasons.push('Missing Order ID');
      if (!customerName) reasons.push('Missing Customer Name');
      if (!product) reasons.push('Missing Product');

      const parsedDate = parseFlexibleDate(orderDateRaw);
      if (!parsedDate) reasons.push(`Invalid date "${orderDateRaw}" (use DD-MM-YYYY or YYYY-MM-DD)`);

      if (!CATEGORIES.includes(category)) reasons.push(`Invalid category "${category}"`);
      if (!REGIONS.includes(region)) reasons.push(`Invalid region "${region}"`);
      if (!ORDER_STATUSES.includes(orderStatus)) reasons.push(`Invalid order status "${orderStatus}"`);

      if (!Number.isFinite(qtyNum) || qtyNum <= 0) reasons.push('Quantity must be > 0');
      if (!Number.isFinite(priceNum) || priceNum <= 0) reasons.push('Unit Price must be > 0');
      if (!Number.isFinite(costNum) || costNum < 0) reasons.push('Cost must be >= 0');

      if (orderId) {
        if (seenInFile.has(orderId)) {
          isDuplicate = true;
          duplicateCount++;
          reasons.push(`Duplicate Order ID "${orderId}" within uploaded CSV`);
        } else if (existingIds.has(orderId)) {
          isDuplicate = true;
          duplicateCount++;
          reasons.push(`Order ID "${orderId}" already exists in active dataset`);
        }
        seenInFile.add(orderId);
      }

      if (reasons.length > 0) {
        invalidRows.push({ rowIndex: rowNumber, identifier: orderId || `Row ${rowNumber}`, reasons, isDuplicate, raw: rawRow });
      } else {
        const totalRevenue = Math.round(qtyNum * priceNum);
        const profit = totalRevenue - Math.round(costNum);
        validRecords.push({
          orderId,
          orderDate: parsedDate!,
          customerName,
          product,
          category,
          region,
          quantity: Math.round(qtyNum),
          unitPrice: Math.round(priceNum),
          totalRevenue,
          cost: Math.round(costNum),
          profit,
          orderStatus,
        });
      }
    } else if (datasetType === 'employees') {
      const employeeId = getField(rawRow, headerMap, 'employeeId');
      const employeeName = getField(rawRow, headerMap, 'employeeName');
      const department = getField(rawRow, headerMap, 'department') as Department;
      const designation = getField(rawRow, headerMap, 'designation');
      const joiningRaw = getField(rawRow, headerMap, 'joiningDate');
      const employmentStatus = getField(rawRow, headerMap, 'employmentStatus') as EmploymentStatus;
      const salaryNum = Number(getField(rawRow, headerMap, 'monthlySalary'));
      const workingDaysNum = Number(getField(rawRow, headerMap, 'workingDays'));
      const presentDaysNum = Number(getField(rawRow, headerMap, 'presentDays'));

      if (!employeeId) reasons.push('Missing Employee ID');
      if (!employeeName) reasons.push('Missing Employee Name');
      if (!designation) reasons.push('Missing Designation');

      const parsedDate = parseFlexibleDate(joiningRaw);
      if (!parsedDate) reasons.push(`Invalid joining date "${joiningRaw}"`);

      if (!DEPARTMENTS.includes(department)) reasons.push(`Invalid department "${department}"`);
      if (!EMPLOYMENT_STATUSES.includes(employmentStatus)) reasons.push(`Invalid status "${employmentStatus}"`);

      if (!Number.isFinite(salaryNum) || salaryNum <= 0) reasons.push('Monthly Salary must be > 0');
      if (!Number.isFinite(workingDaysNum) || workingDaysNum <= 0 || workingDaysNum > 31)
        reasons.push('Working Days must be between 1 and 31');
      if (!Number.isFinite(presentDaysNum) || presentDaysNum < 0 || presentDaysNum > workingDaysNum)
        reasons.push('Present Days must be between 0 and Working Days');

      if (employeeId) {
        if (seenInFile.has(employeeId)) {
          isDuplicate = true;
          duplicateCount++;
          reasons.push(`Duplicate Employee ID "${employeeId}" in CSV`);
        } else if (existingIds.has(employeeId)) {
          isDuplicate = true;
          duplicateCount++;
          reasons.push(`Employee ID "${employeeId}" already exists`);
        }
        seenInFile.add(employeeId);
      }

      if (reasons.length > 0) {
        invalidRows.push({ rowIndex: rowNumber, identifier: employeeId || `Row ${rowNumber}`, reasons, isDuplicate, raw: rawRow });
      } else {
        const wd = Math.round(workingDaysNum);
        const pd = Math.round(presentDaysNum);
        validRecords.push({
          employeeId,
          employeeName,
          department,
          designation,
          joiningDate: parsedDate!,
          employmentStatus,
          monthlySalary: Math.round(salaryNum),
          workingDays: wd,
          presentDays: pd,
          attendancePercentage: Number(((pd / wd) * 100).toFixed(1)),
          leaveDays: wd - pd,
        });
      }
    } else {
      const productId = getField(rawRow, headerMap, 'productId');
      const productName = getField(rawRow, headerMap, 'productName');
      const category = getField(rawRow, headerMap, 'category') as ProductCategory;
      const supplier = getField(rawRow, headerMap, 'supplier');
      const qtyNum = Number(getField(rawRow, headerMap, 'availableQuantity'));
      const minNum = Number(getField(rawRow, headerMap, 'minimumStockLevel'));
      const costNum = Number(getField(rawRow, headerMap, 'unitCost'));
      const lastUpdatedRaw = getField(rawRow, headerMap, 'lastUpdated');

      if (!productId) reasons.push('Missing Product ID');
      if (!productName) reasons.push('Missing Product Name');
      if (!supplier) reasons.push('Missing Supplier');
      if (!CATEGORIES.includes(category)) reasons.push(`Invalid category "${category}"`);

      if (!Number.isFinite(qtyNum) || qtyNum < 0) reasons.push('Available Quantity must be >= 0');
      if (!Number.isFinite(minNum) || minNum < 0) reasons.push('Minimum Stock Level must be >= 0');
      if (!Number.isFinite(costNum) || costNum <= 0) reasons.push('Unit Cost must be > 0');

      const parsedDate = lastUpdatedRaw ? parseFlexibleDate(lastUpdatedRaw) : '2026-12-15';
      if (lastUpdatedRaw && !parsedDate) reasons.push(`Invalid Last Updated date "${lastUpdatedRaw}"`);

      if (productId) {
        if (seenInFile.has(productId)) {
          isDuplicate = true;
          duplicateCount++;
          reasons.push(`Duplicate Product ID "${productId}" in CSV`);
        } else if (existingIds.has(productId)) {
          isDuplicate = true;
          duplicateCount++;
          reasons.push(`Product ID "${productId}" already exists`);
        }
        seenInFile.add(productId);
      }

      if (reasons.length > 0) {
        invalidRows.push({ rowIndex: rowNumber, identifier: productId || `Row ${rowNumber}`, reasons, isDuplicate, raw: rawRow });
      } else {
        const qty = Math.round(qtyNum);
        const min = Math.round(minNum);
        const cost = Math.round(costNum);
        validRecords.push({
          productId,
          productName,
          category,
          supplier,
          availableQuantity: qty,
          minimumStockLevel: min,
          unitCost: cost,
          inventoryValue: qty * cost,
          stockStatus: computeStockStatus(qty, min),
          lastUpdated: parsedDate || '2026-12-15',
        });
      }
    }
  });

  return {
    datasetType,
    totalRows: parsed.data.length,
    missingColumns: [],
    validRecords,
    invalidRows,
    duplicateCount,
    headersFound,
  };
}
