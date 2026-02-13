import React, { useState } from 'react';
import { Layout, GitMerge, Zap, Database, Copy, Check, MousePointerClick, Layers, Lock, Route, Box } from 'lucide-react';

export const UiUxView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'structure' | 'state' | 'components' | 'perf'>('structure');
  const [copied, setCopied] = useState(false);

  const routeStructure = `
/ (Landing Page - Public)
/login (Auth)
/dashboard (Protected Layout)
  ├── / (Overview Widgets)
  ├── /calendar (FullCalendar)
  │     ├── ?view=day|week|resource
  │     └── ?filter=staff_id
  ├── /pos (Billing Interface)
  │     └── [new] (Create Invoice)
  ├── /customers (Data Grid)
  │     └── /[id] (Customer Profile)
  ├── /inventory (Stock Mgmt)
  │     ├── /products
  │     └── /orders (Purchase Orders)
  ├── /staff (Rostering)
  ├── /reports (Analytics)
  └── /settings (Admin Only)
        ├── /services
        ├── /taxes
        └── /subscription
`;

  const stateStore = `
// store/useCheckoutStore.ts (Zustand)
// Client-state for complex POS interactions before DB commit.

import { create } from 'zustand';

interface CartItem {
  serviceId: string;
  staffId: string;
  price: number;
  discount: number;
}

interface CheckoutState {
  cart: CartItem[];
  customer: Customer | null;
  addToCart: (item: CartItem) => void;
  removeFromCart: (index: number) => void;
  setCustomer: (customer: Customer) => void;
  reset: () => void;
}

export const useCheckoutStore = create<CheckoutState>((set) => ({
  cart: [],
  customer: null,
  addToCart: (item) => set((state) => ({ 
    cart: [...state.cart, item] 
  })),
  removeFromCart: (index) => set((state) => ({ 
    cart: state.cart.filter((_, i) => i !== index) 
  })),
  setCustomer: (c) => set({ customer: c }),
  reset: () => set({ cart: [], customer: null })
}));
`;

  const fetchPattern = `
// hooks/useAppointments.ts (React Query)
// Server-state management with caching & auto-invalidation.

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const useAppointments = (range: { start: Date, end: Date }) => {
  return useQuery({
    queryKey: ['appointments', range],
    queryFn: () => api.get('/appointments', { params: range }),
    staleTime: 1000 * 60 * 5, // Data fresh for 5 mins
    keepPreviousData: true,   // Smooth transitions
  });
};

export const useCreateAppointment = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data) => api.post('/appointments', data),
    onSuccess: () => {
      // Invalidate cache to refetch latest data
      queryClient.invalidateQueries(['appointments']);
      
      // Optional: Optimistic Update logic could go here
    }
  });
};
`;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-10 h-full flex flex-col">
       <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
           <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            <Layout className="text-blue-600" />
            Frontend Architecture (Next.js)
          </h2>
           <p className="text-slate-500 text-sm mt-1">UX Patterns, Routing & State Management Strategy</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start overflow-x-auto max-w-full">
            <button
                onClick={() => setActiveTab('structure')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'structure' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Route size={16} />
                Route Structure
            </button>
            <button
                onClick={() => setActiveTab('components')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'components' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Box size={16} />
                Components
            </button>
             <button
                onClick={() => setActiveTab('state')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'state' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Database size={16} />
                State Mgmt
            </button>
            <button
                onClick={() => setActiveTab('perf')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'perf' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Zap size={16} />
                Performance
            </button>
        </div>
      </div>

      {activeTab === 'structure' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Layout className="text-indigo-600" />
                    Layout Strategy
                </h3>
                <p className="text-sm text-slate-600 mb-6">
                    Using Next.js 14 App Router (<code>/app</code> dir). We use a persistent <strong>DashboardLayout</strong> to maintain Sidebar state across page navigations.
                </p>
                
                <div className="space-y-4">
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                         <h4 className="font-bold text-slate-700 text-sm mb-2">Sidebar Navigation</h4>
                         <ul className="space-y-2 text-xs text-slate-600">
                            <li className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-blue-500"></div> <strong>Dashboard:</strong> KPI Widgets (Today's Sales)</li>
                            <li className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-blue-500"></div> <strong>Calendar:</strong> Resource View (Staff Columns)</li>
                            <li className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-blue-500"></div> <strong>POS:</strong> Fast Billing Interface</li>
                            <li className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-slate-400"></div> <strong>Inventory:</strong> Stock Levels & POs</li>
                            <li className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-slate-400"></div> <strong>CRM:</strong> Customer List & History</li>
                         </ul>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 flex items-start gap-3">
                         <Lock size={16} className="text-amber-500 mt-1" />
                         <div>
                            <h4 className="font-bold text-slate-700 text-sm">Role-Based Visibility</h4>
                            <p className="text-xs text-slate-600 mt-1">
                                The Sidebar component checks <code>user.role</code>. <br/>
                                E.g., <em>Settings</em> and <em>Staff</em> are hidden for 'Stylist' role.
                            </p>
                         </div>
                    </div>
                </div>
             </div>

             <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                 <div className="bg-slate-950 p-3 border-b border-slate-800">
                    <span className="text-xs font-mono text-slate-400 pl-2">sitemap_tree.txt</span>
                </div>
                 <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-green-200 leading-relaxed">
                        {routeStructure}
                    </pre>
                </div>
             </div>
        </div>
      )}

      {activeTab === 'components' && (
        <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                
                {/* Calendar */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-3">
                         <div className="p-2 bg-blue-100 rounded-lg text-blue-600"><Layers size={20} /></div>
                         <h3 className="font-bold text-slate-800">Appointment Calendar</h3>
                    </div>
                    <p className="text-xs text-slate-600 mb-3">
                        <strong>Lib:</strong> <code>@fullcalendar/react</code>
                    </p>
                    <ul className="text-xs text-slate-500 space-y-1 list-disc list-inside">
                        <li>Resource View (Columns = Staff)</li>
                        <li>Drag-and-Drop Rescheduling</li>
                        <li>Click empty slot to open 'New Booking' Modal</li>
                    </ul>
                </div>

                {/* POS */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-3">
                         <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600"><MousePointerClick size={20} /></div>
                         <h3 className="font-bold text-slate-800">POS Interface</h3>
                    </div>
                    <p className="text-xs text-slate-600 mb-3">
                        <strong>Pattern:</strong> Split Screen
                    </p>
                    <ul className="text-xs text-slate-500 space-y-1 list-disc list-inside">
                        <li>Left: Service/Product Search (Algolia/Fuse.js)</li>
                        <li>Right: Cart Summary & Checkout</li>
                        <li>Keyboard Shortcuts (F2 = Search, F9 = Pay)</li>
                    </ul>
                </div>

                {/* Data Grids */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-3">
                         <div className="p-2 bg-purple-100 rounded-lg text-purple-600"><Database size={20} /></div>
                         <h3 className="font-bold text-slate-800">Data Tables</h3>
                    </div>
                    <p className="text-xs text-slate-600 mb-3">
                        <strong>Lib:</strong> <code>@tanstack/react-table</code>
                    </p>
                    <ul className="text-xs text-slate-500 space-y-1 list-disc list-inside">
                        <li>Server-side Pagination & Sorting</li>
                        <li>Column Visibility Toggle</li>
                        <li>Bulk Actions (e.g., Bulk Delete)</li>
                    </ul>
                </div>

             </div>

             <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                 <h3 className="font-bold text-slate-800 mb-3">UI Library Choice: Shadcn/ui + Tailwind</h3>
                 <p className="text-sm text-slate-600">
                    We use <strong>Shadcn/ui</strong> (Radix Primitives) for maximum accessibility and customization control. 
                    Unlike Material UI or AntD, it allows us to own the component code, which is crucial for custom salon workflows (like a custom TimePicker for appointments).
                 </p>
             </div>
        </div>
      )}

      {activeTab === 'state' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-right-4 fade-in duration-300">
             
             {/* Server State */}
             <div className="space-y-6">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
                        <Database className="text-orange-500" size={18} />
                        Server State (React Query)
                    </h3>
                    <p className="text-xs text-slate-600 mb-4">
                        Data that belongs to the DB (Appointments, Customers). Needs caching, deduping, and revalidation.
                    </p>
                    <div className="bg-slate-900 rounded-lg p-4 overflow-hidden">
                        <pre className="font-mono text-[10px] text-orange-200 whitespace-pre-wrap">
                            {fetchPattern}
                        </pre>
                    </div>
                </div>
             </div>

             {/* Client State */}
             <div className="space-y-6">
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
                        <Zap className="text-yellow-500" size={18} />
                        Client State (Zustand)
                    </h3>
                    <p className="text-xs text-slate-600 mb-4">
                        Data that exists only in the browser session (POS Cart, Multi-step Wizard progress).
                    </p>
                    <div className="bg-slate-900 rounded-lg p-4 overflow-hidden">
                        <pre className="font-mono text-[10px] text-yellow-200 whitespace-pre-wrap">
                            {stateStore}
                        </pre>
                    </div>
                </div>
             </div>

        </div>
      )}

      {activeTab === 'perf' && (
        <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Zap className="text-amber-600" />
                    Performance Best Practices
                </h3>
                <p className="text-sm text-slate-600 mb-6">
                    A Salon OS is a heavy operational tool used 10 hours a day. It must be snappy.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                        <h4 className="font-bold text-slate-800 text-sm mb-2">1. Virtualization</h4>
                        <p className="text-xs text-slate-600">
                            Customer lists can grow to 10,000+. Rendering all rows freezes the DOM. 
                            We use <code>react-window</code> to render only the visible viewport (20 rows) plus a buffer.
                        </p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                        <h4 className="font-bold text-slate-800 text-sm mb-2">2. Optimistic Updates</h4>
                        <p className="text-xs text-slate-600">
                            When dragging an appointment on the calendar, we update the UI <strong>immediately</strong> before the API confirms. 
                            If the API fails, we roll back. This makes the app feel "Instant".
                        </p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                        <h4 className="font-bold text-slate-800 text-sm mb-2">3. Dynamic Imports</h4>
                        <p className="text-xs text-slate-600">
                            Heavy components like <code>FullCalendar</code> and Chart Libraries (Recharts) are lazy-loaded using <code>next/dynamic</code>.
                            They are only fetched when the user actually navigates to that tab.
                        </p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                        <h4 className="font-bold text-slate-800 text-sm mb-2">4. Memoization</h4>
                        <p className="text-xs text-slate-600">
                            Heavy calculations (e.g., Total Revenue in Analytics) are wrapped in <code>useMemo</code>. 
                            Callback functions passed to children are wrapped in <code>useCallback</code> to prevent unnecessary re-renders.
                        </p>
                    </div>
                </div>
             </div>
        </div>
      )}
    </div>
  );
};