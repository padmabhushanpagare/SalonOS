import React, { useState } from 'react';
import { Store, Network, Lock, ArrowRightLeft, Copy, Check, BarChart2, Boxes } from 'lucide-react';

export const MultiBranchView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'schema' | 'access' | 'ops'>('schema');
  const [copied, setCopied] = useState(false);

  const branchSchema = `/* 
  MULTI-BRANCH DATA MODEL
  Enables a single Salon Brand (Tenant) to manage multiple Locations.
*/

-- 1. Branches Table (Already exists, expanding definition)
ALTER TABLE branches ADD COLUMN is_hq BOOLEAN DEFAULT false;
ALTER TABLE branches ADD COLUMN region VARCHAR(50); -- e.g., 'North Nashik'
ALTER TABLE branches ADD COLUMN gst_number VARCHAR(15); -- Branch-specific GST

-- 2. Transaction Isolation
-- Every financial/operational record must be linked to a physical branch.
ALTER TABLE appointments ADD COLUMN branch_id UUID REFERENCES branches(id) NOT NULL;
ALTER TABLE invoices ADD COLUMN branch_id UUID REFERENCES branches(id) NOT NULL;
ALTER TABLE expenses ADD COLUMN branch_id UUID REFERENCES branches(id) NOT NULL;

-- 3. Inventory Segmentation (CRITICAL)
-- Stock is physical. It cannot exist in "Cloud". It must exist in a Branch.
ALTER TABLE product_batches ADD COLUMN branch_id UUID REFERENCES branches(id) NOT NULL;
-- Dropping unique constraint on (product_id) if it exists, adding composite
CREATE INDEX idx_stock_location ON product_batches(branch_id, product_id);

-- 4. Branch Specific Pricing (Optional Override)
-- If Branch A is in a mall, it might charge more than Branch B.
CREATE TABLE service_branch_prices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id UUID REFERENCES services(id) NOT NULL,
    branch_id UUID REFERENCES branches(id) NOT NULL,
    override_price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(service_id, branch_id)
);

-- 5. Internal Stock Transfers (ITN)
CREATE TABLE inventory_transfers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id),
    from_branch_id UUID REFERENCES branches(id),
    to_branch_id UUID REFERENCES branches(id),
    product_id UUID REFERENCES products(id),
    batch_id UUID REFERENCES product_batches(id), -- Moving specific batch
    quantity DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) CHECK (status IN ('in_transit', 'received', 'rejected')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    received_at TIMESTAMPTZ
);
`;

const aggregationSql = `
/* 
  HQ REPORTING AGGREGATION
  Rolls up data from all branches for the Brand Owner.
*/

-- 1. Revenue by Branch (This Month)
SELECT 
    b.name as branch_name,
    COUNT(i.id) as invoice_count,
    SUM(i.total_amount) as total_revenue,
    SUM(i.gst_amount) as total_tax_liability
FROM invoices i
JOIN branches b ON i.branch_id = b.id
WHERE i.salon_id = :current_salon_id
  AND i.generated_at >= DATE_TRUNC('month', CURRENT_DATE)
GROUP BY b.id, b.name
ORDER BY total_revenue DESC;

-- 2. Staff Utilization Across Branches
-- Identifies if a branch is overstaffed vs understaffed
SELECT 
    b.name as branch_name,
    COUNT(DISTINCT p.id) as active_staff_count,
    SUM(EXTRACT(EPOCH FROM (a.end_time - a.start_time))/3600) as total_booked_hours
FROM appointments a
JOIN branches b ON a.branch_id = b.id
JOIN profiles p ON a.staff_id = p.id
WHERE a.start_time >= CURRENT_DATE
GROUP BY b.name;
`;

