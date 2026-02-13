import React from 'react';
import { Database, Table, ShieldCheck, Key } from 'lucide-react';

export const DatabaseView: React.FC = () => {
  return (
    <div className="space-y-8 animate-fade-in pb-10">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-3">
          <Database className="text-blue-600" />
          Database Isolation Strategy: "Pool & Discriminator"
        </h2>
        
        <p className="text-slate-600 mb-6">
          For 1,000+ SMB tenants, the most cost-effective and manageable strategy on PostgreSQL (Supabase) is a 
          <strong> Shared Database, Shared Schema</strong> approach using a Discriminator Column (`tenant_id`) enforced by Row Level Security (RLS).
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Strategy Comparison */}
            <div className="bg-slate-50 rounded-lg p-5 border border-slate-200">
                <h3 className="font-bold text-slate-700 mb-4">Why this strategy?</h3>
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
                            <span className="font-semibold text-slate-800">Migration Complexity</span>
                            <p className="text-sm text-slate-600">Running migrations on 1 DB is atomic and fast. Running them on 1000 DBs is a DevOps nightmare prone to partial failures.</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-3">
                        <div className="mt-1 min-w-[20px] h-5 rounded-full bg-green-100 flex items-center justify-center text-green-700 text-xs font-bold">3</div>
                        <div>
                            <span className="font-semibold text-slate-800">Supabase Native RLS</span>
                            <p className="text-sm text-slate-600">Supabase Auth generates a JWT containing the user's `tenant_id`. Postgres policies automatically filter every query based on this token claim. Zero application-layer leakage risk.</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Technical Implementation */}
            <div className="bg-slate-900 rounded-lg p-5 border border-slate-800 text-slate-300 font-mono text-xs overflow-x-auto">
                <h3 className="font-bold text-white mb-4 font-sans">RLS Implementation (SQL)</h3>
<pre className="language-sql text-green-400">
{`-- 1. Enable RLS on Table
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- 2. Define Policy
CREATE POLICY "Tenant Isolation"
ON appointments
FOR ALL
USING (
  tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
);

-- 3. Application Query
-- Developer writes:
SELECT * FROM appointments;

-- Postgres executes:
SELECT * FROM appointments 
WHERE tenant_id = '123-abc-...' -- Injected automatically`}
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
                <code>Tenant (Organization)</code> <br/>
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
  );
};
