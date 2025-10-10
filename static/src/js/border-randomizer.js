/**
 * Dynamic Painter Border Randomization System - COMPRESSION-AWARE v2.0
 * Generates unique, gap-free border patterns for each page load
 * Now with dynamic SVG dimension calculation and compression handling
 */

class BorderRandomizer {
    constructor() {
        this.borderIndex = 0; // Counter for unique patterns per border
        this.baseSvgWidth = 800; // Base SVG width at full size
        this.baseSvgHeight = 80; // Base SVG height at full size
        this.svgWidth = 800; // Actual rendered SVG width (will be calculated)
        this.svgHeight = 80; // Actual rendered SVG height (will be calculated)
        
        // Adaptive SVG configuration based on screen size for gap-free coverage
        this.config = {
            // Screen-size-dependent overlap ratios - increased for seamless coverage
            desktop: {
                minOverlapRatio: 0.65, // 65% overlap for large screens - increased from 55%
                maxOverlapRatio: 0.80, // 80% overlap for large screens - increased from 75%
                minSVGs: 3
            },
            tablet: {
                minOverlapRatio: 0.70, // 70% overlap for medium screens - increased from 55%
                maxOverlapRatio: 0.85, // 85% overlap for medium screens - increased from 70%
                minSVGs: 4
            },
            mobile: {
                minOverlapRatio: 0.75, // 75% overlap for small screens - increased from 50%
                maxOverlapRatio: 0.90, // 90% overlap for small screens - increased from 65%
                minSVGs: 5
            },
            
            // Randomization variance as percentage of overlap range - reduced for seamless coverage
            varianceRatio: {
                desktop: 0.10,  // ±10% for desktop - reduced for better coverage
                tablet: 0.05,   // ±5% for tablet - reduced for better precision  
                mobile: 0.03    // ±3% for mobile - reduced for better precision
            }
        };
        
        // Calculate initial values
        this.updateProportionalConfig();
    }

    /**
     * Calculate actual rendered SVG dimensions based on CSS clamp values
     * Fixed to avoid rounding error cascade
     */
    calculateActualSVGDimensions() {
        // CSS: --painter-border-height: clamp(30px, 6vw, 80px);
        const minHeight = 30;
        const maxHeight = 80;
        const vwHeight = window.innerWidth * 0.06; // 6vw
        
        // Apply clamp function: clamp(min, preferred, max)
        this.svgHeight = Math.max(minHeight, Math.min(maxHeight, vwHeight));
        
        // Calculate proportional width based on height compression
        // SVG maintains aspect ratio, so width scales with height
        const heightCompressionRatio = this.svgHeight / this.baseSvgHeight;
        // Keep as float to avoid rounding error cascade - only round when setting CSS
        this.svgWidthFloat = this.baseSvgWidth * heightCompressionRatio;
        this.svgWidth = Math.round(this.svgWidthFloat); // Keep rounded version for compatibility
        
        // Store compression ratio for later use
        this.compressionRatio = heightCompressionRatio;
        
        return {
            width: this.svgWidth,
            widthFloat: this.svgWidthFloat,
            height: this.svgHeight,
            compressionRatio: this.compressionRatio,
            originalWidth: this.baseSvgWidth,
            originalHeight: this.baseSvgHeight
        };
    }

    /**
     * Determine screen size category for adaptive configuration
     */
    getScreenCategory() {
        const screenWidth = window.innerWidth;
        if (screenWidth < 768) return 'mobile';
        if (screenWidth < 1024) return 'tablet';
        return 'desktop';
    }

    /**
     * Get adaptive configuration based on screen size
     */
    getAdaptiveConfig() {
        return this.config[this.getScreenCategory()];
    }

