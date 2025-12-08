import React, { useRef, useCallback } from 'react';
import { Upload, Image as ImageIcon, X } from 'lucide-react';
import { PlayerCard } from '../types';

interface UploadZoneProps {
  onUpload: (files: FileList) => void;
  pool: PlayerCard[];
  onClear: () => void;
  onRemove: (id: string) => void;
}

const UploadZone: React.FC<UploadZoneProps> = ({ onUpload, pool, onClear, onRemove }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUpload(e.dataTransfer.files);
    }
  }, [onUpload]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 bg-cricket-dark/40 backdrop-blur-md rounded-2xl border border-cricket-green/30 shadow-xl">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-display text-white uppercase tracking-wider">Player Pool <span className="text-cricket-green">({pool.length})</span></h2>
        {pool.length > 0 && (
          <button 
            onClick={onClear}
            className="text-xs text-red-400 hover:text-red-300 uppercase tracking-widest font-bold px-3 py-1 border border-red-500/30 rounded hover:bg-red-500/10 transition-colors"
          >
            Clear All
          </button>
        )}
      </div>

      <div 
        className="border-2 border-dashed border-cricket-green/30 rounded-xl p-8 text-center transition-all hover:border-cricket-gold/50 hover:bg-cricket-green/5 cursor-pointer group"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={triggerFileSelect}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          multiple 
          accept="image/*"
          onChange={(e) => e.target.files && onUpload(e.target.files)}
        />
        <div className="flex flex-col items-center justify-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-cricket-green/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
            <Upload className="w-8 h-8 text-cricket-green group-hover:text-cricket-gold" />
          </div>
          <div className="space-y-1">
            <p className="font-body text-lg text-gray-200">
              Drag & Drop player cards here
            </p>
            <p className="text-sm text-gray-400">
              or click to browse from your device
            </p>
          </div>
        </div>
      </div>

      {/* Preview Grid */}
      {pool.length > 0 && (
        <div className="mt-6 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
          {pool.map((card) => (
            <div key={card.id} className="relative group aspect-[3/4] rounded-lg overflow-hidden bg-gray-800 border border-gray-700">
              <img src={card.url} alt={card.name} className="w-full h-full object-cover opacity-75 group-hover:opacity-100 transition-opacity" />
              <button 
                onClick={(e) => { e.stopPropagation(); onRemove(card.id); }}
                className="absolute top-1 right-1 bg-black/60 hover:bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-all scale-90 hover:scale-100"
              >
                <X size={12} />
              </button>
              <div className="absolute bottom-0 inset-x-0 bg-black/80 text-[10px] truncate px-1 py-0.5 text-center text-gray-300">
                {card.name}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default UploadZone;