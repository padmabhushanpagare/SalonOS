import React, { useState } from 'react';
import { HeartHandshake, Bot, Database, BarChart3, MessageCircle, Gift, Copy, Check } from 'lucide-react';

export const CRMView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'schema' | 'scoring' | 'automation'>('schema');
  const [copied, setCopied] = useState(false);

  const crmSchema = `/* 
  CRM & LOYALTY SCHEMA 
  Supports points, tiers, and campaign logs.
*/

-- 1. Enhance Customer Profile
ALTER TABLE customers ADD COLUMN dob DATE;
ALTER TABLE customers ADD COLUMN anniversary DATE;
ALTER TABLE customers ADD COLUMN current_tier VARCHAR(50) DEFAULT 'BRONZE';
ALTER TABLE customers ADD COLUMN total_spend DECIMAL(10,2) DEFAULT 0.00;
ALTER TABLE customers ADD COLUMN loyalty_points INTEGER DEFAULT 0;
ALTER TABLE customers ADD COLUMN last_visit_date DATE;
ALTER TABLE customers ADD COLUMN preferred_staff_id UUID REFERENCES profiles(id);

-- 2. Loyalty Rules (Per Salon)
CREATE TABLE loyalty_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    tier_name VARCHAR(50) NOT NULL, -- Bronze, Silver, Gold
    min_spend DECIMAL(10,2) NOT NULL, -- Threshold to reach this tier
    points_multiplier DECIMAL(3,2) DEFAULT 1.0, -- 1.5x points for Gold
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Points Ledger (Audit Trail)
-- Tracks every point addition/redemption
CREATE TABLE points_ledger (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    customer_id UUID REFERENCES customers(id) NOT NULL,
    points INTEGER NOT NULL, -- Positive (Earned) or Negative (Redeemed)
    transaction_type VARCHAR(50), -- 'service_earned', 'redemption', 'manual_adjustment'
    reference_id UUID, -- Invoice ID
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Campaign Automation
CREATE TABLE automated_campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    trigger_type VARCHAR(50), -- 'birthday', 'anniversary', 'rebooking_reminder'
    days_offset INTEGER DEFAULT 0, -- 0 for same day, -7 for week before
    message_template TEXT,
    is_active BOOLEAN DEFAULT true
);

-- 5. Message Logs
CREATE TABLE message_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id),
    customer_id UUID REFERENCES customers(id),
    campaign_id UUID REFERENCES automated_campaigns(id),
    channel VARCHAR(20) DEFAULT 'whatsapp',
    status VARCHAR(20), -- 'sent', 'delivered', 'read', 'failed'
    sent_at TIMESTAMPTZ DEFAULT NOW()
);
`;

const scoringLogic = `
# Customer Scoring & Tier Upgrade Logic (Python)
# Triggered periodically or after Invoice Payment

def update_customer_score(customer_id, salon_id):
    # 1. Calculate RFM Metrics
    stats = db.query("""
        SELECT 
            COUNT(id) as frequency,
            SUM(total_amount) as monetary,
            MAX(start_time) as last_visit
        FROM appointments 
        WHERE customer_id = :cid AND status = 'completed'
    """, cid=customer_id)
    
    # 2. Update Customer Aggregate Fields
    customer = db.get_customer(customer_id)
    customer.total_spend = stats.monetary
    customer.last_visit_date = stats.last_visit
    
    # 3. Determine Tier
    # Fetch tiers ordered by spend threshold descending
    tiers = db.query("SELECT * FROM loyalty_rules WHERE salon_id = :sid ORDER BY min_spend DESC", sid=salon_id)
    
    new_tier = 'BRONZE'
    for tier in tiers:
        if customer.total_spend >= tier.min_spend:
            new_tier = tier.tier_name
            break
            
    # 4. Apply Tier Upgrade if changed
    if customer.current_tier != new_tier:
        old_tier = customer.current_tier
        customer.current_tier = new_tier
        
        # Send Congratulatory WhatsApp
        send_whatsapp_message.delay(
            customer.phone, 
            f"Congratulations! You've been upgraded to {new_tier} status at GlamSalon. Enjoy {tier.points_multiplier}x points on next visit!"
        )
    
    customer.save()
`;

