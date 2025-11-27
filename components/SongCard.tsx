import React from 'react';
import { Play, Pause, Download, Music2, AlertCircle, Loader2 } from 'lucide-react';
import { Song } from '../types';

interface SongCardProps {
  song: Song;
  isPlaying: boolean;
  onPlayPause: (song: Song) => void;
}

export const SongCard: React.FC<SongCardProps> = ({ song, isPlaying, onPlayPause }) => {
  const isReady = song.status === 'complete' || song.status === 'streaming';
  const isFailed = song.status === 'error';
  const isProcessing = !isReady && !isFailed;

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      // Check if date is valid
      if (isNaN(date.getTime())) return '';
      return date.toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
      });
    } catch (e) {
      return '';
    }
  };

  return (
    <div className={`group relative bg-zinc-900 border ${isPlaying ? 'border-violet-500' : 'border-zinc-800'} hover:border-zinc-600 rounded-xl overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-violet-900/10`}>
      {/* Status Badge */}
      <div className="absolute top-2 right-2 z-10">
        {isProcessing && (
          <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md text-amber-400 text-xs font-bold px-2 py-1 rounded-full border border-amber-500/30">
            <Loader2 size={12} className="animate-spin" /> Generating
          </div>
        )}
        {isFailed && (
          <div className="flex items-center gap-1 bg-red-900/80 backdrop-blur-md text-red-200 text-xs font-bold px-2 py-1 rounded-full border border-red-500/30">
            <AlertCircle size={12} /> Failed
          </div>
        )}
      </div>

      <div className="flex flex-col md:flex-row h-full">
        {/* Image / Cover */}
        <div className="relative w-full md:w-48 h-48 md:h-auto shrink-0 bg-zinc-950 flex items-center justify-center">
            {song.image_url ? (
                <img src={song.image_url} alt={song.title} className="w-full h-full object-cover" />
            ) : (
                <Music2 className="text-zinc-700 w-12 h-12" />
            )}
            
            {/* Play Overlay */}
            {isReady && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                        onClick={() => onPlayPause(song)}
                        className="bg-violet-600 hover:bg-violet-500 text-white p-3 rounded-full shadow-lg transform scale-90 group-hover:scale-100 transition-transform"
                    >
                        {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
                    </button>
                </div>
            )}
        </div>

        {/* Content */}
        <div className="flex-1 p-4 flex flex-col justify-between">
            <div>
                <h3 className="text-lg font-bold text-white mb-1 line-clamp-1" title={song.title || 'Untitled'}>
                    {song.title || 'Untitled Song'}
                </h3>
                <p className="text-xs text-zinc-400 mb-3 font-mono">
                    {formatDate(song.created_at)}
                </p>
                
                {song.tags && (
                    <div className="flex flex-wrap gap-1 mb-3">
                        {song.tags.split(',').slice(0, 3).map((tag, i) => (
                            <span key={i} className="text-xs bg-zinc-800 text-zinc-300 px-2 py-1 rounded-md border border-zinc-700">
                                {tag.trim()}
                            </span>
                        ))}
                    </div>
                )}
                
                <p className="text-sm text-zinc-400 line-clamp-3 italic">
                    {song.prompt || song.gpt_description_prompt || "No prompt details."}
                </p>
            </div>

            <div className="mt-4 flex justify-between items-center border-t border-zinc-800 pt-3">
               <span className="text-xs text-zinc-500 uppercase font-bold tracking-wider">
                   {song.model_name || 'v3'}
               </span>
               
               {song.audio_url && (
                   <a 
                     href={song.audio_url} 
                     download 
                     target="_blank"
                     rel="noreferrer"
                     className="text-zinc-400 hover:text-violet-400 transition-colors p-1"
                     title="Download Audio"
                   >
                       <Download size={18} />
                   </a>
               )}
            </div>
        </div>
      </div>
    </div>
  );
};