    /**
     * Validate that compression calculations make mathematical sense
     */
    validateCompressionCalculations() {
        const issues = [];
        
        // Check if overlaps are reasonable relative to SVG width
        const minOverlapPct = (this.minOverlapFloat / this.svgWidthFloat) * 100;
        const maxOverlapPct = (this.maxOverlapFloat / this.svgWidthFloat) * 100;
        
        if (minOverlapPct > 98) {
            issues.push(`Minimum overlap too high: ${minOverlapPct.toFixed(1)}% (should be < 98%)`);
        }
        
        if (maxOverlapPct > 99) {
            issues.push(`Maximum overlap too high: ${maxOverlapPct.toFixed(1)}% (should be < 99%)`);
        }
        
        // Check if spacing values are positive
        if (this.minSpacingFloat <= 0) {
            issues.push(`Minimum spacing is non-positive: ${this.minSpacingFloat.toFixed(2)}px`);
        }
        
        if (this.maxSpacingFloat <= 0) {
            issues.push(`Maximum spacing is non-positive: ${this.maxSpacingFloat.toFixed(2)}px`);
        }
        
        // Check if variance is reasonable
        if (this.varianceFloat < 0) {
            issues.push(`Variance is negative: ${this.varianceFloat.toFixed(2)}px`);
        }
        
        // Check compression ratio consistency
        if (this.compressionRatio <= 0 || this.compressionRatio > 1) {
            issues.push(`Invalid compression ratio: ${this.compressionRatio.toFixed(3)} (should be 0 < ratio <= 1)`);
        }
        
        // Log validation results
        if (issues.length > 0) {
            console.warn('BorderRandomizer: Compression calculation issues detected:', issues);
            console.warn('Current values:', {
                compressionRatio: this.compressionRatio.toFixed(3),
                svgDimensions: `${this.svgWidthFloat.toFixed(1)}×${this.svgHeight}px`,
                overlapRange: `${this.minOverlapFloat.toFixed(1)}-${this.maxOverlapFloat.toFixed(1)}px (${minOverlapPct.toFixed(1)}%-${maxOverlapPct.toFixed(1)}%)`,
                spacingRange: `${this.minSpacingFloat.toFixed(1)}-${this.maxSpacingFloat.toFixed(1)}px`,
                variance: `±${this.varianceFloat.toFixed(1)}px`
            });
        }
        
        return issues;
    }

    /**
     * Calculate minimum required SVGs with screen-size adaptation
     * Enhanced compression-responsive calculation
     */
    calculateMinimumSVGs() {
        const screenWidth = window.innerWidth;
        const currentAdaptiveConfig = this.getAdaptiveConfig();
        
        // Calculate effective coverage width per SVG (using float precision throughout)
        const avgOverlapFloat = (this.minOverlapFloat + this.maxOverlapFloat) / 2;
        const effectiveCoveragePerSVG = this.svgWidthFloat - avgOverlapFloat;
        
        // Account for SVG extension beyond screen edges - more conservative buffer
        const totalCoverageNeeded = screenWidth + (this.svgWidthFloat * 0.5); // Screen + 50% SVG buffer (reduced from 80%)
        
        // Calculate exact positions needed with compression factor
        const basePositionsNeeded = Math.ceil(totalCoverageNeeded / effectiveCoveragePerSVG);
        
        // More balanced compression compensation - avoid over-generating SVGs
        const compressionFactor = 1 / Math.max(0.4, this.compressionRatio); // Inverse relationship, min 0.4 (increased from 0.3)
        const compressionAdjustedPositions = Math.ceil(basePositionsNeeded * Math.min(1.6, compressionFactor)); // Cap at 1.6x (reduced from 2.0x)
        
        // Screen category adjustments - more balanced multipliers
        const screenCategory = this.getScreenCategory();
        const categoryMultiplier = screenCategory === 'mobile' ? 1.2 : 
                                 screenCategory === 'tablet' ? 1.15 : 1.1; // Reduced all multipliers for efficiency
        
        const adjustedPositions = Math.ceil(compressionAdjustedPositions * categoryMultiplier);
        
        // Ensure we meet minimum requirements
        const finalCount = Math.max(currentAdaptiveConfig.minSVGs, adjustedPositions);
        
        // Debug logging for resize troubleshooting
        if (this.compressionRatio < 0.7) { // Log when significantly compressed
            console.log(`SVG calculation (compressed):`, {
                screenWidth,
                svgSize: `${this.svgWidthFloat.toFixed(1)}px`,
                compression: `${(this.compressionRatio * 100).toFixed(1)}%`,
                effectiveCoverage: effectiveCoveragePerSVG.toFixed(1),
                baseNeeded: basePositionsNeeded,
                compressionAdjusted: compressionAdjustedPositions,
                final: finalCount
            });
        }
        
        return finalCount;
    }

