import React, { useState } from 'react';
import { FileJson, Copy, Check, Server, Shield, Globe } from 'lucide-react';

export const ApiSpecView: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const openApiYaml = `openapi: 3.0.3
info:
  title: SalonOS Multi-Tenant API
  version: 1.0.0
  description: |
    Production-grade API for Salon Operating System.
    Features: Multi-tenancy, RBAC, Async Workers, and Analytics.
  contact:
    name: API Support
    email: dev@salonos.app
servers:
  - url: https://api.salonos.app/v1
    description: Production Server
  - url: https://staging-api.salonos.app/v1
    description: Staging Server
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
      description: Supabase JWT containing 'salon_id' and 'role' claims.

  schemas:
    # --- COMMON ---
    Error:
      type: object
      properties:
        code:
          type: string
          example: "RESOURCE_NOT_FOUND"
        message:
          type: string
        details:
          type: object
    
    PaginationMeta:
      type: object
      properties:
        page:
          type: integer
        limit:
          type: integer
        total_items:
          type: integer
        total_pages:
          type: integer

    # --- APPOINTMENTS ---
    Appointment:
      type: object
      properties:
        id:
          type: string
          format: uuid
        customer_id:
          type: string
          format: uuid
        start_time:
          type: string
          format: date-time
        status:
          type: string
          enum: [scheduled, confirmed, in_progress, completed, cancelled, no_show]
        services:
          type: array
          items:
            type: object
            properties:
              service_id: {type: string, format: uuid}
              staff_id: {type: string, format: uuid}
              price: {type: number}

    # --- BILLING ---
    InvoiceCreate:
      type: object
      required: [appointment_id, items]
      properties:
        appointment_id:
          type: string
          format: uuid
        customer_id:
          type: string
          format: uuid
        items:
          type: array
          items:
            type: object
            properties:
              type: {type: string, enum: [service, product]}
              item_id: {type: string, format: uuid}
              quantity: {type: integer}
              discount: {type: number}

paths:
  # --- AUTHENTICATION ---
  /auth/login:
    post:
      summary: Login with Phone/OTP or Password
      tags: [Auth]
      security: []
      requestBody:
        content:
          application/json:
            schema:
              type: object
              properties:
                phone: {type: string}
                password: {type: string}
                otp: {type: string}
      responses:
        200:
          description: Access Token
          content:
            application/json:
              schema:
                type: object
                properties:
                  access_token: {type: string}
                  token_type: {type: string, example: "bearer"}
                  expires_in: {type: integer}

  # --- APPOINTMENTS ---
  /appointments:
    get:
      summary: List Appointments
      tags: [Appointments]
      security:
        - bearerAuth: []
      parameters:
        - name: start_date
          in: query
          schema: {type: string, format: date}
        - name: end_date
          in: query
          schema: {type: string, format: date}
        - name: staff_id
          in: query
          schema: {type: string, format: uuid}
        - name: page
          in: query
          schema: {type: integer, default: 1}
        - name: X-Salon-ID
          in: header
          required: false
          description: "Optional: Explicit context switch for HQ users"
          schema: {type: string, format: uuid}
      responses:
        200:
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: array
                    items:
                      $ref: '#/components/schemas/Appointment'
                  meta:
                    $ref: '#/components/schemas/PaginationMeta'

    post:
      summary: Create Appointment
      tags: [Appointments]
      security:
        - bearerAuth: []
      requestBody:
        content:
          application/json:
            schema:
              type: object
              required: [customer_id, start_time, services]
              properties:
                customer_id: {type: string, format: uuid}
                start_time: {type: string, format: date-time}
                notes: {type: string}
                services:
                  type: array
                  items:
                    type: object
                    properties:
                      service_id: {type: string, format: uuid}
                      staff_id: {type: string, format: uuid}
      responses:
        201:
          description: Created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Appointment'

  # --- BILLING ---
  /invoices:
    post:
      summary: Generate Invoice
      tags: [Billing]
      security:
        - bearerAuth: []
      requestBody:
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/InvoiceCreate'
      responses:
        201:
          description: Invoice Generated
          content:
            application/json:
              schema:
                type: object
                properties:
                  id: {type: string, format: uuid}
                  total_amount: {type: number}
                  tax_amount: {type: number}
                  pdf_url: {type: string}

  # --- CRM ---
  /customers:
    get:
      summary: Search Customers
      tags: [CRM]
      security:
        - bearerAuth: []
      parameters:
        - name: q
          in: query
          description: Search by name or phone
          schema: {type: string}
      responses:
        200:
          content:
            application/json:
              schema:
                type: array
                items:
                  type: object
                  properties:
                    id: {type: string, format: uuid}
                    full_name: {type: string}
                    phone: {type: string}
                    loyalty_points: {type: integer}

  # --- INVENTORY ---
  /inventory/products:
    get:
      summary: List Products & Stock
      tags: [Inventory]
      security:
        - bearerAuth: []
      parameters:
        - name: low_stock_only
          in: query
          schema: {type: boolean}
      responses:
        200:
          content:
            application/json:
              schema:
                type: array
                items:
                  type: object
                  properties:
                    id: {type: string, format: uuid}
                    name: {type: string}
                    stock_qty: {type: integer}
                    price: {type: number}

  # --- STAFF ---
  /staff/roster:
    get:
      summary: Get Staff Roster
      tags: [Staff]
      security:
        - bearerAuth: []
      parameters:
        - name: date
          in: query
          schema: {type: string, format: date}
      responses:
        200:
          content:
            application/json:
              schema:
                type: array
                items:
                  type: object
                  properties:
                    staff_id: {type: string, format: uuid}
                    name: {type: string}
                    shifts:
                      type: array
                      items:
                        type: object
                        properties:
                          start: {type: string}
                          end: {type: string}

  # --- ANALYTICS ---
  /analytics/summary:
    get:
      summary: Dashboard KPIs
      tags: [Analytics]
      security:
        - bearerAuth: []
      parameters:
        - name: range
          in: query
          schema: {type: string, enum: [today, week, month]}
      responses:
        200:
          content:
            application/json:
              schema:
                type: object
                properties:
                  total_revenue: {type: number}
                  appointment_count: {type: integer}
                  new_customers: {type: integer}
`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(openApiYaml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-10 h-full flex flex-col">
       <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
           <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            <FileJson className="text-blue-600" />
            API Specification
          </h2>
           <p className="text-slate-500 text-sm mt-1">OpenAPI 3.0 Contract for SalonOS Backend</p>
        </div>
        
        <div className="flex gap-4">
            <div className="flex items-center gap-2 px-3 py-1 bg-green-50 text-green-700 rounded-full border border-green-200 text-xs font-bold">
                <Globe size={14} />
                RESTful
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-purple-50 text-purple-700 rounded-full border border-purple-200 text-xs font-bold">
                <Shield size={14} />
                JWT Auth
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-700 rounded-full border border-amber-200 text-xs font-bold">
                <Server size={14} />
                Multi-Tenant
            </div>
        </div>
      </div>

      <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
        <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
            <span className="text-xs font-mono text-slate-400 pl-2">openapi.yaml</span>
            <button 
                onClick={copyToClipboard}
                className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
            >
                {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                {copied ? 'Copied' : 'Copy YAML'}
            </button>
        </div>
        <div className="flex-1 overflow-auto p-6">
            <pre className="font-mono text-xs md:text-sm text-green-100 leading-relaxed whitespace-pre-wrap">
                {openApiYaml}
            </pre>
        </div>
      </div>
    </div>
  );
};