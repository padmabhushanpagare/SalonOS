import React, { useState } from 'react';
import { Rocket, Target, Map, MessageSquare, DollarSign, ShieldAlert, Copy, Check, Users } from 'lucide-react';

export const GtmView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'script' | 'roadmap' | 'conversion' | 'objections'>('script');
  const [copied, setCopied] = useState(false);

  const salesScript = `**Sales Demo Script: Premium Salon Owner (Nashik)**

**1. The Hook (0-2 mins)**
"Mr. Owner, did you know that in Nashik, the average salon loses ₹15,000 every month just from product wastage and no-show appointments? I'm not here to sell software. I'm here to stop that leak."

**2. The Problem Agitation (3-5 mins)**
"Currently, you probably use a notebook or a basic billing printer. 
- Can you tell me exactly how much L'Oreal color was used yesterday vs. what was billed? 
- When a client walks in, do your staff know it's their birthday next week?
- If your receptionist deletes a bill, would you know?"

**3. The Solution (Demo - 10 mins)**
*Show Dashboard on iPad*
"This is SalonOS. 
- **WhatsApp:** Look, I book an appointment. *Click*. Instantly, I get a WhatsApp confirmation. No manual SMS.
- **Inventory:** I bill a 'Hair Spa'. See this? The stock of 'Spa Cream' just dropped by 50g automatically.
- **Theft Proof:** If I try to delete this invoice, it asks for YOUR OTP. Your cash is safe."

**4. The Close (Pricing)**
"It costs less than the price of **one haircut per day**. For ₹2,500/month, you get an automated manager that never takes a holiday."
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
            <Rocket className="text-blue-600" />
            Go-To-Market Strategy
          </h2>
           <p className="text-slate-500 text-sm mt-1">Nashik Pilot, Expansion Roadmap & Sales Playbook</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start overflow-x-auto max-w-full">
            <button
                onClick={() => setActiveTab('script')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'script' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <MessageSquare size={16} />
                Demo Script
            </button>
            <button
                onClick={() => setActiveTab('roadmap')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'roadmap' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Map size={16} />
                Rollout Roadmap
            </button>
             <button
                onClick={() => setActiveTab('conversion')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'conversion' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <DollarSign size={16} />
                Pricing & Funnel
            </button>
            <button
                onClick={() => setActiveTab('objections')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'objections' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <ShieldAlert size={16} />
                Objection Handling
            </button>
        </div>
      </div>

      {activeTab === 'script' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Left: Script Context */}
             <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Target className="text-red-600" size={20} />
                        Target Persona
                    </h3>
                    <div className="space-y-4">
                        <div className="bg-slate-50 p-3 rounded border border-slate-100">
                             <h4 className="font-bold text-slate-700 text-sm mb-1">The "Premium" Owner</h4>
                             <p className="text-xs text-slate-600">
                                Owns 1-2 branches in College Road / Gangapur Road area. <br/>
                                <strong>Pain Point:</strong> Staff theft, Inventory leakage. <br/>
                                <strong>Goal:</strong> Automate operations to open Branch #3.
                             </p>
                        </div>
                    </div>
                </div>

                <div className="bg-blue-50 p-5 rounded-xl border border-blue-100">
                    <h3 className="font-bold text-blue-800 mb-2 text-sm">Demo Best Practices</h3>
                    <ul className="text-xs text-blue-700 space-y-2 list-disc list-inside">
                        <li>Always use an <strong>iPad</strong> for the demo (shows mobility).</li>
                        <li>Create a dummy invoice with the <strong>Owner's Name</strong>.</li>
                        <li>Trigger the WhatsApp message to <strong>their phone</strong> immediately.</li>
                    </ul>
                </div>
             </div>

             {/* Right: Script */}
             <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">sales_script.md</span>
                    <button 
                        onClick={() => copyToClipboard(salesScript)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-blue-100 leading-relaxed whitespace-pre-wrap">
                        {salesScript}
                    </pre>
                </div>
            </div>
        </div>
      )}

      {activeTab === 'roadmap' && (
        <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                    <Map className="text-indigo-600" />
                    Market Entry: Nashik -> Metro
                </h3>
                
                <div className="relative border-l-2 border-slate-200 ml-6 space-y-12">
                    {/* Phase 1 */}
                    <div className="relative pl-8">
                        <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-blue-600 border-4 border-white shadow-sm"></div>
                        <h4 className="font-bold text-slate-800 text-lg">Phase 1: The "Alpha 10" (Month 1-2)</h4>
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold uppercase rounded mt-1 inline-block">Nashik Premium</span>
                        <p className="text-sm text-slate-600 mt-2 mb-4">
                            Onboard only 10 high-profile salons. 
                            <strong>Goal:</strong> Product Market Fit & Testimonials.
                        </p>
                        <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 text-xs text-slate-600">
                            <strong>Strategy:</strong> "White Glove" Onboarding. We send a data entry operator to their salon to digitize their paper menu and stock for free.
                        </div>
                    </div>

                    {/* Phase 2 */}
                    <div className="relative pl-8">
                        <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-indigo-600 border-4 border-white shadow-sm"></div>
                        <h4 className="font-bold text-slate-800 text-lg">Phase 2: The "Referral Wave" (Month 3-6)</h4>
                        <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-[10px] font-bold uppercase rounded mt-1 inline-block">Nashik Scale</span>
                        <p className="text-sm text-slate-600 mt-2 mb-4">
                            Expand to 50 salons. Leverage the status of the "Alpha 10".
                        </p>
                        <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 text-xs text-slate-600">
                            <strong>Strategy:</strong> Referral Program. Get 1 Month Free if you refer a friend. 
                            Host a "Salon Owners Meetup" in Nashik sponsored by SalonOS.
                        </div>
                    </div>

                    {/* Phase 3 */}
                    <div className="relative pl-8">
                        <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-emerald-600 border-4 border-white shadow-sm"></div>
                        <h4 className="font-bold text-slate-800 text-lg">Phase 3: Metro Expansion (Month 6+)</h4>
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase rounded mt-1 inline-block">Pune & Mumbai</span>
                        <p className="text-sm text-slate-600 mt-2 mb-4">
                            Targeting franchise chains (Jawed Habib, Enrich) in Pune.
                        </p>
                        <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 text-xs text-slate-600">
                            <strong>Strategy:</strong> Digital Ads + Inside Sales. 
                            By now, the "Multi-Branch" feature is battle-tested in Nashik.
                        </div>
                    </div>
                </div>
             </div>
        </div>
      )}

      {activeTab === 'conversion' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <DollarSign className="text-green-600" />
                    Pricing Psychology
                </h3>
                <p className="text-sm text-slate-600 mb-6">
                    Salon owners are cash-rich but expense-averse. The pricing must feel trivial compared to daily cash flow.
                </p>
                
                <div className="space-y-4">
                    <div className="bg-green-50 p-4 rounded-lg border border-green-100">
                        <div className="flex justify-between items-center mb-2">
                            <span className="font-bold text-green-900 text-sm">The "One Haircut" Anchor</span>
                        </div>
                        <p className="text-xs text-green-800">
                            Don't say "₹30,000 per year". <br/>
                            Say <strong>"Less than the cost of one haircut per day."</strong> <br/>
                            (₹2,500/mo ≈ ₹80/day).
                        </p>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <div className="flex justify-between items-center mb-2">
                            <span className="font-bold text-slate-800 text-sm">The "Theft Tax" Framing</span>
                        </div>
                        <p className="text-xs text-slate-600">
                            "You are currently losing ₹10k/month to staff pilferage. Paying ₹2.5k to save ₹10k is a profit, not an expense."
                        </p>
                    </div>
                </div>
             </div>

             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Users className="text-purple-600" />
                    Sales Funnel
                </h3>
                
                <div className="relative space-y-6">
                    <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-xs text-slate-500">1</div>
                        <div className="flex-1 border border-slate-200 p-3 rounded bg-slate-50">
                            <h4 className="font-bold text-slate-700 text-xs">Awareness</h4>
                            <p className="text-[10px] text-slate-500">Instagram Ads targeting "Small Business Owners" in Nashik.</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-xs text-slate-500">2</div>
                        <div className="flex-1 border border-slate-200 p-3 rounded bg-slate-50">
                            <h4 className="font-bold text-slate-700 text-xs">Interest</h4>
                            <p className="text-[10px] text-slate-500">Landing Page with "Calculate your Lost Revenue" Calculator.</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center font-bold text-xs text-purple-600">3</div>
                        <div className="flex-1 border border-purple-200 p-3 rounded bg-purple-50">
                            <h4 className="font-bold text-purple-800 text-xs">Decision</h4>
                            <p className="text-[10px] text-purple-600">In-Person Demo (High conversion in Tier 2 cities).</p>
                        </div>
                    </div>
                </div>
             </div>
        </div>
      )}

      {activeTab === 'objections' && (
        <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <ShieldAlert className="text-amber-600" />
                    Objection Handling Playbook
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                        <h4 className="font-bold text-slate-800 text-sm mb-2">"My staff isn't tech-savvy."</h4>
                        <div className="text-xs text-slate-600">
                            <strong>Response:</strong> "Do they use WhatsApp? Do they use Swiggy? Our app is simpler than Swiggy. It uses icons (Scissor icon for Haircut). No typing needed."
                        </div>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                        <h4 className="font-bold text-slate-800 text-sm mb-2">"Is my data safe?"</h4>
                        <div className="text-xs text-slate-600">
                            <strong>Response:</strong> "We use AWS, the same server that Netflix and HDFC Bank use. Your data is encrypted and backed up daily. Even your own staff cannot delete a bill without your OTP."
                        </div>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                        <h4 className="font-bold text-slate-800 text-sm mb-2">"I have a CA for billing."</h4>
                        <div className="text-xs text-slate-600">
                            <strong>Response:</strong> "A CA files your taxes once a year. SalonOS manages your business every minute. Can your CA tell you which stylist is performing best today? Or which product is about to expire?"
                        </div>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                        <h4 className="font-bold text-slate-800 text-sm mb-2">"Too expensive."</h4>
                        <div className="text-xs text-slate-600">
                            <strong>Response:</strong> (Revert to Pricing Psychology). "Let's calculate the cost of just 2 wasted color tubes a month. That pays for the software."
                        </div>
                    </div>
                </div>
             </div>
        </div>
      )}
    </div>
  );
};