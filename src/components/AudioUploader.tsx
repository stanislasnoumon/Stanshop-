import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Music, FileAudio } from 'lucide-react';
import { motion } from 'motion/react';

interface AudioUploaderProps {
  onUpload: (file: File) => void;
  isProcessing: boolean;
}

export const AudioUploader: React.FC<AudioUploaderProps> = ({ onUpload, isProcessing }) => {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onUpload(acceptedFiles[0]);
    }
  }, [onUpload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'audio/*': ['.mp3', '.wav', '.m4a', '.ogg']
    },
    multiple: false,
    disabled: isProcessing
  } as any);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div
        {...getRootProps()}
        className={`
          relative overflow-hidden glass-card p-12 border-2 border-dashed 
          transition-all duration-300 cursor-pointer group
          ${isDragActive ? 'border-orange-500 bg-orange-500/10' : 'border-white/10 hover:border-white/30'}
          ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
            {isProcessing ? (
              <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Upload className="w-8 h-8 text-orange-500" />
            )}
          </div>
          
          <div>
            <h3 className="text-xl font-semibold mb-2">
              {isDragActive ? "Drop your audio here" : "Import your audio"}
            </h3>
            <p className="text-white/60 text-sm max-w-xs mx-auto">
              Drag and drop your vocal or instrumental track to start the AI magic
            </p>
          </div>

          <div className="flex gap-4 pt-4">
            <div className="flex items-center gap-2 text-xs text-white/40">
              <Music className="w-4 h-4" />
              <span>MP3, WAV, M4A</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-white/40">
              <FileAudio className="w-4 h-4" />
              <span>Max 50MB</span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