    /**
     * Update configuration with compression-aware adaptive positioning
     */
    updateProportionalConfig() {
        // Calculate actual rendered SVG dimensions considering compression
        const dimensions = this.calculateActualSVGDimensions();
        
        // Get adaptive configuration for current screen size
        const adaptiveConfig = this.getAdaptiveConfig();
        
        // Calculate overlap values based on compressed SVG dimensions with compression adjustment
        // Higher compression = higher overlap ratios to prevent gaps
        const compressionBonus = (1 - this.compressionRatio) * 0.15; // Reduced from 0.2 to 0.15 (15% max)
        const adjustedMinRatio = Math.min(0.95, adaptiveConfig.minOverlapRatio + compressionBonus);
        const adjustedMaxRatio = Math.min(0.98, adaptiveConfig.maxOverlapRatio + compressionBonus);
        
        // Use float precision for all overlap calculations to avoid cumulative rounding errors
        this.minOverlapFloat = this.svgWidthFloat * adjustedMinRatio;
        this.maxOverlapFloat = this.svgWidthFloat * adjustedMaxRatio;
        this.minOverlap = Math.round(this.minOverlapFloat); // Keep rounded version for display
        this.maxOverlap = Math.round(this.maxOverlapFloat); // Keep rounded version for display
        
        // Ensure minimum effective overlap regardless of compression - use absolute minimum instead of ratio-based
        // This prevents double-application of compression effects
        const absoluteMinOverlapFloat = this.baseSvgWidth * 0.25; // 25% of original base width as absolute minimum
        if (this.minOverlapFloat < absoluteMinOverlapFloat * this.compressionRatio) {
            this.minOverlapFloat = absoluteMinOverlapFloat * this.compressionRatio;
            this.minOverlap = Math.round(this.minOverlapFloat); // Update rounded version
        }
        
        // Calculate spacing (inverse of overlap) - use float precision for accuracy
        this.minSpacingFloat = this.svgWidthFloat - this.maxOverlapFloat;
        this.maxSpacingFloat = this.svgWidthFloat - this.minOverlapFloat;
        this.minSpacing = Math.round(this.minSpacingFloat); // Keep rounded version for display
        this.maxSpacing = Math.round(this.maxSpacingFloat); // Keep rounded version for display
        
        // Calculate variance as proportion of overlap range - screen-size dependent with float precision
        const overlapRangeFloat = this.maxOverlapFloat - this.minOverlapFloat;
        const screenCategory = this.getScreenCategory();
        this.varianceFloat = overlapRangeFloat * this.config.varianceRatio[screenCategory];
        this.variance = Math.round(this.varianceFloat); // Keep rounded version for display
        
        // Validate calculated values make mathematical sense
        this.validateCompressionCalculations();
        
        // Use adaptive calculation for screen-appropriate SVG count
        this.maxPositions = this.calculateMinimumSVGs();
        this.coverageWidth = window.innerWidth + this.svgWidthFloat; // Use float precision for coverage calculation
        
        
        console.log(`BorderRandomizer: Compression-aware system (${screenCategory})`, {
            screenWidth: window.innerWidth,
            screenCategory: screenCategory,
            compression: `${(this.compressionRatio * 100).toFixed(1)}% (${this.svgWidth}×${this.svgHeight}px from ${this.baseSvgWidth}×${this.baseSvgHeight}px)`,
            svgCount: this.maxPositions,
            overlapRange: `${this.minOverlap}-${this.maxOverlap}px (${((this.minOverlap/this.svgWidth) * 100).toFixed(0)}%-${((this.maxOverlap/this.svgWidth) * 100).toFixed(0)}%)`,
            spacingRange: `${this.minSpacing}-${this.maxSpacing}px`,
            variance: `±${this.variance}px (${(this.config.varianceRatio * 100).toFixed(0)}%)`,
            minSVGsForScreen: adaptiveConfig.minSVGs
        });
    }

    /**
     * Detect gaps in coverage between SVG positions
     * @param {Array<number>} positions - Array of SVG positions
     * @returns {Array<{start: number, end: number, size: number}>} Array of gaps found
     */
    detectGaps(positions) {
        const gaps = [];
        const screenWidth = window.innerWidth;
        
        // Proportional gap threshold based on SVG size and compression - made more sensitive
        const gapThreshold = Math.max(1, this.svgWidthFloat * 0.005); // 0.5% of SVG width, min 1px
        
        // Sort positions to ensure proper gap detection
        const sortedPositions = [...positions].sort((a, b) => a - b);
        
        // MANDATORY LEFT EDGE COVERAGE CHECK - more aggressive
        const firstSVGStart = Math.min(...sortedPositions);
        const leftEdgeBuffer = this.svgWidthFloat * 0.1; // Require SVG to start at least 10% of SVG width left of screen edge
        
        if (firstSVGStart > -leftEdgeBuffer) {
            gaps.push({
                start: -leftEdgeBuffer,
                end: firstSVGStart,
                size: firstSVGStart + leftEdgeBuffer,
                type: 'left-edge',
                priority: 'mandatory'
            });
        }
        
        for (let i = 0; i < sortedPositions.length - 1; i++) {
            // Use float width for precise gap detection
            const currentEnd = sortedPositions[i] + this.svgWidthFloat;
            const nextStart = sortedPositions[i + 1];
            
            // If there's a gap between current SVG end and next SVG start
            if (nextStart > currentEnd) {
                const gapSize = nextStart - currentEnd;
                // Use proportional threshold instead of fixed 5px
                if (gapSize > gapThreshold) {
                    gaps.push({
                        start: currentEnd,
                        end: nextStart,
                        size: gapSize,
                        type: 'middle'
                    });
                }
            }
        }
        
        // MANDATORY RIGHT EDGE COVERAGE CHECK - more aggressive
        const lastSVGEnd = Math.max(...sortedPositions) + this.svgWidthFloat;
        const rightEdgeBuffer = this.svgWidthFloat * 0.1; // Require SVG to extend at least 10% past screen edge
        
        if (lastSVGEnd < screenWidth + rightEdgeBuffer) {
            gaps.push({
                start: lastSVGEnd,
                end: screenWidth + rightEdgeBuffer,
                size: (screenWidth + rightEdgeBuffer) - lastSVGEnd,
                type: 'right-edge',
                priority: 'mandatory'
            });
        }
        
        return gaps;
    }

