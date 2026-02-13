import React from 'react';
import { Server, TrendingUp, GitBranch, Box, Shield, Globe } from 'lucide-react';

export const DeploymentView: React.FC = () => {
  return (
    <div className="space-y-8 animate-fade-in pb-10">
      
      {/* Infrastructure Header */}
      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex-1 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Globe className="text-blue-600" />
                Production Environment
            </h2>
            <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded border border-slate-100">
                    <span className="text-sm font-medium text-slate-700">Region</span>
                    <span className="text-xs font-mono bg-blue-100 text-blue-800 px-2 py-1 rounded">ap-south-1 (Mumbai)</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded border border-slate-100">
                    <span className="text-sm font-medium text-slate-700">Compute</span>
                    <span className="text-xs font-mono bg-purple-100 text-purple-800 px-2 py-1 rounded">AWS ECS / DigitalOcean K8s</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded border border-slate-100">
                    <span className="text-sm font-medium text-slate-700">Static Assets</span>
                    <span className="text-xs font-mono bg-orange-100 text-orange-800 px-2 py-1 rounded">Vercel Edge</span>
                </div>
            </div>
        </div>

        <div className="flex-1 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
             <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                <TrendingUp className="text-green-600" />
                Scaling Strategy (1k to 10k Salons)
            </h2>
            <ul className="space-y-3">
                 <li className="flex items-start gap-3">
                    <div className="mt-1 w-2 h-2 rounded-full bg-green-500"></div>
                    <p className="text-sm text-slate-600"><strong>Stateless API:</strong> Auto-scale FastAPI containers based on CPU/Memory usage.</p>
                </li>
                 <li className="flex items-start gap-3">
                    <div className="mt-1 w-2 h-2 rounded-full bg-green-500"></div>
                    <p className="text-sm text-slate-600"><strong>Database:</strong> Introduce Read Replicas for analytics queries. Vertical scale Master for writes.</p>
                </li>
                 <li className="flex items-start gap-3">
                    <div className="mt-1 w-2 h-2 rounded-full bg-green-500"></div>
                    <p className="text-sm text-slate-600"><strong>Caching:</strong> Aggressive caching of Salon Config & Service Menus in Redis to offload DB.</p>
                </li>
            </ul>
        </div>
      </div>

      {/* CI/CD Pipeline */}
      <div className="bg-slate-900 p-8 rounded-xl shadow-lg border border-slate-800 relative overflow-hidden">
         <h2 className="text-xl font-bold text-white mb-8 relative z-10 flex items-center gap-3">
            <GitBranch />
            CI/CD Pipeline
         </h2>
         
         <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-4">
            
            {/* Stage 1 */}
            <div className="flex flex-col items-center gap-3 w-full md:w-auto">
                <div className="w-12 h-12 bg-slate-800 rounded-full border border-slate-600 flex items-center justify-center text-blue-400">
                    <GitBranch size={20} />
                </div>
                <div className="text-center">
                    <p className="text-white font-bold text-sm">Commit</p>
                    <p className="text-slate-500 text-xs">GitHub</p>
                </div>
            </div>

            <div className="h-0.5 w-full md:w-16 bg-slate-700"></div>

            {/* Stage 2 */}
            <div className="flex flex-col items-center gap-3 w-full md:w-auto">
                <div className="w-12 h-12 bg-slate-800 rounded-full border border-slate-600 flex items-center justify-center text-amber-400">
                    <Shield size={20} />
                </div>
                <div className="text-center">
                    <p className="text-white font-bold text-sm">Test</p>
                    <p className="text-slate-500 text-xs">PyTest / Lint</p>
                </div>
            </div>

            <div className="h-0.5 w-full md:w-16 bg-slate-700"></div>

            {/* Stage 3 */}
            <div className="flex flex-col items-center gap-3 w-full md:w-auto">
                <div className="w-12 h-12 bg-slate-800 rounded-full border border-slate-600 flex items-center justify-center text-purple-400">
                    <Box size={20} />
                </div>
                <div className="text-center">
                    <p className="text-white font-bold text-sm">Build</p>
                    <p className="text-slate-500 text-xs">Docker Registry</p>
                </div>
            </div>

            <div className="h-0.5 w-full md:w-16 bg-slate-700"></div>

             {/* Stage 4 */}
            <div className="flex flex-col items-center gap-3 w-full md:w-auto">
                <div className="w-12 h-12 bg-green-900/50 rounded-full border border-green-500 flex items-center justify-center text-green-400">
                    <Server size={20} />
                </div>
                <div className="text-center">
                    <p className="text-white font-bold text-sm">Deploy</p>
                    <p className="text-slate-500 text-xs">Blue/Green</p>
                </div>
            </div>
         </div>
      </div>
    </div>
  );
};
