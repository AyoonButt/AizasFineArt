import React from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';

// Import main components
import GalleryGrid from '@components/Gallery/GalleryGrid';
import { ShopGrid, ArtworkCardShop, ArtworkImageViewer, FeaturedSlider } from '@components/Gallery';
import { OrderTracking } from '@components/Orders';
import { ContactForm, NewsletterForm, CommissionForm } from '@components/Forms';
import Navbar from '@components/Navigation/Navbar';
import { ArtworkForm, ArtworkImageManager } from '@components/Artwork';

// Import Print components with error handling
let CustomPrint = null;
try {
  const PrintModule = require('@components/Print');
  CustomPrint = PrintModule.CustomPrint;
} catch (error) {
  console.warn('Print components not available:', error.message);
  // Create a placeholder component
  CustomPrint = ({ className = '' }) => React.createElement('div', {
    className: `print-unavailable ${className}`,
    children: React.createElement('p', {
      children: 'Print customization temporarily unavailable.'
    })
  });
}

// Global motion configuration
const motionConfig = {
  transition: { type: "spring", stiffness: 260, damping: 20 },
  reducedMotion: "user"
};

// Component registry for dynamic mounting
const componentRegistry = {
  'gallery-grid': GalleryGrid,
  'shop-grid': ShopGrid,
  'artwork-image-viewer': ArtworkImageViewer,
  'featured-slider': FeaturedSlider,
  'order-tracking': OrderTracking,
  'contact-form': ContactForm,
  'newsletter-form': NewsletterForm,
  'commission-form': CommissionForm,
  'navbar': Navbar,
  'ArtworkForm': ArtworkForm,
  'ArtworkImageManager': ArtworkImageManager,
  'ArtworkCardShop': ArtworkCardShop,
  'CustomPrint': CustomPrint,
};

// Django-React bridge for passing server data to components
window.ReactComponents = {
  // Direct component access
  ArtworkForm: ({ container, props }) => {
    // Check if root already exists
    if (!container._reactRoot) {
      container._reactRoot = createRoot(container);
    }
    container._reactRoot.render(
      <MotionConfig {...motionConfig}>
        <ArtworkForm {...props} />
      </MotionConfig>
    );
    return container._reactRoot;
  },
  
  ArtworkImageManager: ({ container, props }) => {
    // Check if root already exists
    if (!container._reactRoot) {
      container._reactRoot = createRoot(container);
    }
    container._reactRoot.render(
      <MotionConfig {...motionConfig}>
        <ArtworkImageManager {...props} />
      </MotionConfig>
    );
    return container._reactRoot;
  },

  mount: (componentName, elementId, props = {}) => {
    const Component = componentRegistry[componentName];
    const element = document.getElementById(elementId);
    
    if (Component && element) {
      // Check if root already exists
      if (!element._reactRoot) {
        element._reactRoot = createRoot(element);
      }
      element._reactRoot.render(
        <MotionConfig {...motionConfig}>
          <Component {...props} />
        </MotionConfig>
      );
      return element._reactRoot;
    }
    console.warn(`Component ${componentName} or element ${elementId} not found`);
  },

  mountAll: () => {
    // Auto-mount components based on data attributes
    const elements = document.querySelectorAll('[data-react-component]');
    console.log(`Found ${elements.length} React component elements to mount`);
    
    elements.forEach(element => {
      const componentName = element.dataset.reactComponent;
      let props = {};
      
      try {
        props = element.dataset.reactProps ? JSON.parse(element.dataset.reactProps) : {};
      } catch (error) {
        console.warn(`Invalid JSON props for component ${componentName}:`, error);
      }
      
      if (componentRegistry[componentName]) {
        try {
          // Only create root if it doesn't exist
          if (!element._reactRoot) {
            element._reactRoot = createRoot(element);
          }
          element._reactRoot.render(
            <MotionConfig {...motionConfig}>
              {React.createElement(componentRegistry[componentName], props)}
            </MotionConfig>
          );
          console.log(`Successfully mounted ${componentName}`);
        } catch (error) {
          console.error(`Error mounting component ${componentName}:`, error);
          // Set a fallback error message
          element.innerHTML = `<div class="bg-red-50 border border-red-200 rounded p-4"><p class="text-red-600">Component "${componentName}" failed to load</p></div>`;
        }
      } else {
        console.warn(`Component ${componentName} not found in registry. Available components:`, Object.keys(componentRegistry));
        element.innerHTML = `<div class="bg-yellow-50 border border-yellow-200 rounded p-4"><p class="text-yellow-600">Component "${componentName}" not found</p></div>`;
      }
    });
  },

  unmountAll: () => {
    document.querySelectorAll('[data-react-component]').forEach(element => {
      if (element._reactRoot) {
        element._reactRoot.unmount();
        delete element._reactRoot;
      }
    });
  }
};

// Auto-initialize on DOM ready or immediately if DOM is already ready
function initializeReactComponents() {
  console.log('Initializing React components...');
  console.log('Document ready state:', document.readyState);
  console.log('Available components in registry:', Object.keys(componentRegistry));
  
  // Add a small delay to ensure DOM elements are fully rendered
  setTimeout(() => {
    window.ReactComponents.mountAll();
  }, 50);
}

if (document.readyState === 'loading') {
  // DOM is still loading, wait for DOMContentLoaded
  console.log('DOM still loading, waiting for DOMContentLoaded...');
  document.addEventListener('DOMContentLoaded', initializeReactComponents);
} else {
  // DOM is already loaded, initialize immediately
  console.log('DOM already loaded, initializing immediately...');
  initializeReactComponents();
}

// Auto-remount components when DOM changes (useful for dynamic content)
const observer = new MutationObserver((mutations) => {
  const hasNewNodes = mutations.some(mutation => 
    Array.from(mutation.addedNodes).some(node => 
      node.nodeType === Node.ELEMENT_NODE && 
      node.querySelector && 
      node.querySelector('[data-react-component]')
    )
  );
  
  if (hasNewNodes) {
    window.ReactComponents.mountAll();
  }
});

// Start observing DOM changes
observer.observe(document.body, {
  childList: true,
  subtree: true
});

// Export for manual use
export default window.ReactComponents;