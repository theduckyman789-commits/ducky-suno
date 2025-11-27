import React, { useState, useEffect, useRef } from 'react';
import { Settings, Sparkles, Music, Mic2, AlertTriangle, RefreshCw } from 'lucide-react';
import { KieService, getStoredConfig } from './services/kieService';
import { Song, GeneratePayload } from './types';
import { SongCard } from './components/SongCard';
import { SettingsModal } from './components/SettingsModal';
import { AudioPlayer } from './components/AudioPlayer';

const App: React.FC = () => {
  const [mode, setMode] = useState<'simple' | 'custom'>('simple');
  const [songs, setSongs] = useState<Song[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  
  // Inputs
  const [prompt, setPrompt] = useState('');
  const [customLyrics, setCustomLyrics] = useState('');
  const [style, setStyle] = useState('');
  const [title, setTitle] = useState('');
  const [instrumental, setInstrumental] = useState(false);

  // Polling Logic
  const pollingRef = useRef<number | null>(null);

  useEffect(() => {
    // Check for API key on mount
    const { apiKey } = getStoredConfig();
    if (!apiKey) setApiKeyMissing(true);

    return () => {
        if (pollingRef.current) window.clearInterval(pollingRef.current);
    };
  }, []);

  const startPolling = (ids: string[]) => {
    if (pollingRef.current) window.clearInterval(pollingRef.current);
    
    // Poll every 5 seconds
    pollingRef.current = window.setInterval(async () => {
       try {
           const updatedSongs = await KieService.getIds(ids);
           
           setSongs(prevSongs => {
               // Merge updates safely
               const newMap = new Map<string, Song>(prevSongs.map(s => [s.id, s]));
               
               updatedSongs.forEach(s => {
                   // When merging, if API response lacks created_at (common in queue), keep local
                   const existing = newMap.get(s.id);
                   const merged = { ...existing, ...s };
                   
                   // Ensure created_at persists if API misses it
                   if (!merged.created_at && existing?.created_at) {
                       merged.created_at = existing.created_at;
                   }
                   
                   newMap.set(s.id, merged as Song);
               });

               return Array.from(newMap.values()).sort((a,b) => {
                   const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
                   const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
                   // Safe sort handling NaN
                   const valA = isNaN(timeA) ? 0 : timeA;
                   const valB = isNaN(timeB) ? 0 : timeB;
                   return valB - valA;
               });
           });

           // Check if all are done
           const allDone = updatedSongs.every(s => s.status === 'complete' || s.status === 'error');
           if (allDone && updatedSongs.length > 0) {
               if(pollingRef.current) window.clearInterval(pollingRef.current);
               setIsGenerating(false);
           }
       } catch (error) {
           console.error("Polling error", error);
       }
    }, 5000);
  };

  const handleGenerate = async () => {
    const { apiKey } = getStoredConfig();
    if (!apiKey) {
        setShowSettings(true);
        return;
    }

    if (mode === 'simple' && !prompt) return;
    if (mode === 'custom' && !style) return; // Style usually mandatory for custom

    setIsGenerating(true);

    try {
        const payload: GeneratePayload = {
            mv: 'chirp-v3-0',
            make_instrumental: instrumental,
        };

        if (mode === 'simple') {
            payload.prompt = prompt;
        } else {
            payload.prompt = customLyrics || ""; // Empty for purely instrumental sometimes, or lyrics
            payload.tags = style;
            payload.title = title;
        }

        const ids = await KieService.generate(payload);
        
        // Add placeholders immediately to UI
        const newPlaceholders: Song[] = ids.map(id => ({
            id,
            title: title || (mode === 'simple' ? prompt.substring(0, 20) : 'New Song'),
            image_url: '',
            created_at: new Date().toISOString(),
            model_name: 'v3',
            status: 'queueing',
            tags: style,
            prompt: mode === 'simple' ? prompt : customLyrics
        }));

        setSongs(prev => [...newPlaceholders, ...prev]);
        
        // Start polling these IDs + any other pending ones
        const pendingIds = [...ids, ...songs.filter(s => s.status === 'queueing' || s.status === 'streaming').map(s => s.id)];
        startPolling(Array.from(new Set(pendingIds)));

        // Reset text inputs? No, keep them for tweaks.
    } catch (error: any) {
        alert(error.message);
        setIsGenerating(false);
    }
  };

  const handlePlayPause = (song: Song) => {
      if (currentSong?.id === song.id) {
          setIsPlaying(!isPlaying);
      } else {
          setCurrentSong(song);
          setIsPlaying(true);
      }
  };

  return (
    <div className="min-h-screen pb-24">
      <SettingsModal isOpen={showSettings} onClose={() => {
          setShowSettings(false);
          setApiKeyMissing(!getStoredConfig().apiKey);
      }} />

      {/* Header */}
      <header className="sticky top-0 z-30 bg-zinc-950/80 backdrop-blur-md border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-violet-600 to-indigo-600 rounded-lg flex items-center justify-center">
                    <Music className="text-white" size={20} />
                </div>
                <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-400">
                    SunoTune <span className="text-xs font-normal text-zinc-500 bg-zinc-900 px-2 py-0.5 rounded-full border border-zinc-800 ml-2">Kie.ai</span>
                </h1>
            </div>

            <div className="flex items-center gap-3">
                {apiKeyMissing && (
                    <button 
                        onClick={() => setShowSettings(true)}
                        className="flex items-center gap-2 text-xs font-bold text-amber-400 bg-amber-950/30 border border-amber-900/50 px-3 py-1.5 rounded-full animate-pulse"
                    >
                        <AlertTriangle size={14} /> Config Needed
                    </button>
                )}
                <button 
                    onClick={() => setShowSettings(true)}
                    className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-full transition-colors"
                    title="Settings"
                >
                    <Settings size={20} />
                </button>
            </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Panel: Generator */}
          <div className="lg:col-span-4 space-y-6">
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl">
                  {/* Mode Switcher */}
                  <div className="flex p-1 bg-zinc-950 rounded-lg mb-6 border border-zinc-800">
                      <button 
                        onClick={() => setMode('simple')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all ${mode === 'simple' ? 'bg-zinc-800 text-white shadow-md' : 'text-zinc-500 hover:text-zinc-300'}`}
                      >
                          <Sparkles size={16} /> Simple
                      </button>
                      <button 
                        onClick={() => setMode('custom')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all ${mode === 'custom' ? 'bg-zinc-800 text-white shadow-md' : 'text-zinc-500 hover:text-zinc-300'}`}
                      >
                          <Mic2 size={16} /> Custom
                      </button>
                  </div>

                  {/* Form */}
                  <div className="space-y-4">
                      {mode === 'custom' && (
                        <>
                             <div>
                                <label className="block text-xs font-bold text-zinc-400 mb-1 ml-1">Lyrics (Optional)</label>
                                <textarea 
                                    value={customLyrics}
                                    onChange={(e) => setCustomLyrics(e.target.value)}
                                    className="w-full h-32 bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all placeholder:text-zinc-600 resize-none"
                                    placeholder="Enter your lyrics here, or [Instrumental] tags..."
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-zinc-400 mb-1 ml-1">Style of Music</label>
                                <input 
                                    type="text"
                                    value={style}
                                    onChange={(e) => setStyle(e.target.value)}
                                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-violet-500 transition-all placeholder:text-zinc-600"
                                    placeholder="e.g. 80s pop, synthwave, upbeat"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-zinc-400 mb-1 ml-1">Song Title</label>
                                <input 
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-violet-500 transition-all placeholder:text-zinc-600"
                                    placeholder="My Awesome Track"
                                />
                            </div>
                        </>
                      )}

                      {mode === 'simple' && (
                          <div>
                            <label className="block text-xs font-bold text-zinc-400 mb-1 ml-1">Song Description</label>
                            <textarea 
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                className="w-full h-40 bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all placeholder:text-zinc-600 resize-none"
                                placeholder="A groovy funk song about coding in the rain..."
                            />
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2">
                           <label className="flex items-center gap-2 cursor-pointer group">
                               <div className={`w-10 h-6 rounded-full p-1 transition-colors ${instrumental ? 'bg-violet-600' : 'bg-zinc-700'}`} onClick={() => setInstrumental(!instrumental)}>
                                   <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform ${instrumental ? 'translate-x-4' : 'translate-x-0'}`} />
                               </div>
                               <span className="text-sm text-zinc-400 group-hover:text-zinc-200">Instrumental</span>
                           </label>
                           <span className="text-xs text-zinc-600">v3.0</span>
                      </div>

                      <button 
                        onClick={handleGenerate}
                        disabled={isGenerating || apiKeyMissing}
                        className={`w-full h-12 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-violet-900/20 ${
                            isGenerating 
                            ? 'bg-zinc-800 text-zinc-400 cursor-not-allowed' 
                            : apiKeyMissing 
                                ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                                : 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white'
                        }`}
                      >
                          {isGenerating ? <RefreshCw className="animate-spin" size={20} /> : <Sparkles size={20} />}
                          {isGenerating ? 'Creating Magic...' : 'Generate Music'}
                      </button>
                      
                      {apiKeyMissing && (
                          <p className="text-center text-xs text-red-400">Please configure API Key in settings.</p>
                      )}
                  </div>
              </div>
          </div>

          {/* Right Panel: Library */}
          <div className="lg:col-span-8">
              <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                      <Music className="text-violet-500" /> Library
                  </h2>
                  <span className="text-zinc-500 text-sm">{songs.length} Tracks</span>
              </div>

              {songs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-zinc-800 rounded-2xl bg-zinc-900/30">
                      <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mb-4 text-zinc-600">
                          <Music size={32} />
                      </div>
                      <h3 className="text-zinc-300 font-medium mb-1">No songs generated yet</h3>
                      <p className="text-zinc-500 text-sm">Create your first AI masterpiece on the left.</p>
                  </div>
              ) : (
                  <div className="space-y-4">
                      {songs.map(song => (
                          <SongCard 
                            key={song.id} 
                            song={song} 
                            isPlaying={currentSong?.id === song.id && isPlaying}
                            onPlayPause={handlePlayPause}
                          />
                      ))}
                  </div>
              )}
          </div>

      </main>

      {/* Player */}
      <AudioPlayer 
        song={currentSong} 
        isPlaying={isPlaying} 
        onPlayPause={() => setIsPlaying(!isPlaying)}
        onClose={() => {
            setIsPlaying(false);
            setCurrentSong(null);
        }}
      />
    </div>
  );
};

export default App;