import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const PrintOptionsManager = ({ 
  printOptions = [], 
  onChange,
  className = '' 
}) => {
  const [options, setOptions] = useState(printOptions);
  const [isAddingNew, setIsAddingNew] = useState(false);

  // Common print sizes that can be quickly added
  const COMMON_SIZES = [
    { size: '5x7', basePrice: 25.00 },
    { size: '8x10', basePrice: 35.00 },
    { size: '11x14', basePrice: 45.00 },
    { size: '16x20', basePrice: 65.00 },
    { size: '18x24', basePrice: 85.00 },
    { size: '20x24', basePrice: 95.00 },
    { size: '24x30', basePrice: 125.00 },
    { size: '30x40', basePrice: 185.00 }
  ];

  // Update parent component when options change
  useEffect(() => {
    if (onChange) {
      onChange(options);
    }
  }, [options, onChange]);

  // Add new print option
  const addPrintOption = (sizeData = null) => {
    const newOption = {
      id: Date.now(), // Temporary ID for new options
      size: sizeData?.size || '',
      base_price: sizeData?.basePrice || '',
      canvas_upcharge: 10.00,
      supports_borders: true,
      is_available: true,
      display_order: options.length,
      description: '',
      isNew: true
    };
    
    setOptions(prev => [...prev, newOption]);
    setIsAddingNew(false);
  };

  // Remove print option
  const removePrintOption = (optionId) => {
    setOptions(prev => prev.filter(opt => opt.id !== optionId));
  };

  // Update print option
  const updatePrintOption = (optionId, field, value) => {
    setOptions(prev => prev.map(opt => 
      opt.id === optionId 
        ? { ...opt, [field]: value }
        : opt
    ));
  };

  // Quick add common sizes (only those not already added)
  const addCommonSizes = () => {
    const existingSizes = options.map(opt => opt.size);
    const newSizes = COMMON_SIZES.filter(size => !existingSizes.includes(size.size));
    
    const newOptions = newSizes.map((sizeData, index) => ({
      id: Date.now() + index,
      size: sizeData.size,
      base_price: sizeData.basePrice,
      canvas_upcharge: 10.00,
      supports_borders: true,
      is_available: true,
      display_order: options.length + index,
      description: '',
      isNew: true
    }));

    setOptions(prev => [...prev, ...newOptions]);
  };

  // Move option up/down
  const moveOption = (optionId, direction) => {
    setOptions(prev => {
      const newOptions = [...prev];
      const currentIndex = newOptions.findIndex(opt => opt.id === optionId);
      const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
      
      if (newIndex >= 0 && newIndex < newOptions.length) {
        [newOptions[currentIndex], newOptions[newIndex]] = [newOptions[newIndex], newOptions[currentIndex]];
        
        // Update display order
        newOptions.forEach((opt, index) => {
          opt.display_order = index;
        });
      }
      
      return newOptions;
    });
  };

  return (
    <div className={`print-options-manager ${className}`}>
      <div className="space-y-6">
        
        {/* Header with actions */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-medium text-gray-900">Print Options</h3>
            <p className="text-sm text-gray-500 mt-1">
              Configure available print sizes and pricing for this artwork
            </p>
          </div>
          
          <div className="flex items-center space-x-3">
            {/* Quick add common sizes */}
            <button
              type="button"
              onClick={addCommonSizes}
              className="btn btn-outline text-sm"
              disabled={COMMON_SIZES.every(size => 
                options.some(opt => opt.size === size.size)
              )}
            >
              + Add Common Sizes
            </button>
            
            {/* Add custom size */}
            <button
              type="button"
              onClick={() => addPrintOption()}
              className="btn btn-primary text-sm"
            >
              + Add Custom Size
            </button>
          </div>
        </div>

        {/* Print options list */}
        <div className="space-y-4">
          <AnimatePresence>
            {options.map((option, index) => (
              <motion.div
                key={option.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm"
              >
                <div className="grid grid-cols-12 gap-4 items-start">
                  
                  {/* Order controls */}
                  <div className="col-span-1 flex flex-col space-y-1">
                    <button
                      type="button"
                      onClick={() => moveOption(option.id, 'up')}
                      disabled={index === 0}
                      className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-600 disabled:opacity-30"
                      title="Move up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveOption(option.id, 'down')}
                      disabled={index === options.length - 1}
                      className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-600 disabled:opacity-30"
                      title="Move down"
                    >
                      ↓
                    </button>
                  </div>

                  {/* Size */}
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Size
                    </label>
                    <input
                      type="text"
                      value={option.size}
                      onChange={(e) => updatePrintOption(option.id, 'size', e.target.value)}
                      placeholder="e.g., 8x10"
                      className="form-input w-full text-sm"
                    />
                  </div>

                  {/* Base Price */}
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Paper Price ($)
                    </label>
                    <input
                      type="number"
                      value={option.base_price}
                      onChange={(e) => updatePrintOption(option.id, 'base_price', parseFloat(e.target.value) || 0)}
                      step="0.01"
                      min="0"
                      className="form-input w-full text-sm"
                    />
                  </div>

                  {/* Canvas Upcharge */}
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Canvas +($)
                    </label>
                    <input
                      type="number"
                      value={option.canvas_upcharge}
                      onChange={(e) => updatePrintOption(option.id, 'canvas_upcharge', parseFloat(e.target.value) || 0)}
                      step="0.01"
                      min="0"
                      className="form-input w-full text-sm"
                    />
                  </div>

                  {/* Options toggles */}
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-700 mb-2">
                      Options
                    </label>
                    <div className="space-y-2">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={option.supports_borders}
                          onChange={(e) => updatePrintOption(option.id, 'supports_borders', e.target.checked)}
                          className="form-checkbox text-xs"
                        />
                        <span className="ml-2 text-xs text-gray-700">Borders</span>
                      </label>
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={option.is_available}
                          onChange={(e) => updatePrintOption(option.id, 'is_available', e.target.checked)}
                          className="form-checkbox text-xs"
                        />
                        <span className="ml-2 text-xs text-gray-700">Available</span>
                      </label>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <textarea
                      value={option.description}
                      onChange={(e) => updatePrintOption(option.id, 'description', e.target.value)}
                      placeholder="Optional details"
                      rows="2"
                      className="form-textarea w-full text-sm"
                    />
                  </div>

                  {/* Remove button */}
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removePrintOption(option.id)}
                      className="w-8 h-8 flex items-center justify-center text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full transition-colors"
                      title="Remove print option"
                    >
                      ×
                    </button>
                  </div>
                </div>

                {/* Calculated prices preview */}
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center space-x-6 text-sm text-gray-600">
                    <span>Fine Art Paper: <strong>${Number(option.base_price).toFixed(2)}</strong></span>
                    <span>Canvas: <strong>${(Number(option.base_price) + Number(option.canvas_upcharge)).toFixed(2)}</strong></span>
                    {option.supports_borders && <span className="text-green-600">✓ Supports borders</span>}
                    {!option.is_available && <span className="text-red-600">⚠ Not available</span>}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Empty state */}
        {options.length === 0 && (
          <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
            <div className="max-w-sm mx-auto">
              <h4 className="text-lg font-medium text-gray-900 mb-2">No print options yet</h4>
              <p className="text-gray-500 mb-4">
                Add print sizes and pricing options to make this artwork available for purchase as prints.
              </p>
              <button
                type="button"
                onClick={addCommonSizes}
                className="btn btn-primary"
              >
                Add Common Print Sizes
              </button>
            </div>
          </div>
        )}

        {/* Summary */}
        {options.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-medium text-blue-900">Print Options Summary</h4>
                <p className="text-sm text-blue-700 mt-1">
                  {options.filter(opt => opt.is_available).length} of {options.length} sizes available for purchase
                </p>
              </div>
              <div className="text-right">
                <div className="text-sm text-blue-700">
                  Price range: ${Math.min(...options.map(opt => Number(opt.base_price))).toFixed(2)} - 
                  ${Math.max(...options.map(opt => Number(opt.base_price) + Number(opt.canvas_upcharge))).toFixed(2)}
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Hidden inputs for form submission */}
      {options.map((option, index) => (
        <div key={option.id} style={{ display: 'none' }}>
          <input type="hidden" name={`print_options[${index}][id]`} value={option.id} />
          <input type="hidden" name={`print_options[${index}][size]`} value={option.size} />
          <input type="hidden" name={`print_options[${index}][base_price]`} value={option.base_price} />
          <input type="hidden" name={`print_options[${index}][canvas_upcharge]`} value={option.canvas_upcharge} />
          <input type="hidden" name={`print_options[${index}][supports_borders]`} value={option.supports_borders ? 'true' : 'false'} />
          <input type="hidden" name={`print_options[${index}][is_available]`} value={option.is_available ? 'true' : 'false'} />
          <input type="hidden" name={`print_options[${index}][display_order]`} value={option.display_order} />
          <input type="hidden" name={`print_options[${index}][description]`} value={option.description} />
        </div>
      ))}
    </div>
  );
};

export default PrintOptionsManager;