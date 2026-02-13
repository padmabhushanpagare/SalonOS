import React, { useState } from 'react';
import { Users, FileJson, Calculator, Briefcase, Check, Copy, TrendingUp, AlertCircle } from 'lucide-react';

export const StaffView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'rules' | 'engine' | 'schema'>('rules');
  const [copied, setCopied] = useState(false);

  const ruleStructure = `{
  "commission_config": {
    "service_base_pct": 10,       // Base 10% on Services
    "product_base_pct": 5,        // Base 5% on Retail
    "deduct_tax": true,           // Calculate on Ex-Tax amount
    "deduct_product_cost": true,  // Subtract consumables cost first
    
    "tiers": [
      {
        "threshold_amount": 50000,
        "bonus_pct": 2            // +2% if revenue > 50k
      },
      {
        "threshold_amount": 100000,
        "bonus_pct": 5            // +5% if revenue > 100k
      }
    ],

    "target_bonus": {
      "target_amount": 150000,
      "fixed_bonus": 5000         // Flat ₹5000 bonus
    }
  }
}`;

const calcPseudocode = `
def calculate_monthly_payroll(salon_id, staff_id, month_start, month_end):
    # 1. Aggregation (Heavy Query offloaded to Read Replica)
    # Get total service revenue done by staff
    sales_data = db.query("""
        SELECT 
            SUM(price_at_booking) as gross_sales,
            SUM(consumable_cost) as product_costs,
            SUM(gst_amount) as tax
        FROM appointment_services
        WHERE staff_id = :staff_id 
        AND created_at BETWEEN :start AND :end
        AND status = 'completed'
    """)

    # 2. Net Revenue Calculation
    net_revenue = sales_data.gross_sales
    if config.deduct_tax:
        net_revenue -= sales_data.tax
    if config.deduct_product_cost:
        net_revenue -= sales_data.product_costs

    # 3. Apply Base Commission
    commission_earned = net_revenue * (config.service_base_pct / 100)

    # 4. Apply Tiers (Progressive or Flat)
    for tier in config.tiers:
        if net_revenue >= tier.threshold_amount:
            # Add bonus % on entire amount (or tiered slice depending on policy)
            commission_earned += net_revenue * (tier.bonus_pct / 100)

    # 5. Apply Target Bonus
    if net_revenue >= config.target_bonus.target_amount:
        commission_earned += config.target_bonus.fixed_bonus

    # 6. Save Payroll Record
    PayrollLedger.create(
        staff_id=staff_id,
        period=f"{month_start:%Y-%m}",
        total_sales=net_revenue,
        commission_amount=commission_earned,
        status='draft'
    )
`;

