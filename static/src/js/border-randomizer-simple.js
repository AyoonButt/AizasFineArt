/**
 * Simplified Painter Border System v3.0
 * Replaces 838-line complex system with CSS-driven approach
 * Maintains visual quality with 95% less JavaScript complexity
 */

class SimpleBorderRandomizer {
    constructor() {
        this.borderIndex = 0;
        this.baseSvgWidth = 1500; // Base SVG width - dramatically increased for width stretching
        this.baseSvgHeight = 50; // Base SVG height - reduced for more compact borders
        
        // Simple responsive breakpoints
        this.breakpoints = {
            mobile: 768,
            tablet: 1024
        };
        
        // Initialize
        this.init();
    }

    /**
     * Get current screen category
     */
    getScreenCategory() {
        const width = window.innerWidth;
        if (width < this.breakpoints.mobile) return 'mobile';
        if (width < this.breakpoints.tablet) return 'tablet';
        return 'desktop';
    }

    /**
     * Calculate simple responsive scale based on screen width
     */
    calculateScale() {
        const width = window.innerWidth;
        // Scale from 0.8 (mobile) to 1.8 (desktop+) - enhanced for maximum prominence
        return Math.max(0.8, Math.min(1.8, width / 1200));
    }

    /**
     * Calculate responsive spacing for seamless coverage
     */
    calculateSpacing(scale) {
        const scaledWidth = this.baseSvgWidth * scale;
        const category = this.getScreenCategory();
        
        // Overlap percentages for seamless coverage
        const overlaps = {
            mobile: 0.75,   // 75% overlap for mobile
            tablet: 0.70,   // 70% overlap for tablet  
            desktop: 0.65   // 65% overlap for desktop
        };
        
        const overlap = overlaps[category];
        return scaledWidth * (1 - overlap);
    }

    /**
     * Get previous section's background color for spacing element
     */
    getPreviousSectionColor(borderElement) {
        let previousSection = borderElement.previousElementSibling;
        
        // Skip other border elements to find the actual section
        while (previousSection && (previousSection.classList.contains('painter-border') || previousSection.classList.contains('painter-border-bottom'))) {
            previousSection = previousSection.previousElementSibling;
        }
        
        if (!previousSection) {
            return 'var(--color-vintage-rosewood)'; // Default fallback
        }
        
        return this.getSectionBackgroundColor(previousSection);
    }

    /**
     * Get section background color helper function
     */
    getSectionBackgroundColor(section) {
        const classList = section.classList;
        
        // Direct color matching using CSS variables
        if (classList.contains('bg-surface') || classList.contains('bg-white')) {
            return '#ffffff';
        }
        if (classList.contains('bg-mist-blue')) {
            return 'var(--color-mist-blue)';
        }
        if (classList.contains('bg-pale-blush')) {
            return 'var(--color-pale-blush)';
        }
        if (classList.contains('bg-vintage-rosewood')) {
            return 'var(--color-vintage-rosewood)';
        }
        if (classList.contains('bg-sea-glass')) {
            return 'var(--color-sea-glass)';
        }
        if (classList.contains('bg-mauve-plum')) {
            return 'var(--color-mauve-plum)';
        }
        if (classList.contains('bg-deep-ash')) {
            return 'var(--color-deep-ash)';
        }
        if (classList.contains('bg-black')) {
            return '#000000';
        }
        
        // Gradient backgrounds
        if (classList.contains('bg-gradient-hero')) {
            return 'var(--color-mauve-plum)';
        }
        if (classList.contains('bg-gradient-about')) {
            return 'var(--color-sea-glass)';
        }
        if (classList.contains('bg-gradient-contact')) {
            return 'var(--color-mist-blue)';
        }
        if (classList.contains('bg-gradient-warm')) {
            return 'var(--color-vintage-rosewood)';
        }
        if (classList.contains('bg-gradient-cool')) {
            return 'var(--color-sea-glass)';
        }
        if (classList.contains('bg-gradient-artistic')) {
            return 'var(--color-mauve-plum)';
        }
        if (classList.contains('bg-gradient-subtle') || classList.contains('bg-gradient-feature')) {
            return 'var(--color-pale-blush)';
        }
        
        // Try to get computed background color as fallback
        const computedStyle = window.getComputedStyle(section);
        const bgColor = computedStyle.backgroundColor;
        if (bgColor && bgColor !== 'rgba(0, 0, 0, 0)' && bgColor !== 'transparent') {
            return bgColor;
        }
        
        return 'var(--color-vintage-rosewood)'; // Final fallback
    }