    /**
     * Fill detected gaps with additional SVGs
     * @param {Array<number>} positions - Current positions
     * @param {Array<Object>} gaps - Detected gaps
     * @returns {Array<number>} Updated positions with gap-filling SVGs
     */
    fillGaps(positions, gaps) {
        const filledPositions = [...positions];
        const avgOverlapFloat = (this.minOverlapFloat + this.maxOverlapFloat) / 2;
        const effectiveSpacing = this.svgWidthFloat - avgOverlapFloat;
        
        // Sort gaps by priority - handle mandatory edge gaps first
        const sortedGaps = gaps.sort((a, b) => {
            if (a.priority === 'mandatory' && b.priority !== 'mandatory') return -1;
            if (b.priority === 'mandatory' && a.priority !== 'mandatory') return 1;
            if (a.type === 'left-edge' || a.type === 'right-edge') return -1;
            if (b.type === 'left-edge' || b.type === 'right-edge') return 1;
            return 0;
        });
        
        sortedGaps.forEach(gap => {
            if (gap.type === 'left-edge') {
                // MANDATORY left edge coverage - ensure complete coverage
                const leftEdgePosition = gap.priority === 'mandatory' ? 
                    -this.svgWidthFloat * 0.9 :  // Aggressive positioning for mandatory gaps
                    -avgOverlapFloat * 0.7;      // Standard positioning for regular gaps
                filledPositions.push(Math.round(leftEdgePosition));
                
                if (gap.priority === 'mandatory') {
                    console.log(`MANDATORY left edge SVG added at ${leftEdgePosition.toFixed(1)}px`);
                }
            } else if (gap.type === 'right-edge') {
                // MANDATORY right edge coverage - ensure complete coverage
                const rightEdgePosition = gap.priority === 'mandatory' ? 
                    gap.end - this.svgWidthFloat * 0.9 :  // Aggressive positioning for mandatory gaps
                    gap.start - (avgOverlapFloat * 0.3);   // Standard positioning for regular gaps
                filledPositions.push(Math.round(rightEdgePosition));
                
                if (gap.priority === 'mandatory') {
                    console.log(`MANDATORY right edge SVG added at ${rightEdgePosition.toFixed(1)}px`);
                }
            } else {
                // For middle gaps, use existing logic with float precision
                const svgsNeeded = Math.ceil(gap.size / effectiveSpacing);
                
                for (let i = 0; i < svgsNeeded; i++) {
                    // Position SVG to cover this gap area with better overlap
                    const gapFillPosition = gap.start - (avgOverlapFloat * 0.5) + (i * effectiveSpacing);
                    filledPositions.push(Math.round(gapFillPosition));
                }
            }
        });
        
        return filledPositions;
    }

