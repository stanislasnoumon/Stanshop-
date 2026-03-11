/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Music, 
  Sparkles, 
  History, 
  Phone, 
  MessageCircle, 
  Send, 
  User,
  Heart,
  AudioWaveform as Waveform,
  Users,
  Share2,
  Globe
} from 'lucide-react';
import { AudioUploader } from './components/AudioUploader';
import { MusicGenerator } from './components/MusicGenerator';
import { AudioPlayer } from './components/AudioPlayer';
import { CommunityFeed } from './components/CommunityFeed';

interface Track {
  id: string;
  url: string;
  title: string;
  timestamp: number;
  bpm?: number;
  key?: string;
  mood?: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'studio' | 'community'>('studio');
  const [tracks, setTracks] = useState<Track[]>([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [uploadedFile, setUploadedFile] = useState<File | undefined>();
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Share Modal State
  const [sharingTrack, setSharingTrack] = useState<Track | null>(null);
  const [editingTrack, setEditingTrack] = useState<Track | null>(null);
  const [shareGenre, setShareGenre] = useState('Pop');
  const [discordWebhook, setDiscordWebhook] = useState('');
  const [isSharing, setIsSharing] = useState(false);
  
  // User Identity
  const [userId] = useState(() => localStorage.getItem('stanshop_user_id') || Math.random().toString(36).substr(2, 9));
  const [username, setUsername] = useState(() => localStorage.getItem('stanshop_username') || `User_${Math.random().toString(36).substr(2, 4)}`);

  useEffect(() => {
    localStorage.setItem('stanshop_user_id', userId);
    localStorage.setItem('stanshop_username', username);
  }, [userId, username]);

  const handleUpload = (file: File) => {
    setUploadedFile(file);
  };

  const handleGenerated = (url: string, title: string, metadata?: { bpm?: number; key?: string; mood?: string }) => {
    const newTrack: Track = {
      id: Math.random().toString(36).substr(2, 9),
      url,
      title,
      timestamp: Date.now(),
      bpm: metadata?.bpm || 120,
      key: metadata?.key || 'C Major',
      mood: metadata?.mood || 'Energetic'
    };
    setTracks([newTrack, ...tracks]);
    setCurrentTrackIndex(0);
    setUploadedFile(undefined);
  };

  const updateTrackMetadata = (id: string, metadata: Partial<Track>) => {
    setTracks(prev => prev.map(t => t.id === id ? { ...t, ...metadata } : t));
    setEditingTrack(null);
  };

  const handleShare = async () => {
    if (!sharingTrack) return;
    
    setIsSharing(true);
    try {
      const res = await fetch('/api/community/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: sharingTrack.id,
          title: sharingTrack.title,
          url: sharingTrack.url,
          userId,
          username,
          genre: shareGenre,
          discordWebhook: discordWebhook.trim() || undefined,
          bpm: sharingTrack.bpm,
          key: sharingTrack.key,
          mood: sharingTrack.mood
        })
      });
      if (res.ok) {
        setSharingTrack(null);
        // Show a success state or toast if possible, but alert is fine for now
        alert('Track shared with the community!');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSharing(false);
    }
  };

  const playFromCommunity = (url: string, title: string) => {
    const newTrack: Track = {
      id: 'comm-' + Math.random().toString(36).substr(2, 5),
      url,
      title,
      timestamp: Date.now()
    };
    setTracks([newTrack, ...tracks]);
    setCurrentTrackIndex(0);
  };

