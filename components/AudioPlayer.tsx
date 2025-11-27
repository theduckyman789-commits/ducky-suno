import React, { useRef, useEffect, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, X } from 'lucide-react';
import { Song } from '../types';

interface AudioPlayerProps {
  song: Song | null;
  isPlaying: boolean;
  onPlayPause: () => void;
  onClose: () => void;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ song, isPlaying, onPlayPause, onClose }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(0.7);

  useEffect(() => {
    if (song && audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Playback failed:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, song]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const current = audioRef.current.currentTime;
      const duration = audioRef.current.duration || 1;
      setProgress((current / duration) * 100);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (audioRef.current) {
      const seekTime = (Number(e.target.value) / 100) * audioRef.current.duration;
      audioRef.current.currentTime = seekTime;
      setProgress(Number(e.target.value));
    }
  };

  if (!song) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-zinc-900 border-t border-zinc-700 shadow-2xl p-3 z-40 animate-slide-up">
      <audio 
        ref={audioRef} 
        src={song.audio_url} 
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => onPlayPause()} // Simple toggle off when done
      />
      
      <div className="max-w-6xl mx-auto flex items-center gap-4 md:gap-8">
        {/* Track Info */}
        <div className="flex items-center gap-3 w-48 md:w-64 truncate">
           <div className="w-12 h-12 bg-zinc-800 rounded-md overflow-hidden shrink-0">
               {song.image_url && <img src={song.image_url} alt="Cover" className="w-full h-full object-cover" />}
           </div>
           <div className="overflow-hidden">
               <h4 className="text-white font-medium truncate">{song.title || 'Processing...'}</h4>
               <p className="text-xs text-zinc-400 truncate">{song.tags || 'Generated Song'}</p>
           </div>
        </div>

        {/* Controls */}
        <div className="flex-1 flex flex-col items-center max-w-xl">
             <div className="flex items-center gap-6 mb-1">
                 <button className="text-zinc-400 hover:text-white"><SkipBack size={20} /></button>
                 <button 
                    onClick={onPlayPause}
                    className="bg-white text-black rounded-full p-2 hover:scale-105 transition-transform"
                 >
                    {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
                 </button>
                 <button className="text-zinc-400 hover:text-white"><SkipForward size={20} /></button>
             </div>
             
             <div className="w-full flex items-center gap-2 text-xs text-zinc-500 font-mono">
                <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    value={progress}
                    onChange={handleSeek}
                    className="w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-violet-500"
                />
             </div>
        </div>

        {/* Volume & Close */}
        <div className="flex items-center gap-4 w-48 md:w-64 justify-end">
            <div className="flex items-center gap-2 group">
                <Volume2 size={18} className="text-zinc-400" />
                <input 
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={volume}
                    onChange={(e) => {
                        const val = Number(e.target.value);
                        setVolume(val);
                        if(audioRef.current) audioRef.current.volume = val;
                    }}
                    className="w-20 h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
                />
            </div>
            <button onClick={onClose} className="text-zinc-500 hover:text-white p-2">
                <X size={20} />
            </button>
        </div>
      </div>
    </div>
  );
};