import React, { useState } from 'react';
import { Database, Table, ShieldCheck, Key, FileCode, Copy, Check, Lock, UserCheck, Zap, Server, RefreshCw } from 'lucide-react';

export const DatabaseView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'strategy' | 'schema' | 'rls' | 'redis'>('strategy');
  const [copied, setCopied] = useState(false);

  const sqlSchema = `/* 
  SALON OS - PRODUCTION DATABASE SCHEMA 
  PostgreSQL 15+ (Supabase)
  
  Conventions:
  - UUIDs for all primary keys
  - TIMESTAMPTZ for all dates (timezone aware)
  - Soft Deletes (deleted_at) for critical data
  - RLS Policies using 'salon_id'
*/

-- EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. TENANTS (Salons)
-- The root entity. All other tables reference this for isolation.
CREATE TABLE salons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    subscription_plan VARCHAR(50) DEFAULT 'basic', -- basic, pro, enterprise
    gstin VARCHAR(15), -- India GST Number
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- 2. BRANCHES
-- Multi-branch support.
CREATE TABLE branches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(255) NOT NULL,
    address TEXT,
    city VARCHAR(100),
    phone VARCHAR(20),
    is_main_branch BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_branches_salon ON branches(salon_id);

-- 3. USERS (Staff/RBAC)
-- Links to Supabase Auth.
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    branch_id UUID REFERENCES branches(id), -- Nullable (Owner sees all)
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) CHECK (role IN ('owner', 'manager', 'stylist', 'staff')),
    commission_pct DECIMAL(5,2) DEFAULT 0.00,
    phone VARCHAR(15),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_profiles_salon ON profiles(salon_id);

-- 4. CUSTOMERS (CRM)
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(15) NOT NULL,
    email VARCHAR(255),
    loyalty_points INTEGER DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(salon_id, phone) -- Prevent duplicate customers per salon
);
CREATE INDEX idx_customers_search ON customers(salon_id, phone);

-- 5. SERVICES
CREATE TABLE services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100),
    duration_mins INTEGER NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    gst_rate DECIMAL(5,2) DEFAULT 18.00,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- 6. APPOINTMENTS
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    branch_id UUID REFERENCES branches(id) NOT NULL,
    customer_id UUID REFERENCES customers(id) NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    status VARCHAR(50) CHECK (status IN ('scheduled', 'confirmed', 'completed', 'cancelled', 'no_show')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_appt_range ON appointments(salon_id, start_time, end_time);

-- 7. APPOINTMENT ITEMS (Junction)
CREATE TABLE appointment_services (
    appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
    service_id UUID REFERENCES services(id),
    staff_id UUID REFERENCES profiles(id),
    price_at_booking DECIMAL(10,2) NOT NULL, -- Snapshot price
    commission_amount DECIMAL(10,2) DEFAULT 0.00,
    PRIMARY KEY (appointment_id, service_id)
);

-- 8. INVENTORY: VENDORS & PRODUCTS
CREATE TABLE vendors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    name VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(20),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    vendor_id UUID REFERENCES vendors(id),
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(50),
    stock_qty INTEGER DEFAULT 0,
    alert_threshold INTEGER DEFAULT 5,
    cost_price DECIMAL(10,2),
    selling_price DECIMAL(10,2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. INVOICES
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id) NOT NULL,
    appointment_id UUID REFERENCES appointments(id),
    total_amount DECIMAL(10,2) NOT NULL,
    gst_amount DECIMAL(10,2) NOT NULL,
    payment_mode VARCHAR(20) DEFAULT 'cash',
    generated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. AUDIT LOGS
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_id UUID REFERENCES salons(id),
    user_id UUID REFERENCES profiles(id),
    action VARCHAR(255) NOT NULL,
    table_name VARCHAR(50),
    record_id UUID,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- RLS ENFORCEMENT EXAMPLE
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Salon Isolation" ON appointments
    USING (salon_id = (auth.jwt() ->> 'salon_id')::uuid);
`;

  const rlsPolicies = `/*
  SUPABASE ROW LEVEL SECURITY (RLS) POLICIES
  
  Authentication Context:
  - auth.uid() : Current User ID
  - auth.jwt() : JSON Web Token containing custom claims
*/

-- 1. HELPER FUNCTION
-- Extracts salon_id from JWT for cleaner policies
CREATE OR REPLACE FUNCTION auth.salon_id() RETURNS uuid AS $$
  SELECT (auth.jwt() -> 'app_metadata' ->> 'salon_id')::uuid;
$$ LANGUAGE sql STABLE;

-- Extracts role from JWT
CREATE OR REPLACE FUNCTION auth.role() RETURNS text AS $$
  SELECT (auth.jwt() -> 'app_metadata' ->> 'role');
$$ LANGUAGE sql STABLE;


-- 2. TENANT ISOLATION (Base Rule)
-- Applied to: customers, services, products, vendors
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant Isolation: View" ON customers
FOR SELECT USING ( salon_id = auth.salon_id() );

CREATE POLICY "Tenant Isolation: Modify" ON customers
FOR ALL USING ( salon_id = auth.salon_id() );


-- 3. ROLE-BASED ACCESS: APPOINTMENTS
-- Goal: Owners/Managers see all. Staff see only their assignments.
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "RBAC: Appointments Select" ON appointments
FOR SELECT
USING (
  salon_id = auth.salon_id()
  AND (
    -- Condition 1: High level roles see all
    auth.role() IN ('owner', 'manager')
    OR
    -- Condition 2: Staff see their own jobs
    (auth.role() = 'staff' AND EXISTS (
      SELECT 1 FROM appointment_services aps 
      WHERE aps.appointment_id = id 
      AND aps.staff_id = auth.uid()
    ))
  )
);


-- 4. STAFF PROFILES
-- Everyone can see colleagues in same salon.
-- Only Owners can edit profiles (salary, commission).
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View Colleagues" ON profiles
FOR SELECT USING ( salon_id = auth.salon_id() );

CREATE POLICY "Owner Manage Profiles" ON profiles
FOR ALL USING ( 
  salon_id = auth.salon_id() 
  AND auth.role() = 'owner' 
);


-- 5. BILLING/INVOICES
-- Sensitive data: Only Owner and Manager.
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Restricted Financials" ON invoices
FOR ALL USING (
  salon_id = auth.salon_id()
  AND auth.role() IN ('owner', 'manager')
);
`;