  return (
    <div className="min-h-screen font-sans selection:bg-orange-500/30">
      <div className="atmosphere atmosphere-pulse" />
      
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-8 py-6 flex justify-between items-center bg-gradient-to-b from-black/50 to-transparent backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/20">
            <Music className="text-white w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight glow-text">
            Stanshop <span className="text-orange-500">G-star</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-2 p-1 bg-white/5 rounded-full border border-white/10">
            <button 
              onClick={() => setActiveTab('studio')}
              className={`flex items-center gap-2 px-6 py-2 rounded-full text-sm font-medium transition-all ${activeTab === 'studio' ? 'bg-orange-500 text-white' : 'text-white/40 hover:text-white'}`}
            >
              <Sparkles className="w-4 h-4" />
              Studio
            </button>
            <button 
              onClick={() => setActiveTab('community')}
              className={`flex items-center gap-2 px-6 py-2 rounded-full text-sm font-medium transition-all ${activeTab === 'community' ? 'bg-orange-500 text-white' : 'text-white/40 hover:text-white'}`}
            >
              <Globe className="w-4 h-4" />
              Community
            </button>
          </div>
          
          <div className="flex items-center gap-3 px-4 py-2 bg-white/5 rounded-full border border-white/10">
            <User className="w-4 h-4 text-orange-500" />
            <input 
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="bg-transparent text-sm font-medium focus:outline-none w-24"
            />
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 pt-32 pb-48">
        <AnimatePresence mode="wait">
          {activeTab === 'studio' ? (
            <motion.div 
              key="studio"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-12"
            >
              {/* Left Column: Generator */}
              <div className="lg:col-span-7 space-y-12">
                <header className="space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-500 text-xs font-bold uppercase tracking-wider">
                    <Sparkles className="w-3 h-3" />
                    Next-Gen AI Music
                  </div>
                  <h2 className="text-6xl font-bold leading-tight">
                    Create your next <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-orange-300">Masterpiece</span>
                  </h2>
                  <p className="text-xl text-white/40 max-w-lg">
                    Import your audio, add instruments, and master your tracks with professional-grade AI.
                  </p>
                </header>

                <div className="space-y-8">
                  <AudioUploader onUpload={handleUpload} isProcessing={isProcessing} />
                  <MusicGenerator onGenerated={handleGenerated} uploadedFile={uploadedFile} />
                </div>
              </div>

              {/* Right Column: History & Stats */}
              <div className="lg:col-span-5 space-y-8">
                <div className="glass-card p-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 font-semibold">
                      <History className="w-4 h-4 text-orange-500" />
                      Recent Creations
                    </h3>
                    <span className="text-xs text-white/40">{tracks.length} tracks</span>
                  </div>

                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    <AnimatePresence mode="popLayout">
                      {tracks.length === 0 ? (
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="text-center py-12 text-white/20"
                        >
                          <Waveform className="w-12 h-12 mx-auto mb-4 opacity-10" />
                          <p className="text-sm">No tracks yet. Start creating!</p>
                        </motion.div>
                      ) : (
                        tracks.map((track, index) => (
                          <motion.div
                            key={track.id}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className={`
                              group flex items-center gap-4 p-3 rounded-xl cursor-pointer transition-all
                              ${currentTrackIndex === index ? 'bg-orange-500/20 border border-orange-500/30' : 'hover:bg-white/5 border border-transparent'}
                            `}
                          >
                            <div 
                              onClick={() => setCurrentTrackIndex(index)}
                              className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center group-hover:bg-orange-500/20 transition-colors"
                            >
                              <Music className={`w-5 h-5 ${currentTrackIndex === index ? 'text-orange-500' : 'text-white/40'}`} />
                            </div>
                            <div className="flex-1 min-w-0" onClick={() => setCurrentTrackIndex(index)}>
                              <p className="text-sm font-medium truncate">{track.title}</p>
                              <div className="flex items-center gap-2">
                                <p className="text-[10px] text-white/40">{new Date(track.timestamp).toLocaleTimeString()}</p>
                                {track.bpm && (
                                  <span className="text-[10px] text-orange-500/60 font-mono">{track.bpm} BPM</span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                              <button 
                                onClick={() => setEditingTrack(track)}
                                className="p-2 rounded-lg hover:bg-orange-500/20 text-white/20 hover:text-orange-500 transition-all"
                                title="Edit Metadata"
                              >
                                <Sparkles className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => setSharingTrack(track)}
                                className="p-2 rounded-lg hover:bg-orange-500/20 text-white/20 hover:text-orange-500 transition-all"
                                title="Share to Community"
                              >
                                <Share2 className="w-4 h-4" />
                              </button>
                            </div>
                          </motion.div>
                        ))
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Author Info */}
                <div className="glass-card p-6 space-y-6 border-orange-500/10">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-500 to-orange-300 flex items-center justify-center">
                      <User className="text-white w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold">noumon Stanislas</h4>
                      <p className="text-xs text-orange-500 font-medium uppercase tracking-widest">Creator & Developer</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-3 text-sm text-white/60">
                      <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                        <Phone className="w-4 h-4" />
                      </div>
                      <span>+229 01 96 01 51 15</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-white/60">
                      <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                        <MessageCircle className="w-4 h-4" />
                      </div>
                      <span>01 41 55 47 01</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-white/60">
                      <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                        <Send className="w-4 h-4" />
                      </div>
                      <span>WhatsApp / Telegram</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="community"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <CommunityFeed 
                onPlay={playFromCommunity} 
                userId={userId} 
                username={username} 
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Audio Player */}
      {tracks.length > 0 && (
        <AudioPlayer 
          tracks={tracks} 
          currentTrackIndex={currentTrackIndex} 
          onTrackChange={setCurrentTrackIndex} 
        />
      )}

      {/* Metadata Editor Modal */}
      <AnimatePresence>
        {editingTrack && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingTrack(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md glass-card p-8 space-y-8"
            >
              <div className="space-y-2">
                <h3 className="text-2xl font-bold">Edit Metadata</h3>
                <p className="text-white/40 text-sm">Refine the details of your track.</p>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Track Title</label>
                  <input 
                    type="text"
                    value={editingTrack.title}
                    onChange={(e) => setEditingTrack({...editingTrack, title: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-orange-500/50 transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white/40 uppercase tracking-widest">BPM</label>
                    <input 
                      type="number"
                      value={editingTrack.bpm || ''}
                      onChange={(e) => setEditingTrack({...editingTrack, bpm: parseInt(e.target.value) || 0})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-orange-500/50 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Key</label>
                    <input 
                      type="text"
                      placeholder="e.g. C Major"
                      value={editingTrack.key || ''}
                      onChange={(e) => setEditingTrack({...editingTrack, key: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-orange-500/50 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Mood</label>
                  <input 
                    type="text"
                    placeholder="e.g. Chill, Energetic"
                    value={editingTrack.mood || ''}
                    onChange={(e) => setEditingTrack({...editingTrack, mood: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-orange-500/50 transition-all"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  onClick={() => setEditingTrack(null)}
                  className="flex-1 px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-bold transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => updateTrackMetadata(editingTrack.id, editingTrack)}
                  className="flex-1 px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-sm font-bold transition-all shadow-lg shadow-orange-500/20"
                >
                  Save Changes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Share Modal */}
      <AnimatePresence>
        {sharingTrack && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSharingTrack(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md glass-card p-8 space-y-8"
            >
              <div className="space-y-2">
                <h3 className="text-2xl font-bold">Share to Community</h3>
                <p className="text-white/40 text-sm">Let others hear your masterpiece and get feedback.</p>
              </div>

              <div className="p-4 bg-white/5 rounded-2xl border border-white/10 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-orange-500/20 flex items-center justify-center">
                  <Music className="w-6 h-6 text-orange-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold truncate">{sharingTrack.title}</p>
                  <p className="text-xs text-white/40">Ready to broadcast</p>
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Select Genre</label>
                <div className="grid grid-cols-2 gap-2">
                  {['Pop', 'Rock', 'Electronic', 'Jazz', 'Hip Hop', 'Classical'].map(genre => (
                    <button
                      key={genre}
                      onClick={() => setShareGenre(genre)}
                      className={`
                        px-4 py-3 rounded-xl text-sm font-medium transition-all border
                        ${shareGenre === genre 
                          ? 'bg-orange-500 border-orange-500 text-white shadow-lg shadow-orange-500/20' 
                          : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white'}
                      `}
                    >
                      {genre}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Discord Webhook (Optional)</label>
                  <span className="text-[10px] text-white/20">Share to your server</span>
                </div>
                <input 
                  type="url"
                  placeholder="https://discord.com/api/webhooks/..."
                  value={discordWebhook}
                  onChange={(e) => setDiscordWebhook(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-orange-500/50 transition-all"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  onClick={() => setSharingTrack(null)}
                  className="flex-1 py-3 rounded-xl bg-white/5 text-white font-bold hover:bg-white/10 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleShare}
                  disabled={isSharing}
                  className="flex-1 py-3 rounded-xl bg-orange-500 text-white font-bold shadow-lg shadow-orange-500/20 hover:bg-orange-600 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSharing ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Sharing...</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4" />
                      <span>Share Now</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
