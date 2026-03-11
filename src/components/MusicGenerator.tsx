import React, { useState } from 'react';
import { Wand2, Music2, Sparkles, AudioWaveform as Waveform, Waves, Timer, Zap, Layers, Mic2, Scissors } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { generateMusic, processAudio } from '../services/gemini';

const EFFECTS = [
  { id: 'reverb', label: 'Reverb', icon: Waves, description: 'Add space and depth' },
  { id: 'delay', label: 'Delay', icon: Timer, description: 'Echo and rhythmic repeats' },
  { id: 'distortion', label: 'Distortion', icon: Zap, description: 'Grit and harmonic saturation' },
];

interface MusicGeneratorProps {
  onGenerated: (audioUrl: string, title: string, metadata?: { bpm?: number; key?: string; mood?: string }) => void;
  uploadedFile?: File;
}

export const MusicGenerator: React.FC<MusicGeneratorProps> = ({ onGenerated, uploadedFile }) => {
  const [prompt, setPrompt] = useState('');
  const [bpm, setBpm] = useState<number>(120);
  const [key, setKey] = useState<string>('C Major');
  const [mood, setMood] = useState<string>('Energetic');
  const [isGenerating, setIsGenerating] = useState(false);
  const [mode, setMode] = useState<'create' | 'backing' | 'master' | 'isolate' | 'stems'>(uploadedFile ? 'backing' : 'create');
  const [selectedEffects, setSelectedEffects] = useState<string[]>([]);

  const toggleEffect = (effectId: string) => {
    setSelectedEffects(prev => 
      prev.includes(effectId) 
        ? prev.filter(id => id !== effectId)
        : [...prev, effectId]
    );
  };

  const handleGenerate = async () => {
    if (!prompt && mode === 'create') return;
    
    setIsGenerating(true);
    try {
      let base64Audio: string | undefined;
      let title = '';

      const effectsPrompt = selectedEffects.length > 0 
        ? ` Apply these audio effects: ${selectedEffects.join(', ')}.`
        : '';

      const bpmPrompt = bpm ? ` The tempo should be exactly ${bpm} BPM.` : '';
      const keyPrompt = key ? ` The musical key should be ${key}.` : '';
      const moodPrompt = mood ? ` The overall mood should be ${mood}.` : '';

      if (mode === 'create') {
        title = `AI Creation: ${prompt.slice(0, 20)}...`;
        base64Audio = await generateMusic(prompt + effectsPrompt + bpmPrompt + keyPrompt + moodPrompt);
      } else if (uploadedFile) {
        const reader = new FileReader();
        const fileData = await new Promise<string>((resolve) => {
          reader.onload = () => resolve((reader.result as string).split(',')[1]);
          reader.readAsDataURL(uploadedFile);
        });

        if (mode === 'backing') {
          title = `Backing Track: ${uploadedFile.name}`;
          const backingInstruction = `Create a professional instrumental backing track that perfectly complements the rhythm, key, and mood of the provided audio. The backing track should sound like a full band or production that supports the original recording.${bpmPrompt}${keyPrompt}${moodPrompt} User instructions: ${prompt}. ${effectsPrompt}`;
          base64Audio = await processAudio(backingInstruction, fileData, uploadedFile.type);
        } else if (mode === 'isolate') {
          title = `Vocals Isolated: ${uploadedFile.name}`;
          const isolateInstruction = `Remove all instrumental accompaniment from this audio and isolate only the vocals. Ensure the output is clean and high-quality.${keyPrompt}${moodPrompt} User instructions: ${prompt}. ${effectsPrompt}`;
          base64Audio = await processAudio(isolateInstruction, fileData, uploadedFile.type);
        } else if (mode === 'stems') {
          title = `Instrumental: ${uploadedFile.name}`;
          const stemsInstruction = `Separate the vocal and instrumental stems from this audio. Return a high-quality instrumental version (karaoke) with all vocals completely removed.${keyPrompt}${moodPrompt} User instructions: ${prompt}. ${effectsPrompt}`;
          base64Audio = await processAudio(stemsInstruction, fileData, uploadedFile.type);
        } else {
          title = `Mastered: ${uploadedFile.name}`;
          base64Audio = await processAudio(`Master this audio to professional standards: ${prompt}${effectsPrompt}${bpmPrompt}${keyPrompt}${moodPrompt}`, fileData, uploadedFile.type);
        }
      }

      if (base64Audio) {
        const audioUrl = `data:audio/mpeg;base64,${base64Audio}`;
        onGenerated(audioUrl, title, { bpm, key, mood });
        setPrompt('');
      }
    } catch (error) {
      console.error("Generation failed", error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-2 p-1 bg-white/5 rounded-2xl border border-white/10">
        <button
          onClick={() => setMode('create')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-all ${mode === 'create' ? 'bg-orange-500 text-white' : 'hover:bg-white/5 text-white/60'}`}
        >
          <Sparkles className="w-4 h-4" />
          <span className="text-sm font-medium">Create</span>
        </button>
        <button
          onClick={() => setMode('backing')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-all ${mode === 'backing' ? 'bg-orange-500 text-white' : 'hover:bg-white/5 text-white/60'}`}
        >
          <Layers className="w-4 h-4" />
          <span className="text-sm font-medium">Backing</span>
        </button>
        <button
          onClick={() => setMode('isolate')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-all ${mode === 'isolate' ? 'bg-orange-500 text-white' : 'hover:bg-white/5 text-white/60'}`}
        >
          <Mic2 className="w-4 h-4" />
          <span className="text-sm font-medium">Vocals</span>
        </button>
        <button
          onClick={() => setMode('stems')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-all ${mode === 'stems' ? 'bg-orange-500 text-white' : 'hover:bg-white/5 text-white/60'}`}
        >
          <Scissors className="w-4 h-4" />
          <span className="text-sm font-medium">Stems</span>
        </button>
        <button
          onClick={() => setMode('master')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-all ${mode === 'master' ? 'bg-orange-500 text-white' : 'hover:bg-white/5 text-white/60'}`}
        >
          <Waveform className="w-4 h-4" />
          <span className="text-sm font-medium">Master</span>
        </button>
      </div>

      <div className="relative group">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            mode === 'create' 
              ? "Describe the song you want to create (e.g., 'A soulful jazz track with a deep bassline and smooth saxophone')..." 
              : mode === 'backing'
              ? "Describe the backing track style (e.g., 'Add a funky bassline and acoustic drums', 'Cinematic orchestral arrangement')..."
              : mode === 'isolate'
              ? "Describe how you want to isolate the vocals (e.g., 'Remove all background noise', 'Keep only the lead vocal')..."
              : mode === 'stems'
              ? "Describe the stem separation (e.g., 'Remove all vocals to create a karaoke version', 'Keep only the drums and bass')..."
              : "Describe the mastering style (e.g., 'Warm analog feel', 'Punchy modern pop')..."
          }
          className="w-full h-32 bg-white/5 border border-white/10 rounded-2xl p-4 text-white placeholder:text-white/30 focus:outline-none focus:border-orange-500/50 transition-all resize-none"
        />
        <div className="absolute bottom-4 right-4">
          <button
            onClick={handleGenerate}
            disabled={isGenerating || (!prompt && mode === 'create')}
            className={`
              btn-primary flex items-center gap-2 py-2 px-6
              ${(isGenerating || (!prompt && mode === 'create')) ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            {isGenerating ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                <span>{mode === 'create' ? 'Generate' : mode === 'backing' ? 'Create Backing Track' : mode === 'isolate' ? 'Isolate Vocals' : mode === 'stems' ? 'Separate Stems' : 'Master Track'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="space-y-3">
          <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Tempo (BPM)</label>
          <div className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-2xl focus-within:border-orange-500/50 transition-all">
            <Timer className="w-4 h-4 text-orange-500" />
            <input 
              type="number" 
              value={bpm}
              onChange={(e) => setBpm(parseInt(e.target.value) || 0)}
              min="40"
              max="240"
              className="bg-transparent text-sm font-medium text-white focus:outline-none w-full"
            />
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Key</label>
          <div className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-2xl focus-within:border-orange-500/50 transition-all">
            <Music2 className="w-4 h-4 text-orange-500" />
            <input 
              type="text" 
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="e.g. C Major"
              className="bg-transparent text-sm font-medium text-white focus:outline-none w-full"
            />
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Mood</label>
          <div className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-2xl focus-within:border-orange-500/50 transition-all">
            <Sparkles className="w-4 h-4 text-orange-500" />
            <input 
              type="text" 
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              placeholder="e.g. Energetic"
              className="bg-transparent text-sm font-medium text-white focus:outline-none w-full"
            />
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Audio Effects</label>
          <div className="grid grid-cols-3 gap-3">
            {EFFECTS.map((effect) => {
            const Icon = effect.icon;
            const isSelected = selectedEffects.includes(effect.id);
            return (
              <button
                key={effect.id}
                onClick={() => toggleEffect(effect.id)}
                className={`
                  flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all
                  ${isSelected 
                    ? 'bg-orange-500/20 border-orange-500 text-orange-500 shadow-lg shadow-orange-500/10' 
                    : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:border-white/20'}
                `}
              >
                <Icon className={`w-5 h-5 ${isSelected ? 'animate-pulse' : ''}`} />
                <div className="text-center">
                  <p className="text-xs font-bold">{effect.label}</p>
                  <p className="text-[10px] opacity-60 hidden sm:block">{effect.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>

      <AnimatePresence>
        {uploadedFile && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-3 p-3 bg-orange-500/10 border border-orange-500/20 rounded-xl"
          >
            <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
              <Music2 className="w-5 h-5 text-orange-500" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{uploadedFile.name}</p>
              <p className="text-xs text-white/40">Ready for AI processing</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
