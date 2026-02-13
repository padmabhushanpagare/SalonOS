import React, { useState } from 'react';
import { CalendarClock, Code, Database, Zap, AlertTriangle, Layers, Clock, Users, Copy, Check, FileCode, Server, Play } from 'lucide-react';

export const BookingView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'logic' | 'sql' | 'scale' | 'crud'>('logic');
  const [copied, setCopied] = useState(false);

  const algorithmCode = `
# Booking Availability Logic (Simplified)
# Input: date, service_ids, salon_id

def get_available_slots(date, service_ids, salon_id):
    # 1. Fetch Constraints
    operating_hours = db.get_salon_hours(salon_id, date)
    staff_shifts = db.get_staff_shifts(salon_id, date)
    existing_bookings = db.get_bookings(salon_id, date)
    
    # 2. Calculate Total Duration
    total_duration = sum(s.duration for s in services)
    buffer_time = 15 # minutes (cleaning time)
    required_time = total_duration + buffer_time

    available_slots = []

    # 3. Iterate Time Intervals (e.g., 9:00, 9:15, 9:30...)
    for time_slot in generate_intervals(operating_hours, step=15):
        slot_end = time_slot + required_time
        
        # 4. Check Staff Availability
        # A slot is valid if AT LEAST ONE staff member is:
        # a) Working this shift
        # b) Qualified for the service
        # c) Has NO overlapping appointments
        
        valid_staff = []
        for staff in staff_shifts:
            if not staff.is_working(time_slot, slot_end):
                continue
            
            if staff.has_overlap(existing_bookings, time_slot, slot_end):
                continue
                
            valid_staff.append(staff.id)

        # 5. Check Resource Availability (Optional)
        # e.g., Only 2 Pedicure Chairs available
        if require_resource:
            free_chairs = total_chairs - count_active_bookings(time_slot, slot_end)
            if free_chairs <= 0:
                continue

        if valid_staff:
            available_slots.append({
                "time": time_slot,
                "staff_ids": valid_staff
            })

    return available_slots
`;

