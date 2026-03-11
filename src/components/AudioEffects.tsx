import React, { useState, useEffect, useRef } from 'react';
import { Sliders, Activity, Zap, Waves, Save, FolderOpen, Trash2, Power } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Preset {
  name: string;
  autotune: number;
  pitchSensitivity: number;
  fineTune: number;
  eq: { low: number; mid: number; high: number };
  compressor: { threshold: number; ratio: number; attack: number; release: number };
}

const DEFAULT_PRESETS: Preset[] = [
  { 
    name: 'Clean', 
    autotune: 0, 
    pitchSensitivity: 50,
    fineTune: 0,
    eq: { low: 0, mid: 0, high: 0 }, 
    compressor: { threshold: -24, ratio: 4, attack: 0.003, release: 0.25 } 
  },
  { 
    name: 'Punchy', 
    autotune: 30, 
    pitchSensitivity: 60,
    fineTune: 0,
    eq: { low: 4, mid: -2, high: 4 }, 
    compressor: { threshold: -18, ratio: 12, attack: 0.003, release: 0.1 } 
  },
  { 
    name: 'Vocal Boost', 
    autotune: 80, 
    pitchSensitivity: 90,
    fineTune: 0,
    eq: { low: -2, mid: 6, high: 4 }, 
    compressor: { threshold: -24, ratio: 8, attack: 0.005, release: 0.3 } 
  },
  { 
    name: 'Bass Heavy', 
    autotune: 0, 
    pitchSensitivity: 40,
    fineTune: 0,
    eq: { low: 8, mid: 0, high: -4 }, 
    compressor: { threshold: -20, ratio: 16, attack: 0.01, release: 0.5 } 
  }
];

interface AudioEffectsProps {
  audioElement: HTMLAudioElement | null;
}