    /**
     * Get border color - check for explicit color class first, then match previous section
     */
    getMatchingSectionColor(borderElement) {
        // First check if border has explicit color class
        const classList = borderElement.classList;
        
        // Check for painter-border-[color] classes and return CSS variable
        if (classList.contains('painter-border-vintage-rosewood')) {
            return '#9C6B68';
        }
        if (classList.contains('painter-border-mauve-plum')) {
            return '#A38194';
        }
        if (classList.contains('painter-border-sea-glass')) {
            return '#C5D6D2';
        }
        if (classList.contains('painter-border-pale-blush')) {
            return '#F6ECEA';
        }
        if (classList.contains('painter-border-mist-blue')) {
            return '#DCE3E8';
        }
        if (classList.contains('painter-border-surface') || classList.contains('painter-border-white')) {
            return '#ffffff';
        }
        if (classList.contains('painter-border-deep-ash')) {
            return '#2F2F2F';
        }
        
        // Fall back to previous section matching
        let previousSection = borderElement.previousElementSibling;
        
        // Skip other border elements to find the actual section
        while (previousSection && (previousSection.classList.contains('painter-border') || previousSection.classList.contains('painter-border-bottom'))) {
            previousSection = previousSection.previousElementSibling;
        }
        
        if (!previousSection) {
            return '#9C6B68'; // vintage rosewood default
        }
        
        return this.getSectionBackgroundColor(previousSection);
    }

