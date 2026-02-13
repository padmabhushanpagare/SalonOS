import React from 'react';
import { LayoutDashboard, Network, Database, Server, Cpu, MessageSquareText, LockKeyhole, CalendarClock, ReceiptIndianRupee, Users, Package, HeartHandshake, PieChart, Store, CreditCard, LayoutTemplate, Rocket, FolderTree, FileJson, Workflow } from 'lucide-react';
import { ViewState, NavItem } from '../types';

interface SidebarProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
}

const navItems: NavItem[] = [
  { id: ViewState.OVERVIEW, label: 'Overview & Requirements', icon: <LayoutDashboard size={20} /> },
  { id: ViewState.ARCHITECTURE, label: 'High-Level Architecture', icon: <Network size={20} /> },
  { id: ViewState.BACKEND_STRUCTURE, label: 'Backend Code Structure', icon: <FolderTree size={20} /> },
  { id: ViewState.API_SPEC, label: 'API Specification', icon: <FileJson size={20} /> },
  { id: ViewState.UI_UX, label: 'Frontend Blueprint', icon: <LayoutTemplate size={20} /> },
  { id: ViewState.DATABASE, label: 'Database & Isolation', icon: <Database size={20} /> },
  { id: ViewState.AUTH, label: 'Auth & Security', icon: <LockKeyhole size={20} /> },
  { id: ViewState.SUBSCRIPTION, label: 'SaaS Subscription', icon: <CreditCard size={20} /> },
  { id: ViewState.MULTI_BRANCH, label: 'Multi-Branch Logic', icon: <Store size={20} /> },
  { id: ViewState.BOOKING, label: 'Booking Engine', icon: <CalendarClock size={20} /> },
  { id: ViewState.BILLING, label: 'Billing & GST', icon: <ReceiptIndianRupee size={20} /> },
  { id: ViewState.STAFF, label: 'Staff & Payroll', icon: <Users size={20} /> },
  { id: ViewState.INVENTORY, label: 'Inventory & Stock', icon: <Package size={20} /> },
  { id: ViewState.CRM, label: 'CRM & Loyalty', icon: <HeartHandshake size={20} /> },
  { id: ViewState.ANALYTICS, label: 'Analytics & Reports', icon: <PieChart size={20} /> },
  { id: ViewState.BACKGROUND_JOBS, label: 'Background Jobs', icon: <Workflow size={20} /> },
  { id: ViewState.SERVICES, label: 'Service Separation', icon: <Cpu size={20} /> },
  { id: ViewState.DEPLOYMENT, label: 'Deployment & Scaling', icon: <Server size={20} /> },
  { id: ViewState.GTM, label: 'Go-To-Market Strategy', icon: <Rocket size={20} /> },
  { id: ViewState.CHAT, label: 'Ask the Architect', icon: <MessageSquareText size={20} /> },
];

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView }) => {
  return (
    <div className="w-64 bg-slate-900 text-slate-300 flex flex-col h-full border-r border-slate-800 shadow-xl z-20">
      <div className="p-6 border-b border-slate-800 flex items-center gap-3">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">
            S
        </div>
        <h1 className="text-xl font-bold text-white tracking-tight">SalonOS</h1>
      </div>
      
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onChangeView(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group text-left
              ${currentView === item.id 
                ? 'bg-blue-600 text-white shadow-md shadow-blue-900/20' 
                : 'hover:bg-slate-800 hover:text-white'
              }`}
          >
            <span className={`${currentView === item.id ? 'text-blue-200' : 'text-slate-500 group-hover:text-slate-400'}`}>
              {item.icon}
            </span>
            <span className="font-medium text-sm">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="bg-slate-800 rounded-lg p-4">
            <p className="text-xs text-slate-400 uppercase font-semibold mb-2">Project Status</p>
            <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-sm text-white font-medium">Architecture Phase</span>
            </div>
            <p className="text-xs text-slate-500">v1.0.0-draft</p>
        </div>
      </div>
    </div>
  );
};