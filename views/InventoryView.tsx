import React, { useState } from 'react';
import { Package, GitMerge, AlertOctagon, Zap, Copy, Check, Database, Activity } from 'lucide-react';

export const InventoryView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'schema' | 'logic' | 'optimize'>('schema');
  const [copied, setCopied] = useState(false);

  const inventorySchema = `/* 
  INVENTORY & CONSUMPTION SCHEMA 
  Handles FIFO expiry tracking and Service-to-Product mapping.
*/

-- 1. Service Consumption Map
-- Defines recipe: "Hair Spa" uses "50ml L'Oreal Cream"
CREATE TABLE service_consumables (
    service_id UUID REFERENCES services(id),
    product_id UUID REFERENCES products(id),
    quantity DECIMAL(10,2) NOT NULL, -- e.g., 50.00
    unit VARCHAR(20) DEFAULT 'ml',   -- ml, gm, count
    PRIMARY KEY (service_id, product_id)
);

-- 2. Product Batches (Expiry Tracking)
-- Stocks are tracked by batch to enforce FIFO (First In, First Out)
CREATE TABLE product_batches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    product_id UUID REFERENCES products(id) NOT NULL,
    batch_code VARCHAR(50),
    expiry_date DATE,
    initial_qty DECIMAL(10,2) NOT NULL,
    current_qty DECIMAL(10,2) NOT NULL,
    cost_price_per_unit DECIMAL(10,2), -- Capture cost at purchase time
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_batch_expiry ON product_batches(product_id, expiry_date ASC);

-- 3. Stock Ledger (Audit Trail)
-- Immutable log of every stock movement (In, Out, Adjusted)
CREATE TABLE stock_ledger (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    product_id UUID REFERENCES products(id) NOT NULL,
    batch_id UUID REFERENCES product_batches(id),
    transaction_type VARCHAR(20) CHECK (transaction_type IN ('purchase', 'consumption', 'adjustment', 'return')),
    quantity_change DECIMAL(10,2) NOT NULL, -- Positive for IN, Negative for OUT
    reference_id UUID, -- Invoice ID or PO ID
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Vendor Ledger
CREATE TABLE vendor_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    vendor_id UUID REFERENCES vendors(id) NOT NULL,
    total_amount DECIMAL(10,2),
    status VARCHAR(20) DEFAULT 'pending', -- pending, received
    created_at TIMESTAMPTZ DEFAULT NOW()
);
`;

