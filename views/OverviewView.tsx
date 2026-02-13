import React from 'react';
import { CheckCircle2, AlertTriangle, Users, Store, Activity } from 'lucide-react';

export const OverviewView: React.FC = () => {
  return (
    <div className="space-y-8 animate-fade-in">
      <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Project Scope</h2>
        <p className="text-slate-600 leading-relaxed mb-6">
          Design a production-grade, multi-tenant SaaS platform tailored for the salon industry in Nashik, India.
          The system must handle end-to-end operations including appointment booking, inventory management, 
          staff scheduling, and financial reporting for over 1,000 independent salon tenants.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 flex flex-col items-center text-center">
                <Store className="text-blue-600 mb-2" size={32} />
                <h3 className="font-bold text-slate-800">1,000+ Salons</h3>
                <p className="text-sm text-slate-600 mt-1">Target Tenant Scale</p>
            </div>
            <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-100 flex flex-col items-center text-center">
                <Users className="text-indigo-600 mb-2" size={32} />
                <h3 className="font-bold text-slate-800">Multi-Branch</h3>
                <p className="text-sm text-slate-600 mt-1">Enterprise Support</p>
            </div>
            <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-100 flex flex-col items-center text-center">
                <Activity className="text-emerald-600 mb-2" size={32} />
                <h3 className="font-bold text-slate-800">99.9% SLA</h3>
                <p className="text-sm text-slate-600 mt-1">Availability Target</p>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <CheckCircle2 className="text-green-500" size={20} />
                Core Stack
            </h3>
            <ul className="space-y-3">
                <li className="flex items-start gap-3 p-2 rounded hover:bg-slate-50">
                    <span className="font-mono text-xs font-bold px-2 py-1 bg-slate-200 rounded text-slate-700 mt-1">BACKEND</span>
                    <div>
                        <span className="font-semibold text-slate-800">FastAPI (Python)</span>
                        <p className="text-sm text-slate-500">High-performance async API with auto-generated docs.</p>
                    </div>
                </li>
                <li className="flex items-start gap-3 p-2 rounded hover:bg-slate-50">
                    <span className="font-mono text-xs font-bold px-2 py-1 bg-slate-200 rounded text-slate-700 mt-1">DB</span>
                    <div>
                        <span className="font-semibold text-slate-800">PostgreSQL (Supabase)</span>
                        <p className="text-sm text-slate-500">Managed Postgres with built-in Auth & Realtime.</p>
                    </div>
                </li>
                <li className="flex items-start gap-3 p-2 rounded hover:bg-slate-50">
                    <span className="font-mono text-xs font-bold px-2 py-1 bg-slate-200 rounded text-slate-700 mt-1">UI</span>
                    <div>
                        <span className="font-semibold text-slate-800">Next.js</span>
                        <p className="text-sm text-slate-500">React framework for Admin Dashboard & Booking Pages.</p>
                    </div>
                </li>
            </ul>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <AlertTriangle className="text-amber-500" size={20} />
                Key Constraints
            </h3>
            <div className="space-y-4">
                <div className="border-l-4 border-amber-500 pl-4 py-1">
                    <h4 className="font-semibold text-slate-800">Cost Sensitivity</h4>
                    <p className="text-sm text-slate-600">Infrastructure must be optimized for low ARPU (Average Revenue Per User) typical in Tier-2 Indian cities.</p>
                </div>
                <div className="border-l-4 border-amber-500 pl-4 py-1">
                    <h4 className="font-semibold text-slate-800">Network Reliability</h4>
                    <p className="text-sm text-slate-600">Frontend must handle intermittent connectivity gracefully (Optimistic UI updates).</p>
                </div>
                <div className="border-l-4 border-amber-500 pl-4 py-1">
                    <h4 className="font-semibold text-slate-800">Mobile First</h4>
                    <p className="text-sm text-slate-600">Primary usage will be via mobile devices for salon staff.</p>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};