const dbSchema = `/* 
  STAFF & PAYROLL SCHEMA 
  Supports flexible JSON-based rules per staff member.
*/

-- 1. Staff Commission Config
-- Stores the rules shown in the JSON tab.
-- Can be set at Salon Level (Global) or Staff Level (Override).
ALTER TABLE profiles ADD COLUMN commission_config JSONB; 

-- 2. Payroll Ledger
-- Stores the final calculated payout for a period.
CREATE TABLE payroll_ledger (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    staff_id UUID REFERENCES profiles(id) NOT NULL,
    
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    
    base_salary DECIMAL(10,2) DEFAULT 0.00,
    
    -- Calculated Metrics
    total_service_revenue DECIMAL(10,2) DEFAULT 0.00,
    total_product_revenue DECIMAL(10,2) DEFAULT 0.00,
    
    commission_earned DECIMAL(10,2) DEFAULT 0.00,
    bonus_earned DECIMAL(10,2) DEFAULT 0.00,
    deductions DECIMAL(10,2) DEFAULT 0.00, -- Advances, Penalties
    
    net_payable DECIMAL(10,2) GENERATED ALWAYS AS (
        base_salary + commission_earned + bonus_earned - deductions
    ) STORED,
    
    status VARCHAR(50) DEFAULT 'draft', -- draft, approved, paid
    generated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Targets (Optional separate tracking)
CREATE TABLE staff_targets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id),
    staff_id UUID REFERENCES profiles(id),
    month DATE NOT NULL, -- e.g., '2023-10-01'
    target_amount DECIMAL(10,2) NOT NULL,
    achieved_amount DECIMAL(10,2) DEFAULT 0.00
);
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
            <Users className="text-blue-600" />
            Staff & Payroll Engine
          </h2>
           <p className="text-slate-500 text-sm mt-1">Flexible Commissions, Tiered Incentives & Payouts</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start">
            <button
                onClick={() => setActiveTab('rules')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'rules' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <FileJson size={16} />
                Rule Structure
            </button>
            <button
                onClick={() => setActiveTab('engine')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'engine' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Calculator size={16} />
                Calculation Logic
            </button>
             <button
                onClick={() => setActiveTab('schema')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'schema' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Briefcase size={16} />
                DB Schema
            </button>
        </div>
      </div>

      {activeTab === 'rules' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Left: Explanation */}
             <div className="space-y-6">
                 <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <TrendingUp className="text-indigo-600" size={20} />
                        Flexible Incentive Models
                    </h3>
                    <p className="text-sm text-slate-600 mb-4">
                        Salons use highly varied commission structures to retain talent. 
                        We use a <strong>JSONB Configuration</strong> column to store these rules, allowing extreme flexibility without altering the database schema for every new policy.
                    </p>
                    
                    <ul className="space-y-4">
                        <li className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                            <h4 className="font-bold text-slate-700 text-sm">Tiered Commission</h4>
                            <p className="text-xs text-slate-600 mt-1">
                                <em>"If you do ₹50k sales, you get 10%. If you cross ₹1L, you get 15% on everything."</em>
                            </p>
                        </li>
                        <li className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                            <h4 className="font-bold text-slate-700 text-sm">Product vs Service</h4>
                            <p className="text-xs text-slate-600 mt-1">
                                Selling a Shampoo bottle usually has a lower commission % than performing a Haircut service.
                            </p>
                        </li>
                        <li className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                            <h4 className="font-bold text-slate-700 text-sm">Cost Deduction</h4>
                            <p className="text-xs text-slate-600 mt-1">
                                Owners often deduct the cost of expensive hair color tubes before calculating the stylist's cut.
                            </p>
                        </li>
                    </ul>
                </div>
             </div>

             {/* Right: JSON Structure */}
             <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">rules_config.json</span>
                    <button 
                        onClick={() => copyToClipboard(ruleStructure)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy JSON'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-purple-200 leading-relaxed">
                        {ruleStructure}
                    </pre>
                </div>
            </div>
        </div>
      )}

      {activeTab === 'engine' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Left Col: Explanations */}
             <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <AlertCircle className="text-amber-500" size={20} />
                        Performance Strategy
                    </h3>
                    <p className="text-sm text-slate-600 mb-4">
                        Calculating payroll for 1,000 salons with 10 staff each involves aggregating millions of appointment records.
                    </p>
                    <div className="space-y-3">
                         <div className="border-l-4 border-blue-500 pl-3">
                             <h4 className="text-xs font-bold text-slate-700">Read Replicas</h4>
                             <p className="text-xs text-slate-500">Run aggregation queries on read-only database nodes to prevent locking the main transactional DB.</p>
                         </div>
                         <div className="border-l-4 border-blue-500 pl-3">
                             <h4 className="text-xs font-bold text-slate-700">Incremental Materialization</h4>
                             <p className="text-xs text-slate-500">Update a <code>daily_sales_stats</code> table nightly, so the monthly payroll query only sums ~30 rows per staff instead of thousands.</p>
                         </div>
                    </div>
                </div>
             </div>

             {/* Right Col: Pseudocode */}
             <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">payroll_job.py</span>
                    <button 
                        onClick={() => copyToClipboard(calcPseudocode)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy Code'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-blue-200 leading-relaxed">
                        {calcPseudocode}
                    </pre>
                </div>
            </div>
        </div>
      )}

       {activeTab === 'schema' && (
         <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col animate-in slide-in-from-right-4 fade-in duration-300 shadow-2xl">
            <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                <span className="text-xs font-mono text-slate-400 pl-2">payroll_schema.sql</span>
                <button 
                    onClick={() => copyToClipboard(dbSchema)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                >
                    {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy SQL'}
                </button>
            </div>
            <div className="flex-1 overflow-auto p-6">
                <pre className="font-mono text-xs md:text-sm text-yellow-100/90 leading-relaxed">
                    {dbSchema}
                </pre>
            </div>
         </div>
      )}
    </div>
  );
};