    /**
     * Create overlapping SVG elements for a single border
     * Uses historical 164px overlap pattern from painter_border.svg (614px width)
     */
    styleBorder(borderElement) {
        const baseScale = this.calculateScale();
        const category = this.getScreenCategory();
        
        // Add randomization for each border (deterministic based on index)
        const randomSeed = (this.borderIndex * 47 + 23) % 1000;
        
        // Vary scale by ±15% for each border
        const scaleVariation = 0.15 * ((randomSeed % 100) - 50) / 50;
        const scale = Math.max(0.6, baseScale + (baseScale * scaleVariation)); // Significantly increased minimum scale
        
        // Calculate SVG dimensions
        const svgWidth = this.baseSvgWidth * scale;
        const svgHeight = this.baseSvgHeight * scale;
        
        // Historical overlap pattern: 164px overlap out of 614px (26.7% overlap)
        // Adapted for our 1200px base SVG: 320px overlap (26.7% overlap)
        
        // Use full screen width for edge-to-edge coverage
        const screenWidth = window.innerWidth;
        const actualContainerWidth = screenWidth; // Full screen width
        const containerLeft = 0; // Start at left edge of screen
        const containerRight = screenWidth; // End at right edge of screen
        
        // For border coverage, we need to span the full content width
        const totalCoverageNeeded = actualContainerWidth;
        
        const historicalOverlapRatio = 164 / 614; // 26.7% from git history
        
        // Overlap ranges based on historical analysis and screen compression - reduced for less density
        const overlapRanges = {
            mobile: { min: 0.82, max: 0.90 },   // Reduced overlap for mobile
            tablet: { min: 0.80, max: 0.88 },   // Reduced overlap for tablets
            desktop: { min: 0.75, max: 0.85 }   // Reduced overlap for desktop
        };
        
        const overlapRange = overlapRanges[category];
        const randomOverlapVariation = ((randomSeed % 100) / 100) * (overlapRange.max - overlapRange.min);
        const finalOverlapRatio = overlapRange.min + randomOverlapVariation;
        
        // Calculate spacing using historical pattern: SVGWidth - OverlapAmount = Spacing
        const overlapAmount = svgWidth * finalOverlapRatio;
        const spacing = svgWidth - overlapAmount;
        
        // Calculate number of SVGs needed for edge-to-edge coverage (minimal for clean appearance)
        // Need to cover: screen width + minimal extra coverage
        const totalSpanNeeded = totalCoverageNeeded + svgWidth; // Minimal extra coverage
        const minSVGs = Math.ceil(totalSpanNeeded / spacing);
        const safetyBuffer = 0; // No safety buffer for minimal congestion
        const numSVGs = Math.max(3, minSVGs + safetyBuffer); // Very low minimum for clean borders
        
        // Get the border color using our updated function
        const borderColor = this.getMatchingSectionColor(borderElement);
        
        // Clear any existing pattern and create container with spacing
        borderElement.innerHTML = '';
        borderElement.style.position = 'relative';
        borderElement.style.height = '0'; // No height - invisible container
        borderElement.style.overflow = 'visible'; // Keep borders visible
        borderElement.style.zIndex = '1'; // Above section backgrounds, below content
        borderElement.style.width = '100vw'; // Full viewport width
        borderElement.style.left = '50%';
        borderElement.style.transform = 'translateX(-50%)'; // Center the full-width container
        borderElement.style.background = 'none'; // No background
        borderElement.style.pointerEvents = 'none'; // Don't interfere with interactions
        
        
        // Create invisible container for edge-to-edge coverage with negative extensions
        const borderContainer = document.createElement('div');
        borderContainer.style.position = 'relative';
        borderContainer.style.height = '0'; // No height - invisible
        borderContainer.style.overflow = 'visible'; // Keep borders visible
        borderContainer.style.zIndex = '1'; // Above section backgrounds, below content
        borderContainer.style.width = '100%';
        borderContainer.style.background = 'none'; // No background
        borderContainer.style.pointerEvents = 'none'; // Don't interfere
        
        const borderContent = document.createElement('div');
        borderContent.style.position = 'absolute';
        
        // Simplified positioning: use minimal extension for edge coverage
        const viewportWidth = window.innerWidth;
        const extension = Math.min(svgWidth * 0.2, 300); // Max 300px extension, much smaller
        
        // Container positioning - much simpler approach
        borderContent.style.left = `-${extension}px`;
        borderContent.style.width = `${viewportWidth + (extension * 2)}px`;
        borderContent.style.height = '0'; // No height - invisible container
        borderContent.style.overflow = 'visible'; // Keep SVGs visible
        borderContent.style.pointerEvents = 'none';
        borderContent.style.background = 'none'; // No background
        
        borderContainer.appendChild(borderContent);
        
        // Start positioning from small negative offset to ensure edge coverage
        const coverageStartOffset = -extension;
        
        // Create multiple overlapping SVG elements using historical positioning
        for (let i = 0; i < numSVGs; i++) {
            const svgElement = document.createElement('div');
            svgElement.style.position = 'absolute';
            svgElement.style.top = `-${svgHeight}px`; // Position border entirely above section boundary
            
            // Position SVGs using negative coordinates for seamless viewport coverage  
            const basePosition = coverageStartOffset + (i * spacing);
            
            // Add minimal individual variation for precise positioning
            const individualSeed = (randomSeed + i * 17) % 100;
            const individualOffset = (individualSeed - 50) * 0.005; // ±0.25% variation
            const finalPosition = basePosition + (svgWidth * individualOffset);
            
            // Simplified boundary checking - keep SVGs within reasonable range
            const maxLeftPosition = -svgWidth; // Allow one SVG width to the left
            const maxRightStart = viewportWidth + extension; // Don't start beyond viewport + extension
            
            // Skip SVGs that would be completely outside useful area
            if (finalPosition < maxLeftPosition || finalPosition > maxRightStart) {
                continue;
            }
            
            svgElement.style.left = `${finalPosition}px`;
            svgElement.style.width = `${svgWidth}px`;
            svgElement.style.height = `${svgHeight}px`;
            svgElement.style.pointerEvents = 'none';
            svgElement.style.zIndex = '1'; // Above section backgrounds, below content
            
            // Apply background color and SVG mask
            svgElement.style.background = borderColor;
            svgElement.style.mask = `url('/static/images/paintborder4.svg') center / cover no-repeat`;
            svgElement.style.webkitMask = `url('/static/images/paintborder4.svg') center / cover no-repeat`;
            
            borderContent.appendChild(svgElement);
        }
        
        // Append the complete container structure to the border element
        borderElement.appendChild(borderContainer);
        
        // Calculate coverage metrics using positive positioning
        const actualOverlapAmount = overlapAmount;
        const actualOverlapPercentage = finalOverlapRatio * 100;
        const coverageStart = coverageStartOffset;
        const coverageEnd = coverageStart + ((numSVGs - 1) * spacing) + svgWidth;
        const totalCoverage = coverageEnd - coverageStart;
        
        // Debug info with actual container details
        console.log(`CSS Border ${this.borderIndex + 1}: ${category}, ${numSVGs} SVGs, scale: ${scale.toFixed(2)}, spacing: ${spacing.toFixed(0)}px, overlap: ${actualOverlapPercentage.toFixed(1)}% (${actualOverlapAmount.toFixed(0)}px), viewport: ${window.innerWidth}px, coverage: ${coverageStart.toFixed(0)}px to ${coverageEnd.toFixed(0)}px, extension: ${extension}px, color: ${borderColor}`);
        
        this.borderIndex++;
    }

    /**
     * Initialize all borders on the page
     */
    initializeAll() {
        const borderElements = document.querySelectorAll('.painter-border, .painter-border-bottom');
        this.borderIndex = 0; // Reset counter
        
        borderElements.forEach(element => {
            this.styleBorder(element);
        });
        
        console.log(`Simplified border system initialized: ${borderElements.length} borders styled`);
    }

    /**
     * Handle window resize with debouncing
     */
    handleResize() {
        // Simple resize - just recalculate scale and spacing
        this.initializeAll();
    }

    /**
     * Initialize the system
     */
    init() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.initializeAll());
        } else {
            this.initializeAll();
        }
        
        // Handle resize with debouncing
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                this.handleResize();
            }, 150); // Quick debounce for responsive feel
        });
        
        // Expose for debugging
        window.simpleBorderRandomizer = this;
    }
}

// Auto-initialize
new SimpleBorderRandomizer();