const deductionLogic = `
# Inventory Worker Logic (Python/Celery)
# Triggered via Event: 'invoice.paid'

def process_inventory_deduction(invoice_id, salon_id):
    # 1. Get services performed in this invoice
    services = db.get_invoice_items(invoice_id)
    
    for svc in services:
        # 2. Get recipe (What products does this service use?)
        consumables = db.query("""
            SELECT product_id, quantity 
            FROM service_consumables 
            WHERE service_id = :sid
        """, sid=svc.service_id)
        
        for item in consumables:
            qty_needed = item.quantity
            
            # 3. FIFO Logic: Fetch batches ordered by expiry (earliest first)
            batches = db.query("""
                SELECT id, current_qty 
                FROM product_batches 
                WHERE product_id = :pid AND current_qty > 0 
                ORDER BY expiry_date ASC
            """, pid=item.product_id)
            
            for batch in batches:
                if qty_needed <= 0:
                    break
                    
                deduct_amt = min(batch.current_qty, qty_needed)
                
                # Update Batch
                db.execute("""
                    UPDATE product_batches 
                    SET current_qty = current_qty - :amt 
                    WHERE id = :bid
                """, amt=deduct_amt, bid=batch.id)
                
                # Write to Ledger
                db.execute("""
                    INSERT INTO stock_ledger (salon_id, product_id, batch_id, transaction_type, quantity_change, reference_id)
                    VALUES (:sid, :pid, :bid, 'consumption', :change, :ref)
                """, sid=salon_id, pid=item.product_id, bid=batch.id, change=-deduct_amt, ref=invoice_id)
                
                qty_needed -= deduct_amt
            
            # 4. Check Low Stock Threshold
            total_stock = db.get_total_stock(item.product_id)
            threshold = db.get_product_threshold(item.product_id)
            
            if total_stock < threshold:
                send_low_stock_alert.delay(salon_id, item.product_id)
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
            <Package className="text-blue-600" />
            Inventory & Stock
          </h2>
           <p className="text-slate-500 text-sm mt-1">Consumption Logic, FIFO Batches & Auto-Reordering</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start">
            <button
                onClick={() => setActiveTab('schema')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'schema' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Database size={16} />
                Data Model
            </button>
            <button
                onClick={() => setActiveTab('logic')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'logic' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <GitMerge size={16} />
                Deduction Logic
            </button>
             <button
                onClick={() => setActiveTab('optimize')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'optimize' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Zap size={16} />
                Optimization
            </button>
        </div>
      </div>

      {activeTab === 'schema' && (
         <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col animate-in slide-in-from-right-4 fade-in duration-300 shadow-2xl">
            <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                <span className="text-xs font-mono text-slate-400 pl-2">inventory_schema.sql</span>
                <button 
                    onClick={() => copyToClipboard(inventorySchema)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                >
                    {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy SQL'}
                </button>
            </div>
            <div className="flex-1 overflow-auto p-6">
                <pre className="font-mono text-xs md:text-sm text-yellow-100/90 leading-relaxed">
                    {inventorySchema}
                </pre>
            </div>
         </div>
      )}

      {activeTab === 'logic' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Left: Logic Explanation */}
             <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <AlertOctagon className="text-indigo-600" size={20} />
                        FIFO Strategy
                    </h3>
                    <p className="text-sm text-slate-600 mb-4">
                        Salons deal with perishable chemicals (hair colors, developers). Tracking expiry is critical.
                    </p>
                    <div className="bg-slate-50 p-3 rounded border border-slate-100">
                         <h4 className="font-bold text-slate-700 text-sm mb-2">Scenario</h4>
                         <p className="text-xs text-slate-600">
                            <strong>Service:</strong> Hair Spa (needs 50ml Cream)<br/>
                            <strong>Batch A:</strong> 20ml left (Expires Jan)<br/>
                            <strong>Batch B:</strong> 100ml left (Expires Mar)<br/><br/>
                            <strong>Result:</strong> Consume 20ml from A (Empty it), then 30ml from B.
                         </p>
                    </div>
                </div>
             </div>

             {/* Right: Code */}
             <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">inventory_worker.py</span>
                    <button 
                        onClick={() => copyToClipboard(deductionLogic)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy Code'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-blue-200 leading-relaxed">
                        {deductionLogic}
                    </pre>
                </div>
            </div>
        </div>
      )}

      {activeTab === 'optimize' && (
        <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Zap className="text-amber-500" />
                    Optimization & Edge Cases
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                         <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                             <h4 className="font-bold text-slate-800 text-sm mb-1">Async Processing</h4>
                             <p className="text-xs text-slate-600">
                                Inventory deduction is NOT critical to the payment success. We offload it to a background worker queue. 
                                The invoice is generated instantly; stock updates happen ~500ms later. This keeps the checkout UI snappy.
                             </p>
                         </div>
                         <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                             <h4 className="font-bold text-slate-800 text-sm mb-1">Negative Stock Handling</h4>
                             <p className="text-xs text-slate-600">
                                If physical stock usage was not recorded (forgotten entry), the system allows stock to go negative temporarily but flags it for "Stock Audit". 
                                Blocking billing due to system stock mismatch causes operational chaos.
                             </p>
                         </div>
                    </div>
                    
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                        <div className="flex items-center gap-2 mb-3">
                            <Activity className="text-green-600" size={16} />
                            <h4 className="font-bold text-slate-800 text-sm">Unit Conversion</h4>
                        </div>
                        <p className="text-xs text-slate-600 mb-2">
                            A major complexity in salons is unit mismatch. 
                            <br/>- Purchased: <strong>5 Liter</strong> Can
                            <br/>- Consumed: <strong>30 Milliliters</strong> per service
                        </p>
                        <p className="text-xs text-slate-600">
                            <strong>Strategy:</strong> Convert everything to the <em>smallest atomic unit</em> (ml, gm) at the time of Purchase Entry (GRN).
                            <br/><code className="bg-slate-200 px-1 rounded text-[10px]">5L -> 5000ml stored in DB</code>
                        </p>
                    </div>
                </div>
             </div>
        </div>
      )}
    </div>
  );
};