    /**
     * Generate mathematically distributed positions with gap detection and filling
     * @param {number} startOffset - Initial offset for first position
     * @returns {Array<number>} Array of pixel positions guaranteed to be gap-free
     */
    generatePositions(startOffset = 0) {
        let positions = [];
        const numPositions = this.maxPositions;
        const screenWidth = window.innerWidth;
        
        // Calculate optimal spacing for efficient coverage using float precision
        const avgOverlapFloat = (this.minOverlapFloat + this.maxOverlapFloat) / 2;
        const effectiveSpacing = this.svgWidthFloat - avgOverlapFloat;
        
        // AGGRESSIVE LEFT EDGE COVERAGE ENFORCEMENT
        // Always place a dedicated left edge SVG first, NO startOffset to prevent drift
        const guaranteedLeftEdgePosition = -this.svgWidthFloat * 0.9; // Extend 90% of SVG width left of screen edge
        positions.push(Math.round(guaranteedLeftEdgePosition)); // REMOVE startOffset here
        
        // Then place the normal first position with enhanced buffer
        const minLeftBuffer = Math.max(this.svgWidthFloat * 0.4, this.maxOverlapFloat * 0.9); // Increased from 30% to 40%, 80% to 90%
        const adaptiveLeftBuffer = this.compressionRatio < 0.5 ? 
            this.svgWidthFloat * 0.7 : // More buffer when heavily compressed (increased from 0.6)
            this.svgWidthFloat * 0.5;   // Standard buffer for normal compression (increased from 0.4)
        const leftBuffer = Math.max(minLeftBuffer, adaptiveLeftBuffer);
        const firstPosition = -leftBuffer; // REMOVE startOffset to prevent drift
        
        // Only add the normal first position if it's significantly different from the edge position
        if (Math.abs(firstPosition - guaranteedLeftEdgePosition) > this.svgWidthFloat * 0.2) {
            positions.push(Math.round(firstPosition));
        }
        
        // Generate positions based on effective spacing rather than fixed distribution
        for (let i = 1; i < numPositions; i++) {
            const basePosition = firstPosition + (effectiveSpacing * i);
            
            // Reduced jitter for smaller screens where precision is more critical - use float precision
            const maxJitter = this.varianceFloat;
            // Add border-specific variation that doesn't accumulate or affect edge anchoring
            const borderVariation = Math.sin(this.borderIndex * 0.7 + i * 0.3) * (maxJitter * 0.3);
            const jitter = (Math.random() - 0.5) * 2 * maxJitter + borderVariation;
            const finalPosition = basePosition + jitter;
            
            positions.push(Math.round(finalPosition));
            
            // Enhanced early termination - ensure we cover screen width with compression-aware buffer
            const compressionAwareBuffer = this.compressionRatio < 0.5 ? 
                this.svgWidthFloat * 0.3 :  // Smaller buffer for heavily compressed SVGs
                this.svgWidthFloat * 0.2;   // Standard buffer
            
            if (finalPosition + this.svgWidthFloat > screenWidth + compressionAwareBuffer) {
                // But ensure we have at least one SVG that covers the right edge
                const wouldCoverRightEdge = finalPosition + this.svgWidthFloat >= screenWidth;
                if (wouldCoverRightEdge || positions.length >= numPositions) {
                    break;
                }
            }
        }
        
        // AGGRESSIVE RIGHT EDGE COVERAGE ENFORCEMENT
        // Always ensure we have a dedicated right edge SVG, regardless of calculated coverage
        const guaranteedRightEdgePosition = screenWidth - this.svgWidthFloat * 0.1; // Position so SVG extends 90% past screen edge
        
        // Check if we already have an SVG close to this position
        let hasRightEdgeSVG = false;
        for (let pos of positions) {
            if (Math.abs(pos - guaranteedRightEdgePosition) < this.svgWidthFloat * 0.2) { // Reduced threshold from 0.3 to 0.2
                hasRightEdgeSVG = true;
                break;
            }
        }
        
        // Always add guaranteed right edge SVG if we don't have one close enough
        if (!hasRightEdgeSVG) {
            positions.push(Math.round(guaranteedRightEdgePosition));
            console.log(`Added guaranteed right edge SVG at ${guaranteedRightEdgePosition.toFixed(1)}px (screen width: ${screenWidth}px)`);
        }
        
        // Detect and fill any gaps
        const gaps = this.detectGaps(positions);
        if (gaps.length > 0) {
            const gapTypes = gaps.reduce((acc, gap) => {
                acc[gap.type] = (acc[gap.type] || 0) + 1;
                return acc;
            }, {});
            console.log(`Detected ${gaps.length} gaps (${JSON.stringify(gapTypes)}), filling with additional SVGs:`, gaps);
            positions = this.fillGaps(positions, gaps);
            
            // Verify no gaps remain after filling
            const remainingGaps = this.detectGaps(positions);
            if (remainingGaps.length > 0) {
                const remainingTypes = remainingGaps.reduce((acc, gap) => {
                    acc[gap.type] = (acc[gap.type] || 0) + 1;
                    return acc;
                }, {});
                console.warn(`${remainingGaps.length} gaps still remain (${JSON.stringify(remainingTypes)}):`, remainingGaps);
                // Add one more SVG at the largest gap with type-specific positioning
                const largestGap = remainingGaps.reduce((max, gap) => gap.size > max.size ? gap : max);
                
                if (largestGap.type === 'left-edge') {
                    positions.push(Math.round(-this.maxOverlapFloat * 0.8));
                } else if (largestGap.type === 'right-edge') {
                    positions.push(Math.round(largestGap.start - this.minOverlapFloat * 0.5));
                } else {
                    positions.push(Math.round(largestGap.start - this.minOverlapFloat));
                }
            }
        }
        
        return positions;
    }

