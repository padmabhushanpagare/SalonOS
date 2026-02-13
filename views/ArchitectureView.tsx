import React from 'react';
import { Smartphone, Globe, Server, Database, Lock, CreditCard, MessageCircle, Cloud, ArrowRight, ArrowDown, Cpu } from 'lucide-react';

export const ArchitectureView: React.FC = () => {
  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">System Architecture</h2>
        <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-bold rounded-full border border-blue-200">
            Level 2: Container View
        </span>
      </div>

      <div className="flex-1 bg-slate-100 rounded-xl border border-slate-300 p-8 overflow-auto relative shadow-inner">
        {/* Diagram Container */}
        <div className="min-w-[800px] flex flex-col gap-12 items-center justify-center">
            
            {/* Client Layer */}
            <div className="w-full flex justify-center gap-16 relative">
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-bold text-slate-400 uppercase tracking-widest">Client Layer</div>
                <div className="flex flex-col items-center bg-white p-4 rounded-lg shadow-md border border-slate-200 w-48 z-10">
                    <Smartphone className="text-purple-600 mb-2" size={32} />
                    <span className="font-bold text-slate-700">Mobile App / PWA</span>
                    <span className="text-xs text-slate-500 text-center">Staff & Owners</span>
                    <span className="text-[10px] text-slate-400 mt-1">React Native / Next.js</span>
                </div>
                <div className="flex flex-col items-center bg-white p-4 rounded-lg shadow-md border border-slate-200 w-48 z-10">
                    <Globe className="text-blue-600 mb-2" size={32} />
                    <span className="font-bold text-slate-700">Customer Portal</span>
                    <span className="text-xs text-slate-500 text-center">Public Booking</span>
                    <span className="text-[10px] text-slate-400 mt-1">Next.js (Vercel)</span>
                </div>
            </div>

            {/* Gateway/CDN */}
            <div className="w-3/4 h-16 bg-slate-200 rounded-lg flex items-center justify-center border-2 border-dashed border-slate-300 relative">
                <span className="text-sm font-bold text-slate-600 flex items-center gap-2">
                    <Cloud size={16} /> API Gateway / Load Balancer (Nginx / Cloudflare)
                </span>
                <ArrowDown className="absolute -bottom-8 text-slate-400" size={24} />
                <div className="absolute -top-8 left-1/4 h-8 border-l-2 border-slate-300"></div>
                <div className="absolute -top-8 right-1/4 h-8 border-l-2 border-slate-300"></div>
            </div>

            {/* Application Layer */}
            <div className="w-full p-6 bg-white rounded-xl border-2 border-blue-100 shadow-lg relative">
                <div className="absolute -top-3 left-4 bg-blue-100 px-3 py-1 rounded-full text-xs font-bold text-blue-800">
                    Backend Application (FastAPI Cluster)
                </div>
                
                <div className="grid grid-cols-3 gap-6">
                    {/* Core API */}
                    <div className="col-span-2 p-4 border border-slate-200 rounded-lg bg-slate-50">
                        <div className="flex items-center gap-2 mb-3">
                            <Server className="text-slate-700" size={20} />
                            <h4 className="font-bold text-slate-700">Core API Service</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div className="bg-white p-2 rounded border border-slate-200 text-xs text-center font-medium">Tenant Mgmt</div>
                            <div className="bg-white p-2 rounded border border-slate-200 text-xs text-center font-medium">Bookings</div>
                            <div className="bg-white p-2 rounded border border-slate-200 text-xs text-center font-medium">Inventory</div>
                            <div className="bg-white p-2 rounded border border-slate-200 text-xs text-center font-medium">CRM</div>
                        </div>
                    </div>

                    {/* Async Workers */}
                    <div className="col-span-1 p-4 border border-slate-200 rounded-lg bg-slate-50 flex flex-col justify-between">
                         <div className="flex items-center gap-2 mb-2">
                            <Cpu className="text-slate-700" size={20} />
                            <h4 className="font-bold text-slate-700">Workers</h4>
                        </div>
                        <div className="bg-white p-2 rounded border border-slate-200 text-xs text-center font-medium mb-1">Report Gen</div>
                        <div className="bg-white p-2 rounded border border-slate-200 text-xs text-center font-medium">Notification Queue</div>
                    </div>
                </div>

                {/* External Integrations */}
                <div className="absolute top-1/2 -right-32 transform -translate-y-1/2 flex flex-col gap-4">
                     <div className="flex items-center gap-2 bg-green-50 p-3 rounded-lg border border-green-200 shadow-sm w-40">
                        <MessageCircle className="text-green-600" size={16} />
                        <div className="flex flex-col">
                            <span className="text-xs font-bold text-green-900">WhatsApp API</span>
                            <span className="text-[10px] text-green-700">Cloud API</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 bg-indigo-50 p-3 rounded-lg border border-indigo-200 shadow-sm w-40">
                        <CreditCard className="text-indigo-600" size={16} />
                        <div className="flex flex-col">
                            <span className="text-xs font-bold text-indigo-900">Razorpay</span>
                            <span className="text-[10px] text-indigo-700">Payment Gateway</span>
                        </div>
                    </div>
                     {/* Connectors */}
                    <div className="absolute top-6 -left-6 w-6 h-[1px] bg-slate-400"></div>
                    <div className="absolute bottom-6 -left-6 w-6 h-[1px] bg-slate-400"></div>
                </div>
            </div>

            {/* Data Layer */}
            <div className="w-full flex justify-center gap-8">
                {/* Postgres */}
                <div className="w-1/3 bg-white p-4 rounded-xl border-2 border-amber-100 shadow-md flex flex-col relative">
                     <div className="absolute -top-3 left-4 bg-amber-100 px-3 py-1 rounded-full text-xs font-bold text-amber-800">
                        Primary Data
                    </div>
                    <div className="flex items-center gap-3 mb-3">
                        <Database className="text-amber-600" size={24} />
                        <div>
                            <h4 className="font-bold text-slate-800">Supabase (PostgreSQL)</h4>
                            <p className="text-xs text-slate-500">RLS Enabled • Multi-Schema</p>
                        </div>
                    </div>
                    <div className="space-y-1">
                        <div className="w-full h-1.5 bg-slate-100 rounded overflow-hidden">
                            <div className="h-full bg-amber-500 w-3/4"></div>
                        </div>
                        <p className="text-[10px] text-right text-slate-400">Pooled Connection</p>
                    </div>
                </div>

                {/* Redis */}
                <div className="w-1/4 bg-white p-4 rounded-xl border-2 border-red-100 shadow-md flex flex-col relative">
                     <div className="absolute -top-3 left-4 bg-red-100 px-3 py-1 rounded-full text-xs font-bold text-red-800">
                        Cache & PubSub
                    </div>
                    <div className="flex items-center gap-3 mb-2">
                        <Database className="text-red-600" size={24} />
                        <div>
                            <h4 className="font-bold text-slate-800">Redis</h4>
                            <p className="text-xs text-slate-500">Session • Queues</p>
                        </div>
                    </div>
                </div>

                {/* Auth */}
                <div className="w-1/4 bg-white p-4 rounded-xl border-2 border-emerald-100 shadow-md flex flex-col relative">
                     <div className="absolute -top-3 left-4 bg-emerald-100 px-3 py-1 rounded-full text-xs font-bold text-emerald-800">
                        Identity
                    </div>
                    <div className="flex items-center gap-3 mb-2">
                        <Lock className="text-emerald-600" size={24} />
                        <div>
                            <h4 className="font-bold text-slate-800">Supabase Auth</h4>
                            <p className="text-xs text-slate-500">JWT • OAuth</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Connecting Lines (Visual Only) */}
            <div className="absolute inset-0 pointer-events-none">
                 {/* App to DB */}
                 <svg className="w-full h-full opacity-20">
                    <line x1="50%" y1="62%" x2="35%" y2="80%" stroke="black" strokeWidth="2" strokeDasharray="5,5" />
                    <line x1="50%" y1="62%" x2="60%" y2="80%" stroke="black" strokeWidth="2" strokeDasharray="5,5" />
                    <line x1="50%" y1="62%" x2="80%" y2="80%" stroke="black" strokeWidth="2" strokeDasharray="5,5" />
                 </svg>
            </div>

        </div>
      </div>
      
      <div className="bg-white p-4 rounded-lg border border-slate-200 text-sm text-slate-600">
        <p>
            <strong>Architectural Pattern:</strong> Modular Monolith with Shared Database. 
            This approach minimizes infrastructure overhead while maintaining code modularity for future microservices extraction. 
            The <strong>FastAPI</strong> layer handles business logic, while <strong>Supabase</strong> manages state, realtime subscriptions, and authentication.
        </p>
      </div>
    </div>
  );
};