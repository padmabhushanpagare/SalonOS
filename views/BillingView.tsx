import React, { useState } from 'react';
import { ReceiptIndianRupee, Calculator, CreditCard, Percent, FileText, Check, Copy } from 'lucide-react';

export const BillingView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'gst' | 'payments' | 'commissions'>('gst');
  const [copied, setCopied] = useState(false);

  const gstLogic = `
# Indian GST Calculation Logic (Python/FastAPI)
# Standard Rate for Salon Services: 18% (SAC Code: 9997)

def calculate_invoice_totals(items, gst_enabled=True):
    subtotal = 0
    total_tax = 0
    grand_total = 0
    
    line_items_out = []

    for item in items:
        # Assuming 'price' is Tax Inclusive (standard in salons)
        # Formula: Taxable = Inclusive / (1 + Rate)
        
        rate = 0.18 if gst_enabled else 0
        inclusive_price = item.price - item.discount_amount
        
        taxable_value = inclusive_price / (1 + rate)
        gst_amount = inclusive_price - taxable_value
        
        # Split for Intra-State (CGST + SGST)
        cgst = gst_amount / 2
        sgst = gst_amount / 2
        
        line_items_out.append({
            "service_name": item.name,
            "hsn_sac": "9997",
            "taxable_value": round(taxable_value, 2),
            "cgst_amount": round(cgst, 2),
            "sgst_amount": round(sgst, 2),
            "total_amount": round(inclusive_price, 2)
        })
        
        subtotal += taxable_value
        total_tax += gst_amount
        grand_total += inclusive_price

    return {
        "subtotal": round(subtotal, 2),
        "total_tax": round(total_tax, 2),
        "grand_total": round(grand_total, 2),
        "lines": line_items_out
    }
`;