    /**
     * Detect section background color and return harmonious border color
     * @param {HTMLElement} borderElement - The border element
     * @returns {string} CSS color variable name
     */
    getHarmoniousBorderColor(borderElement) {
        // Find the next section after this border
        let nextSection = borderElement.nextElementSibling;
        
        // If no next sibling, try to find the section this border belongs to
        if (!nextSection) {
            const parent = borderElement.parentElement;
            nextSection = parent.querySelector('section');
        }
        
        if (!nextSection) {
            return 'var(--color-vintage-rosewood)'; // Fallback
        }
        
        // Get computed background color or check class names
        const classList = nextSection.classList;
        
        // Color harmony mapping based on section background
        if (classList.contains('bg-gradient-hero') || classList.contains('bg-mauve-plum')) {
            return 'var(--color-sea-glass)';
        }
        if (classList.contains('bg-mist-blue')) {
            return 'var(--color-mauve-plum)';
        }
        if (classList.contains('bg-gradient-about') || classList.contains('bg-sea-glass')) {
            return 'var(--color-vintage-rosewood)';
        }
        if (classList.contains('bg-pale-blush') || classList.contains('bg-gradient-feature')) {
            return 'var(--color-mist-blue)';
        }
        if (classList.contains('bg-deep-ash') || classList.contains('bg-gradient-dark')) {
            return 'var(--color-vintage-rosewood)';
        }
        if (classList.contains('bg-vintage-rosewood') || classList.contains('bg-gradient-warm')) {
            return 'var(--color-sea-glass)';
        }
        if (classList.contains('bg-surface') || classList.contains('bg-white')) {
            return 'var(--color-mist-blue)';
        }
        
        // Fallback to default
        return 'var(--color-vintage-rosewood)';
    }

    /**
     * Apply randomized positions to a specific border element
     * @param {HTMLElement} borderElement - The border element to randomize
     */
    randomizeBorder(borderElement) {
        // Generate positions with consistent edge anchoring (no drift on resize)
        const positions = this.generatePositions(0); // Always use 0 to maintain edge anchoring
        
        // Apply automatic color matching unless explicitly overridden
        if (!borderElement.style.getPropertyValue('--painter-border-color')) {
            const harmoniousColor = this.getHarmoniousBorderColor(borderElement);
            borderElement.style.setProperty('--painter-border-color', harmoniousColor);
        }
        
        // Clear all existing position properties
        for (let i = 1; i <= 24; i++) { // Clear up to 24 positions (max for ultrawide)
            borderElement.style.removeProperty(`--border-pos-${i}`);
        }
        
        // Create CSS custom properties for positions - use actual position count
        const style = borderElement.style;
        const maxPositions = Math.min(24, positions.length); // Cap at CSS max, not planned max
        
        positions.forEach((pos, index) => {
            if (index < maxPositions) {
                style.setProperty(`--border-pos-${index + 1}`, `${pos}px`);
            }
        });
        
        // Set responsive configuration properties
        style.setProperty('--border-svg-width-responsive', `${this.svgWidth}px`);
        style.setProperty('--border-positions-count', maxPositions);
        
        // Debug logging - simplified
        const spacings = [];
        const overlaps = [];
        for (let i = 1; i < Math.min(positions.length, 6); i++) {
            const spacing = positions[i] - positions[i-1];
            const overlap = this.svgWidth - spacing;
            spacings.push(spacing);
            overlaps.push(overlap);
        }
        
        const minOverlapPct = ((Math.min(...overlaps) / this.svgWidth) * 100).toFixed(0);
        const maxOverlapPct = ((Math.max(...overlaps) / this.svgWidth) * 100).toFixed(0);
        const totalSVGs = positions.length;
        const plannedSVGs = this.maxPositions;
        const extraSVGs = totalSVGs - plannedSVGs;
        
        const appliedColor = style.getPropertyValue('--painter-border-color') || 'default';
        console.log(`Border ${this.borderIndex + 1}: ${totalSVGs} SVGs (${plannedSVGs} planned${extraSVGs > 0 ? ` + ${extraSVGs} gap-filling` : ''}), Overlaps: ${minOverlapPct}%-${maxOverlapPct}%, Color: ${appliedColor}`);
        
        this.borderIndex++;
    }