const redisImplementation = `
# app/core/cache.py
import redis
import json
from functools import wraps
from fastapi import HTTPException
from fastapi.encoders import jsonable_encoder

# Initialize Redis Connection Pool
redis_pool = redis.ConnectionPool.from_url("redis://localhost:6379", decode_responses=True)
redis_client = redis.Redis(connection_pool=redis_pool)

class CacheKeys:
    @staticmethod
    def dashboard(salon_id: str):
        return f"salon:{salon_id}:dashboard:stats"
    
    @staticmethod
    def services(salon_id: str):
        return f"salon:{salon_id}:services:catalog"
        
    @staticmethod
    def staff_perf(salon_id: str, staff_id: str):
        return f"salon:{salon_id}:staff:{staff_id}:perf"

def cache_response(ttl_seconds: int, key_builder: callable):
    """
    Decorator for FastAPI routes.
    Automatically handles checking and setting Redis cache.
    """
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # 1. Context Extraction
            user = kwargs.get('current_user')
            salon_id = str(user.salon_id)
            
            # 2. Key Generation
            cache_key = key_builder(salon_id, *args, **kwargs)
            
            # 3. Read Strategy
            cached_data = redis_client.get(cache_key)
            if cached_data:
                return json.loads(cached_data)
            
            # 4. DB Hit
            response = await func(*args, **kwargs)
            
            # 5. Write Strategy
            serialized = json.dumps(jsonable_encoder(response))
            redis_client.setex(cache_key, ttl_seconds, serialized)
            
            return response
        return wrapper
    return decorator

class DistributedLock:
    """
    Prevents race conditions (e.g., 2 staff booking same slot).
    Uses Redis SETNX pattern (Redlock).
    """
    def __init__(self, resource_key: str, ttl_ms=2000):
        self.lock_key = f"lock:{resource_key}"
        self.ttl_ms = ttl_ms
        self.acquired = False

    def __enter__(self):
        # Try to acquire lock
        is_locked = redis_client.set(
            self.lock_key, "LOCKED", 
            nx=True, 
            px=self.ttl_ms
        )
        if not is_locked:
            raise HTTPException(409, "Resource is currently busy. Please retry.")
        self.acquired = True
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        if self.acquired:
            redis_client.delete(self.lock_key)

# --- USAGE IN ROUTER ---

@router.get("/services")
@cache_response(ttl_seconds=86400, key_builder=lambda sid, **kw: CacheKeys.services(sid))
async def get_services(current_user: User = Depends(get_current_user)):
    return db.query(Service).filter_by(salon_id=current_user.salon_id).all()

@router.post("/appointments")
async def create_booking(data: BookingData):
    # Lock the specific resource (Staff) for the time slot
    lock_key = f"{data.staff_id}:{data.start_time}"
    
    with DistributedLock(lock_key):
        # Safe to check DB and book now
        check_availability(data)
        return create_appointment(data)
`;

