import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, MessageCircle, Share2, Play, User, Music, Filter, Search, X } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import { CommentSection } from './CommentSection';

interface Track {
  id: string;
  title: string;
  url: string;
  username: string;
  avatar?: string;
  likes: number;
  comment_count: number;
  is_liked: number;
  genre?: string;
  bpm?: number;
  key?: string;
  mood?: string;
  timestamp: string;
}

const GENRES = ['All', 'Pop', 'Rock', 'Electronic', 'Jazz', 'Hip Hop', 'Classical'];

interface CommunityFeedProps {
  onPlay: (url: string, title: string) => void;
  userId: string;
  username: string;
}

export const CommunityFeed: React.FC<CommunityFeedProps> = ({ onPlay, userId, username }) => {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const newSocket = io();
    setSocket(newSocket);

    fetch(`/api/community/tracks?userId=${userId}`)
      .then(res => res.json())
      .then(data => setTracks(data));

    newSocket.on('track:shared', (newTrack: Track) => {
      setTracks(prev => [newTrack, ...prev]);
    });

    newSocket.on('track:liked', ({ trackId, likes }) => {
      setTracks(prev => prev.map(t => t.id === trackId ? { ...t, likes } : t));
    });

    newSocket.on('comment:new', ({ trackId }) => {
      setTracks(prev => prev.map(t => t.id === trackId ? { ...t, comment_count: t.comment_count + 1 } : t));
    });

    return () => {
      newSocket.close();
    };
  }, []);

  const handleLike = (trackId: string) => {
    // Optimistic update for the current user
    setTracks(prev => prev.map(t => 
      t.id === trackId 
        ? { ...t, is_liked: t.is_liked ? 0 : 1, likes: t.is_liked ? t.likes - 1 : t.likes + 1 } 
        : t
    ));
    socket?.emit('like:track', { trackId, userId });
  };

  const filteredTracks = tracks.filter(track => {
    const matchesGenre = selectedGenre === 'All' || track.genre === selectedGenre;
    const matchesSearch = 
      track.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      track.username.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesGenre && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-3xl font-bold glow-text">Community Feed</h2>
          <div className="flex items-center gap-2 text-[10px] text-white/40 font-bold uppercase tracking-widest">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            Live Updates
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 flex-1 max-w-2xl">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
            <input 
              type="text"
              placeholder="Search tracks or artists..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-10 text-sm focus:outline-none focus:border-orange-500/50 transition-all"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-white/10 rounded-full transition-colors"
              >
                <X className="w-3 h-3 text-white/40" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 overflow-x-auto pb-2 sm:pb-0 custom-scrollbar">
            <div className="flex items-center gap-2 text-white/40 shrink-0">
              <Filter className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Filter</span>
            </div>
            <div className="flex items-center gap-2">
              {GENRES.map(genre => (
                <button
                  key={genre}
                  onClick={() => setSelectedGenre(genre)}
                  className={`
                    relative px-4 py-1.5 rounded-full text-[10px] font-bold whitespace-nowrap transition-all uppercase tracking-wider border
                    ${selectedGenre === genre 
                      ? 'bg-orange-500 border-orange-400 text-white shadow-[0_0_20px_rgba(249,115,22,0.3)] scale-105' 
                      : 'bg-white/5 text-white/40 hover:bg-white/10 hover:text-white border-white/5'}
                  `}
                >
                  {genre}
                  {selectedGenre === genre && (
                    <motion.div 
                      layoutId="activeGenre"
                      className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-white rounded-full"
                    />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredTracks.map((track) => (
            <motion.div
              key={track.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="glass-card p-6 space-y-4 group hover:border-orange-500/30 transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                    {track.avatar ? (
                      <img src={track.avatar} alt={track.username} className="w-full h-full rounded-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <User className="w-5 h-5 text-white/40" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold">{track.username}</p>
                    <p className="text-[10px] text-white/40 uppercase tracking-widest">
                      {new Date(track.timestamp).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => onPlay(track.url, track.title)}
                  className="w-10 h-10 rounded-full bg-orange-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Play className="w-5 h-5 fill-white ml-1" />
                </button>
              </div>

              <div className="p-4 bg-white/5 rounded-xl border border-white/5 group-hover:bg-white/10 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-orange-500/20 flex items-center justify-center">
                    <Music className="w-6 h-6 text-orange-500" />
                  </div>
                  <h4 className="font-semibold truncate flex-1">{track.title}</h4>
                  <div className="flex flex-col items-end gap-1">
                    {track.genre && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-500 border border-orange-500/20">
                        {track.genre}
                      </span>
                    )}
                    {track.bpm && (
                      <span className="text-[10px] text-white/40 font-mono">{track.bpm} BPM</span>
                    )}
                  </div>
                </div>
                {(track.key || track.mood) && (
                  <div className="flex gap-2 mt-2">
                    {track.key && (
                      <span className="text-[10px] text-white/40 bg-white/5 px-2 py-0.5 rounded border border-white/5">
                        {track.key}
                      </span>
                    )}
                    {track.mood && (
                      <span className="text-[10px] text-white/40 bg-white/5 px-2 py-0.5 rounded border border-white/5">
                        {track.mood}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => handleLike(track.id)}
                    className={`flex items-center gap-1.5 text-sm transition-colors ${track.is_liked ? 'text-orange-500' : 'text-white/60 hover:text-orange-500'}`}
                  >
                    <motion.div
                      whileTap={{ scale: 1.5 }}
                      transition={{ type: "spring", stiffness: 400, damping: 10 }}
                    >
                      <Heart className={`w-4 h-4 ${track.is_liked ? 'fill-orange-500' : ''}`} />
                    </motion.div>
                    <motion.span
                      key={track.likes}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      {track.likes}
                    </motion.span>
                  </button>
                  <button 
                    onClick={() => setSelectedTrackId(selectedTrackId === track.id ? null : track.id)}
                    className="flex items-center gap-1.5 text-sm text-white/60 hover:text-blue-400 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{track.comment_count}</span>
                  </button>
                </div>
                <button className="text-white/40 hover:text-white transition-colors">
                  <Share2 className="w-4 h-4" />
                </button>
              </div>

              <AnimatePresence>
                {selectedTrackId === track.id && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="pt-4 border-t border-white/5">
                      <CommentSection 
                        trackId={track.id} 
                        userId={userId} 
                        username={username}
                        socket={socket}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
