import React, { useState } from 'react';
import { Server, TrendingUp, GitBranch, Box, Shield, Globe, Container, Layers, Activity, Lock, Copy, Check, Database } from 'lucide-react';

export const DeploymentView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'infra' | 'docker' | 'cicd' | 'security'>('infra');
  const [copied, setCopied] = useState(false);

  const dockerfileContent = `# 
# MULTI-STAGE DOCKERFILE
# Optimized for Python FastAPI
#

# Stage 1: Builder
FROM python:3.11-slim as builder

WORKDIR /app
COPY requirements.txt .
RUN pip install --user --no-cache-dir -r requirements.txt

# Stage 2: Production Runtime
FROM python:3.11-slim as runtime

# Security: Create non-root user
RUN groupadd -r salonuser && useradd -r -g salonuser salonuser

WORKDIR /app

# Copy installed packages from builder
COPY --from=builder /root/.local /home/salonuser/.local
COPY . .

# Set permissions
RUN chown -R salonuser:salonuser /app

USER salonuser
ENV PATH=/home/salonuser/.local/bin:$PATH

# Entrypoint differs for API vs Worker containers
# Overridden in docker-compose or K8s manifest
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
`;

  const cicdPipeline = `
# .github/workflows/deploy.yml
name: Production Build & Deploy

on:
  push:
    branches: [ "main" ]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Run PyTest
        run: |
          pip install -r requirements.txt
          pytest tests/

  build-push:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - name: Login to AWS ECR
        uses: aws-actions/amazon-ecr-login@v1
      
      - name: Build and Push Docker Image
        env:
          ECR_REGISTRY: \${{ steps.login-ecr.outputs.registry }}
          ECR_REPOSITORY: salonos-backend
          IMAGE_TAG: \${{ github.sha }}
        run: |
          docker build -t $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG .
          docker push $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG

  deploy:
    needs: build-push
    runs-on: ubuntu-latest
    steps:
      - name: Update ECS Service
        run: |
          aws ecs update-service --cluster salon-cluster --service api-service --force-new-deployment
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
            <Server className="text-blue-600" />
            Deployment & Operations
          </h2>
           <p className="text-slate-500 text-sm mt-1">Infrastructure, CI/CD, and Security Hardening</p>
        </div>
       
        <div className="flex bg-slate-200 p-1 rounded-lg self-start overflow-x-auto max-w-full">
            <button
                onClick={() => setActiveTab('infra')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'infra' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Globe size={16} />
                Infrastructure
            </button>
            <button
                onClick={() => setActiveTab('docker')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'docker' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Container size={16} />
                Docker
            </button>
             <button
                onClick={() => setActiveTab('cicd')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'cicd' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <GitBranch size={16} />
                CI/CD Pipeline
            </button>
            <button
                onClick={() => setActiveTab('security')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'security' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
                <Shield size={16} />
                Security & Ops
            </button>
        </div>
      </div>

      {activeTab === 'infra' && (
        <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Infrastructure Diagram */}
             <div className="bg-slate-100 p-8 rounded-xl border border-slate-300 relative shadow-inner overflow-hidden">
                <div className="absolute top-4 left-4 text-xs font-bold text-slate-400 uppercase tracking-widest">
                    Production Topology (AWS/Supabase)
                </div>

                <div className="flex flex-col items-center gap-12 max-w-4xl mx-auto">
                    
                    {/* Public Internet */}
                    <div className="flex gap-16">
                        <div className="bg-white p-4 rounded-lg shadow-md border border-slate-200 text-center w-40">
                            <Globe className="mx-auto text-blue-500 mb-2" />
                            <h4 className="font-bold text-slate-700 text-sm">Vercel Edge</h4>
                            <p className="text-[10px] text-slate-500">Frontend Next.js</p>
                        </div>
                        <div className="bg-white p-4 rounded-lg shadow-md border border-slate-200 text-center w-40">
                            <Container className="mx-auto text-purple-500 mb-2" />
                            <h4 className="font-bold text-slate-700 text-sm">AWS ECS</h4>
                            <p className="text-[10px] text-slate-500">Backend API</p>
                        </div>
                    </div>

                    {/* Private Network Boundary */}
                    <div className="w-full border-2 border-dashed border-slate-400 rounded-xl p-6 relative">
                        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-slate-100 px-2 text-xs font-bold text-slate-500">
                            VPC / Private Network
                        </span>
                        
                        <div className="grid grid-cols-3 gap-8">
                             {/* Database */}
                            <div className="bg-white p-4 rounded-lg shadow border-l-4 border-emerald-500">
                                <h4 className="font-bold text-slate-700 text-sm mb-1">Supabase DB</h4>
                                <ul className="text-[10px] text-slate-600 list-disc list-inside">
                                    <li>Primary (RW)</li>
                                    <li>Read Replica 1</li>
                                    <li>PITR Backups</li>
                                </ul>
                            </div>

                             {/* Cache */}
                            <div className="bg-white p-4 rounded-lg shadow border-l-4 border-red-500">
                                <h4 className="font-bold text-slate-700 text-sm mb-1">Redis Cluster</h4>
                                <ul className="text-[10px] text-slate-600 list-disc list-inside">
                                    <li>Session Store</li>
                                    <li>Celery Broker</li>
                                    <li>Config Cache</li>
                                </ul>
                            </div>

                             {/* Workers */}
                            <div className="bg-white p-4 rounded-lg shadow border-l-4 border-amber-500">
                                <h4 className="font-bold text-slate-700 text-sm mb-1">Async Workers</h4>
                                <ul className="text-[10px] text-slate-600 list-disc list-inside">
                                    <li>Report Generation</li>
                                    <li>WhatsApp Sending</li>
                                    <li>Inventory Deduct</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <TrendingUp className="text-green-600" />
                        Scaling Strategy
                    </h3>
                    <ul className="space-y-3">
                         <li className="flex items-start gap-3 text-sm">
                            <div className="mt-1 w-2 h-2 rounded-full bg-slate-800"></div>
                            <span>
                                <strong>Horizontal API Scaling:</strong> ECS Fargate auto-scales containers based on CPU > 70%. Zero downtime deployment.
                            </span>
                        </li>
                        <li className="flex items-start gap-3 text-sm">
                            <div className="mt-1 w-2 h-2 rounded-full bg-slate-800"></div>
                            <span>
                                <strong>Read Replicas:</strong> All Analytics and Dashboard queries are routed to a Supabase Read Replica to keep the Master free for transactions.
                            </span>
                        </li>
                    </ul>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Layers className="text-indigo-600" />
                        Environment Management
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-50 p-3 rounded border border-slate-100">
                            <span className="text-xs font-bold uppercase text-slate-500">Staging</span>
                            <p className="text-sm font-semibold text-slate-800">Branch: develop</p>
                            <p className="text-xs text-slate-600 mt-1">Connected to Supabase "Staging" project. Exact replica of prod data (sanitized).</p>
                        </div>
                        <div className="bg-slate-50 p-3 rounded border border-slate-100">
                            <span className="text-xs font-bold uppercase text-slate-500">Production</span>
                            <p className="text-sm font-semibold text-slate-800">Branch: main</p>
                            <p className="text-xs text-slate-600 mt-1">High availability. Protected secrets. strict VPC rules.</p>
                        </div>
                    </div>
                </div>
             </div>
        </div>
      )}

      {activeTab === 'docker' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Left: Logic Explanation */}
             <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Container className="text-blue-600" size={20} />
                        Container Strategy
                    </h3>
                    <p className="text-sm text-slate-600 mb-4">
                        We use a <strong>Multi-Stage Build</strong> to keep the production image size small (removing build tools like GCC after pip install).
                    </p>
                    <div className="space-y-3">
                         <div className="bg-slate-50 p-3 rounded border border-slate-100">
                             <h4 className="font-bold text-slate-700 text-sm mb-1">Security: Non-Root User</h4>
                             <p className="text-xs text-slate-600">
                                Running as root inside Docker is a security risk. We create a user <code>salonuser</code> to run the process.
                             </p>
                         </div>
                         <div className="bg-slate-50 p-3 rounded border border-slate-100">
                             <h4 className="font-bold text-slate-700 text-sm mb-1">Single Image, Multiple Roles</h4>
                             <p className="text-xs text-slate-600">
                                The same Docker image is used for both the <strong>API</strong> and the <strong>Celery Worker</strong>. 
                                We simply change the command at runtime (<code>CMD</code> override).
                             </p>
                         </div>
                    </div>
                </div>
             </div>

             {/* Right: Code */}
             <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl">
                <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-400 pl-2">Dockerfile</span>
                    <button 
                        onClick={() => copyToClipboard(dockerfileContent)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                    >
                        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Copy'}
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-6">
                    <pre className="font-mono text-xs md:text-sm text-blue-200 leading-relaxed">
                        {dockerfileContent}
                    </pre>
                </div>
            </div>
        </div>
      )}

      {activeTab === 'cicd' && (
         <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col animate-in slide-in-from-right-4 fade-in duration-300 shadow-2xl">
            <div className="bg-slate-950 p-3 border-b border-slate-800 flex justify-between items-center">
                <span className="text-xs font-mono text-slate-400 pl-2">github_actions.yml</span>
                <button 
                    onClick={() => copyToClipboard(cicdPipeline)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-white transition-colors border border-slate-700"
                >
                    {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy YAML'}
                </button>
            </div>
            <div className="flex-1 overflow-auto p-6">
                <pre className="font-mono text-xs md:text-sm text-yellow-100/90 leading-relaxed">
                    {cicdPipeline}
                </pre>
            </div>
         </div>
      )}

      {activeTab === 'security' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-right-4 fade-in duration-300">
            {/* Checklist 1 */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-red-100 rounded-lg text-red-600">
                        <Lock size={20} />
                    </div>
                    <h3 className="font-bold text-slate-800">Hardening</h3>
                </div>
                <ul className="space-y-3">
                    <li className="flex items-start gap-3">
                         <div className="mt-0.5"><Check size={16} className="text-green-500" /></div>
                         <p className="text-xs text-slate-600"><strong>Secrets:</strong> All ENV variables injected via AWS Secrets Manager. No .env files in Docker.</p>
                    </li>
                    <li className="flex items-start gap-3">
                         <div className="mt-0.5"><Check size={16} className="text-green-500" /></div>
                         <p className="text-xs text-slate-600"><strong>Headers:</strong> HSTS Enabled, CORS strict whitelist (no *), X-Content-Type-Options.</p>
                    </li>
                    <li className="flex items-start gap-3">
                         <div className="mt-0.5"><Check size={16} className="text-green-500" /></div>
                         <p className="text-xs text-slate-600"><strong>Rate Limiting:</strong> Redis-based throttling (100 req/min per IP) to prevent DDoS.</p>
                    </li>
                </ul>
            </div>

            {/* Checklist 2 */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-amber-100 rounded-lg text-amber-600">
                        <Activity size={20} />
                    </div>
                    <h3 className="font-bold text-slate-800">Observability</h3>
                </div>
                <ul className="space-y-3">
                    <li className="flex items-start gap-3">
                         <div className="mt-0.5"><Check size={16} className="text-green-500" /></div>
                         <p className="text-xs text-slate-600"><strong>Logs:</strong> JSON structured logs shipped to Datadog/CloudWatch.</p>
                    </li>
                    <li className="flex items-start gap-3">
                         <div className="mt-0.5"><Check size={16} className="text-green-500" /></div>
                         <p className="text-xs text-slate-600"><strong>APM:</strong> Sentry for error tracking with stack traces.</p>
                    </li>
                    <li className="flex items-start gap-3">
                         <div className="mt-0.5"><Check size={16} className="text-green-500" /></div>
                         <p className="text-xs text-slate-600"><strong>Health Checks:</strong> <code>/health</code> endpoint monitored every 30s by UptimeRobot.</p>
                    </li>
                </ul>
            </div>

            {/* Checklist 3 */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                        <Database size={20} />
                    </div>
                    <h3 className="font-bold text-slate-800">Data Safety</h3>
                </div>
                 <ul className="space-y-3">
                    <li className="flex items-start gap-3">
                         <div className="mt-0.5"><Check size={16} className="text-green-500" /></div>
                         <p className="text-xs text-slate-600"><strong>Backup:</strong> PITR (Point-in-Time Recovery) enabled on Supabase (7 days retention).</p>
                    </li>
                    <li className="flex items-start gap-3">
                         <div className="mt-0.5"><Check size={16} className="text-green-500" /></div>
                         <p className="text-xs text-slate-600"><strong>Access:</strong> Database not accessible via public internet. Only via VPN/VPC.</p>
                    </li>
                </ul>
            </div>
        </div>
      )}
    </div>
  );
};