const conflictSql = `
/* 
  CONFLICT DETECTION QUERY 
  Uses PostgreSQL 'tstzrange' for precise overlap checking.
  
  Logic: (StartA <= EndB) and (EndA >= StartB)
  Postgres '&&' operator does this efficiently with GiST indexes.
*/

SELECT 1 
FROM appointments 
WHERE 
  salon_id = :salon_id
  AND staff_id = :staff_id
  AND status NOT IN ('cancelled', 'no_show')
  -- Overlap Check
  AND tstzrange(start_time, end_time, '[)') && 
      tstzrange(:new_start, :new_end, '[)')
LIMIT 1;

/* 
  Note: '[)' means start inclusive, end exclusive. 
  Prevents conflict if one appt ends exactly when next begins.
*/
`;

  const fastApiCode = `
# ----------------------------------------------------------------
# 1. ROUTER LAYER (app/api/v1/endpoints/appointments.py)
# ----------------------------------------------------------------
from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from uuid import UUID

from app.api import deps
from app.modules.appointments import schemas, service

router = APIRouter()

@router.post("/", response_model=schemas.AppointmentResponse, status_code=status.HTTP_201_CREATED)
def create_appointment(
    data: schemas.AppointmentCreate,
    current_user: deps.UserContext = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db)
):
    """
    Create a new appointment.
    Enforces tenant isolation via current_user.salon_id.
    """
    try:
        return service.create_appointment(
            db=db, 
            salon_id=current_user.salon_id, 
            data=data, 
            created_by=current_user.uid
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/", response_model=List[schemas.AppointmentResponse])
def list_appointments(
    start_date: str,
    end_date: str,
    current_user: deps.UserContext = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db)
):
    return service.get_appointments_by_range(
        db=db, 
        salon_id=current_user.salon_id,
        start=start_date,
        end=end_date
    )

@router.patch("/{appointment_id}", response_model=schemas.AppointmentResponse)
def update_appointment(
    appointment_id: UUID,
    data: schemas.AppointmentUpdate,
    current_user: deps.UserContext = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db)
):
    return service.update_appointment(
        db=db,
        salon_id=current_user.salon_id,
        appt_id=appointment_id,
        data=data,
        user_role=current_user.role
    )


# ----------------------------------------------------------------
# 2. SERVICE LAYER (app/modules/appointments/service.py)
# ----------------------------------------------------------------
from sqlalchemy.orm import Session
from app.modules.appointments.models import Appointment
from app.modules.services.models import Service

def create_appointment(db: Session, salon_id: UUID, data: AppointmentCreate, created_by: UUID):
    # A. Calculate End Time based on Service Duration
    services = db.query(Service).filter(Service.id.in_(data.service_ids)).all()
    if not services:
        raise ValueError("Invalid Service IDs")
        
    total_minutes = sum([s.duration_mins for s in services])
    end_time = data.start_time + timedelta(minutes=total_minutes)
    
    # B. Conflict Detection (Optimistic Lock)
    # Using 'FOR UPDATE' to lock rows if needed, or simple check
    has_conflict = db.query(Appointment).filter(
        Appointment.salon_id == salon_id,
        Appointment.staff_id == data.staff_id,
        Appointment.status != 'cancelled',
        Appointment.start_time < end_time,
        Appointment.end_time > data.start_time
    ).first()
    
    if has_conflict:
        raise ValueError("Staff member is not available for this time slot.")

    # C. Create Record
    new_appt = Appointment(
        salon_id=salon_id,
        customer_id=data.customer_id,
        staff_id=data.staff_id,
        start_time=data.start_time,
        end_time=end_time,
        created_by=created_by,
        status="confirmed"
    )
    db.add(new_appt)
    db.commit()
    db.refresh(new_appt)
    
    return new_appt

def update_appointment(db: Session, salon_id: UUID, appt_id: UUID, data: AppointmentUpdate, user_role: str):
    appt = db.query(Appointment).filter(Appointment.id == appt_id, Appointment.salon_id == salon_id).first()
    if not appt:
        raise HTTPException(404, "Appointment not found")

    # Role Logic: Staff cannot cancel past appointments
    if user_role == 'staff' and appt.start_time < datetime.now():
        raise HTTPException(403, "Staff cannot modify past appointments")

    if data.status:
        appt.status = data.status
        
    if data.start_time:
        # Re-run conflict detection logic here...
        pass
        
    db.commit()
    db.refresh(appt)
    return appt

# ----------------------------------------------------------------
# 3. SCHEMAS (app/modules/appointments/schemas.py)
# ----------------------------------------------------------------
from pydantic import BaseModel, validator
from datetime import datetime

class AppointmentCreate(BaseModel):
    customer_id: UUID
    staff_id: UUID
    service_ids: List[UUID]
    start_time: datetime
    notes: Optional[str] = None

    @validator('start_time')
    def time_must_be_future(cls, v):
        if v < datetime.now():
            raise ValueError("Start time must be in the future")
        return v

class AppointmentUpdate(BaseModel):
    status: Optional[str]
    staff_id: Optional[UUID]
    start_time: Optional[datetime]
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
            <CalendarClock className="text-blue-600" />
            Booking Engine
          </h2>
           <p className="text-slate-500 text-sm mt-1">Availability Algorithm & Conflict Management</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start overflow-x-auto max-w-full">
            <button
                onClick={() => setActiveTab('logic')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'logic' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Code size={16} />
                Algorithm
            </button>
            <button
                onClick={() => setActiveTab('sql')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'sql' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Database size={16} />
                DB & Conflicts
            </button>
            <button
                onClick={() => setActiveTab('crud')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'crud' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Server size={16} />
                FastAPI Implementation
            </button>
             <button
                onClick={() => setActiveTab('scale')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'scale' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Zap size={16} />
                High Load
            </button>
        </div>
      </div>

      {activeTab === 'logic' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Left: Explanations */}
             <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Layers className="text-indigo-600" size={20} />
                        Core Constraints
                    </h3>
                    <ul className="space-y-4">
                        <li className="flex gap-3">
                            <div className="mt-1 min-w-[24px] h-6 bg-slate-100 rounded text-xs font-bold flex items-center justify-center text-slate-600">1</div>
                            <div>
                                <h4 className="text-sm font-bold text-slate-700">Staff Shifts</h4>
                                <p className="text-xs text-slate-500">Staff have specific working hours and breaks. Engine must respect roster.</p>
                            </div>
                        </li>
                        <li className="flex gap-3">
                            <div className="mt-1 min-w-[24px] h-6 bg-slate-100 rounded text-xs font-bold flex items-center justify-center text-slate-600">2</div>
                            <div>
                                <h4 className="text-sm font-bold text-slate-700">Service Duration + Buffer</h4>
                                <p className="text-xs text-slate-500">
                                    Total Time = Service A + Service B + Cleaning Buffer.
                                </p>
                            </div>
                        </li>
                         <li className="flex gap-3">
                            <div className="mt-1 min-w-[24px] h-6 bg-slate-100 rounded text-xs font-bold flex items-center justify-center text-slate-600">3</div>
                            <div>
                                <h4 className="text-sm font-bold text-slate-700">Resource Limits</h4>
                                <p className="text-xs text-slate-500">
                                    Physical assets (e.g., Massage Room) have finite capacity, independent of staff count.
                                </p>
                            </div>
                        </li>
                    </ul>
                </div>

                <div className="bg-amber-50 p-5 rounded-xl border border-amber-100">
                    <h3 className="font-bold text-amber-800 mb-2 flex items-center gap-2 text-sm">
                        <Clock size={16} />
                        Walk-in Handling
                    </h3>
                    <p className="text-xs text-amber-700 leading-relaxed">
                        Walk-ins are treated as immediate bookings with a distinct status. They bypass "lead time" constraints but must pass all availability checks.
                    </p>
                </div>
             </div>

             {/* Right: Code */}
             <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">booking_algo.py</span>
                    <button 
                        onClick={() => copyToClipboard(algorithmCode)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-indigo-200 leading-relaxed">
                        {algorithmCode}
                    </pre>
                </div>
            </div>
        </div>
      )}

      {activeTab === 'sql' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4">Conflict Detection Strategy</h3>
                <p className="text-sm text-slate-600 mb-6">
                    The most critical part of a booking system is ensuring no double bookings occur. 
                    We leverage PostgreSQL's native <code className="bg-slate-100 px-1 rounded text-slate-800 font-mono">tsrange</code> type.
                </p>
                
                <div className="space-y-6">
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <div className="text-xs font-bold text-slate-500 uppercase mb-2">Visual Logic</div>
                        <div className="relative h-20 w-full">
                            {/* Existing Appointment */}
                            <div className="absolute top-2 left-[20%] width-[40%] h-8 bg-red-100 border border-red-300 rounded flex items-center justify-center text-xs text-red-800 w-40">
                                Existing: 10:00 - 11:00
                            </div>
                             {/* New Request - Conflict */}
                            <div className="absolute top-8 left-[30%] width-[40%] h-8 bg-blue-100 border-2 border-blue-500 border-dashed rounded flex items-center justify-center text-xs text-blue-800 z-10 w-40">
                                Request: 10:30 - 11:30
                            </div>
                        </div>
                         <p className="text-xs text-center text-slate-500 mt-2">Overlap Detected</p>
                    </div>
                </div>
             </div>

             <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                 <div className="bg-slate-950 p-3 border-b border-slate-800">
                    <span className="text-xs font-mono text-slate-400 pl-2">check_conflict.sql</span>
                </div>
                 <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-yellow-100 leading-relaxed">
                        {conflictSql}
                    </pre>
                </div>
             </div>
        </div>
      )}

      {activeTab === 'crud' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Left: Explanations */}
             <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <FileCode className="text-blue-600" size={20} />
                        Code Architecture
                    </h3>
                    <p className="text-sm text-slate-600 mb-4">
                        This implementation follows strict Layered Architecture principles for maintainability.
                    </p>
                    <div className="space-y-4">
                         <div className="bg-slate-50 p-3 rounded border border-slate-100">
                             <h4 className="font-bold text-slate-700 text-xs mb-1">Router</h4>
                             <p className="text-[10px] text-slate-500">
                                Handles HTTP status codes and Dependency Injection. 
                                <br/><strong>Key Check:</strong> <code>current_user.salon_id</code> injection.
                             </p>
                         </div>
                         <div className="bg-slate-50 p-3 rounded border border-slate-100">
                             <h4 className="font-bold text-slate-700 text-xs mb-1">Service</h4>
                             <p className="text-[10px] text-slate-500">
                                Contains the "Business Logic". 
                                <br/><strong>Key Check:</strong> Service Duration calculation & Conflict Detection.
                             </p>
                         </div>
                         <div className="bg-slate-50 p-3 rounded border border-slate-100">
                             <h4 className="font-bold text-slate-700 text-xs mb-1">Pydantic Schemas</h4>
                             <p className="text-[10px] text-slate-500">
                                Validates inputs before they reach logic.
                                <br/><strong>Key Check:</strong> <code>start_time > now</code> validator.
                             </p>
                         </div>
                    </div>
                </div>
             </div>

             {/* Right: Code */}
             <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">appointments_module.py</span>
                    <button 
                        onClick={() => copyToClipboard(fastApiCode)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-green-200 leading-relaxed">
                        {fastApiCode}
                    </pre>
                </div>
            </div>
        </div>
      )}

      {activeTab === 'scale' && (
        <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Zap className="text-amber-500" />
                    High Load Strategy (Flash Sales / Festival Rush)
                </h3>
                <p className="text-slate-600 mb-6 max-w-3xl">
                    When 1000 salons are booking simultaneously, or during Diwali rush, database locks can become a bottleneck. 
                    We implement a <strong>Two-Phase Reservation</strong> system using Redis.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Step 1 */}
                    <div className="border border-slate-200 rounded-lg p-5 bg-slate-50">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold mb-3">1</div>
                        <h4 className="font-bold text-slate-800 text-sm">Temporary Hold</h4>
                        <p className="text-xs text-slate-600 mt-2">
                            When user selects a slot, set a Redis key with TTL (5 mins).
                            <br/><code className="bg-slate-200 px-1 rounded text-[10px] mt-1 block">SET hold:salonID:staffID:time EX 300</code>
                        </p>
                    </div>

                    {/* Step 2 */}
                    <div className="border border-slate-200 rounded-lg p-5 bg-slate-50">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold mb-3">2</div>
                        <h4 className="font-bold text-slate-800 text-sm">Payment / Checkout</h4>
                        <p className="text-xs text-slate-600 mt-2">
                            User completes details. If 5 mins pass, Redis key expires, slot is released to others.
                        </p>
                    </div>

                     {/* Step 3 */}
                    <div className="border border-slate-200 rounded-lg p-5 bg-slate-50">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold mb-3">3</div>
                        <h4 className="font-bold text-slate-800 text-sm">Commit</h4>
                        <p className="text-xs text-slate-600 mt-2">
                            On success, insert to Postgres.
                            <br/>
                            <span className="text-amber-600 font-semibold">Edge Case:</span> If DB insert fails (race condition), refund & notify.
                        </p>
                    </div>
                </div>
             </div>

             <div className="bg-red-50 p-4 rounded-xl border border-red-100 flex items-start gap-4">
                 <AlertTriangle className="text-red-500 shrink-0 mt-1" />
                 <div>
                     <h4 className="font-bold text-red-800 text-sm">Optimistic Locking</h4>
                     <p className="text-xs text-red-700 mt-1">
                         For simpler implementations, add a `version` column to appointments. 
                         When updating a rescheduling, check `WHERE id=x AND version=1`. If version changed, another user modified it.
                     </p>
                 </div>
             </div>
        </div>
      )}
    </div>
  );
};