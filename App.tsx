import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, Play, RefreshCw, Trophy, Users, ArrowRight, Grid, Home, Monitor, X, Volume2, VolumeX, Save, Download, Upload, AlertTriangle } from 'lucide-react';
import { PlayerCard, AppStage } from './types';
import UploadZone from './components/UploadZone';
import Card from './components/Card';
import { playTickSound, playDrawSound, playFanfare, startBackgroundLoop, stopBackgroundLoop, setGlobalMute } from './utils/sound';
import { saveGame, loadGame } from './utils/fileUtils';

const App: React.FC = () => {
  const [stage, setStage] = useState<AppStage>(AppStage.SETUP);
  const [pool, setPool] = useState<PlayerCard[]>([]);
  const [isProjectorMode, setIsProjectorMode] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Drawing State
  const [queue, setQueue] = useState<PlayerCard[]>([]);
  const [currentCard, setCurrentCard] = useState<PlayerCard | null>(null);
  const [history, setHistory] = useState<PlayerCard[]>([]);
  
  const [shufflingIndex, setShufflingIndex] = useState(0); 
  const shuffleIntervalRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Clean up object URLs to prevent memory leaks
  useEffect(() => {
    return () => {
      pool.forEach(card => URL.revokeObjectURL(card.url));
      stopBackgroundLoop();
    };
  }, []);

  // Manage Sound Loop - Continuous during the active event (Shuffling or Revealing)
  const isEventActive = stage === AppStage.SHUFFLING || stage === AppStage.REVEALING;
  useEffect(() => {
    if (isEventActive) {
      startBackgroundLoop();
    } else {
      stopBackgroundLoop();
    }
    return () => {
       if (!isEventActive) stopBackgroundLoop();
    };
  }, [isEventActive]);

  // Handle Mute State
  useEffect(() => {
    setGlobalMute(isMuted);
  }, [isMuted]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (stage === AppStage.REVEALING && e.code === 'Space') {
        e.preventDefault();
        triggerNextDraw(queue);
      }
      if (e.code === 'Escape' && isProjectorMode) {
        setIsProjectorMode(false);
      }
      if (e.code === 'KeyM') {
        setIsMuted(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [stage, queue, isProjectorMode]);

  const handleUpload = (files: FileList) => {
    const newCards: PlayerCard[] = Array.from(files).map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      url: URL.createObjectURL(file),
      name: file.name
    }));
    setPool(prev => [...prev, ...newCards]);
  };

  const removeCard = (id: string) => {
    setPool(prev => prev.filter(c => c.id !== id));
  };

  const clearPool = () => {
    pool.forEach(card => URL.revokeObjectURL(card.url));
    setPool([]);
  };

  // Safe Navigation - Go to Home without clearing data
  const handleGoHome = () => {
    if (stage !== AppStage.SETUP) {
       setStage(AppStage.SETUP);
    }
  };

  const handleSaveBackup = async () => {
    setIsLoading(true);
    await saveGame(pool, queue, history, currentCard, stage);
    setIsLoading(false);
  };

  const handleLoadBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setIsLoading(true);
      try {
        const state = await loadGame(e.target.files[0]);
        // Clear existing URLs
        pool.forEach(c => URL.revokeObjectURL(c.url));
        
        setPool(state.pool);
        setQueue(state.queue);
        setHistory(state.history);
        setCurrentCard(state.currentCard);
        setStage(state.stage === AppStage.SHUFFLING ? AppStage.REVEALING : state.stage);
      } catch (err) {
        alert("Failed to load backup file.");
      }
      setIsLoading(false);
    }
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const startNewEvent = useCallback(() => {
    if (pool.length === 0) {
      alert("Please upload player cards first!");
      return;
    }
    
    // Warn if overwriting
    if (history.length > 0 || queue.length > 0) {
        if (!confirm("Start a NEW event? This will clear current progress. (Download a backup first if needed).")) {
            return;
        }
    }
    
    // Reset Draw State
    const shuffled = [...pool].sort(() => 0.5 - Math.random());
    setQueue(shuffled);
    setHistory([]);
    setCurrentCard(null);
    
    // Trigger the first draw
    triggerNextDraw(shuffled); 
  }, [pool, history.length, queue.length]);

  const resumeEvent = () => {
      if (currentCard) {
          setStage(AppStage.REVEALING);
      } else if (queue.length > 0) {
          triggerNextDraw(queue);
      } else {
          setStage(AppStage.COMPLETED);
      }
  };

  const triggerNextDraw = (currentQueue: PlayerCard[] = queue) => {
    if (currentQueue.length === 0) {
      setStage(AppStage.COMPLETED);
      return;
    }

    setStage(AppStage.SHUFFLING);
    
    // Visual shuffle logic
    let ticks = 0;
    const maxTicks = 15; 
    
    if (shuffleIntervalRef.current) clearInterval(shuffleIntervalRef.current);

    shuffleIntervalRef.current = window.setInterval(() => {
      const randomIndex = Math.floor(Math.random() * pool.length);
      setShufflingIndex(randomIndex);
      playTickSound();
      ticks++;

      if (ticks >= maxTicks) {
        if (shuffleIntervalRef.current) clearInterval(shuffleIntervalRef.current);
        
        const nextCard = currentQueue[0];
        const remaining = currentQueue.slice(1);
        
        setQueue(remaining);
        setCurrentCard(nextCard);
        setHistory(prev => [...prev, nextCard]);
        
        setStage(AppStage.REVEALING);
        playFanfare();
      }
    }, 80);
  };

  const hasActiveSession = history.length > 0 || (queue.length > 0 && stage !== AppStage.COMPLETED);

  return (
    <div className={`min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cricket-field via-cricket-dark to-black text-white overflow-x-hidden font-body ${isProjectorMode ? 'cursor-none' : ''}`}>
      
      {/* Header - Hidden in Projector Mode */}
      {!isProjectorMode && (
        <header className="p-6 flex items-center justify-between border-b border-white/10 bg-black/20 backdrop-blur-sm sticky top-0 z-50 transition-all duration-300">
          <div className="flex items-center space-x-3">
            <Trophy className="w-8 h-8 text-cricket-gold" />
            <h1 className="text-3xl font-display uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-white to-cricket-gold">
              ACL 5 <span className="text-sm text-cricket-green font-body tracking-normal normal-case align-middle ml-2">PLAYER AUCTION</span>
            </h1>
          </div>
          <div className="flex items-center space-x-3">
             <button
               onClick={() => setIsMuted(prev => !prev)}
               className="p-2 text-gray-400 hover:text-white transition-colors rounded-full hover:bg-white/10"
               title={isMuted ? "Unmute" : "Mute"}
             >
               {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
             </button>

             {/* Save Button (Always available to prevent data loss) */}
             <button
                onClick={handleSaveBackup}
                disabled={isLoading}
                className="p-2 text-gray-400 hover:text-cricket-gold transition-colors rounded-full hover:bg-white/10"
                title="Save Backup"
             >
                 <Save className="w-5 h-5" />
             </button>

             {stage !== AppStage.SETUP && (
               <button 
                 onClick={handleGoHome}
                 className="flex items-center px-4 py-2 text-sm font-medium text-gray-300 hover:text-white transition-colors border border-transparent hover:border-white/20 rounded-lg"
                 title="Pause & Return Home"
               >
                 <Home className="w-4 h-4 mr-2" />
                 Pause
               </button>
             )}
             <button
                onClick={() => setIsProjectorMode(true)}
                className="flex items-center px-4 py-2 bg-white/10 hover:bg-white/20 text-cricket-gold rounded-lg transition-colors border border-cricket-gold/30"
                title="Audience View (Projector)"
             >
                <Monitor className="w-4 h-4 mr-2" />
                Projector Mode
             </button>
          </div>
        </header>
      )}

      {/* Projector Mode Exit/Mute Overlay */}
      {isProjectorMode && (
        <div className="fixed top-4 right-4 z-[60] opacity-0 hover:opacity-100 transition-opacity flex space-x-2">
            <button
                onClick={() => setIsMuted(prev => !prev)}
                className="p-2 bg-black/60 hover:bg-black/80 text-white rounded-full backdrop-blur-sm border border-white/10"
            >
                {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
            </button>
            <button 
                onClick={() => setIsProjectorMode(false)}
                className="p-2 bg-red-600/80 hover:bg-red-600 text-white rounded-full backdrop-blur-sm"
            >
                <X className="w-6 h-6" />
            </button>
        </div>
      )}

      {/* Projector Mode Toast */}
      <AnimatePresence>
        {isProjectorMode && stage === AppStage.REVEALING && (
             <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="fixed top-8 left-1/2 transform -translate-x-1/2 z-[55] bg-black/60 backdrop-blur-md px-6 py-2 rounded-full border border-white/10 pointer-events-none"
             >
                <p className="text-white/70 text-sm flex items-center gap-2">
                    {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 animate-pulse" />}
                    <span>{isMuted ? "Muted" : "Sound Playing"} • Press <kbd className="bg-white/20 px-1 rounded">SPACE</kbd> for next draw</span>
                </p>
             </motion.div>
        )}
      </AnimatePresence>

      <main className={`container mx-auto px-4 py-8 flex flex-col items-center justify-center relative transition-all duration-500 ${isProjectorMode ? 'min-h-screen' : 'min-h-[calc(100vh-88px)]'}`}>
        
        <AnimatePresence mode="wait">
          
          {/* SETUP STAGE */}
          {stage === AppStage.SETUP && (
            <motion.div 
              key="setup"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-4xl space-y-8"
            >
               {isProjectorMode ? (
                   <div className="flex flex-col items-center justify-center h-[60vh]">
                       <Trophy className="w-32 h-32 text-cricket-gold/20 animate-pulse mb-8" />
                       <h2 className="text-4xl font-display text-white/40 tracking-[0.2em] uppercase">Event Starting Soon</h2>
                   </div>
               ) : (
                   <>
                    {/* Event Controls */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                            <div className="flex items-center space-x-4">
                                <div className="p-3 bg-cricket-green/20 rounded-xl">
                                    <Users className="w-6 h-6 text-cricket-green" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-display tracking-wider uppercase text-white">Event Dashboard</h2>
                                    <p className="text-sm text-gray-400">
                                        {hasActiveSession 
                                            ? "Event is currently in progress." 
                                            : "Upload player cards or load a backup to begin."}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center space-x-3">
                                {/* Load Backup Button */}
                                <div className="relative">
                                    <input 
                                        type="file" 
                                        ref={fileInputRef}
                                        onChange={handleLoadBackup}
                                        accept=".json" 
                                        className="hidden" 
                                    />
                                    <button 
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={isLoading}
                                        className="px-4 py-3 rounded-xl flex items-center space-x-2 bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 transition-colors"
                                    >
                                        <Upload className="w-4 h-4" />
                                        <span className="text-sm font-bold uppercase tracking-wider">Load Backup</span>
                                    </button>
                                </div>

                                {/* Start/Resume Logic */}
                                {hasActiveSession ? (
                                    <div className="flex items-center space-x-3">
                                         <button 
                                            onClick={handleSaveBackup}
                                            disabled={isLoading}
                                            className="px-4 py-3 rounded-xl flex items-center space-x-2 bg-white/5 hover:bg-white/10 text-cricket-gold border border-cricket-gold/30 transition-colors"
                                        >
                                            <Save className="w-4 h-4" />
                                            <span className="text-sm font-bold uppercase tracking-wider">Save</span>
                                        </button>

                                        <button 
                                            onClick={startNewEvent}
                                            className="px-6 py-3 rounded-xl flex items-center space-x-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 transition-colors"
                                        >
                                            <AlertTriangle className="w-4 h-4" />
                                            <span className="text-sm font-bold uppercase tracking-wider">New Auction</span>
                                        </button>
                                        
                                        <button 
                                            onClick={resumeEvent}
                                            className="px-8 py-3 rounded-xl flex items-center space-x-2 bg-gradient-to-r from-cricket-gold to-yellow-600 text-black font-bold uppercase tracking-wider shadow-lg hover:scale-105 transition-transform"
                                        >
                                            <span>Resume Auction</span>
                                            <Play className="w-5 h-5 fill-current" />
                                        </button>
                                    </div>
                                ) : (
                                    <button 
                                        onClick={startNewEvent}
                                        disabled={pool.length === 0}
                                        className={`
                                        px-10 py-3 rounded-xl flex items-center space-x-3 font-display text-2xl uppercase tracking-widest shadow-lg transition-all
                                        ${pool.length > 0 
                                            ? 'bg-gradient-to-r from-cricket-green to-emerald-600 text-white hover:scale-105 hover:shadow-cricket-green/50 cursor-pointer' 
                                            : 'bg-gray-800 text-gray-500 cursor-not-allowed'}
                                        `}
                                    >
                                        <span>Start Auction</span>
                                        <Play className="w-6 h-6 fill-current" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <UploadZone 
                        onUpload={handleUpload} 
                        pool={pool} 
                        onClear={clearPool}
                        onRemove={removeCard}
                    />
                   </>
               )}
            </motion.div>
          )}

          {/* SHUFFLING STAGE */}
          {stage === AppStage.SHUFFLING && (
            <motion.div
              key="shuffling"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center space-y-8 absolute inset-0 z-20"
            >
              <div className="relative w-80 h-[28rem] md:w-[26rem] md:h-[36rem]">
                <div className="absolute inset-0 bg-white/5 rounded-xl rotate-6 scale-95 animate-pulse" />
                <div className="absolute inset-0 bg-white/10 rounded-xl -rotate-3 scale-95 animate-pulse delay-75" />
                
                {pool.length > 0 && (
                  <motion.div 
                    key={shufflingIndex} 
                    className="absolute inset-0 bg-white rounded-xl overflow-hidden border-4 border-cricket-gold shadow-2xl z-10"
                    initial={{ scale: 0.95, opacity: 0.8 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.05 }}
                  >
                    <img 
                      src={pool[shufflingIndex]?.url} 
                      alt="shuffling" 
                      className="w-full h-full object-cover opacity-80 blur-sm"
                    />
                     <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                        <div className="text-center">
                            <RefreshCw className="w-16 h-16 text-cricket-gold animate-spin mb-4 mx-auto" />
                            <span className="font-display text-4xl text-white drop-shadow-lg tracking-widest">
                            SELECTING...
                            </span>
                        </div>
                     </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}

          {/* REVEALING STAGE */}
          {stage === AppStage.REVEALING && currentCard && (
            <motion.div
              key="revealing"
              className="w-full h-full flex flex-col items-center justify-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
                {!isProjectorMode && (
                    <div className="mb-6 flex items-center space-x-2 text-cricket-gold bg-black/30 px-4 py-1 rounded-full border border-white/10">
                        <span className="text-sm uppercase tracking-widest font-bold">Player {history.length} of {history.length + queue.length}</span>
                    </div>
                )}

               <div className="perspective-1000 z-10 mt-4 md:mt-0">
                   <Card 
                      key={currentCard.id} 
                      card={currentCard} 
                      index={0} 
                      isRevealed={true}
                      totalCards={1}
                      variant="large"
                   />
               </div>

               {!isProjectorMode && (
                   <motion.div
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 }}
                    className="mt-12 z-20"
                    >
                        <button
                            onClick={() => triggerNextDraw(queue)}
                            className="group relative px-10 py-4 bg-gradient-to-r from-cricket-gold to-yellow-600 rounded-xl font-display text-3xl tracking-widest uppercase text-black font-bold shadow-[0_0_30px_rgba(251,191,36,0.4)] hover:shadow-[0_0_50px_rgba(251,191,36,0.6)] transition-all hover:scale-105 active:scale-95 flex items-center gap-3"
                        >
                            <span>{queue.length > 0 ? "Next Draw" : "Finish Event"}</span>
                            <ArrowRight className="w-8 h-8 group-hover:translate-x-1 transition-transform" />
                        </button>
                    </motion.div>
               )}
            </motion.div>
          )}

          {/* COMPLETED STAGE */}
          {stage === AppStage.COMPLETED && (
            <motion.div
                key="completed"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-6xl flex flex-col items-center"
            >
                <div className="text-center mb-12">
                    <Trophy className="w-20 h-20 text-cricket-gold mx-auto mb-4 animate-bounce" />
                    <h2 className="text-6xl font-display text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400 uppercase tracking-widest mb-2">
                        Auction Completed
                    </h2>
                    <p className="text-xl text-cricket-green font-display tracking-widest uppercase">
                        All {history.length} Players Selected
                    </p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6 w-full px-4 mb-12">
                    {history.map((card, idx) => (
                        <motion.div 
                            key={card.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            className="relative aspect-[3/4] rounded-lg overflow-hidden border-2 border-white/10 hover:border-cricket-gold transition-colors group"
                        >
                            <img src={card.url} alt={card.name} className="w-full h-full object-cover" />
                            <div className="absolute top-2 right-2 bg-cricket-gold text-black text-xs font-bold px-2 py-1 rounded">
                                #{idx + 1}
                            </div>
                        </motion.div>
                    ))}
                </div>

                {!isProjectorMode && (
                    <div className="flex space-x-4">
                        <button
                            onClick={handleSaveBackup}
                            className="px-8 py-3 bg-white/10 hover:bg-white/20 border border-white/30 rounded-full font-display text-xl tracking-widest uppercase transition-all hover:scale-105 flex items-center gap-2"
                        >
                            <Download className="w-5 h-5" />
                            <span>Save Results</span>
                        </button>
                        <button
                            onClick={startNewEvent}
                            className="px-8 py-3 bg-gradient-to-r from-cricket-green to-emerald-600 rounded-full font-display text-xl tracking-widest uppercase transition-all hover:scale-105 flex items-center gap-2"
                        >
                            <RefreshCw className="w-5 h-5" />
                            <span>Start New Auction</span>
                        </button>
                    </div>
                )}
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  );
};

export default App;