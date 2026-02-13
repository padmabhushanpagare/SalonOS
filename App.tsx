import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { ViewState } from './types';
import { OverviewView } from './views/OverviewView';
import { ArchitectureView } from './views/ArchitectureView';
import { DatabaseView } from './views/DatabaseView';
import { ServicesView } from './views/ServicesView';
import { DeploymentView } from './views/DeploymentView';
import { ChatView } from './views/ChatView';
import { AuthView } from './views/AuthView';
import { BookingView } from './views/BookingView';
import { BillingView } from './views/BillingView';
import { StaffView } from './views/StaffView';
import { InventoryView } from './views/InventoryView';
import { CRMView } from './views/CRMView';
import { AnalyticsView } from './views/AnalyticsView';
import { MultiBranchView } from './views/MultiBranchView';
import { SubscriptionView } from './views/SubscriptionView';
import { UiUxView } from './views/UiUxView';
import { GtmView } from './views/GtmView';
import { BackendStructureView } from './views/BackendStructureView';
import { ApiSpecView } from './views/ApiSpecView';
import { BackgroundJobsView } from './views/BackgroundJobsView';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.OVERVIEW);

  const renderView = () => {
    switch (currentView) {
      case ViewState.OVERVIEW: return <OverviewView />;
      case ViewState.ARCHITECTURE: return <ArchitectureView />;
      case ViewState.BACKEND_STRUCTURE: return <BackendStructureView />;
      case ViewState.API_SPEC: return <ApiSpecView />;
      case ViewState.UI_UX: return <UiUxView />;
      case ViewState.AUTH: return <AuthView />;
      case ViewState.SUBSCRIPTION: return <SubscriptionView />;
      case ViewState.MULTI_BRANCH: return <MultiBranchView />;
      case ViewState.GTM: return <GtmView />;
      case ViewState.BOOKING: return <BookingView />;
      case ViewState.BILLING: return <BillingView />;
      case ViewState.STAFF: return <StaffView />;
      case ViewState.INVENTORY: return <InventoryView />;
      case ViewState.CRM: return <CRMView />;
      case ViewState.ANALYTICS: return <AnalyticsView />;
      case ViewState.DATABASE: return <DatabaseView />;
      case ViewState.BACKGROUND_JOBS: return <BackgroundJobsView />;
      case ViewState.SERVICES: return <ServicesView />;
      case ViewState.DEPLOYMENT: return <DeploymentView />;
      case ViewState.CHAT: return <ChatView />;
      default: return <OverviewView />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900">
      <Sidebar currentView={currentView} onChangeView={setCurrentView} />
      
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 py-4 px-8 flex justify-between items-center shadow-sm z-10">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              {currentView.charAt(0) + currentView.slice(1).toLowerCase().replace('_', ' ')}
            </h2>
            <p className="text-sm text-slate-500">Design Documentation & Specifications</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs font-mono bg-slate-100 text-slate-600 px-3 py-1 rounded-full border border-slate-200">
              Region: IN-West
            </span>
            <div className="h-8 w-8 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-700 font-bold text-xs">
              SA
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-auto p-8 relative">
          <div className="max-w-6xl mx-auto h-full">
            {renderView()}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;