    /**
     * Validate coverage after resize and fix any gaps
     */
    validateResizeCoverage() {
        const borders = document.querySelectorAll('.painter-border, .painter-border-bottom');
        let gapsFound = 0;
        let bordersFixed = 0;
        
        borders.forEach(borderElement => {
            // Extract current positions from the border element
            const positions = [];
            for (let i = 1; i <= 24; i++) {
                const pos = borderElement.style.getPropertyValue(`--border-pos-${i}`);
                if (pos) {
                    positions.push(parseInt(pos));
                }
            }
            
            if (positions.length === 0) return;
            
            // Check for gaps with current SVG dimensions
            const gaps = this.detectGaps(positions);
            
            if (gaps.length > 0) {
                gapsFound += gaps.length;
                bordersFixed++;
                
                console.log(`Resize gap detected in border, fixing ${gaps.length} gaps:`, gaps);
                
                // Fill gaps and update positions
                const filledPositions = this.fillGaps(positions, gaps);
                
                // Clear existing positions
                for (let i = 1; i <= 24; i++) {
                    borderElement.style.removeProperty(`--border-pos-${i}`);
                }
                
                // Set new positions
                const maxPositions = Math.min(24, filledPositions.length);
                filledPositions.forEach((pos, index) => {
                    if (index < maxPositions) {
                        borderElement.style.setProperty(`--border-pos-${index + 1}`, `${pos}px`);
                    }
                });
            }
        });
        
        if (gapsFound > 0) {
            console.log(`Resize validation: Fixed ${gapsFound} gaps across ${bordersFixed} borders`);
        }
    }

    /**
     * Initialize randomization for all border elements on the page
     */
    initializeAll() {
        // Update proportional configuration first
        this.updateProportionalConfig();
        
        const borderElements = document.querySelectorAll('.painter-border, .painter-border-bottom');
        
        borderElements.forEach(element => {
            this.randomizeBorder(element);
        });
    }

    /**
     * Update configuration values
     * @param {Object} config - Configuration object
     * @param {number} config.minOverlap - Minimum overlap in pixels
     * @param {number} config.variance - Random variance range
     * @param {number} config.coverageWidth - Total coverage width needed
     */
    updateConfig(config = {}) {
        if (config.minOverlap !== undefined) {
            this.minOverlap = Math.max(100, config.minOverlap); // Minimum 100px overlap
            this.maxSpacing = this.svgWidth - this.minOverlap;
            this.minSpacing = this.svgWidth - (config.maxOverlap || this.maxOverlap);
        }
        if (config.variance !== undefined) {
            this.variance = Math.max(0, config.variance);
        }
        if (config.coverageWidth !== undefined) {
            this.coverageWidth = Math.max(3000, config.coverageWidth);
        }
    }

