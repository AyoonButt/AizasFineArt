import React from 'react';
import { motion } from 'framer-motion';
import SizeCard from './SizeCard';

const SizeGrid = ({ 
  printOptions, 
  selectedSizeId, 
  configuredItems, 
  onSizeSelect 
}) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {printOptions.map((printOption, index) => (
        <motion.div
          key={printOption.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <SizeCard
            printOption={printOption}
            isSelected={selectedSizeId === printOption.id}
            isConfigured={configuredItems.some(item => item.printOptionId === printOption.id)}
            configuredQuantity={configuredItems
              .filter(item => item.printOptionId === printOption.id)
              .reduce((total, item) => total + item.quantity, 0)}
            onClick={() => onSizeSelect(printOption.id)}
          />
        </motion.div>
      ))}
    </div>
  );
};

export default SizeGrid;