const jwtStructure = `{
  "sub": "d7b... (User UUID)",
  "email": "owner@glamsalon.com",
  "app_metadata": {
    "provider": "email",
    "salon_id": "a1b2... (Tenant UUID)",
    "role": "owner",
    "branch_id": null
  },
  "user_metadata": {
    "full_name": "Jane Doe"
  }
}`;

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
            <Database className="text-blue-600" />
            Data Layer
          </h2>
           <p className="text-slate-500 text-sm mt-1">PostgreSQL Schema, RLS Security & Redis Caching</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start overflow-x-auto max-w-full">
            <button
                onClick={() => setActiveTab('strategy')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all whitespace-nowrap ${activeTab === 'strategy' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                Isolation Strategy
            </button>
            <button
                onClick={() => setActiveTab('schema')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'schema' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <FileCode size={16} />
                Schema
            </button>
            <button
                onClick={() => setActiveTab('rls')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'rls' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <ShieldCheck size={16} />
                Security & RLS
            </button>
            <button
                onClick={() => setActiveTab('redis')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'redis' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Zap size={16} />
                Redis & Caching
            </button>
        </div>
      </div>

      {activeTab === 'strategy' && (
        <div className="space-y-8 animate-in slide-in-from-right-4 fade-in duration-300">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                    <ShieldCheck className="text-green-600" size={20} />
                    Isolation Strategy: "Pool & Discriminator"
                </h3>
                
                <p className="text-slate-600 mb-6">
                For 1,000+ SMB tenants, the most cost-effective and manageable strategy on PostgreSQL (Supabase) is a 
                <strong> Shared Database, Shared Schema</strong> approach using a Discriminator Column (`salon_id`) enforced by Row Level Security (RLS).
                </p>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Strategy Comparison */}
                    <div className="bg-slate-50 rounded-lg p-5 border border-slate-200">
                        <h4 className="font-bold text-slate-700 mb-4">Why this strategy?</h4>
                        <div className="space-y-4">
                            <div className="flex items-start gap-3">
                                <div className="mt-1 min-w-[20px] h-5 rounded-full bg-green-100 flex items-center justify-center text-green-700 text-xs font-bold">1</div>
                                <div>
                                    <span className="font-semibold text-slate-800">Connection Management</span>
                                    <p className="text-sm text-slate-600">Postgres connections are expensive. 1000 DBs would require massive pooling resources. Shared DB uses a single efficient pool.</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="mt-1 min-w-[20px] h-5 rounded-full bg-green-100 flex items-center justify-center text-green-700 text-xs font-bold">2</div>
                                <div>
                                    <span className="font-semibold text-slate-800">Supabase Native RLS</span>
                                    <p className="text-sm text-slate-600">Supabase Auth generates a JWT containing the user's `salon_id`. Postgres policies automatically filter every query based on this token claim.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Technical Implementation */}
                    <div className="bg-slate-900 rounded-lg p-5 border border-slate-800 text-slate-300 font-mono text-xs overflow-x-auto">
                        <h4 className="font-bold text-white mb-4 font-sans">RLS Implementation (SQL)</h4>
        <pre className="language-sql text-green-400">
        {`-- 1. Enable RLS on Table
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- 2. Define Policy
CREATE POLICY "Tenant Isolation"
ON appointments
FOR ALL
USING (
salon_id = (auth.jwt() ->> 'salon_id')::uuid
);

-- 3. Application Query
-- Developer writes:
SELECT * FROM appointments;

-- Postgres executes:
SELECT * FROM appointments 
WHERE salon_id = '123-abc-...' -- Injected automatically`}
        </pre>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-5 rounded-xl border border-slate-200">
                    <div className="flex items-center gap-2 mb-3 text-indigo-600">
                        <Table size={20} />
                        <h3 className="font-bold text-slate-800">Schema Design</h3>
                    </div>
                    <p className="text-sm text-slate-600 mb-2">
                        <strong>public</strong> schema for core tables (users, tenants, bookings).
                    </p>
                    <p className="text-sm text-slate-600">
                        <strong>analytics</strong> schema for aggregated reports (materialized views), refreshed via cron.
                    </p>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200">
                    <div className="flex items-center gap-2 mb-3 text-emerald-600">
                        <Key size={20} />
                        <h3 className="font-bold text-slate-800">Multi-Branch</h3>
                    </div>
                    <p className="text-sm text-slate-600">
                        Hierarchical Model: <br/>
                        <code>Salon (Tenant)</code> <br/>
                        └── <code>Branch (Location)</code>
                    </p>
                    <p className="text-sm text-slate-600 mt-2">
                        Roles allow access to specific Branch IDs or all Branches (Admin).
                    </p>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200">
                    <div className="flex items-center gap-2 mb-3 text-red-600">
                        <ShieldCheck size={20} />
                        <h3 className="font-bold text-slate-800">Data Safety</h3>
                    </div>
                    <p className="text-sm text-slate-600 mb-2">
                        <strong>Point-in-Time Recovery (PITR)</strong> enabled for the whole cluster.
                    </p>
                    <p className="text-sm text-slate-600">
                        <strong>Soft Deletes</strong> on all critical tables to prevent accidental data loss by users.
                    </p>
                </div>
            </div>
        </div>
      )}

      {activeTab === 'schema' && (
         <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col animate-in slide-in-from-right-4 fade-in duration-300 shadow-2xl">
            <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                <span className="text-xs font-mono text-slate-400 pl-2">schema.sql</span>
                <button 
                    onClick={() => copyToClipboard(sqlSchema)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                >
                    {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy SQL'}
                </button>
            </div>
            <div className="flex-1 overflow-auto p-6">
                <pre className="font-mono text-xs md:text-sm text-blue-100 leading-relaxed">
                    {sqlSchema}
                </pre>
            </div>
         </div>
      )}

      {activeTab === 'rls' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full animate-in slide-in-from-right-4 fade-in duration-300">
            {/* Left Col: Explanations */}
            <div className="lg:col-span-1 space-y-6">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-2 mb-3 text-blue-600">
                        <Lock size={20} />
                        <h3 className="font-bold text-slate-800">Authentication Context</h3>
                    </div>
                    <p className="text-sm text-slate-600 mb-4">
                        Supabase Auth injects a JWT into every Postgres request. We use custom claims in <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-800">app_metadata</code> to avoid database lookups for permission checks.
                    </p>
                    <div className="bg-slate-900 p-4 rounded-lg border border-slate-800">
                         <div className="flex justify-between items-center mb-2">
                             <span className="text-xs font-bold text-slate-400">JWT Payload (Example)</span>
                         </div>
                         <pre className="font-mono text-[10px] text-green-300 whitespace-pre-wrap leading-relaxed">
                            {jwtStructure}
                         </pre>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-2 mb-3 text-purple-600">
                        <UserCheck size={20} />
                        <h3 className="font-bold text-slate-800">Role Hierarchy</h3>
                    </div>
                     <ul className="space-y-3">
                        <li className="flex items-center gap-3 text-sm">
                             <span className="w-16 font-bold text-slate-700 text-xs uppercase bg-slate-100 py-1 px-2 rounded text-center">Owner</span>
                             <span className="text-slate-600">Full Access (Billing, Staff, All Data)</span>
                        </li>
                        <li className="flex items-center gap-3 text-sm">
                             <span className="w-16 font-bold text-slate-700 text-xs uppercase bg-slate-100 py-1 px-2 rounded text-center">Manager</span>
                             <span className="text-slate-600">Operational Access (No Billing)</span>
                        </li>
                        <li className="flex items-center gap-3 text-sm">
                             <span className="w-16 font-bold text-slate-700 text-xs uppercase bg-slate-100 py-1 px-2 rounded text-center">Staff</span>
                             <span className="text-slate-600">Assigned Appointments Only</span>
                        </li>
                     </ul>
                </div>
            </div>

            {/* Right Col: Code */}
             <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">policies.sql</span>
                    <button 
                        onClick={() => copyToClipboard(rlsPolicies)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy Policies'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-yellow-100/90 leading-relaxed">
                        {rlsPolicies}
                    </pre>
                </div>
            </div>
        </div>
      )}

      {activeTab === 'redis' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Left: Design & Strategy */}
             <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Zap className="text-amber-500" size={20} />
                        Cache Hierarchy
                    </h3>
                    <p className="text-sm text-slate-600 mb-4">
                        Multi-tenant caching requires namespaced keys to prevent data leaks between salons.
                    </p>
                    <div className="space-y-4">
                        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                             <div className="flex justify-between items-center mb-1">
                                <h4 className="font-bold text-slate-700 text-xs uppercase">1. Dashboard KPIs</h4>
                                <span className="text-[10px] bg-green-100 text-green-700 px-1.5 rounded">TTL: 5m</span>
                             </div>
                             <code className="text-xs text-slate-500 block mb-1">salon:{'{id}'}:dashboard:stats</code>
                             <p className="text-[10px] text-slate-400">Invalidate on: Invoice Paid</p>
                        </div>
                        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                             <div className="flex justify-between items-center mb-1">
                                <h4 className="font-bold text-slate-700 text-xs uppercase">2. Service Catalog</h4>
                                <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 rounded">TTL: 24h</span>
                             </div>
                             <code className="text-xs text-slate-500 block mb-1">salon:{'{id}'}:services:catalog</code>
                             <p className="text-[10px] text-slate-400">Invalidate on: Service Update</p>
                        </div>
                        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                             <div className="flex justify-between items-center mb-1">
                                <h4 className="font-bold text-slate-700 text-xs uppercase">3. Distributed Lock</h4>
                                <span className="text-[10px] bg-red-100 text-red-700 px-1.5 rounded">TTL: 2s</span>
                             </div>
                             <code className="text-xs text-slate-500 block mb-1">lock:{'{resource_id}'}</code>
                             <p className="text-[10px] text-slate-400">Prevents double-booking race conditions.</p>
                        </div>
                    </div>
                </div>

                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
                        <RefreshCw className="text-blue-500" size={18} />
                        Invalidation Strategy
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                        We use a <strong>Write-Through</strong> strategy for critical data (update DB & Cache simultaneously) and <strong>TTL-based</strong> expiry for analytics.
                        <br/><br/>
                        For Service Catalog, we use <strong>Event-Based Invalidation</strong>. When `POST /services` succeeds, we delete the specific Redis key.
                    </p>
                </div>
             </div>

             {/* Right: Code Implementation */}
             <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">redis_middleware.py</span>
                    <button 
                        onClick={() => copyToClipboard(redisImplementation)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy Code'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-red-100 leading-relaxed">
                        {redisImplementation}
                    </pre>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};