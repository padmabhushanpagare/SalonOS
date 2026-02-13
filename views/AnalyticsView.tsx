import React, { useState } from 'react';
import { PieChart, Database, Zap, ArrowUpRight, Copy, Check, BarChart, Clock, Users } from 'lucide-react';

export const AnalyticsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'kpis' | 'sql' | 'caching'>('kpis');
  const [copied, setCopied] = useState(false);

  const matViewSql = `/* 
  ANALYTICS: MATERIALIZED VIEWS
  Optimization: Pre-calculate expensive joins for dashboards.
  Refresh Strategy: Concurrent refresh every night via Cron.
*/

-- 1. Daily Salon Metrics (Historical)
CREATE MATERIALIZED VIEW analytics.daily_salon_metrics AS
SELECT 
    salon_id,
    DATE(generated_at) as report_date,
    COUNT(id) as total_invoices,
    SUM(total_amount) as total_revenue,
    AVG(total_amount) as atv, -- Average Ticket Value
    COUNT(DISTINCT customer_id) as unique_customers
FROM invoices
WHERE status = 'paid'
GROUP BY salon_id, DATE(generated_at)
WITH DATA;

CREATE UNIQUE INDEX idx_daily_metrics ON analytics.daily_salon_metrics(salon_id, report_date);


-- 2. Staff Utilization (Complex Calculation)
-- Metrics: Booked Hours vs Roster Hours
CREATE MATERIALIZED VIEW analytics.staff_performance AS
SELECT 
    p.salon_id,
    p.id as staff_id,
    p.full_name,
    DATE(a.start_time) as work_date,
    COUNT(a.id) as appointments_count,
    SUM(EXTRACT(EPOCH FROM (a.end_time - a.start_time))/3600) as booked_hours,
    SUM(aps.commission_amount) as commission_earned
FROM profiles p
JOIN appointment_services aps ON p.id = aps.staff_id
JOIN appointments a ON aps.appointment_id = a.id
WHERE a.status = 'completed'
GROUP BY p.salon_id, p.id, DATE(a.start_time)
WITH DATA;


-- 3. Customer Cohorts (Retention)
CREATE MATERIALIZED VIEW analytics.customer_retention AS
SELECT
    salon_id,
    DATE_TRUNC('month', created_at) as cohort_month,
    COUNT(id) as cohort_size,
    COUNT(CASE WHEN last_visit_date > created_at + INTERVAL '30 days' THEN 1 END) as retained_month_1
FROM customers
GROUP BY salon_id, DATE_TRUNC('month', created_at);
`;

