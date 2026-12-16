import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { useMIS } from '../context/MISContext';
import { DatasetType, EmployeeRecord, InventoryRecord, SalesRecord } from '../types/mis';
import {
  CSVValidationResult,
  downloadSampleTemplate,
  exportEmployeesToCSV,
  exportInventoryToCSV,
  exportSalesToCSV,
  validateCSVContent,
} from '../utils/csvHelper';
import { formatINR, formatNumber } from '../utils/formatters';

export const DataManagementModule: React.FC = () => {
  const {
    sales,
    employees,
    inventory,
    importSalesRecords,
    importEmployeeRecords,
    importInventoryRecords,
    resetDemoData,
    setActiveSection,
  } = useMIS();

  const [targetDataset, setTargetDataset] = useState<DatasetType>('sales');
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [validation, setValidation] = useState<CSVValidationResult<
    SalesRecord | EmployeeRecord | InventoryRecord
  > | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const existingIds = useMemo(() => {
    if (importMode === 'replace') return new Set<string>();
    if (targetDataset === 'sales') return new Set(sales.map((s) => s.orderId));
    if (targetDataset === 'employees') return new Set(employees.map((e) => e.employeeId));
    return new Set(inventory.map((i) => i.productId));
  }, [targetDataset, importMode, sales, employees, inventory]);

  const handleFileChange = (file: File | null, modeOverride?: 'append' | 'replace', datasetOverride?: DatasetType) => {
    if (!file) return;
    setStatusMessage(null);
    setSelectedFileName(file.name);

    const ds = datasetOverride || targetDataset;
    const mode = modeOverride || importMode;
    const ids =
      mode === 'replace'
        ? new Set<string>()
        : ds === 'sales'
        ? new Set(sales.map((s) => s.orderId))
        : ds === 'employees'
        ? new Set(employees.map((e) => e.employeeId))
        : new Set(inventory.map((i) => i.productId));

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const result = validateCSVContent(text, ds, ids);
      setValidation(result);
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (!validation || validation.missingColumns.length > 0 || validation.validRecords.length === 0) {
      return;
    }

    let importedCount = 0;
    if (validation.datasetType === 'sales') {
      importedCount = importSalesRecords(validation.validRecords as SalesRecord[], importMode);
    } else if (validation.datasetType === 'employees') {
      importedCount = importEmployeeRecords(validation.validRecords as EmployeeRecord[], importMode);
    } else {
      importedCount = importInventoryRecords(validation.validRecords as InventoryRecord[], importMode);
    }

    setStatusMessage({
      type: 'success',
      text: `Successfully ${importMode === 'replace' ? 'replaced dataset with' : 'imported'} ${
        importedCount || validation.validRecords.length
      } valid ${validation.datasetType} records. All KPIs and charts have been updated.`,
    });
    setValidation(null);
    setSelectedFileName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClearUpload = () => {
    setValidation(null);
    setSelectedFileName('');
    setStatusMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const totalSalesValue = sales.reduce((sum, s) => sum + s.totalRevenue, 0);
  const totalPayrollValue = employees
    .filter((e) => e.employmentStatus !== 'Inactive')
    .reduce((sum, e) => sum + e.monthlySalary, 0);
  const totalInventoryValue = inventory.reduce((sum, i) => sum + i.inventoryValue, 0);

  return (
    <div className="space-y-6">
      {/* Active Datasets Overview */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Sales Transactions</span>
              <Database className="w-4 h-4 text-blue-600" />
            </div>
            <div className="mt-2 text-2xl font-bold font-mono-num text-slate-900">
              {formatNumber(sales.length)} rows
            </div>
            <div className="text-xs text-slate-500 mt-1 font-mono-num">
              Total Revenue: {formatINR(totalSalesValue, true)}
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveSection('sales')}
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              Inspect Table
            </button>
            <button
              type="button"
              onClick={() => exportSalesToCSV(sales, 'nexa_sales_full_dataset.csv')}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Employee Records</span>
              <Database className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold font-mono-num text-slate-900">
              {formatNumber(employees.length)} rows
            </div>
            <div className="text-xs text-slate-500 mt-1 font-mono-num">
              Monthly Payroll: {formatINR(totalPayrollValue, true)}
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveSection('hr')}
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              Inspect Directory
            </button>
            <button
              type="button"
              onClick={() => exportEmployeesToCSV(employees, 'nexa_employees_full_dataset.csv')}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Inventory Products</span>
              <Database className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="mt-2 text-2xl font-bold font-mono-num text-slate-900">
              {formatNumber(inventory.length)} rows
            </div>
            <div className="text-xs text-slate-500 mt-1 font-mono-num">
              Stock Value: {formatINR(totalInventoryValue, true)}
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveSection('inventory')}
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              Inspect Ledger
            </button>
            <button
              type="button"
              onClick={() => exportInventoryToCSV(inventory, 'nexa_inventory_full_dataset.csv')}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        </div>
      </section>

      {/* CSV Import & Validation Workbench */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">CSV Data Import & Validation</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload structured CSV files to append or replace MIS datasets. Every row is validated before saving.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadSampleTemplate('sales')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" /> Sales Template
            </button>
            <button
              type="button"
              onClick={() => downloadSampleTemplate('employees')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Employee Template
            </button>
            <button
              type="button"
              onClick={() => downloadSampleTemplate('inventory')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-600" /> Inventory Template
            </button>
          </div>
        </div>

        {statusMessage && (
          <div
            className={`p-3.5 rounded-lg border text-xs flex items-center gap-2.5 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Target Dataset</label>
            <select
              value={targetDataset}
              onChange={(e) => {
                const nextDs = e.target.value as DatasetType;
                setTargetDataset(nextDs);
                setValidation(null);
                setSelectedFileName('');
              }}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="sales">Sales Transactions</option>
              <option value="employees">HR & Employee Records</option>
              <option value="inventory">Inventory Products</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Import Mode</label>
            <select
              value={importMode}
              onChange={(e) => {
                const nextMode = e.target.value as 'append' | 'replace';
                setImportMode(nextMode);
                if (fileInputRef.current?.files?.[0]) {
                  handleFileChange(fileInputRef.current.files[0], nextMode, targetDataset);
                }
              }}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="append">Append New Records (Skip Duplicates)</option>
              <option value="replace">Replace Entire Dataset</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Upload CSV File</label>
            <label className="flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-dashed border-blue-300 hover:bg-blue-100 rounded-lg cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              <span className="truncate">{selectedFileName || 'Choose .csv file...'}</span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Required Columns Help */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600">
          <strong className="text-slate-800">Required columns for {targetDataset}: </strong>
          {targetDataset === 'sales' && (
            <span className="font-mono-num">
              orderId, orderDate (DD-MM-YYYY), customerName, product, category, region, quantity, unitPrice, cost, orderStatus
            </span>
          )}
          {targetDataset === 'employees' && (
            <span className="font-mono-num">
              employeeId, employeeName, department, designation, joiningDate (DD-MM-YYYY), employmentStatus, monthlySalary, workingDays, presentDays
            </span>
          )}
          {targetDataset === 'inventory' && (
            <span className="font-mono-num">
              productId, productName, category, supplier, availableQuantity, minimumStockLevel, unitCost
            </span>
          )}
        </div>

        {/* Validation Report & Preview */}
        {validation && (
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold text-slate-900">
                Validation Summary for <span className="font-mono-num">{selectedFileName}</span>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono-num">
                <span>Total: {validation.totalRows}</span>
                <span className="text-emerald-700 font-semibold">Valid: {validation.validRecords.length}</span>
                <span className="text-rose-700 font-semibold">Invalid: {validation.invalidRows.length}</span>
                <span className="text-amber-700 font-semibold">Duplicates: {validation.duplicateCount}</span>
              </div>
            </div>

            {validation.missingColumns.length > 0 ? (
              <div className="p-5 bg-rose-50 text-rose-800 text-xs space-y-2">
                <div className="font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" /> Missing Required Columns — Import Blocked
                </div>
                <p>
                  The uploaded CSV is missing the following required columns:{' '}
                  <span className="font-mono-num font-bold">{validation.missingColumns.join(', ')}</span>
                </p>
                <p className="text-rose-700">
                  Detected columns: {validation.headersFound.join(', ') || 'None'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {/* Invalid Rows Section */}
                {validation.invalidRows.length > 0 && (
                  <div className="p-4 bg-rose-50/40">
                    <div className="text-xs font-semibold text-rose-800 mb-2">
                      Rejected / Invalid Rows ({validation.invalidRows.length}) — Will not be imported
                    </div>
                    <div className="max-h-48 overflow-y-auto border border-rose-200 rounded-lg bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-rose-50 border-b border-rose-200 text-rose-900">
                          <tr>
                            <th className="py-2 px-3">Row #</th>
                            <th className="py-2 px-3">Identifier</th>
                            <th className="py-2 px-3">Validation Issues</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-rose-100">
                          {validation.invalidRows.map((issue) => (
                            <tr key={`${issue.rowIndex}-${issue.identifier}`}>
                              <td className="py-2 px-3 font-mono-num">{issue.rowIndex}</td>
                              <td className="py-2 px-3 font-mono-num font-medium">{issue.identifier}</td>
                              <td className="py-2 px-3 text-rose-700">{issue.reasons.join('; ')}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Valid Preview Section */}
                {validation.validRecords.length > 0 && (
                  <div className="p-4">
                    <div className="text-xs font-semibold text-slate-800 mb-2">
                      Valid Records Preview (showing first {Math.min(8, validation.validRecords.length)} of{' '}
                      {validation.validRecords.length})
                    </div>
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            {Object.keys(validation.validRecords[0]).map((col) => (
                              <th key={col} className="py-2 px-3 whitespace-nowrap">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {validation.validRecords.slice(0, 8).map((rec, idx) => (
                            <tr key={idx}>
                              {Object.values(rec).map((val, cIdx) => (
                                <td key={cIdx} className="py-2 px-3 font-mono-num whitespace-nowrap">
                                  {String(val)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Confirm / Cancel Actions */}
                <div className="p-4 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-600">
                    {validation.validRecords.length > 0
                      ? `${validation.validRecords.length} valid records ready to save (${existingIds.size} existing IDs checked).`
                      : 'No valid records found to import.'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleClearUpload}
                      className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg"
                    >
                      Discard Upload
                    </button>
                    <button
                      type="button"
                      disabled={validation.validRecords.length === 0}
                      onClick={handleConfirmImport}
                      className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Confirm & Import {validation.validRecords.length} Records
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Reset Demo Data Section */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Restore Baseline Demo Dataset</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Reset LocalStorage back to the default 260 sales transactions, 48 employees, and 64 inventory products.
          </p>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs text-rose-700 font-medium">Confirm full reset?</span>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setConfirmReset(false);
                setStatusMessage({
                  type: 'success',
                  text: 'All datasets and settings have been restored to baseline demo values.',
                });
              }}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
            >
              Confirm Reset
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
