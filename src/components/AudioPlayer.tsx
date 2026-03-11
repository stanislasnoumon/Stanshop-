import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, Download, Music } from 'lucide-react';
import { motion } from 'motion/react';
import { AudioEffects } from './AudioEffects';

interface Track {
  id: string;
  url: string;
  title: string;
  timestamp: number;
}

interface AudioPlayerProps {
  tracks: Track[];
  currentTrackIndex: number;
  onTrackChange: (index: number) => void;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ tracks, currentTrackIndex, onTrackChange }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  const currentTrack = tracks[currentTrackIndex];

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        setIsPlaying(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(() => setIsPlaying(false));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const current = audioRef.current.currentTime;
      const total = audioRef.current.duration;
      setProgress((current / total) * 100);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const seekTime = (parseFloat(e.target.value) / 100) * duration;
    if (audioRef.current) {
      audioRef.current.currentTime = seekTime;
      setProgress(parseFloat(e.target.value));
    }
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (!currentTrack) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-4xl px-4 z-50"
    >
      <div className="glass-card p-6 shadow-2xl border-white/20">
        <audio
          ref={audioRef}
          src={currentTrack.url}
          crossOrigin="anonymous"
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={() => setIsPlaying(false)}
        />

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-orange-500/20 flex items-center justify-center">
                <Music className="w-6 h-6 text-orange-500" />
              </div>
              <div>
                <h4 className="font-semibold text-white truncate max-w-[200px]">{currentTrack.title}</h4>
                <p className="text-xs text-white/40">AI Generated</p>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <button 
                onClick={() => onTrackChange(Math.max(0, currentTrackIndex - 1))}
                className="text-white/60 hover:text-white transition-colors"
              >
                <SkipBack className="w-6 h-6" />
              </button>
              
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className={`
                  w-14 h-14 rounded-full bg-orange-500 flex items-center justify-center 
                  hover:scale-105 transition-transform shadow-lg shadow-orange-500/20
                  ${isPlaying ? 'animate-pulse' : ''}
                `}
              >
                {isPlaying ? <Pause className="w-6 h-6 fill-white" /> : <Play className="w-6 h-6 fill-white ml-1" />}
              </button>

              <button 
                onClick={() => onTrackChange(Math.min(tracks.length - 1, currentTrackIndex + 1))}
                className="text-white/60 hover:text-white transition-colors"
              >
                <SkipForward className="w-6 h-6" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <AudioEffects audioElement={audioRef.current} />
              <a
                href={currentTrack.url}
                download={`${currentTrack.title}.mp3`}
                className="p-2 rounded-full hover:bg-white/10 transition-colors text-white/60 hover:text-white"
              >
                <Download className="w-5 h-5" />
              </a>
              <div className="flex items-center gap-2 text-white/60">
                <Volume2 className="w-5 h-5" />
                <div className="w-20 h-1 bg-white/10 rounded-full overflow-hidden">
                  <div className="w-3/4 h-full bg-white/40" />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs font-mono text-white/40 w-10">{formatTime(audioRef.current?.currentTime || 0)}</span>
            <input
              type="range"
              value={progress}
              onChange={handleSeek}
              className="flex-1 h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-orange-500"
            />
            <span className="text-xs font-mono text-white/40 w-10">{formatTime(duration)}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
