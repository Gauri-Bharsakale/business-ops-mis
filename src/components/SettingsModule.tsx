import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, Save } from 'lucide-react';
import { useMIS } from '../context/MISContext';

export const SettingsModule: React.FC = () => {
  const { settings, updateSettings, resetDemoData } = useMIS();

  const [companyName, setCompanyName] = useState(settings.companyName);
  const [fiscalYearStart, setFiscalYearStart] = useState(settings.fiscalYearStart);
  const [defaultRowsPerPage, setDefaultRowsPerPage] = useState(String(settings.defaultRowsPerPage));
  const [adminName, setAdminName] = useState(settings.adminName);
  const [adminRole, setAdminRole] = useState(settings.adminRole);
  const [adminEmail, setAdminEmail] = useState(settings.adminEmail);
  const [savedBanner, setSavedBanner] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      companyName: companyName.trim() || 'NexaBusiness Analytics',
      fiscalYearStart,
      defaultRowsPerPage: Math.max(5, Math.min(50, Number(defaultRowsPerPage) || 12)),
      adminName: adminName.trim() || 'Admin',
      adminRole: adminRole.trim() || 'MIS Director',
      adminEmail: adminEmail.trim() || 'admin@nexabusiness.in',
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-base font-semibold text-slate-900">Organization & MIS Preferences</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure dashboard display preferences, pagination defaults, and executive profile details.
          </p>
        </div>

        {savedBanner && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Settings saved to LocalStorage.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Organization Name</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Fiscal Year Start Month</label>
            <select
              value={fiscalYearStart}
              onChange={(e) => setFiscalYearStart(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="April">April (Indian FY)</option>
              <option value="January">January (Calendar Year)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Default Table Rows Per Page</label>
            <select
              value={defaultRowsPerPage}
              onChange={(e) => setDefaultRowsPerPage(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white font-mono-num"
            >
              <option value="10">10 rows</option>
              <option value="12">12 rows</option>
              <option value="20">20 rows</option>
              <option value="30">30 rows</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Reporting Currency & Date Format</label>
            <input
              type="text"
              disabled
              value="INR (₹) · DD-MM-YYYY"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-500 font-mono-num"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100">
          <h3 className="text-xs font-semibold text-slate-800 mb-3">Administrator Profile</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Display Name</label>
              <input
                type="text"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Role Title</label>
              <input
                type="text"
                value={adminRole}
                onChange={(e) => setAdminRole(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Contact Email</label>
              <input
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                required
              />
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
          >
            <Save className="w-3.5 h-3.5" /> Save Settings
          </button>
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Factory Reset Demo Data</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Clears all custom edits or imported CSV rows and reloads default synthetic datasets.
          </p>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset All Data
          </button>
        ) : (
          <div className="flex items-center gap-2">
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
                setCompanyName('NexaBusiness Analytics');
                setFiscalYearStart('April');
                setDefaultRowsPerPage('12');
                setAdminName('Admin');
                setAdminRole('MIS Director');
                setAdminEmail('admin@nexabusiness.in');
                setConfirmReset(false);
                setSavedBanner(true);
              }}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
            >
              Confirm Reset
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
