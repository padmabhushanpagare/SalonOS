import React, { useState } from 'react';
import { ReceiptIndianRupee, Calculator, CreditCard, Percent, FileText, Check, Copy, ShieldCheck, RefreshCw, Server, Lock } from 'lucide-react';

export const BillingView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'gst' | 'razorpay' | 'commissions'>('gst');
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

const razorpayServiceCode = `
# ---------------------------------------------------------
# 1. SERVICE LAYER (app/modules/billing/razorpay_service.py)
# ---------------------------------------------------------
import razorpay
import hmac
import hashlib
from fastapi import HTTPException
from app.core.config import settings

# Initialize Client
client = razorpay.Client(auth=(settings.RAZORPAY_KEY, settings.RAZORPAY_SECRET))

class PaymentService:
    @staticmethod
    def create_order(amount_rupees: float, receipt_id: str, notes: dict):
        """
        Creates a Razorpay Order.
        Input amount is in Rupees, converted to Paise.
        """
        try:
            order_data = {
                "amount": int(amount_rupees * 100), # Convert to paise
                "currency": "INR",
                "receipt": receipt_id,
                "notes": notes,
                "payment_capture": 1 # Auto capture
            }
            return client.order.create(data=order_data)
        except Exception as e:
            # Log error to Sentry
            raise HTTPException(status_code=500, detail="Payment Gateway Error")

    @staticmethod
    def verify_webhook_signature(body: bytes, signature: str) -> bool:
        """
        Manual HMAC-SHA256 verification to ensure request comes from Razorpay.
        """
        if not signature:
            return False
            
        secret = settings.RAZORPAY_WEBHOOK_SECRET.encode('utf-8')
        generated_signature = hmac.new(
            secret, 
            body, 
            hashlib.sha256
        ).hexdigest()
        
        return hmac.compare_digest(generated_signature, signature)

    @staticmethod
    def process_refund(payment_id: str, amount_rupees: float = None):
        """
        Refunds full or partial amount.
        """
        data = {"payment_id": payment_id}
        if amount_rupees:
            data["amount"] = int(amount_rupees * 100)
            
        return client.payment.refund(payment_id, data)
`;

