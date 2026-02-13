import React, { useState } from 'react';
import { CreditCard, ShieldCheck, RefreshCw, Layers, Check, Copy, Database, Code } from 'lucide-react';

export const SubscriptionView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'plans' | 'schema' | 'razorpay' | 'gating'>('plans');
  const [copied, setCopied] = useState(false);

  const subscriptionSchema = `/* 
  SAAS SUBSCRIPTION SCHEMA
  Manages platform revenue, plan limits, and recurring billing.
*/

-- 1. SAAS PLANS
-- Defines the tiers and their specific resource limits.
CREATE TABLE saas_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) NOT NULL, -- 'Starter', 'Pro', 'Enterprise'
    code VARCHAR(50) UNIQUE NOT NULL, -- 'plan_starter_monthly'
    
    -- Pricing
    price_monthly DECIMAL(10,2) NOT NULL,
    price_yearly DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    
    -- Feature Flags & Limits (JSONB for flexibility)
    limits JSONB NOT NULL, 
    /* Example:
       {
         "max_staff": 5,
         "max_branches": 1,
         "whatsapp_api": false,
         "analytics_advanced": false
       }
    */
    
    razorpay_plan_id VARCHAR(100), -- Linked ID in Razorpay Dashboard
    is_active BOOLEAN DEFAULT true
);

-- 2. SUBSCRIPTIONS
-- Links a Salon (Tenant) to a Plan.
CREATE TABLE saas_subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    plan_id UUID REFERENCES saas_plans(id) NOT NULL,
    
    -- Status
    status VARCHAR(20) CHECK (status IN ('trialing', 'active', 'past_due', 'canceled', 'paused')),
    
    -- Razorpay Sync
    razorpay_subscription_id VARCHAR(100) UNIQUE,
    razorpay_customer_id VARCHAR(100),
    
    -- Period Tracking
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    
    -- Cancellation
    cancel_at_period_end BOOLEAN DEFAULT false,
    canceled_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. PLATFORM INVOICES (SaaS Revenue)
-- Records payments made BY the salon TO the platform.
CREATE TABLE saas_invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id),
    subscription_id UUID REFERENCES saas_subscriptions(id),
    
    amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'paid',
    invoice_pdf_url TEXT,
    
    payment_date TIMESTAMPTZ DEFAULT NOW(),
    razorpay_payment_id VARCHAR(100)
);

-- 4. USAGE METRICS (For Gating)
-- Materialized view to quickly check if a salon has hit limits.
CREATE MATERIALIZED VIEW salon_usage_metrics AS
SELECT 
    s.id as salon_id,
    COUNT(DISTINCT p.id) as current_staff_count,
    COUNT(DISTINCT b.id) as current_branch_count
FROM salons s
LEFT JOIN profiles p ON s.id = p.salon_id AND p.deleted_at IS NULL
LEFT JOIN branches b ON s.id = b.salon_id AND b.deleted_at IS NULL
GROUP BY s.id;
`;

  const razorpayWebhook = `
# Razorpay Subscription Webhook Handler
# Handles: charged, halted, cancelled

@router.post("/webhooks/razorpay-saas")
async def saas_webhook(request: Request):
    # 1. Verify Signature
    verify_signature(request)
    data = await request.json()
    event = data.get("event")
    payload = data.get("payload")

    # 2. Handle Subscription Charged (Renewal Success)
    if event == "subscription.charged":
        sub_entity = payload["subscription"]["entity"]
        payment_entity = payload["payment"]["entity"]
        
        # Update DB
        await db.execute("""
            UPDATE saas_subscriptions 
            SET status = 'active',
                current_period_start = :start,
                current_period_end = :end
            WHERE razorpay_subscription_id = :sid
        """, 
        start=ts_to_dt(sub_entity["current_start"]),
        end=ts_to_dt(sub_entity["current_end"]),
        sid=sub_entity["id"])
        
        # Log Invoice
        await create_platform_invoice(sub_entity, payment_entity)

    # 3. Handle Payment Failed / Halted
    elif event == "subscription.halted":
        sub_id = payload["subscription"]["entity"]["id"]
        
        # Mark as past_due (Grace Period Logic)
        await db.execute("""
            UPDATE saas_subscriptions 
            SET status = 'past_due' 
            WHERE razorpay_subscription_id = :sid
        """, sid=sub_id)
        
        # Trigger Email to Salon Owner
        send_dunning_email.delay(sub_id)

    return {"status": "ok"}
`;

  const gatingLogic = `
# Feature Gating Decorator (FastAPI)
# Prevents usage beyond plan limits.

from functools import wraps

def check_plan_limit(limit_key: str):
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # 1. Get Current User Context
            user = kwargs.get('current_user')
            salon_id = user['salon_id']
            
            # 2. Fetch Subscription & Usage (Cached)
            plan = await get_cached_plan(salon_id)
            usage = await get_cached_usage(salon_id)
            
            # 3. Check Limit
            allowed = plan['limits'].get(limit_key, 0)
            current = usage.get(limit_key, 0)
            
            if allowed != -1 and current >= allowed:
                # -1 denotes unlimited
                raise HTTPException(
                    status_code=403,
                    detail=f"Plan limit reached for {limit_key}. Upgrade to add more."
                )
                
            return await func(*args, **kwargs)
        return wrapper
    return decorator

# --- Usage ---

@router.post("/staff")
@check_plan_limit("max_staff")
async def add_staff_member(staff_data: StaffCreate, current_user: dict):
    # This code only runs if the salon is within limits
    return await create_staff(staff_data)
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
            <CreditCard className="text-blue-600" />
            SaaS Subscription Model
          </h2>
           <p className="text-slate-500 text-sm mt-1">Monetization, Plan Limits & Recurring Billing</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start overflow-x-auto max-w-full">
            <button
                onClick={() => setActiveTab('plans')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'plans' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Layers size={16} />
                Plan Structure
            </button>
            <button
                onClick={() => setActiveTab('schema')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'schema' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Database size={16} />
                DB Schema
            </button>
             <button
                onClick={() => setActiveTab('razorpay')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'razorpay' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <RefreshCw size={16} />
                Razorpay Sync
            </button>
            <button
                onClick={() => setActiveTab('gating')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'gating' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <ShieldCheck size={16} />
                Feature Gating
            </button>
        </div>
      </div>

      {activeTab === 'plans' && (
        <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Starter */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-slate-400"></div>
                    <h3 className="text-xl font-bold text-slate-800">Starter</h3>
                    <div className="mt-2 flex items-baseline gap-1">
                        <span className="text-2xl font-bold text-slate-900">₹999</span>
                        <span className="text-sm text-slate-500">/mo</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-2 pb-4 border-b border-slate-100">For independent stylists & small studios.</p>
                    <ul className="mt-4 space-y-3">
                        <li className="flex items-center gap-2 text-sm text-slate-600"><Check size={14} className="text-green-500" /> 1 Branch</li>
                        <li className="flex items-center gap-2 text-sm text-slate-600"><Check size={14} className="text-green-500" /> Up to 5 Staff</li>
                        <li className="flex items-center gap-2 text-sm text-slate-600"><Check size={14} className="text-green-500" /> Basic Booking</li>
                        <li className="flex items-center gap-2 text-sm text-slate-400"><Check size={14} className="text-slate-300" /> No WhatsApp API</li>
                    </ul>
                </div>

                {/* Pro */}
                <div className="bg-white border-2 border-blue-600 rounded-xl p-6 shadow-lg relative transform scale-105 z-10">
                    <div className="absolute top-0 center bg-blue-600 text-white text-[10px] font-bold px-2 py-1 rounded-b">MOST POPULAR</div>
                    <h3 className="text-xl font-bold text-slate-800 mt-2">Pro</h3>
                    <div className="mt-2 flex items-baseline gap-1">
                        <span className="text-2xl font-bold text-slate-900">₹2,499</span>
                        <span className="text-sm text-slate-500">/mo</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-2 pb-4 border-b border-slate-100">For growing brands & multi-outlets.</p>
                    <ul className="mt-4 space-y-3">
                        <li className="flex items-center gap-2 text-sm text-slate-800 font-medium"><Check size={14} className="text-blue-500" /> Up to 3 Branches</li>
                        <li className="flex items-center gap-2 text-sm text-slate-800 font-medium"><Check size={14} className="text-blue-500" /> Unlimited Staff</li>
                        <li className="flex items-center gap-2 text-sm text-slate-800 font-medium"><Check size={14} className="text-blue-500" /> WhatsApp Integration</li>
                        <li className="flex items-center gap-2 text-sm text-slate-800 font-medium"><Check size={14} className="text-blue-500" /> Inventory Tracking</li>
                    </ul>
                </div>

                {/* Enterprise */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm text-slate-300">
                    <h3 className="text-xl font-bold text-white">Enterprise</h3>
                    <div className="mt-2 flex items-baseline gap-1">
                        <span className="text-2xl font-bold text-white">Custom</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-2 pb-4 border-b border-slate-700">For large chains & franchises.</p>
                    <ul className="mt-4 space-y-3">
                        <li className="flex items-center gap-2 text-sm text-slate-300"><Check size={14} className="text-emerald-400" /> Unlimited Branches</li>
                        <li className="flex items-center gap-2 text-sm text-slate-300"><Check size={14} className="text-emerald-400" /> Dedicated Account Mgr</li>
                        <li className="flex items-center gap-2 text-sm text-slate-300"><Check size={14} className="text-emerald-400" /> Custom Analytics</li>
                        <li className="flex items-center gap-2 text-sm text-slate-300"><Check size={14} className="text-emerald-400" /> API Access</li>
                    </ul>
                </div>
             </div>

             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mt-6">
                <h3 className="font-bold text-slate-800 mb-4">Trial & Downgrade Logic</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                            <span className="w-6 h-6 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-xs">1</span>
                            14-Day Free Trial
                        </div>
                        <p className="text-xs text-slate-600 pl-8">
                            Every new tenant starts on a "Pro Trial". No credit card required. 
                            If they don't subscribe by day 14, account enters <code>restricted</code> mode (Read-only access).
                        </p>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                            <span className="w-6 h-6 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-xs">2</span>
                            Churn Management
                        </div>
                        <p className="text-xs text-slate-600 pl-8">
                            If payment fails, we retry 3 times over 5 days (Razorpay Smart Retry). 
                            On final failure, status becomes <code>past_due</code>. Dashboard shows a blocking payment modal. Data is retained for 90 days.
                        </p>
                    </div>
                </div>
             </div>
        </div>
      )}

      {activeTab === 'schema' && (
         <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col animate-in slide-in-from-right-4 fade-in duration-300 shadow-2xl">
            <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                <span className="text-xs font-mono text-slate-400 pl-2">saas_schema.sql</span>
                <button 
                    onClick={() => copyToClipboard(subscriptionSchema)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                >
                    {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy SQL'}
                </button>
            </div>
            <div className="flex-1 overflow-auto p-6">
                <pre className="font-mono text-xs md:text-sm text-blue-100 leading-relaxed">
                    {subscriptionSchema}
                </pre>
            </div>
         </div>
      )}

      {activeTab === 'razorpay' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <RefreshCw className="text-indigo-600" />
                    Subscription Lifecycle
                </h3>
                <p className="text-sm text-slate-600 mb-6">
                    Unlike one-time payments, subscriptions require state synchronization between Razorpay and our DB.
                </p>
                
                <div className="space-y-4">
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <div className="text-xs font-bold text-slate-500 uppercase mb-2">Creation Flow</div>
                        <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1">
                            <li>Frontend requests Plan ID.</li>
                            <li>Backend calls Razorpay API: <code>subscriptions.create</code>.</li>
                            <li>Returns <code>sub_id</code> to Frontend.</li>
                            <li>User completes Auto-Pay auth on Razorpay Checkout.</li>
                        </ol>
                    </div>

                     <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <div className="text-xs font-bold text-slate-500 uppercase mb-2">Renewal Flow</div>
                        <ul className="text-xs text-slate-600 space-y-1">
                            <li>Razorpay auto-debits customer on due date.</li>
                            <li>Webhook <code>subscription.charged</code> sent to backend.</li>
                            <li>Backend extends <code>current_period_end</code>.</li>
                        </ul>
                    </div>
                </div>
             </div>

             <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                 <div className="bg-slate-950 p-3 border-b border-slate-800">
                    <span className="text-xs font-mono text-slate-400 pl-2">webhook_handler.py</span>
                </div>
                 <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-yellow-100 leading-relaxed">
                        {razorpayWebhook}
                    </pre>
                </div>
             </div>
        </div>
      )}

      {activeTab === 'gating' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <ShieldCheck className="text-emerald-600" />
                    Middleware Enforcement
                </h3>
                <p className="text-sm text-slate-600 mb-6">
                    We don't just check the plan name. We check the specific **limits** stored in the JSONB column. 
                    This allows us to create custom plans or "Add-on" packs (e.g., +5 Staff Pack) easily without changing code.
                </p>
                
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <h4 className="font-bold text-slate-700 text-sm mb-2">Why Decorators?</h4>
                    <p className="text-xs text-slate-600">
                        Using a Python decorator <code>@check_limit</code> keeps the business logic clean. 
                        The route handler doesn't need to know about billing limits; it just handles the creation if allowed.
                    </p>
                </div>
             </div>

             <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                 <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">gating.py</span>
                    <button 
                        onClick={() => copyToClipboard(gatingLogic)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy Code'}
                    </button>
                </div>
                 <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-purple-200 leading-relaxed">
                        {gatingLogic}
                    </pre>
                </div>
             </div>
        </div>
      )}
    </div>
  );
};