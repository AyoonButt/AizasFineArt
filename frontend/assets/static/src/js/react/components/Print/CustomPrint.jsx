import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SizeGrid from './SizeGrid';
import CustomizationCard from './CustomizationCard';

const CustomPrint = ({ className = '' }) => {
  // State for data from JSON script
  const [printData, setPrintData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load data from JSON script tag
  useEffect(() => {
    try {
      const printDataScript = document.getElementById('print-options-data');
      if (printDataScript) {
        const data = JSON.parse(printDataScript.textContent);
        setPrintData(data);
      } else {
        setError('Print options data not found');
      }
    } catch (err) {
      console.error('Failed to parse print options data:', err);
      setError('Failed to load print options');
    } finally {
      setLoading(false);
    }
  }, []);
  // State for which size card is currently open
  const [selectedSizeId, setSelectedSizeId] = useState(null);
  
  // State for configured print items (items user has added)
  const [configuredItems, setConfiguredItems] = useState([]);
  
  // State for current total
  const [total, setTotal] = useState(0);

  // Available print options filtered and sorted
  const availablePrintOptions = useMemo(() => {
    if (!printData?.printOptions) return [];
    return printData.printOptions
      .filter(option => option.is_available)
      .sort((a, b) => a.display_order - b.display_order || a.base_price - b.base_price);
  }, [printData]);

  // Get currently selected print option
  const selectedPrintOption = useMemo(() => {
    return availablePrintOptions.find(option => option.id === selectedSizeId);
  }, [availablePrintOptions, selectedSizeId]);

  // Calculate total price from all configured items
  const calculateTotal = useCallback((items) => {
    return items.reduce((sum, item) => {
      return sum + (item.totalPrice || 0);
    }, 0);
  }, []);

  // Handle size card click - open/close customization
  const handleSizeSelect = useCallback((printOptionId) => {
    if (selectedSizeId === printOptionId) {
      // Clicking same size - close card
      setSelectedSizeId(null);
    } else {
      // Clicking different size - open new card
      setSelectedSizeId(printOptionId);
    }
  }, [selectedSizeId]);

  // Handle closing the customization card
  const handleCloseCustomization = useCallback(() => {
    setSelectedSizeId(null);
  }, []);

  // Handle adding individual items and removing items
  const handleItemUpdate = useCallback((action, item) => {
    setConfiguredItems(prevItems => {
      let newItems;
      
      if (action === 'addItem') {
        // Add new item to the list
        newItems = [...prevItems, item];
      } else if (action === 'removeItem') {
        // Remove item by id
        newItems = prevItems.filter(existingItem => existingItem.id !== item.id);
      } else {
        return prevItems; // Unknown action
      }
      
      // Update total
      const newTotal = calculateTotal(newItems);
      setTotal(newTotal);
      
      return newItems;
    });
  }, [calculateTotal]);

  // Handle removing an item
  const handleRemoveItem = useCallback((itemId) => {
    handleItemUpdate('removeItem', { id: itemId });
  }, [handleItemUpdate]);

  // Calculate price for a specific item configuration
  const calculateItemPrice = useCallback((itemConfig) => {
    const option = availablePrintOptions.find(opt => opt.id === itemConfig.printOptionId);
    if (option) {
      let unitPrice = option.base_price;
      if (itemConfig.paperType === 'canvas') {
        unitPrice += option.canvas_upcharge;
      }
      return unitPrice;
    }
    return 0;
  }, [availablePrintOptions]);

  // Get CSRF token
  const getCsrfToken = useCallback(() => {
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
      const [name, value] = cookie.trim().split('=');
      if (name === 'csrftoken') {
        return decodeURIComponent(value);
      }
    }
    return null;
  }, []);

  // Handle adding all configured items to cart
  const handleAddAllToCart = useCallback(async () => {
    if (!printData?.artwork) return;

    const cartItems = configuredItems.map(item => ({
      artwork_id: printData.artwork.id,
      item_type: 'print',
      print_option_id: item.printOptionId,
      paper_type: item.material,
      has_border: item.hasBorder,
      quantity: item.quantity,
      unit_price: item.unitPrice
    }));

    try {
      const response = await fetch('/api/cart/add-multiple/', {
        method: 'POST',
        headers: {
          'X-CSRFToken': getCsrfToken(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ items: cartItems })
      });

      const data = await response.json();
      if (data.success) {
        // Show success message - you can use your existing toast system
        if (window.showToast) {
          window.showToast(`${cartItems.length} item(s) added to cart!`);
        }
        if (window.updateCartCounter) {
          window.updateCartCounter(data.cart_count);
        }
        
        // Reset configured items after successful add
        setConfiguredItems([]);
        setSelectedSizeId(null);
        setTotal(0);
      } else {
        throw new Error(data.message || 'Failed to add to cart');
      }
    } catch (error) {
      console.error('Error adding items to cart:', error);
      if (window.showToast) {
        window.showToast('Error adding to cart', 'error');
      }
    }
  }, [configuredItems, printData, getCsrfToken, calculateItemPrice]);

  // Check if any items are configured
  const hasConfiguredItems = configuredItems.length > 0;

  // Loading state
  if (loading) {
    return (
      <div className={`custom-print ${className}`}>
        <div className="bg-muted100 rounded-lg p-6 text-center">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-secondary">Loading print options...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !printData) {
    return (
      <div className={`custom-print ${className}`}>
        <div className="bg-muted100 rounded-lg p-6 text-center">
          <p className="text-secondary">{error || 'Print customization temporarily unavailable. Please refresh the page.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`custom-print ${className}`}>
      {/* Header */}
      <div className="mb-6">
        <h4 className="text-artwork-title font-semibold text-primary mb-2">
          Fine Art Prints
        </h4>
        <p className="text-secondary">
          Select a size to customize your print options. Choose paper type and border preferences.
        </p>
      </div>

      {/* Size Selection Grid */}
      <SizeGrid
        printOptions={availablePrintOptions}
        selectedSizeId={selectedSizeId}
        configuredItems={configuredItems}
        onSizeSelect={handleSizeSelect}
      />

      {/* Expandable Customization Card */}
      <AnimatePresence>
        {selectedSizeId && selectedPrintOption && (
          <motion.div
            key={`customization-${selectedSizeId}`}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="mt-4 overflow-hidden"
          >
            <CustomizationCard
              printOption={selectedPrintOption}
              currentConfig={configuredItems[selectedSizeId]}
              onUpdate={handleItemUpdate}
              onClose={handleCloseCustomization}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Added Items List */}
      {hasConfiguredItems && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6"
        >
          <h5 className="text-lg font-semibold text-primary mb-4">Added Items</h5>
          <div className="space-y-3">
            {configuredItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-4 bg-white border border-muted200 rounded-lg">
                <div className="flex-1">
                  <div className="font-medium text-primary">
                    {item.quantity}× {item.size.replace('x', '×')} {item.material === 'fine_art_paper' ? 'Fine Art Paper' : 'Canvas'}
                    {item.hasBorder ? ' (Border)' : ' (No Border)'}
                  </div>
                  <div className="text-sm text-secondary">
                    ${item.unitPrice.toFixed(2)} each
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="font-bold text-primary">
                    ${item.totalPrice.toFixed(2)}
                  </div>
                  <button
                    onClick={() => handleRemoveItem(item.id)}
                    className="w-8 h-8 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full flex items-center justify-center transition-colors"
                    title="Remove item"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Cart Summary and Actions */}
      {hasConfiguredItems && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 bg-gradient-to-r from-primary-50 to-secondary-50 rounded-xl p-6"
        >
          <div className="flex justify-between items-center mb-4">
            <span className="text-lg font-semibold text-primary">Total:</span>
            <span className="text-2xl font-bold text-primary">${total.toFixed(2)}</span>
          </div>
          
          <div className="space-y-3">
            {/* Configured Items Summary */}
            <div className="text-sm text-secondary">
              {configuredItems.reduce((total, item) => total + item.quantity, 0)} item(s) ready for cart
            </div>
            
            {/* Action Buttons */}
            <div className="flex gap-4">
              <motion.button
                onClick={handleAddAllToCart}
                className="flex-1 btn btn-primary"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Add to Cart
              </motion.button>
              
              <motion.button
                onClick={() => {
                  setConfiguredItems([]);
                  setSelectedSizeId(null);
                  setTotal(0);
                }}
                className="btn btn-secondary"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Clear All
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}

      {/* No Print Options Available */}
      {availablePrintOptions.length === 0 && (
        <div className="bg-muted100 rounded-lg p-6 text-center">
          <p className="text-secondary">
            Print options are being configured for this artwork. Please check back soon or contact us for availability.
          </p>
        </div>
      )}
    </div>
  );
};

export default CustomPrint;