const redisStrategy = `
# Redis Caching Strategy for Real-Time Dashboards
# Framework: FastAPI + Redis

def get_dashboard_stats(salon_id: str):
    """
    Returns dashboard metrics with < 50ms latency.
    Strategy: "Write-Through" or "Invalidate-on-Write".
    """
    cache_key = f"dashboard:{salon_id}:today"
    
    # 1. Try Cache
    cached = redis.get(cache_key)
    if cached:
        return json.loads(cached)
        
    # 2. Cache Miss: Compute from DB (Expensive)
    # Combining Real-time "Today" data with Materialized "Historical" data
    
    # A. Fetch Today's Live Data (Postgres)
    today_stats = db.fetch_one("""
        SELECT SUM(total_amount), COUNT(id) 
        FROM invoices 
        WHERE salon_id = :sid 
        AND created_at >= CURRENT_DATE
    """, sid=salon_id)
    
    # B. Fetch Historical Averages (Materialized View)
    history_stats = db.fetch_one("""
        SELECT AVG(total_revenue) 
        FROM analytics.daily_salon_metrics 
        WHERE salon_id = :sid
        AND report_date >= CURRENT_DATE - 30
    """, sid=salon_id)
    
    response = {
        "today_revenue": today_stats.sum,
        "today_appointments": today_stats.count,
        "monthly_average": history_stats.avg,
        "generated_at": time.now()
    }
    
    # 3. Set Cache (TTL 5 minutes)
    # We allow 5 min staleness for dashboard analytics to save DB CPU
    redis.setex(cache_key, 300, json.dumps(response))
    
    return response

# --- Invalidation Event ---
def on_invoice_paid(event):
    # When a new payment comes in, bust the cache
    redis.delete(f"dashboard:{event.salon_id}:today")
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
            <PieChart className="text-blue-600" />
            Analytics & Reporting
          </h2>
           <p className="text-slate-500 text-sm mt-1">Real-time KPIs, Materialized Views & Caching</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start">
            <button
                onClick={() => setActiveTab('kpis')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'kpis' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <BarChart size={16} />
                KPI Logic
            </button>
            <button
                onClick={() => setActiveTab('sql')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'sql' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Database size={16} />
                Aggregation (SQL)
            </button>
             <button
                onClick={() => setActiveTab('caching')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'caching' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Zap size={16} />
                Redis Cache
            </button>
        </div>
      </div>

      {activeTab === 'kpis' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-right-4 fade-in duration-300">
            {/* KPI 1 */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-green-100 rounded-lg text-green-600">
                        <ArrowUpRight size={20} />
                    </div>
                    <h3 className="font-bold text-slate-800">ATV (Average Ticket Value)</h3>
                </div>
                <div className="bg-slate-50 p-3 rounded text-center mb-2">
                    <code className="text-sm font-mono text-slate-700">Total Revenue / # Invoices</code>
                </div>
                <p className="text-xs text-slate-500">
                    Measures the average spend per visit. High ATV indicates successful upselling (e.g., adding a Spa to a Haircut).
                </p>
            </div>

            {/* KPI 2 */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                        <Users size={20} />
                    </div>
                    <h3 className="font-bold text-slate-800">Retention Rate</h3>
                </div>
                <div className="bg-slate-50 p-3 rounded text-center mb-2">
                    <code className="text-sm font-mono text-slate-700">(Return Customers / Total) %</code>
                </div>
                <p className="text-xs text-slate-500">
                    The % of customers who visited more than once within a 90-day window. Crucial for salon health.
                </p>
            </div>

            {/* KPI 3 */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-purple-100 rounded-lg text-purple-600">
                        <Clock size={20} />
                    </div>
                    <h3 className="font-bold text-slate-800">Staff Utilization</h3>
                </div>
                <div className="bg-slate-50 p-3 rounded text-center mb-2">
                    <code className="text-sm font-mono text-slate-700">(Booked Hrs / Shift Hrs) * 100</code>
                </div>
                <p className="text-xs text-slate-500">
                    Are stylists sitting idle? Low utilization signals overstaffing or poor marketing. Target is > 70%.
                </p>
            </div>
            
            {/* KPI 4 */}
             <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-amber-100 rounded-lg text-amber-600">
                        <Users size={20} />
                    </div>
                    <h3 className="font-bold text-slate-800">LTV (Lifetime Value)</h3>
                </div>
                <div className="bg-slate-50 p-3 rounded text-center mb-2">
                    <code className="text-sm font-mono text-slate-700">Avg Spend * Visit Freq * Lifespan</code>
                </div>
                <p className="text-xs text-slate-500">
                    Predicts total revenue a customer generates over their relationship. Used to determine acquisition budget (CAC).
                </p>
            </div>
        </div>
      )}

      {activeTab === 'sql' && (
         <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col animate-in slide-in-from-right-4 fade-in duration-300 shadow-2xl">
            <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                <span className="text-xs font-mono text-slate-400 pl-2">materialized_views.sql</span>
                <button 
                    onClick={() => copyToClipboard(matViewSql)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                >
                    {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy SQL'}
                </button>
            </div>
            <div className="flex-1 overflow-auto p-6">
                <pre className="font-mono text-xs md:text-sm text-yellow-100/90 leading-relaxed">
                    {matViewSql}
                </pre>
            </div>
         </div>
      )}

      {activeTab === 'caching' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Left: Logic Explanation */}
             <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Zap className="text-amber-500" size={20} />
                        Caching Strategy
                    </h3>
                    <p className="text-sm text-slate-600 mb-4">
                        Dashboards are read-heavy (1000s of views) but data changes slowly (few bills/hour).
                        Direct DB queries for dashboards kill performance.
                    </p>
                    <div className="space-y-3">
                         <div className="bg-slate-50 p-3 rounded border border-slate-100">
                             <h4 className="font-bold text-slate-700 text-sm mb-1">Hybrid Approach</h4>
                             <p className="text-xs text-slate-600">
                                1. <strong>Historical:</strong> Fetch from Materialized Views (Fast).<br/>
                                2. <strong>Today's Live:</strong> Fetch from DB (Indexed, Small set).<br/>
                                3. <strong>Result:</strong> Cache the JSON response in Redis.
                             </p>
                         </div>
                         <div className="bg-slate-50 p-3 rounded border border-slate-100">
                             <h4 className="font-bold text-slate-700 text-sm mb-1">Cache Invalidation</h4>
                             <p className="text-xs text-slate-600">
                                We use an "Event-Driven" invalidation. When `invoice.paid` event fires, we delete the specific salon's dashboard key. 
                                The next request triggers a fresh computation.
                             </p>
                         </div>
                    </div>
                </div>
             </div>

             {/* Right: Code */}
             <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">dashboard_api.py</span>
                    <button 
                        onClick={() => copyToClipboard(redisStrategy)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy Code'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-red-200 leading-relaxed">
                        {redisStrategy}
                    </pre>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};