const automationLogic = `
# Celery Beat Task: Daily Automation Runner (9:00 AM)

@app.task
def run_daily_automations():
    today = date.today()
    
    # --- 1. Birthday Automation ---
    # Find customers with birthday today
    birthdays = db.query("""
        SELECT id, phone, first_name 
        FROM customers 
        WHERE EXTRACT(MONTH FROM dob) = :month 
        AND EXTRACT(DAY FROM dob) = :day
    """, month=today.month, day=today.day)
    
    for user in birthdays:
        # Check if coupon already sent this year
        if not has_sent_campaign(user.id, 'birthday', year=today.year):
            send_whatsapp_template(
                user.phone, 
                "birthday_offer", 
                {"name": user.first_name, "discount": "20%"}
            )
            log_campaign(user.id, 'birthday')

    # --- 2. Smart Rebooking Reminder ---
    # Find customers who visited 45 days ago (Avg Haircut Cycle)
    # AND have no future booking
    cutoff_date = today - timedelta(days=45)
    
    drift_customers = db.query("""
        SELECT c.id, c.phone, c.first_name, s.name as last_service
        FROM customers c
        JOIN appointments a ON c.id = a.customer_id
        JOIN appointment_services aps ON a.id = aps.appointment_id
        JOIN services s ON aps.service_id = s.id
        WHERE a.start_time::date = :cutoff
        AND s.category = 'Hair' -- Only target recurring services
        AND NOT EXISTS (
            SELECT 1 FROM appointments future 
            WHERE future.customer_id = c.id 
            AND future.start_time > NOW()
        )
    """, cutoff=cutoff_date)
    
    for user in drift_customers:
        send_whatsapp_template(
            user.phone,
            "rebooking_nudge",
            {"name": user.first_name, "service": user.last_service}
        )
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
            <HeartHandshake className="text-blue-600" />
            CRM & Loyalty
          </h2>
           <p className="text-slate-500 text-sm mt-1">Retention Automation & Customer Scoring</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start">
            <button
                onClick={() => setActiveTab('schema')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'schema' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Database size={16} />
                Schema
            </button>
            <button
                onClick={() => setActiveTab('scoring')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'scoring' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <BarChart3 size={16} />
                Scoring Logic
            </button>
             <button
                onClick={() => setActiveTab('automation')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'automation' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Bot size={16} />
                Automation
            </button>
        </div>
      </div>

      {activeTab === 'schema' && (
         <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col animate-in slide-in-from-right-4 fade-in duration-300 shadow-2xl">
            <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                <span className="text-xs font-mono text-slate-400 pl-2">crm_schema.sql</span>
                <button 
                    onClick={() => copyToClipboard(crmSchema)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                >
                    {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy SQL'}
                </button>
            </div>
            <div className="flex-1 overflow-auto p-6">
                <pre className="font-mono text-xs md:text-sm text-yellow-100/90 leading-relaxed">
                    {crmSchema}
                </pre>
            </div>
         </div>
      )}

      {activeTab === 'scoring' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Left: Logic Explanation */}
             <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <BarChart3 className="text-indigo-600" size={20} />
                        RFM Model
                    </h3>
                    <p className="text-sm text-slate-600 mb-4">
                        We calculate tiers dynamically based on <strong>Total Spend</strong> (Monetary).
                    </p>
                    <div className="space-y-3">
                         <div className="bg-amber-50 p-3 rounded border border-amber-100">
                             <h4 className="font-bold text-amber-800 text-xs uppercase mb-1">Gold Tier</h4>
                             <p className="text-xs text-slate-600">Spend &gt; ₹50,000</p>
                             <p className="text-[10px] text-slate-500 mt-1">Benefit: 1.5x Points</p>
                         </div>
                         <div className="bg-slate-50 p-3 rounded border border-slate-100">
                             <h4 className="font-bold text-slate-700 text-xs uppercase mb-1">Silver Tier</h4>
                             <p className="text-xs text-slate-600">Spend &gt; ₹20,000</p>
                             <p className="text-[10px] text-slate-500 mt-1">Benefit: 1.2x Points</p>
                         </div>
                    </div>
                </div>
             </div>

             {/* Right: Code */}
             <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">tier_worker.py</span>
                    <button 
                        onClick={() => copyToClipboard(scoringLogic)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy Code'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-blue-200 leading-relaxed">
                        {scoringLogic}
                    </pre>
                </div>
            </div>
        </div>
      )}

      {activeTab === 'automation' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <MessageCircle className="text-green-600" />
                    WhatsApp Triggers
                </h3>
                <p className="text-sm text-slate-600 mb-6">
                    The system runs a daily cron job to identify customers eligible for engagement.
                </p>
                
                <div className="space-y-6">
                    <div className="flex items-start gap-4">
                        <div className="p-2 bg-pink-100 rounded-lg text-pink-600">
                            <Gift size={20} />
                        </div>
                        <div>
                            <h4 className="font-bold text-slate-800 text-sm">Birthday Bot</h4>
                            <p className="text-xs text-slate-600 mt-1">
                                Checks <code className="bg-slate-100 px-1 rounded">dob</code> match. Sends unique QR code for discount valid for 7 days.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-start gap-4">
                        <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                            <Bot size={20} />
                        </div>
                        <div>
                            <h4 className="font-bold text-slate-800 text-sm">Churn Prevention</h4>
                            <p className="text-xs text-slate-600 mt-1">
                                Identifies customers who haven't visited in 45 days (avg hair cycle). Sends a "We miss you" nudge with a stylist recommendation based on <code className="bg-slate-100 px-1 rounded">preferred_staff_id</code>.
                            </p>
                        </div>
                    </div>
                </div>
             </div>

             <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                 <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">automation_tasks.py</span>
                    <button 
                        onClick={() => copyToClipboard(automationLogic)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy'}
                    </button>
                </div>
                 <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-green-200 leading-relaxed">
                        {automationLogic}
                    </pre>
                </div>
             </div>
        </div>
      )}
    </div>
  );
};