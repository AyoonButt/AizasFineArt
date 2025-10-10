const { chromium } = require('playwright');

async function diagnoseBorderIssue() {
    const browser = await chromium.launch({ headless: false });
    const page = await browser.newPage();
    
    try {
        // Navigate to the home page
        await page.goto('http://localhost:8000/', { waitUntil: 'networkidle' });
        
        // Wait for borders to be initialized
        await page.waitForTimeout(2000);
        
        console.log('=== BORDER DIAGNOSTIC REPORT ===\n');
        
        // Get viewport and container info
        const viewportInfo = await page.evaluate(() => {
            return {
                windowWidth: window.innerWidth,
                windowHeight: window.innerHeight,
                documentWidth: document.documentElement.scrollWidth
            };
        });
        
        console.log('VIEWPORT INFO:');
        console.log(`- Window width: ${viewportInfo.windowWidth}px`);
        console.log(`- Document width: ${viewportInfo.documentWidth}px\n`);
        
        // Get container info
        const containerInfo = await page.evaluate(() => {
            const container = document.querySelector('.container');
            if (!container) return null;
            
            const rect = container.getBoundingClientRect();
            return {
                width: rect.width,
                left: rect.left,
                right: rect.right,
                offsetWidth: container.offsetWidth,
                computedStyles: window.getComputedStyle(container),
                maxWidth: window.getComputedStyle(container).maxWidth,
                padding: {
                    left: window.getComputedStyle(container).paddingLeft,
                    right: window.getComputedStyle(container).paddingRight
                }
            };
        });
        
        if (containerInfo) {
            console.log('CONTAINER INFO:');
            console.log(`- Width: ${containerInfo.width}px`);
            console.log(`- Left edge: ${containerInfo.left}px`);
            console.log(`- Right edge: ${containerInfo.right}px`);
            console.log(`- Max-width: ${containerInfo.maxWidth}`);
            console.log(`- Padding left: ${containerInfo.padding.left}`);
            console.log(`- Padding right: ${containerInfo.padding.right}\n`);
        }
        
        // Get border elements info
        const borderInfo = await page.evaluate(() => {
            const borders = document.querySelectorAll('.painter-border, .painter-border-bottom');
            return Array.from(borders).map((border, index) => {
                const rect = border.getBoundingClientRect();
                const svgElements = border.querySelectorAll('div[style*="mask"]');
                
                const svgPositions = Array.from(svgElements).map(svg => {
                    const style = svg.style;
                    const left = parseFloat(style.left) || 0;
                    const width = parseFloat(style.width) || 0;
                    return {
                        left: left,
                        right: left + width,
                        width: width
                    };
                });
                
                return {
                    index: index + 1,
                    borderRect: {
                        left: rect.left,
                        right: rect.right,
                        width: rect.width,
                        height: rect.height
                    },
                    svgCount: svgElements.length,
                    svgPositions: svgPositions,
                    leftmostSVG: svgPositions.length > 0 ? Math.min(...svgPositions.map(s => s.left)) : null,
                    rightmostSVG: svgPositions.length > 0 ? Math.max(...svgPositions.map(s => s.right)) : null
                };
            });
        });
        
        console.log('BORDER ANALYSIS:');
        borderInfo.forEach(border => {
            console.log(`\nBorder ${border.index}:`);
            console.log(`- SVG count: ${border.svgCount}`);
            console.log(`- Border container: ${border.borderRect.left}px to ${border.borderRect.right}px (${border.borderRect.width}px wide)`);
            if (border.leftmostSVG !== null) {
                console.log(`- Leftmost SVG starts at: ${border.leftmostSVG}px`);
                console.log(`- Rightmost SVG ends at: ${border.rightmostSVG}px`);
                console.log(`- Total SVG coverage: ${border.rightmostSVG - border.leftmostSVG}px`);
                
                // Check if SVGs exceed container boundaries
                if (containerInfo) {
                    const exceedsLeft = border.leftmostSVG < containerInfo.left;
                    const exceedsRight = border.rightmostSVG > containerInfo.right;
                    
                    if (exceedsLeft) {
                        console.log(`  ⚠️  ISSUE: SVGs extend ${containerInfo.left - border.leftmostSVG}px beyond LEFT container edge`);
                    }
                    if (exceedsRight) {
                        console.log(`  ⚠️  ISSUE: SVGs extend ${border.rightmostSVG - containerInfo.right}px beyond RIGHT container edge`);
                    }
                    if (!exceedsLeft && !exceedsRight) {
                        console.log(`  ✅ SVGs are within container boundaries`);
                    }
                }
            }
        });
        
        // Get console logs from the page
        console.log('\n=== BROWSER CONSOLE LOGS ===');
        page.on('console', msg => {
            if (msg.text().includes('Historical Border') || msg.text().includes('Simple Border')) {
                console.log('BROWSER:', msg.text());
            }
        });
        
        // Force a resize to see responsive behavior
        console.log('\n=== TESTING RESPONSIVE BEHAVIOR ===');
        await page.setViewportSize({ width: 1200, height: 800 });
        await page.waitForTimeout(1000);
        
        const responsiveInfo = await page.evaluate(() => {
            const container = document.querySelector('.container');
            const rect = container ? container.getBoundingClientRect() : null;
            return rect ? {
                width: rect.width,
                left: rect.left,
                right: rect.right
            } : null;
        });
        
        if (responsiveInfo) {
            console.log(`After resize to 1200px:`);
            console.log(`- Container width: ${responsiveInfo.width}px`);
            console.log(`- Container edges: ${responsiveInfo.left}px to ${responsiveInfo.right}px`);
        }
        
        // Take a screenshot for visual inspection
        await page.screenshot({ 
            path: 'border-diagnostic.png', 
            fullPage: true 
        });
        console.log('\n📸 Screenshot saved as border-diagnostic.png');
        
    } catch (error) {
        console.error('Error during diagnosis:', error);
    } finally {
        await browser.close();
    }
}

diagnoseBorderIssue().catch(console.error);