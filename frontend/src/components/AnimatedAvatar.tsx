import React from 'react';
import { motion } from 'framer-motion';
import { User } from 'lucide-react';

interface AnimatedAvatarProps {
  name: string;
  theme: 'light' | 'dark';
}

export const AnimatedAvatar: React.FC<AnimatedAvatarProps> = ({ name, theme }) => {
  return (
    <motion.div
      className={`w-12 h-12 rounded-full flex items-center justify-center relative ${
        theme === 'light' 
          ? 'bg-orange-100' 
          : 'bg-orange-900/30'
      }`}
      whileHover={{ scale: 1.05 }}
      transition={{ duration: 0.2 }}
    >
      <motion.div
        className="absolute inset-0 rounded-full"
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.5, 0, 0.5],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        style={{
          background: theme === 'light' 
            ? 'linear-gradient(135deg, #ff8a4c 0%, #ff6b6b 100%)'
            : 'linear-gradient(135deg, #ff8a4c80 0%, #ff6b6b80 100%)'
        }}
      />
      <motion.div
        className="relative z-10"
        animate={{
          y: [0, -2, 0],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      >
        <User 
          className={`w-6 h-6 ${
            theme === 'light' 
              ? 'text-orange-600' 
              : 'text-orange-300'
          }`} 
        />
      </motion.div>
    </motion.div>
  );
}; 