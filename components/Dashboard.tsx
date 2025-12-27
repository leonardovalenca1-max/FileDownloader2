import React, { useState, useCallback } from 'react';
import { AgentStatus, LogEntry, AgentConfig, ExtractedData } from '../types';
import LogViewer from './LogViewer';
import ConfigPanel from './ConfigPanel';
import { runAutomationSimulation } from '../services/mockAutomation';
import { analyzeDataWithGemini } from '../services/geminiService';
import { Play, Square, FileBarChart, Loader2, Download, Bot, HardDrive, Monitor } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const INITIAL_CONFIG: AgentConfig = {
  username: 'solutionconsult@mfused.com',
  apiKey: '',
  downloadPath: './hoodie_downloads/',
  states: [
    { name: 'Arizona', abbreviation: 'AZ', enabled: true },
    { name: 'Maryland', abbreviation: 'MD', enabled: true },
    { name: 'Missouri', abbreviation: 'MO', enabled: false },
    { name: 'New York', abbreviation: 'NY', enabled: true },
    { name: 'Washington', abbreviation: 'WA', enabled: true },
  ],
  loginUrl: 'https://dev-cfqdc946.us.auth0.com/u/login',
};

const Dashboard: React.FC = () => {
  const [status, setStatus] = useState<AgentStatus>(AgentStatus.IDLE);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [config, setConfig] = useState<AgentConfig>(INITIAL_CONFIG);
  const [cancelFn, setCancelFn] = useState<(() => void) | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractedData[]>([]);
  const [analysis, setAnalysis] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleStart = useCallback(() => {
    setLogs([]);
    setExtractedData([]);
    setAnalysis('');
    
    const cancel = runAutomationSimulation(
      config,
      (log) => setLogs(prev => [...prev, log]),
      setStatus,
      (data) => setExtractedData(data)
    );
    setCancelFn(() => cancel);
  }, [config]);

  const handleStop = useCallback(() => {
    if (cancelFn) {
      cancelFn();
      setCancelFn(null);
    }
  }, [cancelFn]);

  const handleAnalyze = async () => {
    if (extractedData.length === 0) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeDataWithGemini(extractedData);
      setAnalysis(result);
    } catch (error) {
        setLogs(prev => [...prev, {
            id: 'err-gemini',
            timestamp: new Date().toLocaleTimeString(),
            level: 'error',
            message: 'Failed to generate AI analysis. Check API Key.'
        }]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-900 text-slate-200 overflow-hidden">
      {/* Sidebar / Config */}
      <div className="w-80 flex-shrink-0 border-r border-slate-700 bg-slate-950 p-4 overflow-y-auto">
         <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
              HOODIE BOT
            </h1>
            <p className="text-xs text-slate-500 tracking-widest mt-1">DATA EXTRACTION AGENT</p>
         </div>
         <ConfigPanel config={config} setConfig={setConfig} isLocked={status === AgentStatus.RUNNING} />
         
         <div className="mt-6 p-4 bg-slate-900 rounded border border-slate-800 text-xs text-slate-500">
            <p className="mb-2 font-semibold text-slate-400">Next Scheduled Run:</p>
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <span>Jan 01, 2026 - 08:00 AM EST</span>
            </div>
         </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Bar Controls */}
        <div className="h-16 border-b border-slate-700 bg-slate-900 flex items-center justify-between px-6 shadow-md z-10">
          <div className="flex items-center gap-4">
            <div className={`px-3 py-1 rounded-full text-xs font-bold border ${
                status === AgentStatus.RUNNING ? 'bg-amber-500/10 border-amber-500/50 text-amber-500' : 
                status === AgentStatus.COMPLETED ? 'bg-green-500/10 border-green-500/50 text-green-500' :
                'bg-slate-700/50 border-slate-600 text-slate-400'
            }`}>
                STATUS: {status}
            </div>
            
            {/* Storage Mode Indicator */}
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border ${
                config.fileSystemHandle 
                ? 'bg-blue-500/10 border-blue-500/50 text-blue-400'
                : 'bg-slate-800 border-slate-600 text-slate-400'
            }`}>
               {config.fileSystemHandle ? <HardDrive className="w-3 h-3" /> : <Monitor className="w-3 h-3" />}
               {config.fileSystemHandle ? 'LOCAL STORAGE MODE' : 'SIMULATION MODE'}
            </div>
          </div>

          <div className="flex items-center gap-3">
             {status === AgentStatus.RUNNING ? (
               <button 
                 onClick={handleStop}
                 className="flex items-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/50 px-4 py-2 rounded-md font-medium transition-all"
               >
                 <Square className="w-4 h-4 fill-current" /> Stop Agent
               </button>
             ) : (
               <button 
                 onClick={handleStart}
                 className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 px-6 py-2 rounded-md font-medium transition-all"
               >
                 <Play className="w-4 h-4 fill-current" /> Execute Extraction
               </button>
             )}
          </div>
        </div>

        {/* Grid Content */}
        <div className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 overflow-hidden">
          
          {/* Left Column: Logs & Raw Data Preview */}
          <div className="flex flex-col gap-6 min-h-0">
             <div className="flex-1 min-h-0">
                <LogViewer logs={logs} />
             </div>
             {/* Mini stats or last file */}
             <div className="h-32 bg-slate-800 rounded-lg border border-slate-700 p-4 flex items-center justify-between">
                <div>
                    <h3 className="text-sm text-slate-400 font-medium">Last Extracted File</h3>
                    <p className="text-white font-mono text-sm mt-1 truncate max-w-[300px]">
                        {logs.length > 0 && extractedData.length > 0 
                            ? `Hoodie_${config.states.find(s=>s.enabled)?.abbreviation}_Leaderboard.xlsx` 
                            : 'No files generated yet'}
                    </p>
                </div>
                <div className="h-12 w-12 bg-slate-700 rounded-full flex items-center justify-center">
                    <Download className="w-6 h-6 text-slate-400" />
                </div>
             </div>
          </div>

          {/* Right Column: Visualization & AI Analysis */}
          <div className="flex flex-col gap-6 min-h-0 overflow-y-auto pr-2">
            
            {/* Chart Area */}
            <div className="bg-slate-800 rounded-lg border border-slate-700 p-4 shadow-xl min-h-[300px]">
               <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                     <FileBarChart className="w-5 h-5 text-indigo-400" />
                     <h3 className="font-semibold text-white">Data Preview (Unit Volume)</h3>
                  </div>
                  {extractedData.length === 0 && <span className="text-xs text-slate-500">Waiting for data...</span>}
               </div>

               <div className="h-[250px] w-full">
                  {extractedData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={extractedData.slice(0, 10)} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                        <XAxis type="number" stroke="#94a3b8" fontSize={12} tickFormatter={(val) => `${val/1000}k`} />
                        <YAxis dataKey="brand" type="category" stroke="#94a3b8" fontSize={12} width={80} />
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f1f5f9' }}
                            itemStyle={{ color: '#818cf8' }}
                            formatter={(val: number) => [val.toLocaleString(), 'Units']}
                        />
                        <Bar dataKey="volume" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={20} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center border-2 border-dashed border-slate-700 rounded-lg">
                        <p className="text-slate-600 text-sm">Execute extraction to view trends</p>
                    </div>
                  )}
               </div>
            </div>

            {/* AI Analyst Area */}
            <div className="flex-1 bg-gradient-to-b from-slate-800 to-slate-900 rounded-lg border border-indigo-500/30 p-1 shadow-xl flex flex-col">
               <div className="bg-indigo-950/30 p-3 rounded-t flex items-center justify-between border-b border-indigo-500/20">
                  <div className="flex items-center gap-2 text-indigo-200">
                     <Bot className="w-5 h-5" />
                     <h3 className="font-bold text-sm tracking-wide">AI MARKET ANALYST</h3>
                  </div>
                  <button 
                    onClick={handleAnalyze}
                    disabled={extractedData.length === 0 || isAnalyzing}
                    className="text-xs bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:text-slate-500 text-white px-3 py-1.5 rounded transition-colors flex items-center gap-2"
                  >
                    {isAnalyzing ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                    {analysis ? 'Regenerate Report' : 'Generate Intelligence Report'}
                  </button>
               </div>
               
               <div className="flex-1 p-4 overflow-y-auto min-h-[200px]">
                  {isAnalyzing ? (
                      <div className="flex flex-col items-center justify-center h-full space-y-3">
                          <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                          <p className="text-indigo-300 text-xs animate-pulse">Processing downloaded datasets with Gemini...</p>
                      </div>
                  ) : analysis ? (
                      <div className="prose prose-invert prose-sm max-w-none">
                         <div dangerouslySetInnerHTML={{ __html: analysis.replace(/\n/g, '<br/>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/### (.*?)(<br\/>|$)/g, '<h3 class="text-indigo-300 font-bold mt-4 mb-2">$1</h3>') }} />
                      </div>
                  ) : (
                      <div className="h-full flex flex-col items-center justify-center text-slate-600">
                          <Bot className="w-12 h-12 mb-2 opacity-20" />
                          <p className="text-sm">Ready to analyze extracted data.</p>
                      </div>
                  )}
               </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
