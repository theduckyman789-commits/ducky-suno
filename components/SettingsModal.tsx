import React, { useState, useEffect } from 'react';
import { X, Save, Key, Globe } from 'lucide-react';
import { getStoredConfig, saveConfig, DEFAULT_BASE_URL } from '../services/kieService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState(DEFAULT_BASE_URL);

  useEffect(() => {
    if (isOpen) {
      const config = getStoredConfig();
      setApiKey(config.apiKey);
      setBaseUrl(config.baseUrl);
    }
  }, [isOpen]);

  const handleSave = () => {
    saveConfig(apiKey, baseUrl);
    onClose();
    window.location.reload(); // Reload to refresh services with new config
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-zinc-900 border border-zinc-700 rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b border-zinc-800 bg-zinc-900">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Key size={20} className="text-violet-400" />
            API Configuration
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300 flex items-center gap-2">
              Kie.ai API Key <span className="text-red-500">*</span>
            </label>
            <input 
              type="password" 
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-..."
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all"
            />
            <p className="text-xs text-zinc-500">
              Your key is stored locally in your browser.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300 flex items-center gap-2">
              <Globe size={16} /> Base URL
            </label>
            <input 
              type="text" 
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://api.kie.ai/suno/v1"
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all"
            />
          </div>
        </div>

        <div className="p-4 border-t border-zinc-800 bg-zinc-900 flex justify-end">
          <button 
            onClick={handleSave}
            className="flex items-center gap-2 bg-violet-600 hover:bg-violet-500 text-white px-6 py-2 rounded-lg font-medium transition-colors"
          >
            <Save size={18} />
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
};