export const AudioEffects: React.FC<AudioEffectsProps> = ({ audioElement }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [enabled, setEnabled] = useState(false);
  
  // Effects State
  const [compressor, setCompressor] = useState({ threshold: -24, ratio: 12, attack: 0.003, release: 0.25 });
  const [eq, setEq] = useState({ low: 0, mid: 0, high: 0 });
  const [autotune, setAutotune] = useState(50); // Simulated "Tuning" intensity
  const [pitchSensitivity, setPitchSensitivity] = useState(50);
  const [fineTune, setFineTune] = useState(0); // in cents (-100 to 100)

  // Presets State
  const [customPresets, setCustomPresets] = useState<Preset[]>(() => {
    const saved = localStorage.getItem('stanshop_audio_presets');
    return saved ? JSON.parse(saved) : [];
  });
  const [showPresets, setShowPresets] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');

  useEffect(() => {
    localStorage.setItem('stanshop_audio_presets', JSON.stringify(customPresets));
  }, [customPresets]);

  const applyPreset = (preset: Preset) => {
    setAutotune(preset.autotune);
    setPitchSensitivity(preset.pitchSensitivity ?? 50);
    setFineTune(preset.fineTune ?? 0);
    setEq(preset.eq);
    setCompressor(preset.compressor);
    // Keep menu open for better comparison UX
  };

  const saveCurrentAsPreset = () => {
    const name = newPresetName.trim();
    if (!name) return;
    
    const newPreset: Preset = {
      name,
      autotune,
      pitchSensitivity,
      fineTune,
      eq,
      compressor
    };

    setCustomPresets(prev => {
      const filtered = prev.filter(p => p.name !== name);
      return [...filtered, newPreset];
    });
    setNewPresetName('');
  };

  const deletePreset = (name: string) => {
    setCustomPresets(customPresets.filter(p => p.name !== name));
  };

  // Web Audio Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const compressorNodeRef = useRef<DynamicsCompressorNode | null>(null);
  const eqLowRef = useRef<BiquadFilterNode | null>(null);
  const eqMidRef = useRef<BiquadFilterNode | null>(null);
  const eqHighRef = useRef<BiquadFilterNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  useEffect(() => {
    if (!audioElement || !enabled) {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        // We don't necessarily want to close it, just bypass
      }
      return;
    }

    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      sourceRef.current = audioCtxRef.current.createMediaElementSource(audioElement);
      
      compressorNodeRef.current = audioCtxRef.current.createDynamicsCompressor();
      
      eqLowRef.current = audioCtxRef.current.createBiquadFilter();
      eqLowRef.current.type = 'lowshelf';
      eqLowRef.current.frequency.value = 320;

      eqMidRef.current = audioCtxRef.current.createBiquadFilter();
      eqMidRef.current.type = 'peaking';
      eqMidRef.current.frequency.value = 1000;
      eqMidRef.current.Q.value = 1;

      eqHighRef.current = audioCtxRef.current.createBiquadFilter();
      eqHighRef.current.type = 'highshelf';
      eqHighRef.current.frequency.value = 3200;

      gainNodeRef.current = audioCtxRef.current.createGain();

      // Connect Chain
      sourceRef.current.connect(eqLowRef.current);
      eqLowRef.current.connect(eqMidRef.current);
      eqMidRef.current.connect(eqHighRef.current);
      eqHighRef.current.connect(compressorNodeRef.current);
      compressorNodeRef.current.connect(gainNodeRef.current);
      gainNodeRef.current.connect(audioCtxRef.current.destination);
    }

    return () => {
      // Cleanup if needed, but usually we keep the context alive
    };
  }, [audioElement, enabled]);

  // Update Nodes
  useEffect(() => {
    if (!enabled || !audioCtxRef.current) return;

    if (compressorNodeRef.current) {
      compressorNodeRef.current.threshold.setTargetAtTime(compressor.threshold, audioCtxRef.current.currentTime, 0.1);
      compressorNodeRef.current.ratio.setTargetAtTime(compressor.ratio, audioCtxRef.current.currentTime, 0.1);
      compressorNodeRef.current.attack.setTargetAtTime(compressor.attack, audioCtxRef.current.currentTime, 0.1);
      compressorNodeRef.current.release.setTargetAtTime(compressor.release, audioCtxRef.current.currentTime, 0.1);
    }

    if (eqLowRef.current) eqLowRef.current.gain.setTargetAtTime(eq.low, audioCtxRef.current.currentTime, 0.1);
    if (eqMidRef.current) eqMidRef.current.gain.setTargetAtTime(eq.mid, audioCtxRef.current.currentTime, 0.1);
    if (eqHighRef.current) eqHighRef.current.gain.setTargetAtTime(eq.high, audioCtxRef.current.currentTime, 0.1);

    // Simulated Auto-tune (Vocal Presence + High End Sparkle)
    if (eqHighRef.current && autotune > 0) {
      const boost = (autotune / 100) * 6;
      eqHighRef.current.gain.setTargetAtTime(eq.high + boost, audioCtxRef.current.currentTime, 0.1);
    }

    // Fine Tuning via PlaybackRate
    if (audioElement) {
      if (enabled) {
        // cents to playbackRate formula: rate = 2^(cents/1200)
        const rate = Math.pow(2, fineTune / 1200);
        audioElement.playbackRate = rate;
        // In some browsers we might need to set preservesPitch to false to hear the pitch shift
        // but for "correction" feel, we'll keep default or let browser handle.
        // (audioElement as any).preservesPitch = false; 
      } else {
        audioElement.playbackRate = 1.0;
      }
    }
  }, [enabled, compressor, eq, autotune, fineTune, audioElement]);

  if (!audioElement) return null;

  return (
    <div className="flex items-center gap-2 relative">
      <button
        onClick={() => setEnabled(!enabled)}
        className={`p-2 rounded-lg transition-all flex items-center gap-2 ${
          enabled 
            ? 'bg-orange-500/20 text-orange-500 border border-orange-500/50' 
            : 'bg-white/5 text-white/20 border border-white/10'
        }`}
        title={enabled ? "Bypass Effects" : "Enable Effects"}
      >
        <Power className={`w-4 h-4 ${enabled ? 'animate-pulse' : ''}`} />
        <span className="text-[10px] font-bold uppercase tracking-widest hidden sm:inline">
          {enabled ? 'FX On' : 'Bypass'}
        </span>
      </button>

      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`p-2 rounded-lg transition-all ${isOpen ? 'bg-orange-500 text-white' : 'bg-white/5 text-white/40 hover:text-white'}`}
        title="Audio Mastering Effects"
      >
        <Sliders className="w-5 h-5" />
      </button>

      {isOpen && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="absolute bottom-full right-0 mb-4 w-80 glass-card p-6 space-y-6 shadow-2xl z-[60]"
        >
          <div className="flex items-center justify-between">
            <h4 className="font-bold flex items-center gap-2">
              <Zap className="w-4 h-4 text-orange-500" />
              Mastering FX
            </h4>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowPresets(!showPresets)}
                className={`p-1.5 rounded-lg transition-all ${showPresets ? 'bg-orange-500 text-white' : 'hover:bg-white/10 text-white/40'}`}
                title="Presets"
              >
                <FolderOpen className="w-4 h-4" />
              </button>
              <button
                onClick={() => setEnabled(!enabled)}
                className={`flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all ${
                  enabled 
                    ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20' 
                    : 'bg-white/10 text-white/40'
                }`}
              >
                <Power className="w-3 h-3" />
                {enabled ? 'Active' : 'Bypassed'}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {showPresets && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden space-y-4 border-b border-white/10 pb-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[8px] font-bold text-white/20 uppercase tracking-widest">Presets</p>
                  <button
                    onClick={() => applyPreset(DEFAULT_PRESETS[0])}
                    className="text-[8px] font-bold text-red-500/60 hover:text-red-500 uppercase tracking-widest transition-colors"
                  >
                    Reset to Default
                  </button>
                </div>

                <div className="space-y-2">
                  <p className="text-[7px] font-bold text-white/10 uppercase">Factory</p>
                  <div className="flex flex-wrap gap-2">
                    {DEFAULT_PRESETS.map(p => (
                      <button
                        key={p.name}
                        onClick={() => applyPreset(p)}
                        className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-[10px] text-white/60 transition-colors"
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                {customPresets.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[8px] font-bold text-white/20 uppercase tracking-widest">Custom Presets</p>
                    <div className="flex flex-wrap gap-2">
                      {customPresets.map(p => (
                        <div key={p.name} className="flex items-center gap-1 bg-white/5 rounded overflow-hidden">
                          <button
                            onClick={() => applyPreset(p)}
                            className="px-2 py-1 hover:bg-white/10 text-[10px] text-white/60 transition-colors"
                          >
                            {p.name}
                          </button>
                          <button
                            onClick={() => deletePreset(p.name)}
                            className="p-1 hover:bg-red-500/20 text-white/20 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Preset name..."
                    value={newPresetName}
                    onChange={(e) => setNewPresetName(e.target.value)}
                    className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1 text-[10px] focus:outline-none focus:border-orange-500/50"
                  />
                  <button
                    onClick={saveCurrentAsPreset}
                    disabled={!newPresetName.trim()}
                    className="p-1.5 rounded bg-orange-500 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Save className="w-3 h-3" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className={`space-y-6 transition-opacity ${enabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
            {/* Auto-tune & Pitch Section */}
            <div className="space-y-4">
              <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
                <Waves className="w-3 h-3" /> Pitch Correction
              </label>
              
              <div className="space-y-3 p-3 bg-white/5 rounded-xl">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[8px] font-bold text-white/30 uppercase">Intensity</span>
                    <span className="text-[10px] font-mono text-orange-500">{autotune}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={autotune}
                    onChange={(e) => setAutotune(parseInt(e.target.value))}
                    className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-orange-500"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[8px] font-bold text-white/30 uppercase">Sensitivity</span>
                    <span className="text-[10px] font-mono text-orange-500">{pitchSensitivity}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={pitchSensitivity}
                    onChange={(e) => setPitchSensitivity(parseInt(e.target.value))}
                    className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-orange-500"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[8px] font-bold text-white/30 uppercase">Fine Tune</span>
                    <span className="text-[10px] font-mono text-orange-500">{fineTune > 0 ? '+' : ''}{fineTune} cents</span>
                  </div>
                  <input
                    type="range"
                    min="-100"
                    max="100"
                    value={fineTune}
                    onChange={(e) => setFineTune(parseInt(e.target.value))}
                    className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-orange-500"
                  />
                </div>
              </div>
            </div>

            {/* EQ Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
                  <Activity className="w-3 h-3" /> 3-Band Equalizer
                </label>
                <div className="flex gap-1 h-3 items-end">
                  {['low', 'mid', 'high'].map(b => (
                    <div 
                      key={b} 
                      className="w-1 rounded-full bg-orange-500/10 overflow-hidden h-full relative"
                    >
                      <motion.div 
                        animate={{ height: `${((eq[b as keyof typeof eq] + 12) / 24) * 100}%` }}
                        className="w-full bg-orange-500/40 absolute bottom-0"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Visual Curve */}
              <div className="h-14 bg-black/20 rounded-xl relative overflow-hidden border border-white/5">
                <svg className="w-full h-full" viewBox="0 0 100 40" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="eq-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="rgb(249, 115, 22)" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="rgb(249, 115, 22)" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {/* Grid lines */}
                  <line x1="0" y1="20" x2="100" y2="20" stroke="white" strokeOpacity="0.05" strokeWidth="0.5" />
                  <line x1="25" y1="0" x2="25" y2="40" stroke="white" strokeOpacity="0.05" strokeWidth="0.5" />
                  <line x1="50" y1="0" x2="50" y2="40" stroke="white" strokeOpacity="0.05" strokeWidth="0.5" />
                  <line x1="75" y1="0" x2="75" y2="40" stroke="white" strokeOpacity="0.05" strokeWidth="0.5" />
                  
                  <motion.path
                    animate={{
                      d: `M 0 20 C 15 20, 15 ${20 - eq.low * 1.2}, 25 ${20 - eq.low * 1.2} C 35 ${20 - eq.low * 1.2}, 40 ${20 - eq.mid * 1.2}, 50 ${20 - eq.mid * 1.2} C 60 ${20 - eq.mid * 1.2}, 65 ${20 - eq.high * 1.2}, 75 ${20 - eq.high * 1.2} C 85 ${20 - eq.high * 1.2}, 85 20, 100 20`
                    }}
                    fill="none"
                    stroke="rgb(249, 115, 22)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <motion.path
                    animate={{
                      d: `M 0 20 C 15 20, 15 ${20 - eq.low * 1.2}, 25 ${20 - eq.low * 1.2} C 35 ${20 - eq.low * 1.2}, 40 ${20 - eq.mid * 1.2}, 50 ${20 - eq.mid * 1.2} C 60 ${20 - eq.mid * 1.2}, 65 ${20 - eq.high * 1.2}, 75 ${20 - eq.high * 1.2} C 85 ${20 - eq.high * 1.2}, 85 20, 100 20 L 100 40 L 0 40 Z`
                    }}
                    fill="url(#eq-gradient)"
                  />
                </svg>
              </div>
              
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'low', label: 'Bass', freq: '100Hz' },
                  { id: 'mid', label: 'Mid', freq: '1kHz' },
                  { id: 'high', label: 'Treble', freq: '10kHz' }
                ].map((band) => (
                  <div key={band.id} className="space-y-2">
                    <div className="h-36 bg-white/5 rounded-xl relative flex flex-col items-center justify-between py-3 border border-white/5 group hover:border-white/10 transition-colors">
                      <span className="text-[9px] font-mono text-orange-500/80 group-hover:text-orange-500 transition-colors">
                        {eq[band.id as keyof typeof eq] > 0 ? '+' : ''}{eq[band.id as keyof typeof eq].toFixed(1)}
                      </span>
                      
                      <div className="relative h-24 w-1 bg-white/10 rounded-full flex items-center justify-center">
                         {/* Tick marks */}
                         <div className="absolute inset-0 flex flex-col justify-between py-1 pointer-events-none">
                            {[1,2,3,4,5,6,7].map(i => <div key={i} className="w-2 h-[1px] bg-white/10 -ml-0.5" />)}
                         </div>

                        <input
                          type="range"
                          min="-12"
                          max="12"
                          step="0.1"
                          value={eq[band.id as keyof typeof eq]}
                          onChange={(e) => setEq({ ...eq, [band.id]: parseFloat(e.target.value) })}
                          className="absolute w-24 h-1 -rotate-90 bg-transparent appearance-none cursor-pointer accent-orange-500"
                          style={{ outline: 'none' }}
                        />
                      </div>
                      
                      <span className="text-[7px] font-bold text-white/20 uppercase">{band.freq}</span>
                    </div>
                    <span className="block text-center text-[8px] font-bold uppercase text-white/40 tracking-widest">{band.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Compressor Section */}
            <div className="space-y-4">
              <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
                <Sliders className="w-3 h-3" /> Dynamics Compressor
              </label>
              <div className="space-y-4 p-3 bg-white/5 rounded-xl border border-white/5">
                {/* Threshold & Ratio */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-[7px] text-white/30 uppercase font-bold">
                      <span>Threshold</span>
                      <span className="text-orange-500">{compressor.threshold}dB</span>
                    </div>
                    <input
                      type="range"
                      min="-60"
                      max="0"
                      value={compressor.threshold}
                      onChange={(e) => setCompressor({ ...compressor, threshold: parseInt(e.target.value) })}
                      className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-orange-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[7px] text-white/30 uppercase font-bold">
                      <span>Ratio</span>
                      <span className="text-orange-500">{compressor.ratio}:1</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="20"
                      value={compressor.ratio}
                      onChange={(e) => setCompressor({ ...compressor, ratio: parseInt(e.target.value) })}
                      className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-orange-500"
                    />
                  </div>
                </div>

                {/* Attack & Release */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-[7px] text-white/30 uppercase font-bold">
                      <span>Attack</span>
                      <span className="text-orange-500">{(compressor.attack * 1000).toFixed(0)}ms</span>
                    </div>
                    <input
                      type="range"
                      min="0.001"
                      max="0.1"
                      step="0.001"
                      value={compressor.attack}
                      onChange={(e) => setCompressor({ ...compressor, attack: parseFloat(e.target.value) })}
                      className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-orange-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[7px] text-white/30 uppercase font-bold">
                      <span>Release</span>
                      <span className="text-orange-500">{(compressor.release * 1000).toFixed(0)}ms</span>
                    </div>
                    <input
                      type="range"
                      min="0.01"
                      max="1.0"
                      step="0.01"
                      value={compressor.release}
                      onChange={(e) => setCompressor({ ...compressor, release: parseFloat(e.target.value) })}
                      className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-orange-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};
