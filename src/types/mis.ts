export type Region = 'North' | 'South' | 'East' | 'West' | 'Central';

export type Department = 'Sales' | 'HR' | 'Finance' | 'IT' | 'Marketing' | 'Operations';

export type ProductCategory =
  | 'Electronics'
  | 'Office Supplies'
  | 'Industrial Equipment'
  | 'Furniture'
  | 'IT Hardware'
  | 'Packaging'
  | 'Networking'
  | 'Safety Gear'
  | 'Electricals'
  | 'Software Licenses';

export type OrderStatus = 'Delivered' | 'Processing' | 'Shipped' | 'Cancelled' | 'Returned';

export interface SalesRecord {
  orderId: string;
  orderDate: string; // ISO YYYY-MM-DD
  customerName: string;
  product: string;
  category: ProductCategory;
  region: Region;
  quantity: number;
  unitPrice: number;
  totalRevenue: number;
  cost: number;
  profit: number;
  orderStatus: OrderStatus;
}

export type EmploymentStatus = 'Active' | 'On Leave' | 'Probation' | 'Inactive';

export interface EmployeeRecord {
  employeeId: string;
  employeeName: string;
  department: Department;
  designation: string;
  joiningDate: string; // ISO YYYY-MM-DD
  employmentStatus: EmploymentStatus;
  monthlySalary: number;
  workingDays: number;
  presentDays: number;
  attendancePercentage: number;
  leaveDays: number;
}

export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';

export interface InventoryRecord {
  productId: string;
  productName: string;
  category: ProductCategory;
  supplier: string;
  availableQuantity: number;
  minimumStockLevel: number;
  unitCost: number;
  inventoryValue: number;
  stockStatus: StockStatus;
  lastUpdated: string; // ISO YYYY-MM-DD
}

export type DateRangePreset = 'all' | '30d' | '90d' | '6m' | 'ytd' | 'custom';

export interface DateRangeFilter {
  preset: DateRangePreset;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

export type NavSection =
  | 'overview'
  | 'sales'
  | 'hr'
  | 'inventory'
  | 'reports'
  | 'data'
  | 'settings';

export interface AppSettings {
  companyName: string;
  fiscalYearStart: string;
  defaultRowsPerPage: number;
  adminName: string;
  adminRole: string;
  adminEmail: string;
  lowStockWarningBuffer: number;
}

export interface KpiMetric {
  id: string;
  label: string;
  value: string;
  rawValue: number;
  previousValueLabel: string;
  changePercent: number | null;
  trend: 'up' | 'down' | 'neutral';
  positiveIsGood: boolean;
  subtitle?: string;
}

export interface ManagementInsight {
  id: string;
  title: string;
  description: string;
  metricValue: string;
  metricLabel: string;
  status: 'positive' | 'neutral' | 'warning';
  module: 'sales' | 'hr' | 'inventory' | 'operations';
}

export type DatasetType = 'sales' | 'employees' | 'inventory';

export type ReportType =
  | 'monthly_sales'
  | 'revenue_profit'
  | 'employee_attendance'
  | 'payroll_summary'
  | 'inventory_status'
  | 'low_stock'
  | 'overall_business';
