import React, { useState } from 'react';
import { MISProvider, useMIS } from './context/MISContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { OverviewModule } from './components/OverviewModule';
import { SalesModule } from './components/SalesModule';
import { HRModule } from './components/HRModule';
import { InventoryModule } from './components/InventoryModule';
import { ReportsModule } from './components/ReportsModule';
import { DataManagementModule } from './components/DataManagementModule';
import { SettingsModule } from './components/SettingsModule';

const DashboardShell: React.FC = () => {
  const { activeSection } = useMIS();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 p-4 lg:p-6 overflow-y-auto">
          <div className="max-w-[1440px] mx-auto">
            {activeSection === 'overview' && <OverviewModule />}
            {activeSection === 'sales' && <SalesModule />}
            {activeSection === 'hr' && <HRModule />}
            {activeSection === 'inventory' && <InventoryModule />}
            {activeSection === 'reports' && <ReportsModule />}
            {activeSection === 'data' && <DataManagementModule />}
            {activeSection === 'settings' && <SettingsModule />}
          </div>
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <MISProvider>
      <DashboardShell />
    </MISProvider>
  );
}
