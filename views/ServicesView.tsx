import React from 'react';
import { Layers, Zap, MessageSquare, PieChart } from 'lucide-react';

export const ServicesView: React.FC = () => {
  return (
    <div className="space-y-8 animate-fade-in pb-10">
      
      {/* Introduction */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Service Separation Strategy</h2>
        <p className="text-slate-600">
            Adopting a <strong>Modular Monolith</strong> architecture. 
            While scalable to 1000+ salons, the operational complexity of full microservices is unnecessary for the initial phase.
            We separate concerns logically within the codebase, and physically separate async workloads.
        </p>
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Core API */}
        <div className="bg-white p-6 rounded-xl border-l-4 border-blue-500 shadow-sm">
            <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                        <Layers size={24} />
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-800">Core API Service</h3>
                        <p className="text-xs text-slate-500">FastAPI • Synchronous</p>
                    </div>
                </div>
                <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded">Critical Path</span>
            </div>
            <p className="text-sm text-slate-600 mb-4">
                Handles user-facing interactions requiring immediate feedback.
            </p>
            <ul className="text-sm space-y-2 text-slate-700">
                <li className="flex items-center gap-2">• <span className="font-medium">Identity:</span> Auth & User Profiles</li>
                <li className="flex items-center gap-2">• <span className="font-medium">Operations:</span> Booking, Staff Rostering</li>
                <li className="flex items-center gap-2">• <span className="font-medium">Commerce:</span> Inventory, POS Transaction initiation</li>
            </ul>
        </div>

        {/* Notification Worker */}
        <div className="bg-white p-6 rounded-xl border-l-4 border-green-500 shadow-sm">
            <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg text-green-600">
                        <MessageSquare size={24} />
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-800">Communication Worker</h3>
                        <p className="text-xs text-slate-500">Python/Celery • Async</p>
                    </div>
                </div>
            </div>
            <p className="text-sm text-slate-600 mb-4">
                Decoupled from Core API to prevent 3rd party API latency (WhatsApp/Email) from slowing down bookings.
            </p>
            <ul className="text-sm space-y-2 text-slate-700">
                <li className="flex items-center gap-2">• <span className="font-medium">WhatsApp:</span> Appointment reminders, invoices</li>
                <li className="flex items-center gap-2">• <span className="font-medium">Email:</span> Marketing campaigns, monthly reports</li>
            </ul>
        </div>

        {/* Analytics Engine */}
        <div className="bg-white p-6 rounded-xl border-l-4 border-purple-500 shadow-sm">
             <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-100 rounded-lg text-purple-600">
                        <PieChart size={24} />
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-800">Analytics Service</h3>
                        <p className="text-xs text-slate-500">SQL/Views • Background</p>
                    </div>
                </div>
            </div>
            <p className="text-sm text-slate-600 mb-4">
                Heavy aggregation queries are offloaded to read replicas or materialized views to protect the transactional DB.
            </p>
            <ul className="text-sm space-y-2 text-slate-700">
                <li className="flex items-center gap-2">• <span className="font-medium">Reporting:</span> Revenue, Staff Utilization</li>
                <li className="flex items-center gap-2">• <span className="font-medium">Cron:</span> Nightly aggregation jobs</li>
            </ul>
        </div>

         {/* Realtime Service */}
         <div className="bg-white p-6 rounded-xl border-l-4 border-amber-500 shadow-sm">
             <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-amber-100 rounded-lg text-amber-600">
                        <Zap size={24} />
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-800">Realtime Engine</h3>
                        <p className="text-xs text-slate-500">Supabase Realtime</p>
                    </div>
                </div>
                 <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded">Managed</span>
            </div>
            <p className="text-sm text-slate-600 mb-4">
                Leveraging Supabase's built-in realtime functionality to push updates to the frontend without custom WebSocket servers.
            </p>
            <ul className="text-sm space-y-2 text-slate-700">
                <li className="flex items-center gap-2">• <span className="font-medium">Sync:</span> Instant calendar updates across devices</li>
                <li className="flex items-center gap-2">• <span className="font-medium">Status:</span> Payment confirmation alerts</li>
            </ul>
        </div>

      </div>

      {/* Tech Justification Table */}
      <div className="bg-slate-900 rounded-xl overflow-hidden shadow-lg mt-8">
        <div className="p-4 border-b border-slate-800 bg-slate-950">
            <h3 className="text-white font-bold">Technology Justification</h3>
        </div>
        <table className="w-full text-sm text-left text-slate-400">
            <thead className="text-xs text-slate-500 uppercase bg-slate-900">
                <tr>
                    <th className="px-6 py-3">Component</th>
                    <th className="px-6 py-3">Choice</th>
                    <th className="px-6 py-3">Justification for SalonOS</th>
                </tr>
            </thead>
            <tbody>
                <tr className="bg-slate-900 border-b border-slate-800 hover:bg-slate-800">
                    <td className="px-6 py-4 font-medium text-white">Backend Framework</td>
                    <td className="px-6 py-4 text-blue-400">FastAPI</td>
                    <td className="px-6 py-4">
                        Python is excellent for business logic. FastAPI offers Pydantic validation (crucial for complex booking rules) and async support for high concurrency.
                    </td>
                </tr>
                <tr className="bg-slate-900 border-b border-slate-800 hover:bg-slate-800">
                    <td className="px-6 py-4 font-medium text-white">Database</td>
                    <td className="px-6 py-4 text-emerald-400">Supabase (PG)</td>
                    <td className="px-6 py-4">
                        Combines a robust SQL DB with managed Auth and Realtime. Drastically reduces development time for RBAC and multi-tenancy.
                    </td>
                </tr>
                <tr className="bg-slate-900 border-b border-slate-800 hover:bg-slate-800">
                    <td className="px-6 py-4 font-medium text-white">Frontend</td>
                    <td className="px-6 py-4 text-white">Next.js</td>
                    <td className="px-6 py-4">
                        Hybrid rendering: SSR for SEO-friendly public booking pages, Client-side for the interactive Admin Dashboard.
                    </td>
                </tr>
                <tr className="bg-slate-900 hover:bg-slate-800">
                    <td className="px-6 py-4 font-medium text-white">Notifications</td>
                    <td className="px-6 py-4 text-green-400">WhatsApp Cloud API</td>
                    <td className="px-6 py-4">
                        In India, WhatsApp open rates are ~98% vs Email ~20%. Essential for appointment confirmations and marketing to salon clients.
                    </td>
                </tr>
            </tbody>
        </table>
      </div>
    </div>
  );
};