const accessControlLogic = `
# Multi-Branch Access Control (FastAPI Dependency)

def verify_branch_access(
    user: User = Depends(get_current_user), 
    target_branch_id: str = Header(None) # Passed by Frontend
):
    """
    Ensures user is allowed to access data for the requested branch.
    """
    
    # 1. Owners & HQ Managers: Access Everything
    if user.role in ['owner', 'hq_manager']:
        return True
        
    # 2. Branch Managers & Staff: Strict Isolation
    if user.role in ['manager', 'staff']:
        if not user.assigned_branch_id:
            raise HTTPException(403, "User not assigned to any branch")
            
        if str(user.assigned_branch_id) != target_branch_id:
             raise HTTPException(403, "Access Denied: You cannot view data for other branches.")
    
    return True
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
            <Store className="text-blue-600" />
            Multi-Branch Architecture
          </h2>
           <p className="text-slate-500 text-sm mt-1">Centralized Reporting, Local Isolation & Transfers</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start">
            <button
                onClick={() => setActiveTab('schema')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'schema' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Network size={16} />
                Data Model
            </button>
            <button
                onClick={() => setActiveTab('access')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'access' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Lock size={16} />
                Access Control
            </button>
             <button
                onClick={() => setActiveTab('ops')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'ops' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Boxes size={16} />
                Ops & Reports
            </button>
        </div>
      </div>

      {activeTab === 'schema' && (
         <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col animate-in slide-in-from-right-4 fade-in duration-300 shadow-2xl">
            <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                <span className="text-xs font-mono text-slate-400 pl-2">branch_schema.sql</span>
                <button 
                    onClick={() => copyToClipboard(branchSchema)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                >
                    {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy SQL'}
                </button>
            </div>
            <div className="flex-1 overflow-auto p-6">
                <pre className="font-mono text-xs md:text-sm text-blue-100 leading-relaxed">
                    {branchSchema}
                </pre>
            </div>
         </div>
      )}

      {activeTab === 'access' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Lock className="text-red-600" />
                    Access Control Strategy
                </h3>
                <p className="text-sm text-slate-600 mb-6">
                    Managing data visibility is crucial. A branch manager in "Nashik Road" must not see the revenue of "College Road" branch, while the Owner sees both.
                </p>
                
                <div className="space-y-4">
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="px-2 py-0.5 bg-slate-800 text-white text-[10px] font-bold uppercase rounded">Owner / HQ</span>
                        </div>
                        <p className="text-xs text-slate-600">
                            <strong>Scope:</strong> Global.<br/>
                            <strong>Filter:</strong> <code>WHERE salon_id = X</code><br/>
                            Can switch dashboard context between "All Branches" and specific Branch.
                        </p>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="px-2 py-0.5 bg-blue-600 text-white text-[10px] font-bold uppercase rounded">Branch Manager</span>
                        </div>
                        <p className="text-xs text-slate-600">
                            <strong>Scope:</strong> Local.<br/>
                            <strong>Filter:</strong> <code>WHERE salon_id = X AND branch_id = Y</code><br/>
                            Middleware enforces that the <code>target_branch_id</code> matches their assignment.
                        </p>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                         <div className="flex items-center gap-2 mb-2">
                            <span className="px-2 py-0.5 bg-green-600 text-white text-[10px] font-bold uppercase rounded">Staff</span>
                        </div>
                        <p className="text-xs text-slate-600">
                            <strong>Scope:</strong> Personal.<br/>
                            <strong>Filter:</strong> <code>WHERE staff_id = Z</code><br/>
                            Typically can only see their own appointments in their current branch.
                        </p>
                    </div>
                </div>
             </div>

             <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                 <div className="bg-slate-950 p-3 border-b border-slate-800">
                    <span className="text-xs font-mono text-slate-400 pl-2">rbac_middleware.py</span>
                </div>
                 <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-yellow-100 leading-relaxed">
                        {accessControlLogic}
                    </pre>
                </div>
             </div>
        </div>
      )}

      {activeTab === 'ops' && (
        <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
            {/* Operational Logic */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Staff Transfer */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <ArrowRightLeft className="text-purple-600" />
                        Staff Transfer Logic
                    </h3>
                    <p className="text-xs text-slate-600 mb-4">
                        Staff often rotate between branches. We cannot just "change" the branch ID because historical appointments must remain linked to the old branch for revenue reporting.
                    </p>
                    <div className="bg-purple-50 p-4 rounded border border-purple-100">
                        <h4 className="font-bold text-purple-800 text-sm">Strategy</h4>
                        <ol className="list-decimal list-inside text-xs text-purple-700 mt-2 space-y-1">
                            <li>Check future appointments in Old Branch.</li>
                            <li>Block conflicting slots in New Branch.</li>
                            <li>Update <code>profiles.branch_id</code> (Current Assignment).</li>
                            <li><strong>Crucial:</strong> Historical <code>appointments</code> table retains the original <code>branch_id</code> snapshot.</li>
                        </ol>
                    </div>
                </div>

                {/* Inventory Transfer */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                     <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Boxes className="text-orange-600" />
                        Inventory Transfer (ITN)
                    </h3>
                    <p className="text-xs text-slate-600 mb-4">
                        Moving stock requires a double-entry ledger approach to prevent "vanishing" inventory.
                    </p>
                     <div className="bg-orange-50 p-4 rounded border border-orange-100">
                        <h4 className="font-bold text-orange-800 text-sm">Workflow</h4>
                        <ol className="list-decimal list-inside text-xs text-orange-700 mt-2 space-y-1">
                            <li>Branch A creates "Transfer Out". Status: <code>in_transit</code>.</li>
                            <li>Stock deducted from Branch A immediately.</li>
                            <li>Branch B inspects physical goods.</li>
                            <li>Branch B clicks "Receive". Stock added to Branch B.</li>
                        </ol>
                    </div>
                </div>
            </div>

            {/* Aggregation SQL */}
            <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                 <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                         <BarChart2 size={14} className="text-slate-400" />
                         <span className="text-xs font-mono text-slate-400 pl-1">hq_aggregation.sql</span>
                    </div>
                    <button 
                        onClick={() => copyToClipboard(aggregationSql)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy SQL'}
                    </button>
                </div>
                 <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-green-200 leading-relaxed">
                        {aggregationSql}
                    </pre>
                </div>
             </div>
        </div>
      )}
    </div>
  );
};