import React, { useState } from 'react';
import { LockKeyhole, Smartphone, UserPlus, ShieldAlert, Code, Check, Copy, ArrowRight, Server } from 'lucide-react';

export const AuthView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'flows' | 'backend'>('flows');
  const [copied, setCopied] = useState(false);

  const pythonMiddleware = `
from fastapi import Request, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt
import os

# Configuration
SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET")
ALGORITHM = "HS256"

security = HTTPBearer()

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """
    Verifies the Supabase JWT sent in the Authorization header.
    Decodes claims and enforces tenancy context.
    """
    token = credentials.credentials
    
    try:
        # 1. Verify Signature
        payload = jwt.decode(
            token, 
            SUPABASE_JWT_SECRET, 
            algorithms=[ALGORITHM],
            audience="authenticated"
        )
        
        # 2. Extract Custom Claims (app_metadata)
        app_metadata = payload.get("app_metadata", {})
        salon_id = app_metadata.get("salon_id")
        role = app_metadata.get("role")
        branch_id = app_metadata.get("branch_id")

        if not salon_id:
             raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Missing tenancy context (salon_id)"
            )

        # 3. Return Context User Object
        return {
            "uid": payload.get("sub"),
            "salon_id": salon_id,
            "role": role,
            "branch_id": branch_id,
            "claims": payload
        }

    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired"
        )
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )

# --- Usage in Router ---

from fastapi import APIRouter

router = APIRouter()

@router.get("/appointments")
def get_appointments(
    current_user: dict = Depends(verify_token)
):
    # Tenant context is now guaranteed
    salon_id = current_user["salon_id"]
    
    # Check permissions logic
    if current_user["role"] == "staff":
        # ... logic for staff ...
        pass
        
    return {"message": f"Fetching data for salon {salon_id}"}
`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(pythonMiddleware);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-10 h-full flex flex-col">
       <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
           <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            <LockKeyhole className="text-blue-600" />
            Authentication & Authorization
          </h2>
           <p className="text-slate-500 text-sm mt-1">Supabase Auth Flows & Backend Verification</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start">
            <button
                onClick={() => setActiveTab('flows')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'flows' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Smartphone size={16} />
                User Flows
            </button>
            <button
                onClick={() => setActiveTab('backend')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'backend' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Code size={16} />
                Backend Middleware
            </button>
        </div>
      </div>

      {activeTab === 'flows' && (
        <div className="space-y-8 animate-in slide-in-from-right-4 fade-in duration-300">
            
            {/* Phone Login Flow */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                    <Smartphone className="text-indigo-600" />
                    Primary Login Flow (Phone OTP)
                </h3>
                <div className="relative">
                    <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-100 -translate-y-1/2 z-0"></div>
                    <div className="flex justify-between relative z-10">
                        {/* Step 1 */}
                        <div className="flex flex-col items-center gap-3 w-1/4">
                            <div className="w-12 h-12 bg-white border-2 border-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold shadow-sm">1</div>
                            <div className="text-center">
                                <p className="font-bold text-slate-700 text-sm">Input Phone</p>
                                <p className="text-xs text-slate-500 mt-1">Frontend calls Supabase <br/> <code>signInWithOtp</code></p>
                            </div>
                        </div>
                        {/* Step 2 */}
                        <div className="flex flex-col items-center gap-3 w-1/4">
                            <div className="w-12 h-12 bg-white border-2 border-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold shadow-sm">2</div>
                            <div className="text-center">
                                <p className="font-bold text-slate-700 text-sm">Receive OTP</p>
                                <p className="text-xs text-slate-500 mt-1">SMS/WhatsApp sent via <br/> Twilio/Msg91</p>
                            </div>
                        </div>
                         {/* Step 3 */}
                        <div className="flex flex-col items-center gap-3 w-1/4">
                             <div className="w-12 h-12 bg-white border-2 border-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold shadow-sm">3</div>
                            <div className="text-center">
                                <p className="font-bold text-slate-700 text-sm">Verify & Token</p>
                                <p className="text-xs text-slate-500 mt-1">Supabase returns <br/> <code>access_token</code> (JWT)</p>
                            </div>
                        </div>
                         {/* Step 4 */}
                        <div className="flex flex-col items-center gap-3 w-1/4">
                             <div className="w-12 h-12 bg-indigo-600 border-2 border-indigo-600 rounded-full flex items-center justify-center text-white font-bold shadow-lg">4</div>
                            <div className="text-center">
                                <p className="font-bold text-slate-700 text-sm">Authenticated</p>
                                <p className="text-xs text-slate-500 mt-1">JWT stored in storage <br/> Claims loaded</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Invite Staff Flow */}
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                    <UserPlus className="text-emerald-600" />
                    Staff Invitation Flow
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                        <h4 className="font-bold text-slate-700 text-sm mb-2">1. Owner Action</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">
                            Owner enters Staff Name, Phone, and Role in Admin Dashboard. 
                            Frontend calls backend <code>/api/staff/invite</code>.
                        </p>
                    </div>
                     <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                        <h4 className="font-bold text-slate-700 text-sm mb-2">2. Backend Logic (FastAPI)</h4>
                        <ul className="text-xs text-slate-600 space-y-1">
                            <li>• Validates Owner permissions.</li>
                            <li>• Calls <code>supabase.auth.admin.createUser()</code> with <code>phone</code> and <code>email_confirm: true</code>.</li>
                            <li>• Updates <code>app_metadata</code> with <code>salon_id</code> and <code>role</code>.</li>
                            <li>• Inserts record into <code>profiles</code> table.</li>
                        </ul>
                    </div>
                     <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                        <h4 className="font-bold text-slate-700 text-sm mb-2">3. Notification</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">
                            Backend triggers WhatsApp message to Staff: <br/>
                            <em>"You have been invited to GlamSalon. Download app and login with this phone number."</em>
                        </p>
                    </div>
                     <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                        <h4 className="font-bold text-slate-700 text-sm mb-2">4. Staff Login</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">
                            Staff downloads app, enters Phone. Since user exists in Auth, Supabase sends OTP. Staff logs in and has correct role immediately.
                        </p>
                    </div>
                </div>
            </div>
            
            <div className="flex gap-4">
                 <div className="flex-1 bg-red-50 border border-red-100 p-4 rounded-lg flex items-start gap-3">
                    <ShieldAlert className="text-red-500 shrink-0" />
                    <div>
                        <h4 className="font-bold text-red-800 text-sm">Security Best Practice</h4>
                        <p className="text-xs text-red-700 mt-1">
                            Never allow the Frontend to assign Roles. Roles must be assigned via Backend Admin API or Database Triggers to prevent privilege escalation attacks.
                        </p>
                    </div>
                </div>
            </div>

        </div>
      )}

      {activeTab === 'backend' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-2 mb-3 text-blue-600">
                        <Server size={20} />
                        <h3 className="font-bold text-slate-800">FastAPI Middleware</h3>
                    </div>
                    <p className="text-sm text-slate-600 mb-4">
                        The backend must not blindly trust the frontend. Every request is intercepted to:
                    </p>
                    <ul className="space-y-3 text-sm text-slate-600">
                        <li className="flex items-start gap-2">
                             <Check size={16} className="text-green-500 mt-0.5" />
                             <span>Validate JWT Signature (using project Secret)</span>
                        </li>
                        <li className="flex items-start gap-2">
                             <Check size={16} className="text-green-500 mt-0.5" />
                             <span>Check Expiration</span>
                        </li>
                        <li className="flex items-start gap-2">
                             <Check size={16} className="text-green-500 mt-0.5" />
                             <span>Extract <code>salon_id</code> context</span>
                        </li>
                    </ul>
                </div>
                
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-2">Why Custom Claims?</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                        By embedding <code>salon_id</code> in the JWT <code>app_metadata</code>, we avoid a database lookup on every single API request to find out which salon a user belongs to. This reduces latency significantly.
                    </p>
                </div>
             </div>

             <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">auth_dependency.py</span>
                    <button 
                        onClick={copyToClipboard}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy Code'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-blue-300 leading-relaxed">
                        {pythonMiddleware}
                    </pre>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};