const razorpayRouterCode = `
# ---------------------------------------------------------
# 2. API ROUTER (app/api/v1/endpoints/payments.py)
# ---------------------------------------------------------

@router.post("/orders", status_code=201)
def create_payment_order(
    invoice_id: UUID, 
    db: Session = Depends(get_db)
):
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(404, "Invoice not found")
        
    # Idempotency: Return existing order if pending
    if invoice.razorpay_order_id and invoice.status == 'pending':
        return {"order_id": invoice.razorpay_order_id}

    # Create new order
    order = PaymentService.create_order(
        amount_rupees=invoice.balance_amount,
        receipt_id=str(invoice.id),
        notes={"salon_id": str(invoice.salon_id)}
    )
    
    # Save mapping to DB
    invoice.razorpay_order_id = order['id']
    db.commit()
    
    return order

@router.post("/webhook")
async def razorpay_webhook(request: Request, db: Session = Depends(get_db)):
    # 1. READ & VERIFY SIGNATURE
    signature = request.headers.get("X-Razorpay-Signature")
    body = await request.body()
    
    if not PaymentService.verify_webhook_signature(body, signature):
        logger.error(f"Invalid signature from IP {request.client.host}")
        raise HTTPException(400, "Invalid Signature")

    # 2. PARSE EVENT
    event = await request.json()
    event_id = event.get("id")
    
    # 3. IDEMPOTENCY CHECK
    # Check if this event_id was already processed in Redis/DB
    if redis_client.get(f"evt_{event_id}"):
        return {"status": "ignored", "reason": "duplicate"}
        
    # Lock event
    redis_client.setex(f"evt_{event_id}", 86400, "processing")

    try:
        # 4. HANDLE LOGIC
        if event['event'] == 'payment.captured':
            payload = event['payload']['payment']['entity']
            await handle_success(db, payload)
            
        elif event['event'] == 'payment.failed':
            await handle_failure(db, event['payload'])
            
        return {"status": "ok"}
        
    except Exception as e:
        logger.error(f"Webhook processing failed: {e}")
        # Return 500 so Razorpay retries later
        raise HTTPException(500, "Processing Error")

async def handle_success(db, payment_entity):
    order_id = payment_entity['order_id']
    amount_paid = payment_entity['amount'] / 100
    
    # DB Transaction with Row Lock
    invoice = db.query(Invoice).filter_by(razorpay_order_id=order_id).with_for_update().first()
    
    if invoice and invoice.status != 'paid':
        invoice.amount_paid += amount_paid
        invoice.balance_amount -= amount_paid
        
        if invoice.balance_amount <= 0:
            invoice.status = 'paid'
            invoice.balance_amount = 0
            
        # Log Transaction
        db.add(Transaction(
            invoice_id=invoice.id,
            transaction_id=payment_entity['id'],
            amount=amount_paid,
            status='success',
            method=payment_entity['method'] # card, upi, etc
        ))
        db.commit()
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
                onClick={() => setActiveTab('razorpay')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'razorpay' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <CreditCard size={16} />
                Razorpay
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

      {activeTab === 'razorpay' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Left Column: Implementation Guide */}
             <div className="space-y-6">
                 <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <CreditCard className="text-blue-600" />
                        Implementation Strategy
                    </h3>
                    <p className="text-sm text-slate-600 mb-6">
                        We use Razorpay's <strong>Orders API</strong> for consistency. We never rely on the frontend for payment success confirmation. All logic is driven by <strong>Webhooks</strong>.
                    </p>
                    
                    <div className="flex flex-col gap-4">
                        <div className="flex items-start gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                            <RefreshCw className="text-orange-500 mt-1" size={16} />
                            <div>
                                <h4 className="font-bold text-slate-700 text-xs uppercase">1. Create Order</h4>
                                <p className="text-xs text-slate-600">
                                    Backend creates an order ID (<code>order_123</code>) mapped to the Invoice. This prevents tampering with the amount on the frontend.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                            <Server className="text-purple-500 mt-1" size={16} />
                            <div>
                                <h4 className="font-bold text-slate-700 text-xs uppercase">2. Capture via Webhook</h4>
                                <p className="text-xs text-slate-600">
                                    Razorpay server calls our <code>/webhook</code> URL. We verify the signature and update the DB status to 'Paid'.
                                </p>
                            </div>
                        </div>
                    </div>
                 </div>

                 <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <ShieldCheck className="text-green-600" />
                        Security Checklist
                    </h3>
                    <ul className="space-y-3">
                         <li className="flex items-start gap-2 text-xs text-slate-600">
                            <Check size={14} className="text-green-500 mt-0.5" />
                            <span><strong>Signature Verification:</strong> Mandatory HMAC-SHA256 check on all incoming webhooks.</span>
                        </li>
                        <li className="flex items-start gap-2 text-xs text-slate-600">
                            <Check size={14} className="text-green-500 mt-0.5" />
                            <span><strong>Idempotency:</strong> Redis Cache prevents processing the same webhook event twice (Retries).</span>
                        </li>
                        <li className="flex items-start gap-2 text-xs text-slate-600">
                            <Check size={14} className="text-green-500 mt-0.5" />
                            <span><strong>Atomic Updates:</strong> Database <code>FOR UPDATE</code> locks prevent race conditions during status updates.</span>
                        </li>
                        <li className="flex items-start gap-2 text-xs text-slate-600">
                            <Check size={14} className="text-green-500 mt-0.5" />
                            <span><strong>SSL/TLS:</strong> Webhook endpoint must be HTTPS.</span>
                        </li>
                    </ul>
                 </div>
             </div>

             {/* Right Column: Code */}
             <div className="space-y-6">
                {/* Service Code */}
                <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                     <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                        <span className="text-xs font-mono text-slate-400 pl-2">razorpay_service.py</span>
                        <button 
                            onClick={() => copyToClipboard(razorpayServiceCode)}
                            className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                        >
                            {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                            {copied ? 'Copied' : 'Copy'}
                        </button>
                    </div>
                     <div className="overflow-auto p-4 max-h-[300px]">
                        <pre className="font-mono text-xs md:text-sm text-blue-200 leading-relaxed">
                            {razorpayServiceCode}
                        </pre>
                    </div>
                 </div>

                 {/* Router Code */}
                 <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                     <div className="bg-slate-950 p-3 border-b border-slate-800">
                        <span className="text-xs font-mono text-slate-400 pl-2">router_implementation.py</span>
                    </div>
                     <div className="overflow-auto p-4 max-h-[300px]">
                        <pre className="font-mono text-xs md:text-sm text-green-200 leading-relaxed">
                            {razorpayRouterCode}
                        </pre>
                    </div>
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