    /**
     * Debug method to visualize positions
     * @param {Array<number>} positions - Array of positions to analyze
     */
    debugPositions(positions) {
        console.log('Border Positions Debug:');
        console.log('SVG Width:', this.svgWidth);
        console.log('Min Overlap:', this.minOverlap);
        console.log('Positions:', positions);
        
        const overlaps = [];
        for (let i = 1; i < positions.length; i++) {
            const spacing = positions[i] - positions[i-1];
            const overlap = this.svgWidth - spacing;
            overlaps.push(overlap);
        }
        
        console.log('Overlaps:', overlaps);
        console.log('Min Overlap Found:', Math.min(...overlaps));
        console.log('Max Spacing Found:', Math.max(...overlaps.map(o => this.svgWidth - o)));
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const randomizer = new BorderRandomizer();
    
    // Read configuration from CSS custom properties if available
    const rootStyles = getComputedStyle(document.documentElement);
    const minOverlap = parseInt(rootStyles.getPropertyValue('--border-min-overlap')) || 400;
    const variance = parseInt(rootStyles.getPropertyValue('--border-random-variance')) || 100;
    const coverageWidth = parseInt(rootStyles.getPropertyValue('--border-coverage-width')) || 5000;
    
    randomizer.updateConfig({ minOverlap, variance, coverageWidth });
    randomizer.initializeAll();
    
    // Handle window resize with compression-responsive recalculation
    let resizeTimeout;
    let previousScreenWidth = window.innerWidth;
    let previousCompressionRatio = randomizer.compressionRatio;
    let previousSvgCount = randomizer.maxPositions;
    
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            const currentScreenWidth = window.innerWidth;
            
            // Always recalculate dimensions first
            const currentDimensions = randomizer.calculateActualSVGDimensions();
            randomizer.updateProportionalConfig(); // This updates maxPositions based on new compression
            
            // Check if significant changes occurred
            const screenWidthChanged = Math.abs(currentScreenWidth - previousScreenWidth) > 50;
            const compressionChanged = Math.abs(currentDimensions.compressionRatio - previousCompressionRatio) > 0.02; // 2% threshold
            const svgCountChanged = Math.abs(randomizer.maxPositions - previousSvgCount) > 1;
            const screenCategoryChanged = randomizer.getScreenCategory() !== (previousScreenWidth < 768 ? 'mobile' : previousScreenWidth < 1024 ? 'tablet' : 'desktop');
            
            // Trigger recalculation if any significant change detected
            if (screenWidthChanged || compressionChanged || svgCountChanged || screenCategoryChanged) {
                console.log(`Border recalculation triggered:`, {
                    screenWidth: `${previousScreenWidth}px → ${currentScreenWidth}px`,
                    compression: `${(previousCompressionRatio * 100).toFixed(1)}% → ${(currentDimensions.compressionRatio * 100).toFixed(1)}%`,
                    svgCount: `${previousSvgCount} → ${randomizer.maxPositions}`,
                    svgSize: `${currentDimensions.width}×${currentDimensions.height}px`,
                    category: randomizer.getScreenCategory(),
                    trigger: {
                        screenWidth: screenWidthChanged,
                        compression: compressionChanged,
                        svgCount: svgCountChanged,
                        category: screenCategoryChanged
                    }
                });
                
                // Store current values for next comparison
                previousScreenWidth = currentScreenWidth;
                previousCompressionRatio = currentDimensions.compressionRatio;
                previousSvgCount = randomizer.maxPositions;
                
                // Reset and reinitialize all borders
                randomizer.borderIndex = 0;
                randomizer.initializeAll();
                
                // Validate coverage after resize
                setTimeout(() => {
                    randomizer.validateResizeCoverage();
                }, 100);
            }
        }, 200); // Reduced debounce for more responsive updates
    });
    
    // Expose to global scope for debugging
    window.borderRandomizer = randomizer;
    
    // Add convenience methods for testing
    window.testBorderAtWidth = (width) => {
        // Temporarily override window.innerWidth for testing
        Object.defineProperty(window, 'innerWidth', {
            value: width,
            writable: true,
            configurable: true
        });
        randomizer.borderIndex = 0;
        randomizer.initializeAll();
        console.log(`Testing at ${width}px width`);
    };
    
    window.adjustBorderConfig = (config) => {
        // Allow runtime adjustment of proportional config
        Object.assign(randomizer.config, config);
        randomizer.borderIndex = 0;
        randomizer.initializeAll();
        console.log('Border configuration updated:', config);
    };
    
    // Add coverage validation for debugging
    window.validateBorderCoverage = () => {
        const screenWidth = window.innerWidth;
        const borders = document.querySelectorAll('.painter-border, .painter-border-bottom');
        
        const screenCategory = randomizer.getScreenCategory();
        const adaptiveConfig = randomizer.getAdaptiveConfig();
        
        console.log(`Compression-aware Coverage Validation for ${screenWidth}px screen (${screenCategory}):`);
        console.log(`SVG Dimensions: ${randomizer.svgWidth}×${randomizer.svgHeight}px (${(randomizer.compressionRatio * 100).toFixed(1)}% of original ${randomizer.baseSvgWidth}×${randomizer.baseSvgHeight}px)`);
        console.log(`Screen Category: ${screenCategory}`);
        console.log(`Compression Ratio: ${(randomizer.compressionRatio * 100).toFixed(1)}%`);
        console.log(`Overlap Range: ${randomizer.minOverlap}-${randomizer.maxOverlap}px (${((randomizer.minOverlap/randomizer.svgWidth) * 100).toFixed(0)}%-${((randomizer.maxOverlap/randomizer.svgWidth) * 100).toFixed(0)}%)`);
        console.log(`SVG Count: ${randomizer.maxPositions} (compression-adjusted for ${screenCategory})`);
        console.log(`Minimum Required: ${adaptiveConfig.minSVGs} SVGs for ${screenCategory} screens`);
        console.log(`Theoretical vs Planned: ${Math.ceil(screenWidth / randomizer.minSpacing)} vs ${randomizer.maxPositions}`);
        
        // Test gap detection on current borders
        const testBorder = borders[0];
        if (testBorder) {
            const testPositions = [];
            for (let i = 1; i <= 24; i++) {
                const pos = testBorder.style.getPropertyValue(`--border-pos-${i}`);
                if (pos) testPositions.push(parseInt(pos));
            }
            const gaps = randomizer.detectGaps(testPositions);
            console.log(`Gap Analysis: ${gaps.length} gaps detected`, gaps.length > 0 ? gaps : 'No gaps found');
        }
        
        return {
            screenWidth,
            svgWidth: randomizer.svgWidth,
            svgCount: randomizer.maxPositions,
            theoretical: Math.ceil(screenWidth / randomizer.minSpacing),
            efficiency: (randomizer.maxPositions / Math.ceil(screenWidth / randomizer.minSpacing)) * 100
        };
    };
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BorderRandomizer;
}