import React from 'react';
import { motion } from 'framer-motion';

const SizeCard = ({ 
  printOption, 
  isSelected, 
  isConfigured, 
  configuredQuantity, 
  onClick 
}) => {
  const cardClasses = [
    'size-card bg-white border-2 rounded-lg p-4 cursor-pointer transition-all duration-300',
    'hover:shadow-lg hover:scale-105 text-center relative'
  ];

  // Add state-specific classes
  if (isSelected) {
    cardClasses.push('border-primary bg-primary-50 shadow-md');
  } else if (isConfigured) {
    cardClasses.push('border-secondary bg-secondary-10 shadow-sm');
  } else {
    cardClasses.push('border-muted200 hover:border-muted400');
  }

  return (
    <motion.div
      className={cardClasses.join(' ')}
      onClick={onClick}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      layout
    >
      {/* Size Display */}
      <div className="size-display mb-2">
        <h5 className="text-lg font-semibold text-primary">
          {printOption.size.replace('x', '×')}
        </h5>
      </div>

      {/* Base Price */}
      <div className="price-display mb-2">
        <div className="text-base font-bold text-primary">
          ${printOption.base_price}
        </div>
        <div className="text-xs text-secondary">
          Fine Art Paper
        </div>
      </div>

      {/* Canvas Option Indicator */}
      {printOption.canvas_upcharge > 0 && (
        <div className="canvas-option text-xs text-secondary mb-2">
          Canvas: +${printOption.canvas_upcharge}
        </div>
      )}

      {/* Quantity Badge - Always visible when there are items */}
      {configuredQuantity > 0 && (
        <div className="absolute -top-2 -right-2 bg-secondary text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">
          {configuredQuantity}
        </div>
      )}

      {/* Selected Indicator - Star */}
      {isSelected && (
        <div className="absolute -top-1 -right-1 text-primary">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
          </svg>
        </div>
      )}

      {/* Click Indicator */}
      <div className="click-indicator text-xs text-muted500 mt-2">
        {isSelected ? 'Click to close' : 'Click to customize'}
      </div>
    </motion.div>
  );
};

export default SizeCard;