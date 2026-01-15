import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';

const CustomizationCard = ({ 
  printOption, 
  currentConfig, 
  onUpdate, 
  onClose 
}) => {
  // Local state for customization options
  const [fineArtQuantity, setFineArtQuantity] = useState(currentConfig?.fineArtQuantity || 0);
  const [canvasQuantity, setCanvasQuantity] = useState(currentConfig?.canvasQuantity || 0);
  const [fineArtBorder, setFineArtBorder] = useState(currentConfig?.fineArtBorder || false);
  const [canvasBorder, setCanvasBorder] = useState(currentConfig?.canvasBorder || false);

  // Calculate prices
  const fineArtPrice = printOption.base_price;
  const canvasPrice = printOption.base_price + printOption.canvas_upcharge;
  const totalPrice = (fineArtPrice * fineArtQuantity) + (canvasPrice * canvasQuantity);
  const totalQuantity = fineArtQuantity + canvasQuantity;

  // Note: No automatic updates - only explicit adds via buttons

  // Handle quantity changes for Fine Art Paper
  const handleFineArtQuantityChange = (change) => {
    const newQuantity = Math.max(0, Math.min(10, fineArtQuantity + change));
    setFineArtQuantity(newQuantity);
  };

  const handleFineArtQuantityInput = (value) => {
    const newQuantity = Math.max(0, Math.min(10, parseInt(value) || 0));
    setFineArtQuantity(newQuantity);
  };

  // Handle quantity changes for Canvas
  const handleCanvasQuantityChange = (change) => {
    const newQuantity = Math.max(0, Math.min(10, canvasQuantity + change));
    setCanvasQuantity(newQuantity);
  };

  const handleCanvasQuantityInput = (value) => {
    const newQuantity = Math.max(0, Math.min(10, parseInt(value) || 0));
    setCanvasQuantity(newQuantity);
  };

  // Handle adding Fine Art Paper item
  const handleAddFineArtPaper = () => {
    if (fineArtQuantity <= 0) return;
    
    const item = {
      id: `${printOption.id}_fineart_${fineArtBorder}_${Date.now()}`,
      printOptionId: printOption.id,
      size: printOption.size,
      material: 'fine_art_paper',
      hasBorder: fineArtBorder,
      quantity: fineArtQuantity,
      unitPrice: fineArtPrice,
      totalPrice: fineArtPrice * fineArtQuantity
    };
    
    onUpdate('addItem', item);
    
    // Reset quantity after adding
    setFineArtQuantity(0);
  };

  // Handle adding Canvas item
  const handleAddCanvas = () => {
    if (canvasQuantity <= 0) return;
    
    const item = {
      id: `${printOption.id}_canvas_${canvasBorder}_${Date.now()}`,
      printOptionId: printOption.id,
      size: printOption.size,
      material: 'canvas',
      hasBorder: canvasBorder,
      quantity: canvasQuantity,
      unitPrice: canvasPrice,
      totalPrice: canvasPrice * canvasQuantity
    };
    
    onUpdate('addItem', item);
    
    // Reset quantity after adding
    setCanvasQuantity(0);
  };

  return (
    <motion.div
      className="customization-card bg-white border-2 border-primary rounded-lg p-6 shadow-lg"
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
    >
      {/* Header with close button */}
      <div className="flex justify-between items-center mb-4">
        <h5 className="text-xl font-semibold text-primary">
          Customize {printOption.size.replace('x', '×')} Print
        </h5>
        <button
          onClick={onClose}
          className="text-muted500 hover:text-primary transition-colors p-1"
          aria-label="Close customization"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="space-y-6">
        {/* Fine Art Paper Section */}
        <div className="paper-section bg-primary-10 rounded-lg p-4">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h6 className="font-medium text-primary">Fine Art Paper</h6>
              <p className="text-sm text-secondary">Premium quality, default option</p>
            </div>
            <div className="text-right">
              <div className="font-bold text-primary">${fineArtPrice.toFixed(2)} each</div>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-primary">Quantity:</span>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => handleFineArtQuantityChange(-1)}
                  disabled={fineArtQuantity <= 0}
                  className="w-8 h-8 border border-muted300 rounded flex items-center justify-center hover:bg-muted100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  −
                </button>
                <input
                  type="number"
                  value={fineArtQuantity}
                  onChange={(e) => handleFineArtQuantityInput(e.target.value)}
                  min="0"
                  max="10"
                  className="w-16 h-8 text-center font-medium border border-muted300 rounded px-2 text-sm"
                />
                <button
                  onClick={() => handleFineArtQuantityChange(1)}
                  disabled={fineArtQuantity >= 10}
                  className="w-8 h-8 border border-muted300 rounded flex items-center justify-center hover:bg-muted100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  +
                </button>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-primary">Border:</span>
              <div className="flex gap-4">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name={`fineArtBorder_${printOption.id}`}
                    checked={!fineArtBorder}
                    onChange={() => setFineArtBorder(false)}
                    className="mr-2 text-primary"
                  />
                  <span className="text-sm">No Border</span>
                </label>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name={`fineArtBorder_${printOption.id}`}
                    checked={fineArtBorder}
                    onChange={() => setFineArtBorder(true)}
                    className="mr-2 text-primary"
                  />
                  <span className="text-sm">Border</span>
                </label>
              </div>
            </div>
            
            {/* Add Fine Art Paper Button */}
            <div className="flex justify-end pt-2">
              <button
                onClick={() => handleAddFineArtPaper()}
                disabled={fineArtQuantity <= 0}
                className="btn btn-primary btn-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add Fine Art Paper
              </button>
            </div>
          </div>
        </div>

        {/* Canvas Section */}
        <div className="paper-section bg-secondary-10 rounded-lg p-4">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h6 className="font-medium text-primary">Canvas</h6>
              <p className="text-sm text-secondary">Textured, gallery-wrapped</p>
            </div>
            <div className="text-right">
              <div className="font-bold text-primary">${canvasPrice.toFixed(2)} each</div>
              {printOption.canvas_upcharge > 0 && (
                <div className="text-xs text-secondary">+${printOption.canvas_upcharge}</div>
              )}
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-primary">Quantity:</span>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => handleCanvasQuantityChange(-1)}
                  disabled={canvasQuantity <= 0}
                  className="w-8 h-8 border border-muted300 rounded flex items-center justify-center hover:bg-muted100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  −
                </button>
                <input
                  type="number"
                  value={canvasQuantity}
                  onChange={(e) => handleCanvasQuantityInput(e.target.value)}
                  min="0"
                  max="10"
                  className="w-16 h-8 text-center font-medium border border-muted300 rounded px-2 text-sm"
                />
                <button
                  onClick={() => handleCanvasQuantityChange(1)}
                  disabled={canvasQuantity >= 10}
                  className="w-8 h-8 border border-muted300 rounded flex items-center justify-center hover:bg-muted100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  +
                </button>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-primary">Border:</span>
              <div className="flex gap-4">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name={`canvasBorder_${printOption.id}`}
                    checked={!canvasBorder}
                    onChange={() => setCanvasBorder(false)}
                    className="mr-2 text-primary"
                  />
                  <span className="text-sm">No Border</span>
                </label>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name={`canvasBorder_${printOption.id}`}
                    checked={canvasBorder}
                    onChange={() => setCanvasBorder(true)}
                    className="mr-2 text-primary"
                  />
                  <span className="text-sm">Border</span>
                </label>
              </div>
            </div>
            
            {/* Add Canvas Button */}
            <div className="flex justify-end pt-2">
              <button
                onClick={() => handleAddCanvas()}
                disabled={canvasQuantity <= 0}
                className="btn btn-primary btn-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add Canvas
              </button>
            </div>
          </div>

        </div>
      </div>

    </motion.div>
  );
};

export default CustomizationCard;