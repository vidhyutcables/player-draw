import React from 'react';
import { motion, Variants } from 'framer-motion';
import { PlayerCard } from '../types';
import { Trophy, Star, Crown } from 'lucide-react';

interface CardProps {
  card: PlayerCard;
  index: number;
  isRevealed: boolean;
  totalCards: number;
  variant?: 'standard' | 'large';
}

const cardVariants: Variants = {
  hidden: { 
    y: 800, 
    opacity: 0,
    rotateY: 180,
    scale: 0.5,
    transition: { duration: 0.5 }
  },
  visible: (i: number) => ({
    y: 0,
    opacity: 1,
    rotateY: 0,
    scale: 1,
    transition: {
      type: "spring",
      damping: 15,
      stiffness: 70,
      delay: i * 0.2, // Faster stagger
      duration: 0.8
    }
  }),
  exit: {
    scale: 0,
    opacity: 0
  }
};

// Premium card back design
const CardBack = () => (
  <div className="absolute inset-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-cricket-field to-black rounded-xl border-[6px] border-cricket-accent flex flex-col items-center justify-center backface-hidden shadow-2xl overflow-hidden">
    {/* Texture overlay */}
    <div className="absolute inset-0 opacity-20 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMDUiLz4KPC9zdmc+')]"></div>
    
    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-cricket-gold to-cricket-accent flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(251,191,36,0.4)] animate-pulse relative z-10">
      <Trophy className="w-12 h-12 text-black" />
    </div>
    
    <span className="font-display text-5xl text-transparent bg-clip-text bg-gradient-to-b from-cricket-gold to-yellow-700 tracking-widest uppercase font-bold drop-shadow-sm relative z-10">
      ACL 5
    </span>
    
    <div className="absolute bottom-8 flex space-x-3 opacity-60">
       <Star className="w-5 h-5 text-cricket-gold animate-spin-slow" />
       <Crown className="w-6 h-6 text-cricket-gold" />
       <Star className="w-5 h-5 text-cricket-gold animate-spin-slow" />
    </div>

    {/* Decorative corner accents */}
    <div className="absolute top-3 left-3 w-12 h-12 border-t-4 border-l-4 border-cricket-gold/40 rounded-tl-xl" />
    <div className="absolute top-3 right-3 w-12 h-12 border-t-4 border-r-4 border-cricket-gold/40 rounded-tr-xl" />
    <div className="absolute bottom-3 left-3 w-12 h-12 border-b-4 border-l-4 border-cricket-gold/40 rounded-bl-xl" />
    <div className="absolute bottom-3 right-3 w-12 h-12 border-b-4 border-r-4 border-cricket-gold/40 rounded-br-xl" />
  </div>
);

const Card: React.FC<CardProps> = ({ card, index, isRevealed, variant = 'standard' }) => {
  const sizeClasses = variant === 'large' 
    ? "w-80 h-[28rem] md:w-[26rem] md:h-[36rem] lg:w-[30rem] lg:h-[42rem]"
    : "w-64 h-80 md:w-72 md:h-[28rem]";

  return (
    <div className={`relative ${sizeClasses} perspective-1000 z-0 hover:z-50 transition-all duration-300`}>
      <motion.div
        className="w-full h-full relative preserve-3d cursor-pointer"
        initial="hidden"
        animate={isRevealed ? "visible" : "hidden"}
        whileHover={isRevealed ? { 
            scale: 1.05, 
            y: -20,
            rotateX: 5,
            boxShadow: "0px 30px 60px -15px rgba(0, 0, 0, 0.6)",
            transition: { type: "spring", stiffness: 300, damping: 20 }
        } : {}}
        variants={cardVariants}
        custom={index}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Back of Card (Initially Facing User) */}
        <div 
            className="absolute inset-0 w-full h-full backface-hidden"
            style={{ transform: 'rotateY(180deg)' }}
        >
             <CardBack />
        </div>

        {/* Front of Card (Revealed) */}
        <div className="absolute inset-0 w-full h-full bg-black rounded-xl overflow-hidden shadow-2xl backface-hidden group">
          {/* Main Image - Full Cover */}
          <div className="h-full w-full relative">
            <img 
              src={card.url} 
              alt={card.name} 
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Card;