const paymentWebhook = `
# Razorpay Webhook Handler (FastAPI)
# Handles async payment confirmation

@router.post("/webhooks/razorpay")
async def razorpay_webhook(request: Request):
    # 1. Verify Signature (Security Critical)
    signature = request.headers.get("X-Razorpay-Signature")
    body = await request.body()
    
    try:
        client.utility.verify_webhook_signature(
            body.decode(), signature, WEBHOOK_SECRET
        )
    except SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Invalid Signature")

    data = await request.json()
    event = data.get("event")

    # 2. Handle Payment Captured
    if event == "payment.captured":
        payment_entity = data["payload"]["payment"]["entity"]
        order_id = payment_entity["notes"]["internal_order_id"]
        amount_paid = payment_entity["amount"] / 100 # Paisa to Rupee
        
        # 3. Update DB Transactionally
        async with db.transaction():
            invoice = await Invoice.get(order_id)
            
            # Record Split Payment Entry
            await PaymentLog.create(
                invoice_id=invoice.id,
                mode="razorpay_upi",
                amount=amount_paid,
                reference_id=payment_entity["id"]
            )
            
            # Check if fully paid
            if invoice.total_paid + amount_paid >= invoice.total_amount:
                invoice.status = "paid"
                await invoice.save()
                
                # Trigger WhatsApp Receipt
                send_whatsapp_receipt.delay(invoice.id)
                
    return {"status": "ok"}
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
            <ReceiptIndianRupee className="text-blue-600" />
            Billing & GST Engine
          </h2>
           <p className="text-slate-500 text-sm mt-1">Taxation, Split Payments & Commissions</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start">
            <button
                onClick={() => setActiveTab('gst')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'gst' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Calculator size={16} />
                GST Logic
            </button>
            <button
                onClick={() => setActiveTab('payments')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'payments' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <CreditCard size={16} />
                Payments
            </button>
             <button
                onClick={() => setActiveTab('commissions')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'commissions' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Percent size={16} />
                Commissions
            </button>
        </div>
      </div>

      {activeTab === 'gst' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Left: Logic */}
             <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <FileText className="text-indigo-600" size={20} />
                        Invoice Structure
                    </h3>
                    <p className="text-sm text-slate-600 mb-4">
                        Indian salons typically display <strong>Tax Inclusive</strong> prices on the menu. 
                        The backend must reverse-calculate the tax to generate a compliant GST Invoice.
                    </p>
                    <div className="bg-slate-50 p-3 rounded border border-slate-100 text-xs font-mono text-slate-700">
                        <div className="flex justify-between mb-1">
                            <span>Service</span>
                            <span>Total (₹)</span>
                        </div>
                        <div className="w-full h-px bg-slate-300 my-1"></div>
                        <div className="flex justify-between font-bold">
                            <span>Haircut</span>
                            <span>1,180.00</span>
                        </div>
                        <div className="flex justify-between text-slate-500 mt-2">
                            <span>Taxable Value</span>
                            <span>1,000.00</span>
                        </div>
                        <div className="flex justify-between text-slate-500">
                            <span>CGST (9%)</span>
                            <span>90.00</span>
                        </div>
                         <div className="flex justify-between text-slate-500">
                            <span>SGST (9%)</span>
                            <span>90.00</span>
                        </div>
                    </div>
                </div>
             </div>

             {/* Right: Code */}
             <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">gst_engine.py</span>
                    <button 
                        onClick={() => copyToClipboard(gstLogic)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-emerald-200 leading-relaxed">
                        {gstLogic}
                    </pre>
                </div>
            </div>
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4">Split Payment & Webhooks</h3>
                <p className="text-sm text-slate-600 mb-6">
                    A single invoice can be settled using multiple modes (e.g., ₹500 Cash + ₹1000 UPI). 
                    We use a <code className="bg-slate-100 px-1 rounded text-slate-800">payment_logs</code> table to track partial payments against an Invoice ID.
                </p>
                
                <div className="flex items-center gap-4 bg-indigo-50 p-4 rounded-lg border border-indigo-100">
                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-indigo-600 shadow-sm">
                        <CreditCard size={20} />
                    </div>
                    <div>
                        <h4 className="font-bold text-indigo-900 text-sm">Razorpay Integration</h4>
                        <p className="text-xs text-indigo-700 mt-1">
                            We rely on Webhooks rather than client-side success callbacks to ensure database consistency even if the user closes the browser immediately after payment.
                        </p>
                    </div>
                </div>
             </div>

             <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                 <div className="bg-slate-950 p-3 border-b border-slate-800">
                    <span className="text-xs font-mono text-slate-400 pl-2">webhook_handler.py</span>
                </div>
                 <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-blue-200 leading-relaxed">
                        {paymentWebhook}
                    </pre>
                </div>
             </div>
        </div>
      )}

      {activeTab === 'commissions' && (
        <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Percent className="text-amber-500" />
                    Commission Calculation Engine
                </h3>
                <p className="text-slate-600 mb-6 text-sm">
                    Commission is the lifeblood of salon staff. It must be calculated precisely to avoid disputes.
                    Standard industry practice is to calculate commission on <strong>Net Sales</strong> (Excluding Tax).
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Logic 1 */}
                    <div className="border border-slate-200 rounded-lg p-5 bg-slate-50">
                        <h4 className="font-bold text-slate-800 text-sm mb-2">1. Base Formula</h4>
                        <code className="text-[10px] bg-slate-200 p-1 block rounded text-slate-700 mb-2">
                            (Service Price - Tax - Product Cost) * Staff%
                        </code>
                        <p className="text-xs text-slate-500">
                            We deduct GST and Consumable Costs (e.g., Hair Color tube) before applying the percentage.
                        </p>
                    </div>

                    {/* Logic 2 */}
                    <div className="border border-slate-200 rounded-lg p-5 bg-slate-50">
                         <h4 className="font-bold text-slate-800 text-sm mb-2">2. Package Redemption</h4>
                         <p className="text-xs text-slate-600 leading-relaxed">
                            When a customer redeems a package (paid months ago), commission is triggered <strong>now</strong> based on the <em>effective per-service price</em> within that package.
                         </p>
                    </div>

                     {/* Logic 3 */}
                    <div className="border border-slate-200 rounded-lg p-5 bg-slate-50">
                        <h4 className="font-bold text-slate-800 text-sm mb-2">3. Helper Incentives</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">
                            Junior staff (shampoo boys) get flat rates per task, while Senior Stylists get percentages. The system supports mixed models.
                        </p>
                    </div>
                </div>
             </div>
        </div>
      )}
    </div>
  );
};
