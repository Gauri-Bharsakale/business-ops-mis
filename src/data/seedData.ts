import {
  Department,
  EmployeeRecord,
  EmploymentStatus,
  InventoryRecord,
  OrderStatus,
  ProductCategory,
  Region,
  SalesRecord,
  StockStatus,
} from '../types/mis';

export const REGIONS: Region[] = ['North', 'South', 'East', 'West', 'Central'];
export const DEPARTMENTS: Department[] = ['Sales', 'HR', 'Finance', 'IT', 'Marketing', 'Operations'];
export const CATEGORIES: ProductCategory[] = [
  'Electronics',
  'Office Supplies',
  'Industrial Equipment',
  'Furniture',
  'IT Hardware',
  'Packaging',
  'Networking',
  'Safety Gear',
  'Electricals',
  'Software Licenses',
];
export const ORDER_STATUSES: OrderStatus[] = ['Delivered', 'Processing', 'Shipped', 'Cancelled', 'Returned'];
export const EMPLOYMENT_STATUSES: EmploymentStatus[] = ['Active', 'On Leave', 'Probation', 'Inactive'];

// Deterministic Mulberry32 PRNG so demo data is rich, repeatable, and resets cleanly
function createRng(seed: number) {
  let a = seed;
  return function next(): number {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function computeStockStatus(availableQuantity: number, minimumStockLevel: number): StockStatus {
  if (availableQuantity <= 0) return 'Out of Stock';
  if (availableQuantity <= minimumStockLevel) return 'Low Stock';
  return 'In Stock';
}

const PRODUCT_CATALOG: Array<{
  name: string;
  category: ProductCategory;
  unitPrice: number;
  unitCost: number;
  supplier: string;
}> = [
  // Electronics (7)
  { name: 'Smart Digital Barcode Scanner', category: 'Electronics', unitPrice: 6400, unitCost: 4100, supplier: 'Bharat Opto Systems' },
  { name: 'Thermal Receipt Printer Pro', category: 'Electronics', unitPrice: 9200, unitCost: 6150, supplier: 'Kaveri Peripherals' },
  { name: '4K Interactive Display 55"', category: 'Electronics', unitPrice: 54000, unitCost: 38500, supplier: 'Vindhya Display Tech' },
  { name: 'Biometric Attendance Terminal', category: 'Electronics', unitPrice: 11800, unitCost: 7900, supplier: 'Indus Secure Tech' },
  { name: 'Industrial Tablet Rugged 10"', category: 'Electronics', unitPrice: 28500, unitCost: 19800, supplier: 'Deccan Mobility Pvt Ltd' },
  { name: 'POS Touch Terminal Dual-Screen', category: 'Electronics', unitPrice: 32000, unitCost: 22400, supplier: 'Kaveri Peripherals' },
  { name: 'Smart Energy Meter 3-Phase', category: 'Electronics', unitPrice: 7800, unitCost: 5100, supplier: 'Surya Grid Instruments' },

  // IT Hardware (7)
  { name: 'Enterprise Rack Server 2U', category: 'IT Hardware', unitPrice: 145000, unitCost: 106000, supplier: 'TechnoCore India' },
  { name: 'Business Laptop Core i7 16GB', category: 'IT Hardware', unitPrice: 68500, unitCost: 51200, supplier: 'TechnoCore India' },
  { name: 'NAS Storage Appliance 24TB', category: 'IT Hardware', unitPrice: 82000, unitCost: 59000, supplier: 'Mahavir Data Systems' },
  { name: '27-inch QHD IPS Monitor', category: 'IT Hardware', unitPrice: 24500, unitCost: 17200, supplier: 'Vindhya Display Tech' },
  { name: 'Online UPS 3kVA Sinewave', category: 'IT Hardware', unitPrice: 34000, unitCost: 24500, supplier: 'VoltEdge Power Ltd' },
  { name: 'NVMe Enterprise SSD 2TB', category: 'IT Hardware', unitPrice: 18500, unitCost: 13200, supplier: 'Mahavir Data Systems' },
  { name: 'Workstation Tower Xeon 32GB', category: 'IT Hardware', unitPrice: 118000, unitCost: 87000, supplier: 'TechnoCore India' },

  // Industrial Equipment (7)
  { name: 'Hydraulic Pallet Jack 2.5T', category: 'Industrial Equipment', unitPrice: 26500, unitCost: 18400, supplier: 'Pune Heavy Fab' },
  { name: 'Rotary Air Compressor 5HP', category: 'Industrial Equipment', unitPrice: 64000, unitCost: 45500, supplier: 'Gujarat Machineries' },
  { name: 'Digital Weighing Scale 500kg', category: 'Industrial Equipment', unitPrice: 14200, unitCost: 9400, supplier: 'Precision Metrology Co' },
  { name: 'Electric Forklift Battery Pack', category: 'Industrial Equipment', unitPrice: 89000, unitCost: 65000, supplier: 'VoltEdge Power Ltd' },
  { name: 'Industrial Vacuum Dust Collector', category: 'Industrial Equipment', unitPrice: 39500, unitCost: 27800, supplier: 'Gujarat Machineries' },
  { name: 'Heavy Duty Conveyor Roller Set', category: 'Industrial Equipment', unitPrice: 21000, unitCost: 14600, supplier: 'Pune Heavy Fab' },
  { name: 'Laser Distance Alignment Kit', category: 'Industrial Equipment', unitPrice: 17800, unitCost: 12100, supplier: 'Precision Metrology Co' },

  // Furniture (6)
  { name: 'Ergonomic Mesh Executive Chair', category: 'Furniture', unitPrice: 12800, unitCost: 8200, supplier: 'Godrej Craft Workspace' },
  { name: 'Modular Workstation 4-Seater', category: 'Furniture', unitPrice: 44000, unitCost: 29500, supplier: 'Godrej Craft Workspace' },
  { name: 'Heavy Duty Steel Storage Rack', category: 'Furniture', unitPrice: 15500, unitCost: 10300, supplier: 'Apex Steel Interiors' },
  { name: 'Conference Table 10-Seater', category: 'Furniture', unitPrice: 52000, unitCost: 35800, supplier: 'Apex Steel Interiors' },
  { name: 'Height Adjustable Standing Desk', category: 'Furniture', unitPrice: 24500, unitCost: 16800, supplier: 'Godrej Craft Workspace' },
  { name: 'Fireproof Filing Cabinet 4-Drawer', category: 'Furniture', unitPrice: 19200, unitCost: 13400, supplier: 'Apex Steel Interiors' },

  // Networking (6)
  { name: 'Managed L3 Switch 24-Port PoE', category: 'Networking', unitPrice: 36500, unitCost: 25800, supplier: 'NetLink Telecom India' },
  { name: 'Enterprise Wi-Fi 6E Access Point', category: 'Networking', unitPrice: 16400, unitCost: 11200, supplier: 'NetLink Telecom India' },
  { name: 'Next-Gen Firewall Appliance', category: 'Networking', unitPrice: 74000, unitCost: 52000, supplier: 'Indus Secure Tech' },
  { name: 'Cat6A Shielded Cable Roll 305m', category: 'Networking', unitPrice: 11500, unitCost: 7600, supplier: 'Kalyan Cable Works' },
  { name: 'Fiber Optic Patch Panel 24-Core', category: 'Networking', unitPrice: 8900, unitCost: 5900, supplier: 'NetLink Telecom India' },
  { name: '42U Server Network Rack Enclosure', category: 'Networking', unitPrice: 42000, unitCost: 29500, supplier: 'Apex Steel Interiors' },

  // Office Supplies (6)
  { name: 'A4 Copier Paper 80GSM (50 Reams)', category: 'Office Supplies', unitPrice: 14500, unitCost: 10800, supplier: 'Shree Paper Mills' },
  { name: 'Laser Toner Cartridge Multipack', category: 'Office Supplies', unitPrice: 9800, unitCost: 6700, supplier: 'Kaveri Peripherals' },
  { name: 'Magnetic Whiteboard 6x4 ft', category: 'Office Supplies', unitPrice: 6400, unitCost: 4200, supplier: 'Navneet Office Mart' },
  { name: 'Heavy Duty Paper Shredder', category: 'Office Supplies', unitPrice: 13500, unitCost: 9100, supplier: 'Navneet Office Mart' },
  { name: 'Archival Lever File Box (40 Pack)', category: 'Office Supplies', unitPrice: 4800, unitCost: 3100, supplier: 'Shree Paper Mills' },
  { name: 'Lamination Roll & Binding Kit', category: 'Office Supplies', unitPrice: 5600, unitCost: 3750, supplier: 'Navneet Office Mart' },

  // Packaging (6)
  { name: 'Corrugated Shipping Cartons (200x)', category: 'Packaging', unitPrice: 11200, unitCost: 7600, supplier: 'Narmada PackTech' },
  { name: 'Stretch Wrap Film 23-Micron (12x)', category: 'Packaging', unitPrice: 6800, unitCost: 4500, supplier: 'Narmada PackTech' },
  { name: 'Thermal Shipping Labels (20 Rolls)', category: 'Packaging', unitPrice: 4200, unitCost: 2650, supplier: 'Narmada PackTech' },
  { name: 'Heavy Strapping PET Roll & Clips', category: 'Packaging', unitPrice: 5400, unitCost: 3600, supplier: 'Surat PolyPack' },
  { name: 'Bubble Cushioning Wrap 100m', category: 'Packaging', unitPrice: 3900, unitCost: 2500, supplier: 'Surat PolyPack' },
  { name: 'Tamper-Evident Security Bags (500x)', category: 'Packaging', unitPrice: 7500, unitCost: 4950, supplier: 'Surat PolyPack' },

  // Safety Gear (6)
  { name: 'Industrial Safety Helmet Pack (25x)', category: 'Safety Gear', unitPrice: 8750, unitCost: 5800, supplier: 'Kavach Safety Corp' },
  { name: 'Steel-Toe Safety Shoes (10 Pairs)', category: 'Safety Gear', unitPrice: 14500, unitCost: 9800, supplier: 'Kavach Safety Corp' },
  { name: 'ABC Dry Powder Extinguisher 6kg', category: 'Safety Gear', unitPrice: 3800, unitCost: 2550, supplier: 'Agni Shield Systems' },
  { name: 'High-Visibility Reflective Vests (50x)', category: 'Safety Gear', unitPrice: 7200, unitCost: 4600, supplier: 'Kavach Safety Corp' },
  { name: 'Industrial First Aid Trauma Kit', category: 'Safety Gear', unitPrice: 5400, unitCost: 3500, supplier: 'Agni Shield Systems' },
  { name: 'Cut-Resistant Nitrile Gloves (100x)', category: 'Safety Gear', unitPrice: 9600, unitCost: 6300, supplier: 'Kavach Safety Corp' },

  // Electricals (7)
  { name: '3-Phase Distribution Panel Board', category: 'Electricals', unitPrice: 28000, unitCost: 19600, supplier: 'Surya Grid Instruments' },
  { name: 'Industrial LED High Bay Light 150W', category: 'Electricals', unitPrice: 5200, unitCost: 3450, supplier: 'Surya Grid Instruments' },
  { name: 'Armoured Copper Power Cable 100m', category: 'Electricals', unitPrice: 22400, unitCost: 16200, supplier: 'Kalyan Cable Works' },
  { name: 'Automatic Voltage Stabilizer 10kVA', category: 'Electricals', unitPrice: 29500, unitCost: 21000, supplier: 'VoltEdge Power Ltd' },
  { name: 'MCB & Surge Protection Kit', category: 'Electricals', unitPrice: 8400, unitCost: 5600, supplier: 'Surya Grid Instruments' },
  { name: 'Digital Clamp Multimeter True-RMS', category: 'Electricals', unitPrice: 6900, unitCost: 4500, supplier: 'Precision Metrology Co' },
  { name: 'Industrial Exhaust Blower Fan 18"', category: 'Electricals', unitPrice: 11200, unitCost: 7600, supplier: 'Gujarat Machineries' },

  // Software Licenses (6)
  { name: 'ERP Enterprise User Suite (Annual)', category: 'Software Licenses', unitPrice: 48000, unitCost: 19000, supplier: 'CloudVeda Solutions' },
  { name: 'Endpoint Security 25-Seat License', category: 'Software Licenses', unitPrice: 22500, unitCost: 9800, supplier: 'Indus Secure Tech' },
  { name: 'BI Analytics Pro Seat (Annual)', category: 'Software Licenses', unitPrice: 18000, unitCost: 6400, supplier: 'CloudVeda Solutions' },
  { name: 'Cloud Backup Vault 10TB Annual', category: 'Software Licenses', unitPrice: 32000, unitCost: 14500, supplier: 'CloudVeda Solutions' },
  { name: 'CAD Engineering Seat License', category: 'Software Licenses', unitPrice: 56000, unitCost: 24000, supplier: 'TechnoCore India' },
  { name: 'GST & Payroll Compliance Module', category: 'Software Licenses', unitPrice: 15500, unitCost: 5200, supplier: 'CloudVeda Solutions' },
];

const CUSTOMERS = [
  'Tata Precision Works',
  'Reliance Retail Hub',
  'Mahindra Logistics Ltd',
  'Kirloskar Pneumatics',
  'BlueStar HVAC Solutions',
  'L&T Infra Engineering',
  'Bharat Forge Components',
  'Titan Precision Mfg',
  'Apollo Supply Chain',
  'Zydus Wellness Corp',
  'Asian Paints Distribution',
  'Marico Operations Hub',
  'Havells Industrial Depot',
  'Thermax Process Systems',
  'Cipla MedTech Logistics',
  'Crompton Greaves Hub',
  'Pidilite Warehouse West',
  'Voltas Commercial Systems',
  'JSW Steel Processing',
  'Godrej Consumer Logistics',
  'Dabur Distribution Central',
  'Biocon Lab Infrastructure',
  'Ashok Leyland Fleet',
  'Motherson Sumi Wiring',
  'Bajaj Electricals Depot',
  'Sundram Fasteners Ltd',
  'Eicher Commercial Ops',
  'Wipro Infrastructure Eng',
  'Hindustan Unilever Hub',
  'ITC Supply Chain North',
];

const EMPLOYEE_NAMES = [
  'Aarav Kulkarni', 'Priya Nair', 'Rohan Deshmukh', 'Ananya Iyer', 'Vikramaditya Joshi',
  'Sneha Chatterjee', 'Karthik Subramanian', 'Meera Menon', 'Aditya Sharma', 'Neha Kapoor',
  'Siddharth Verma', 'Divya Krishnan', 'Arjun Malhotra', 'Pooja Patel', 'Rahul Sengupta',
  'Kavita Rao', 'Nikhil Agarwal', 'Shreya Banerjee', 'Pranav Kulkarni', 'Tanvi Gokhale',
  'Deepak Choudhary', 'Ritu Tiwari', 'Varun Khanna', 'Swati Bhosale', 'Manish Sinha',
  'Nandini Hegde', 'Abhishek Mishra', 'Pallavi Deshpande', 'Gaurav Bansal', 'Ishita Roy',
  'Suresh Pillai', 'Komal Mehta', 'Harshvardhan Singh', 'Lakshmi Narayanan', 'Vivek Saxena',
  'Anjali Trivedi', 'Rakesh Nambiar', 'Bhavna Rathore', 'Kunal Shah', 'Shalini Gupta',
  'Devendra Yadav', 'Preeti Sundaram', 'Mayank Jain', 'Sonal Parikh', 'Tarun Bhatia',
  'Reema Mukherjee', 'Ashwin Koranne', 'Vidya Venkataraman',
];

const DESIGNATIONS: Record<Department, string[]> = {
  Sales: ['Regional Sales Manager', 'Enterprise Account Lead', 'Key Account Executive', 'Inside Sales Specialist', 'Business Development Lead'],
  HR: ['HR Business Partner', 'Talent Acquisition Lead', 'Payroll & Compliance Officer', 'L&D Coordinator'],
  Finance: ['Senior Financial Analyst', 'MIS Reporting Controller', 'Accounts Payable Lead', 'Tax & GST Manager'],
  IT: ['Systems Architect', 'Data Engineer', 'IT Support Specialist', 'Cloud Infrastructure Lead', 'Cybersecurity Analyst'],
  Marketing: ['Brand Strategy Lead', 'Growth Marketing Analyst', 'Field Marketing Manager', 'Content & PR Lead'],
  Operations: ['Supply Chain Manager', 'Warehouse Operations Lead', 'Procurement Specialist', 'Logistics Coordinator', 'Quality Assurance Lead'],
};

export function generateSeedInventory(): InventoryRecord[] {
  const rng = createRng(20261215);

  // Curated mix: ~4 out of stock, ~10 low stock, rest healthy in stock
  const outOfStockIndices = new Set([4, 18, 34, 52]);
  const lowStockIndices = new Set([1, 7, 11, 15, 22, 27, 38, 43, 49, 58]);

  return PRODUCT_CATALOG.map((item, idx) => {
    const productId = `PRD-${String(5001 + idx)}`;
    const minLevel = item.unitCost > 40000 ? 6 + Math.floor(rng() * 6) : 12 + Math.floor(rng() * 18);

    let qty: number;
    if (outOfStockIndices.has(idx)) {
      qty = 0;
    } else if (lowStockIndices.has(idx)) {
      qty = Math.max(1, Math.floor(minLevel * (0.35 + rng() * 0.55)));
    } else {
      qty = minLevel + 10 + Math.floor(rng() * 55);
    }

    const dayOffset = Math.floor(rng() * 28);
    const month = 11 + (dayOffset > 14 ? 0 : 1); // Nov or Dec 2026
    const day = month === 12 ? 1 + (idx % 14) : 15 + (idx % 14);
    const lastUpdated = `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    return {
      productId,
      productName: item.name,
      category: item.category,
      supplier: item.supplier,
      availableQuantity: qty,
      minimumStockLevel: minLevel,
      unitCost: item.unitCost,
      inventoryValue: qty * item.unitCost,
      stockStatus: computeStockStatus(qty, minLevel),
      lastUpdated,
    };
  });
}

export function generateSeedEmployees(): EmployeeRecord[] {
  const rng = createRng(998877);

  // Distribute 48 employees realistically across 6 departments (Operations & Sales slightly larger)
  const deptPool: Department[] = [
    ...Array(11).fill('Sales'),
    ...Array(6).fill('HR'),
    ...Array(7).fill('Finance'),
    ...Array(8).fill('IT'),
    ...Array(6).fill('Marketing'),
    ...Array(10).fill('Operations'),
  ];

  const salaryRange: Record<Department, [number, number]> = {
    Sales: [45000, 125000],
    HR: [38000, 95000],
    Finance: [48000, 135000],
    IT: [58000, 165000],
    Marketing: [42000, 115000],
    Operations: [35000, 108000],
  };

  return EMPLOYEE_NAMES.map((name, idx) => {
    const dept = deptPool[idx % deptPool.length];
    const titles = DESIGNATIONS[dept];
    const designation = titles[idx % titles.length];
    const [minSal, maxSal] = salaryRange[dept];
    const salaryStep = Math.round((minSal + rng() * (maxSal - minSal)) / 500) * 500;

    // Joining dates between 2020 and 2026
    const joinYear = 2020 + Math.floor(rng() * 7);
    const joinMonth = joinYear === 2026 ? 1 + Math.floor(rng() * 11) : 1 + Math.floor(rng() * 12);
    const joinDay = 1 + Math.floor(rng() * 27);
    const joiningDate = `${joinYear}-${String(joinMonth).padStart(2, '0')}-${String(joinDay).padStart(2, '0')}`;

    const roll = rng();
    let status: EmploymentStatus = 'Active';
    if (roll > 0.94) status = 'Inactive';
    else if (roll > 0.86) status = 'On Leave';
    else if (joinYear === 2026 && joinMonth >= 8) status = 'Probation';

    const workingDays = 22;
    let presentDays: number;
    if (status === 'On Leave') {
      presentDays = 13 + Math.floor(rng() * 4);
    } else if (status === 'Inactive') {
      presentDays = 10 + Math.floor(rng() * 5);
    } else {
      // High attendance bias for IT/Finance, solid across org
      const bonus = dept === 'IT' || dept === 'Finance' ? 1 : 0;
      presentDays = Math.min(workingDays, 18 + bonus + Math.floor(rng() * 4));
    }
    const attendancePercentage = Number(((presentDays / workingDays) * 100).toFixed(1));
    const leaveDays = Math.max(0, workingDays - presentDays);

    return {
      employeeId: `EMP-${1001 + idx}`,
      employeeName: name,
      department: dept,
      designation,
      joiningDate,
      employmentStatus: status,
      monthlySalary: salaryStep,
      workingDays,
      presentDays,
      attendancePercentage,
      leaveDays,
    };
  });
}

export function generateSeedSales(): SalesRecord[] {
  const rng = createRng(445566);
  const records: SalesRecord[] = [];

  // Span 14 months: Nov 2025 – Dec 15, 2026 (260 transactions)
  // Slight upward business growth curve + West & South stronger weights + Electronics/IT Hardware higher ticket
  const months: Array<{ year: number; month: number; maxDay: number; weight: number }> = [
    { year: 2025, month: 11, maxDay: 30, weight: 14 },
    { year: 2025, month: 12, maxDay: 31, weight: 16 },
    { year: 2026, month: 1, maxDay: 31, weight: 16 },
    { year: 2026, month: 2, maxDay: 28, weight: 15 },
    { year: 2026, month: 3, maxDay: 31, weight: 20 }, // FY-end surge
    { year: 2026, month: 4, maxDay: 30, weight: 16 },
    { year: 2026, month: 5, maxDay: 31, weight: 18 },
    { year: 2026, month: 6, maxDay: 30, weight: 19 },
    { year: 2026, month: 7, maxDay: 31, weight: 20 },
    { year: 2026, month: 8, maxDay: 31, weight: 21 },
    { year: 2026, month: 9, maxDay: 30, weight: 22 },
    { year: 2026, month: 10, maxDay: 31, weight: 24 }, // Festive Q3 surge
    { year: 2026, month: 11, maxDay: 30, weight: 24 },
    { year: 2026, month: 12, maxDay: 15, weight: 15 }, // Up to Dec 15, 2026
  ];

  const regionWeights: Region[] = [
    'West', 'West', 'West', 'West',
    'South', 'South', 'South',
    'North', 'North', 'North',
    'East', 'East',
    'Central',
  ];

  let seq = 1;
  for (const m of months) {
    for (let i = 0; i < m.weight; i++) {
      // Bias slightly toward Electronics, IT Hardware, Industrial Equipment for realistic B2B revenue mix
      const prodIdx =
        rng() < 0.35
          ? Math.floor(rng() * 21) // First 3 major categories
          : Math.floor(rng() * PRODUCT_CATALOG.length);
      const prod = PRODUCT_CATALOG[prodIdx];
      const region = regionWeights[Math.floor(rng() * regionWeights.length)];
      const customer = CUSTOMERS[Math.floor(rng() * CUSTOMERS.length)];

      const day = 1 + Math.floor(rng() * m.maxDay);
      const orderDate = `${m.year}-${String(m.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      const maxQty = prod.unitPrice > 60000 ? 4 : prod.unitPrice > 20000 ? 8 : 18;
      const quantity = 1 + Math.floor(rng() * maxQty);

      // Slight market variance on unit price (±4%)
      const priceFactor = 0.96 + rng() * 0.08;
      const unitPrice = Math.round((prod.unitPrice * priceFactor) / 50) * 50;
      const totalRevenue = quantity * unitPrice;

      // Realistic cost derived from catalog unitCost + minor freight variance
      const freightMultiplier = region === 'North' || region === 'East' ? 1.03 : 1.0;
      const unitCostActual = Math.round(prod.unitCost * freightMultiplier * (0.98 + rng() * 0.05));
      const cost = quantity * unitCostActual;
      const profit = totalRevenue - cost;

      // Order status distribution (recent orders more likely Processing/Shipped)
      const statusRoll = rng();
      let orderStatus: OrderStatus = 'Delivered';
      if (m.year === 2026 && m.month === 12) {
        if (statusRoll < 0.35) orderStatus = 'Processing';
        else if (statusRoll < 0.65) orderStatus = 'Shipped';
        else if (statusRoll < 0.94) orderStatus = 'Delivered';
        else orderStatus = 'Cancelled';
      } else {
        if (statusRoll < 0.80) orderStatus = 'Delivered';
        else if (statusRoll < 0.88) orderStatus = 'Shipped';
        else if (statusRoll < 0.93) orderStatus = 'Processing';
        else if (statusRoll < 0.97) orderStatus = 'Returned';
        else orderStatus = 'Cancelled';
      }

      records.push({
        orderId: `ORD-${m.year}-${String(seq).padStart(4, '0')}`,
        orderDate,
        customerName: customer,
        product: prod.name,
        category: prod.category,
        region,
        quantity,
        unitPrice,
        totalRevenue,
        cost,
        profit,
        orderStatus,
      });
      seq++;
    }
  }

  return records.sort((a, b) => b.orderDate.localeCompare(a.orderDate));
}
