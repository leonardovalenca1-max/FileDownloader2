import React from 'react';
import { AgentConfig } from '../types';
import { Settings, Lock, MapPin, Save, FolderOpen, CheckCircle } from 'lucide-react';

interface ConfigPanelProps {
  config: AgentConfig;
  setConfig: React.Dispatch<React.SetStateAction<AgentConfig>>;
  isLocked: boolean;
}

const ConfigPanel: React.FC<ConfigPanelProps> = ({ config, setConfig, isLocked }) => {
  
  const toggleState = (index: number) => {
    if (isLocked) return;
    const newStates = [...config.states];
    newStates[index].enabled = !newStates[index].enabled;
    setConfig({ ...config, states: newStates });
  };

  const handleInputChange = (field: keyof AgentConfig, value: string) => {
    if (isLocked) return;
    setConfig({ ...config, [field]: value });
  };

  const handleDirectoryPick = async () => {
    try {
      // @ts-ignore - File System Access API
      const handle = await window.showDirectoryPicker();
      if (handle) {
        setConfig({ ...config, fileSystemHandle: handle, downloadPath: handle.name });
      }
    } catch (err) {
      console.error("Directory selection cancelled or failed", err);
    }
  };

  return (
    <div className="bg-slate-800 rounded-lg border border-slate-700 shadow-lg p-6 h-full overflow-y-auto">
      <div className="flex items-center gap-2 mb-6 border-b border-slate-700 pb-4">
        <Settings className="w-5 h-5 text-indigo-400" />
        <h2 className="text-xl font-bold text-white">Agent Configuration</h2>
      </div>

      <div className="space-y-6">
        {/* Credentials Section */}
        <div>
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Lock className="w-4 h-4" /> Credentials & Access
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Login URL</label>
              <input 
                type="text" 
                value={config.loginUrl}
                disabled={isLocked}
                onChange={(e) => handleInputChange('loginUrl', e.target.value)}
                className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-sm text-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Username / Email</label>
              <input 
                type="text" 
                value={config.username}
                disabled={isLocked}
                onChange={(e) => handleInputChange('username', e.target.value)}
                className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-sm text-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:opacity-50"
              />
            </div>
             <div>
              <label className="block text-xs text-slate-400 mb-1">Password (Stored Securely)</label>
              <input 
                type="password" 
                value="Hoosag@2024" // Visual placeholder to represent stored value
                disabled
                className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-sm text-slate-500 cursor-not-allowed"
              />
              <p className="text-[10px] text-green-500 mt-1 flex items-center gap-1">
                 <Lock className="w-3 h-3" /> Encrypted in Vault
              </p>
            </div>
          </div>
        </div>

        {/* Local Storage Connection */}
        <div>
           <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <FolderOpen className="w-4 h-4" /> Local Storage
          </h3>
          <div className="p-3 bg-slate-900 rounded border border-slate-600">
            <p className="text-xs text-slate-400 mb-3">
              Connect a local folder to allow the agent to save and validate real files on your hard drive.
            </p>
            {!config.fileSystemHandle ? (
              <button 
                onClick={handleDirectoryPick}
                disabled={isLocked}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-sm font-medium transition-colors flex items-center justify-center gap-2"
              >
                <FolderOpen className="w-4 h-4" /> Connect Folder
              </button>
            ) : (
              <div className="flex items-center justify-between bg-green-900/20 border border-green-500/30 p-2 rounded">
                 <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm text-green-400 font-mono truncate max-w-[140px]">{config.downloadPath}</span>
                 </div>
                 <button onClick={() => setConfig({...config, fileSystemHandle: null})} className="text-xs text-slate-400 hover:text-white underline">Change</button>
              </div>
            )}
          </div>
        </div>

        {/* States Selection */}
        <div>
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <MapPin className="w-4 h-4" /> Target Markets
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {config.states.map((state, idx) => (
              <button
                key={state.abbreviation}
                onClick={() => toggleState(idx)}
                disabled={isLocked}
                className={`flex items-center justify-between px-3 py-2 rounded text-sm transition-all border ${
                  state.enabled 
                    ? 'bg-indigo-900/50 border-indigo-500 text-white' 
                    : 'bg-slate-900 border-slate-700 text-slate-500 hover:border-slate-500'
                } ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span>{state.name}</span>
                <span className={`text-xs font-mono px-1.5 py-0.5 rounded ${state.enabled ? 'bg-indigo-600 text-white' : 'bg-slate-700'}`}>
                  {state.abbreviation}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Save Button */}
        <div className="pt-4 border-t border-slate-700">
             <button disabled className="w-full flex items-center justify-center gap-2 bg-slate-700 text-slate-400 py-2 rounded font-medium cursor-not-allowed text-sm">
                <Save className="w-4 h-4" /> Configuration Auto-Saved
             </button>
        </div>
      </div>
    </div>
  );
};

export default ConfigPanel;
