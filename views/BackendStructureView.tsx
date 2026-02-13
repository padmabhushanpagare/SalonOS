import React, { useState } from 'react';
import { FolderTree, FileCode, Layers, Box, Copy, Check, GitMerge } from 'lucide-react';

export const BackendStructureView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'tree' | 'module' | 'core'>('tree');
  const [copied, setCopied] = useState(false);

  const folderTree = `
salon-os-backend/
├── app/
│   ├── api/                 # API Layer (Routes)
│   │   ├── v1/
│   │   │   ├── api.py       # Route Aggregator
│   │   │   └── endpoints/   # Grouped Endpoints
│   │   │       ├── auth.py
│   │   │       ├── appointments.py
│   │   │       └── ...
│   │   └── deps.py          # Dependency Injection (User, DB)
│   │
│   ├── core/                # Core Configuration
│   │   ├── config.py        # Pydantic Settings (Env Vars)
│   │   ├── security.py      # JWT Handlers
│   │   ├── celery_app.py    # Worker Config
│   │   └── logging.py
│   │
│   ├── db/                  # Database Layer
│   │   ├── session.py       # SQLAlchemy/Supabase Engine
│   │   └── base.py          # ORM Base Class
│   │
│   ├── modules/             # DOMAIN DRIVEN DESIGN (Modular Monolith)
│   │   ├── appointments/
│   │   │   ├── models.py    # SQL Tables
│   │   │   ├── schemas.py   # Pydantic DTOs
│   │   │   ├── service.py   # Business Logic
│   │   │   └── repository.py# Data Access Layer
│   │   ├── inventory/
│   │   └── ...
│   │
│   └── main.py              # Application Entrypoint
│
├── tests/
├── alembic/                 # Migrations
├── Dockerfile
└── requirements.txt
`;

  const moduleExample = `
# MODULE: APPOINTMENTS
# Clean Architecture: Router -> Service -> Repository -> DB

# 1. SCHEMAS (pydantic)
# app/modules/appointments/schemas.py
class AppointmentCreate(BaseModel):
    customer_id: UUID
    service_ids: List[UUID]
    start_time: datetime

# 2. ROUTER (API Layer)
# app/api/v1/endpoints/appointments.py
@router.post("/", response_model=AppointmentResponse)
def create_appointment(
    data: AppointmentCreate,
    current_user: User = Depends(deps.get_current_active_user),
    service: AppointmentService = Depends(get_appointment_service)
):
    # API Layer only handles HTTP, Auth & Validation
    return service.book_appointment(
        salon_id=current_user.salon_id,
        data=data,
        booked_by=current_user.id
    )

# 3. SERVICE (Business Logic Layer)
# app/modules/appointments/service.py
class AppointmentService:
    def __init__(self, repo: AppointmentRepository, notification_service: NotificationService):
        self.repo = repo
        self.notifier = notification_service

    def book_appointment(self, salon_id: UUID, data: AppointmentCreate, booked_by: UUID):
        # Business Rule: Check Availability
        if not self.repo.check_availability(salon_id, data.start_time):
            raise BusinessError("Slot not available")

        # Business Rule: Calculate End Time
        # ... logic ...

        # Data Persistence
        appt = self.repo.create(salon_id, data, booked_by)

        # Side Effect: Async Notification
        self.notifier.send_confirmation.delay(appt.id) 
        
        return appt

# 4. REPOSITORY (Data Access Layer)
# app/modules/appointments/repository.py
class AppointmentRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, salon_id: UUID, data: AppointmentCreate, booked_by: UUID) -> Appointment:
        # DB Layer handles SQL, Models & RLS Context
        db_obj = Appointment(
            salon_id=salon_id,
            customer_id=data.customer_id,
            status="scheduled",
            # ...
        )
        self.db.add(db_obj)
        self.db.commit()
        self.db.refresh(db_obj)
        return db_obj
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
            <FolderTree className="text-blue-600" />
            Backend Structure
          </h2>
           <p className="text-slate-500 text-sm mt-1">FastAPI Modular Monolith (Production Grade)</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start overflow-x-auto max-w-full">
            <button
                onClick={() => setActiveTab('tree')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'tree' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Layers size={16} />
                Folder Tree
            </button>
            <button
                onClick={() => setActiveTab('module')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'module' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Box size={16} />
                Module Example
            </button>
        </div>
      </div>

      {activeTab === 'tree' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <FolderTree className="text-indigo-600" />
                    Directory Layout
                </h3>
                <p className="text-sm text-slate-600 mb-6">
                    We use a <strong>Modular Monolith</strong> approach. Features are grouped by Domain (Appointments, Inventory) in the <code>modules/</code> directory, keeping business logic isolated.
                </p>
                
                <div className="space-y-4">
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono text-xs font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded">app/api/</span>
                        </div>
                        <p className="text-xs text-slate-600">
                            <strong>Interface Layer:</strong> Only contains Routers and Request/Response handling. No business logic allowed here.
                        </p>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                         <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono text-xs font-bold bg-purple-100 text-purple-700 px-2 py-0.5 rounded">app/modules/</span>
                        </div>
                        <p className="text-xs text-slate-600">
                            <strong>Domain Layer:</strong> The heart of the application. Each folder (e.g., <code>billing</code>) contains its own Models, Schemas, and Service classes.
                        </p>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                         <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono text-xs font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded">app/core/</span>
                        </div>
                        <p className="text-xs text-slate-600">
                            <strong>Infrastructure Layer:</strong> Global utilities like Logging, Security (JWT), and Celery Configuration.
                        </p>
                    </div>
                </div>
             </div>

             <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                 <div className="bg-slate-950 p-3 border-b border-slate-800">
                    <span className="text-xs font-mono text-slate-400 pl-2">tree_structure.txt</span>
                </div>
                 <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-green-200 leading-relaxed whitespace-pre-wrap">
                        {folderTree}
                    </pre>
                </div>
             </div>
        </div>
      )}

      {activeTab === 'module' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Left: Explanation */}
             <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <GitMerge className="text-blue-600" size={20} />
                        Separation of Concerns
                    </h3>
                    <p className="text-sm text-slate-600 mb-4">
                        We strictly follow the Service-Repository pattern to allow future scaling (e.g., swapping DBs or splitting microservices).
                    </p>
                    
                    <ul className="space-y-4">
                        <li className="relative pl-6 border-l-2 border-slate-200">
                             <div className="absolute -left-[5px] top-0 w-2.5 h-2.5 rounded-full bg-slate-400"></div>
                             <h4 className="font-bold text-slate-700 text-xs uppercase">Router</h4>
                             <p className="text-xs text-slate-500">"I handle HTTP. I talk to the Service."</p>
                        </li>
                        <li className="relative pl-6 border-l-2 border-slate-200">
                             <div className="absolute -left-[5px] top-0 w-2.5 h-2.5 rounded-full bg-blue-500"></div>
                             <h4 className="font-bold text-blue-700 text-xs uppercase">Service</h4>
                             <p className="text-xs text-slate-500">"I handle Logic. I talk to Repo & Workers."</p>
                        </li>
                        <li className="relative pl-6 border-l-2 border-slate-200">
                             <div className="absolute -left-[5px] top-0 w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                             <h4 className="font-bold text-emerald-700 text-xs uppercase">Repository</h4>
                             <p className="text-xs text-slate-500">"I handle SQL. I talk to the Database."</p>
                        </li>
                    </ul>
                </div>
             </div>

             {/* Right: Code */}
             <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">clean_architecture.py</span>
                    <button 
                        onClick={() => copyToClipboard(moduleExample)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy Code'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-blue-200 leading-relaxed">
                        {moduleExample}
                    </pre>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};