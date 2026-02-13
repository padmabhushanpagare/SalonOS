import React, { useState } from 'react';
import { Workflow, Settings, Clock, AlertTriangle, Check, Copy, Activity, Server, Repeat } from 'lucide-react';

export const BackgroundJobsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'config' | 'tasks' | 'reliability' | 'beat'>('config');
  const [copied, setCopied] = useState(false);

  const celeryConfigCode = `
# app/core/celery_app.py
from celery import Celery
from kombu import Queue, Exchange

# 1. Initialize Celery
# Broker: Redis (Fast, InMemory)
# Backend: Redis (Stores task results, usually disabled for pure workers to save RAM)
celery_app = Celery(
    "salonos_worker",
    broker="redis://localhost:6379/0",
    backend="redis://localhost:6379/1"
)

# 2. Configuration (Optimized for Reliability)
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Asia/Kolkata",
    enable_utc=True,
    
    # Retry Connections
    broker_connection_retry_on_startup=True,

    # Task Routing (Priority Management)
    # Critical notifications go to 'high_priority' queue
    # Heavy reports go to 'low_priority' queue
    task_queues=(
        Queue("high_priority", Exchange("high_priority"), routing_key="high.#"),
        Queue("default", Exchange("default"), routing_key="default"),
        Queue("low_priority", Exchange("low_priority"), routing_key="low.#"),
    ),
    
    task_routes={
        "app.tasks.notifications.*": {"queue": "high_priority"},
        "app.tasks.reports.*": {"queue": "low_priority"},
        "app.tasks.billing.*": {"queue": "default"},
    },
    
    # Prefetch Multiplier
    # 1 = Worker takes 1 task at a time (Good for long tasks)
    # 4 = Worker buffers 4 tasks (Good for short, bursty tasks)
    worker_prefetch_multiplier=1,
    
    # Task Acks
    # Late Ack = Task is only removed from Redis AFTER processing finishes.
    # Prevents data loss if worker crashes mid-task.
    task_acks_late=True,
)
`;

  const taskImplCode = `
# app/tasks/definitions.py
from celery import Task
from celery.exceptions import MaxRetriesExceededError
from app.core.celery_app import celery_app
from app.core.logging import logger

class BaseTask(Task):
    """
    Abstract base task to handle logging and global error catching.
    """
    abstract = True

    def on_failure(self, exc, task_id, args, kwargs, einfo):
        logger.error(f"Task {task_id} failed: {exc}")
        # Send alert to Sentry / Slack
        # capture_exception(exc)
        super().on_failure(exc, task_id, args, kwargs, einfo)

# --- 1. WhatsApp Reminders (High Priority) ---
@celery_app.task(
    bind=True, 
    base=BaseTask,
    max_retries=3, 
    default_retry_delay=60, # 1 min, then 2, then 4 (if exponential)
    retry_backoff=True 
)
def send_whatsapp_reminder(self, appointment_id: str, phone: str):
    try:
        # Mock External API Call
        whatsapp_client.send_template(phone, "appt_reminder", {"id": appointment_id})
    except NetworkError as e:
        # Retry on network failure
        logger.warning(f"WhatsApp network error for {appointment_id}, retrying...")
        raise self.retry(exc=e)
    except InvalidPhoneError:
        # Do NOT retry on validation errors
        logger.error(f"Invalid phone number for {appointment_id}")

# --- 2. Loyalty Recalculation (Triggered by Payment) ---
@celery_app.task(bind=True, base=BaseTask, queue="default")
def recalculate_loyalty(self, customer_id: str, salon_id: str):
    try:
        # 1. Calculate RFM
        # 2. Update Tier
        # 3. Log to Points Ledger
        crm_service.update_customer_tier(customer_id, salon_id)
    except DatabaseLockError as e:
        # Retry quickly if DB is locked
        raise self.retry(exc=e, countdown=5)

# --- 3. Low Stock Alerts (Triggered by Inventory Update) ---
@celery_app.task(bind=True, base=BaseTask, queue="low_priority")
def check_low_stock_threshold(self, product_id: str, salon_id: str):
    stock = inventory_service.get_stock(product_id)
    if stock.current < stock.alert_threshold:
        # Dedupe: Check Redis if alert already sent today
        if not redis_client.get(f"alert:{salon_id}:{product_id}:sent"):
            notification_service.send_admin_alert(salon_id, f"Low Stock: {stock.name}")
            redis_client.setex(f"alert:{salon_id}:{product_id}:sent", 86400, "1")

# --- 4. Monthly Commission (Heavy Cron) ---
@celery_app.task(bind=True, base=BaseTask, queue="low_priority", time_limit=3600)
def generate_monthly_commissions(self, salon_id: str, month: str):
    # Long running aggregation
    payroll_service.calculate_for_salon(salon_id, month)
`;

  const beatScheduleCode = `
# app/core/celery_beat.py
from celery.schedules import crontab

# Periodic Tasks Configuration
celery_app.conf.beat_schedule = {
    
    # 1. Daily Revenue Summary (Midnight)
    "generate-daily-revenue-reports": {
        "task": "app.tasks.reports.generate_daily_summary",
        "schedule": crontab(hour=0, minute=5), # 12:05 AM
        # No args needed, worker will iterate active salons or use a generator task
    },

    # 2. Appointment Reminders (Every 15 mins)
    # Scans for appointments happening in next 2 hours
    "trigger-upcoming-reminders": {
        "task": "app.tasks.notifications.scan_reminders",
        "schedule": crontab(minute="*/15"), 
    },

    # 3. Monthly Payroll Generation (1st of Month)
    "generate-monthly-payroll": {
        "task": "app.tasks.billing.trigger_payroll_generation",
        "schedule": crontab(day_of_month=1, hour=2, minute=0),
    },

    # 4. Inventory Expiry Check (Daily Morning)
    "check-batch-expiry": {
        "task": "app.tasks.inventory.check_expiring_batches",
        "schedule": crontab(hour=8, minute=0),
    }
}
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
            <Workflow className="text-blue-600" />
            Background Jobs Architecture
          </h2>
           <p className="text-slate-500 text-sm mt-1">Asynchronous Processing, Scheduling & Reliability with Celery</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start overflow-x-auto max-w-full">
            <button
                onClick={() => setActiveTab('config')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'config' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Settings size={16} />
                Configuration
            </button>
            <button
                onClick={() => setActiveTab('tasks')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'tasks' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Activity size={16} />
                Task Logic
            </button>
            <button
                onClick={() => setActiveTab('beat')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'beat' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Clock size={16} />
                Scheduler (Beat)
            </button>
            <button
                onClick={() => setActiveTab('reliability')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'reliability' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <AlertTriangle size={16} />
                Reliability & DLQ
            </button>
        </div>
      </div>

      {activeTab === 'config' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Server className="text-indigo-600" />
                    Broker & Queue Strategy
                </h3>
                <p className="text-sm text-slate-600 mb-6">
                    We prioritize latency-sensitive tasks (like OTPs/WhatsApp) over bulk processing (Reports).
                </p>
                
                <div className="space-y-4">
                    <div className="bg-red-50 p-4 rounded-lg border border-red-100">
                        <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-red-900 text-xs uppercase">High Priority Queue</span>
                            <span className="bg-red-200 text-red-800 px-2 py-0.5 rounded text-[10px] font-bold">Workers: 4</span>
                        </div>
                        <p className="text-xs text-slate-600">
                            <strong>Tasks:</strong> WhatsApp Reminders, OTPs, Payment Confirmations.<br/>
                            <strong>SLA:</strong> &lt; 2 seconds start time.
                        </p>
                    </div>

                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                        <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-blue-900 text-xs uppercase">Default Queue</span>
                            <span className="bg-blue-200 text-blue-800 px-2 py-0.5 rounded text-[10px] font-bold">Workers: 2</span>
                        </div>
                        <p className="text-xs text-slate-600">
                            <strong>Tasks:</strong> Loyalty Updates, Low Stock Checks, Email Invoices.
                        </p>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-slate-900 text-xs uppercase">Low Priority Queue</span>
                            <span className="bg-slate-200 text-slate-800 px-2 py-0.5 rounded text-[10px] font-bold">Workers: 1</span>
                        </div>
                        <p className="text-xs text-slate-600">
                            <strong>Tasks:</strong> Monthly Commission Calculation, Daily Revenue Aggregation.<br/>
                            <strong>Prefetch:</strong> 1 (Prevents blocking other tasks).
                        </p>
                    </div>
                </div>
             </div>

             <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                 <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">celery_app.py</span>
                    <button 
                        onClick={() => copyToClipboard(celeryConfigCode)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy'}
                    </button>
                </div>
                 <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-green-200 leading-relaxed">
                        {celeryConfigCode}
                    </pre>
                </div>
             </div>
        </div>
      )}

      {activeTab === 'tasks' && (
         <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col animate-in slide-in-from-right-4 fade-in duration-300 shadow-2xl">
            <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                <span className="text-xs font-mono text-slate-400 pl-2">tasks.py</span>
                <button 
                    onClick={() => copyToClipboard(taskImplCode)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                >
                    {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy Code'}
                </button>
            </div>
            <div className="flex-1 overflow-auto p-6">
                <pre className="font-mono text-xs md:text-sm text-blue-100 leading-relaxed">
                    {taskImplCode}
                </pre>
            </div>
         </div>
      )}

      {activeTab === 'beat' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Left: Logic Explanation */}
             <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Clock className="text-indigo-600" size={20} />
                        Periodic Schedules
                    </h3>
                    <p className="text-sm text-slate-600 mb-4">
                        Celery Beat acts as the centralized scheduler. It does not execute tasks; it just pushes messages to the broker at specific times.
                    </p>
                    <ul className="space-y-4">
                        <li className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                            <div className="flex justify-between mb-1">
                                <h4 className="font-bold text-slate-700 text-xs">Revenue Report</h4>
                                <span className="text-[10px] bg-slate-200 px-1 rounded">00:05 AM</span>
                            </div>
                            <p className="text-xs text-slate-600">
                                Aggregates sales from yesterday into the analytics table. Running just after midnight ensures data completeness.
                            </p>
                        </li>
                        <li className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                            <div className="flex justify-between mb-1">
                                <h4 className="font-bold text-slate-700 text-xs">Commissions</h4>
                                <span className="text-[10px] bg-slate-200 px-1 rounded">1st of Month</span>
                            </div>
                            <p className="text-xs text-slate-600">
                                Heavy job. Calculates staff payouts. Uses `low_priority` queue to avoid blocking daily operations.
                            </p>
                        </li>
                    </ul>
                </div>
             </div>

             {/* Right: Code */}
             <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">beat_schedule.py</span>
                    <button 
                        onClick={() => copyToClipboard(beatScheduleCode)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy Code'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-purple-200 leading-relaxed">
                        {beatScheduleCode}
                    </pre>
                </div>
            </div>
        </div>
      )}

      {activeTab === 'reliability' && (
        <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <AlertTriangle className="text-amber-500" />
                    Failure Handling Strategy
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Retries */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                            <Repeat size={18} className="text-blue-500" />
                            Exponential Backoff
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                            For network-bound tasks (WhatsApp), we use <code>retry_backoff=True</code>.
                            <br/>Attempt 1: T+0s
                            <br/>Attempt 2: T+60s
                            <br/>Attempt 3: T+120s
                            <br/>Then Fail.
                        </p>
                        <div className="bg-blue-50 p-3 rounded border border-blue-100 text-xs text-blue-800 font-mono">
                            max_retries=3, default_retry_delay=60
                        </div>
                    </div>

                    {/* DLQ */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                            <Activity size={18} className="text-red-500" />
                            Dead Letter Queue (DLQ)
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                            If a task fails after all retries, the <code>on_failure</code> hook in <code>BaseTask</code> triggers.
                            We log the error to Sentry and optionally move the payload to a <code>failed_tasks</code> Redis list for manual inspection.
                        </p>
                        <div className="bg-red-50 p-3 rounded border border-red-100 text-xs text-red-800 font-mono">
                            logger.error(f"Task &#123;task_id&#125; failed: &#123;exc&#125;")
                        </div>
                    </div>
                </div>
             </div>

             <div className="bg-slate-900 p-6 rounded-xl border border-slate-800">
                 <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                    <Activity size={20} className="text-green-500" />
                    Monitoring with Flower
                 </h3>
                 <p className="text-sm text-slate-400 mb-4">
                    We run a <strong>Flower</strong> container alongside workers to visualize queue depth and worker health.
                 </p>
                 <div className="grid grid-cols-3 gap-4 text-center">
                     <div className="bg-slate-800 p-3 rounded border border-slate-700">
                         <div className="text-2xl font-bold text-green-400">12ms</div>
                         <div className="text-xs text-slate-500 uppercase mt-1">Avg Process Time</div>
                     </div>
                     <div className="bg-slate-800 p-3 rounded border border-slate-700">
                         <div className="text-2xl font-bold text-blue-400">0</div>
                         <div className="text-xs text-slate-500 uppercase mt-1">Active Retries</div>
                     </div>
                     <div className="bg-slate-800 p-3 rounded border border-slate-700">
                         <div className="text-2xl font-bold text-red-400">0.01%</div>
                         <div className="text-xs text-slate-500 uppercase mt-1">Failure Rate</div>
                     </div>
                 </div>
             </div>
        </div>
      )}
    </div>
  );
};