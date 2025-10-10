# Claude Context - Aiza's Fine Art Project

## Available Tools & MCP Servers

### Playwright MCP
- **Available**: Playwright MCP server is installed and configured
- **Usage**: Use for browser automation, testing, debugging, and visual inspection
- **Capabilities**: 
  - Launch browsers (Chrome, Firefox, Safari)
  - Navigate to pages and interact with elements
  - Take screenshots and recordings
  - Inspect DOM elements and CSS
  - Debug JavaScript issues
  - Test responsive behavior
  - Capture network requests

## Project Structure

### Border System
- **Current Implementation**: Simplified historical border system using individual overlapping SVG DOM elements
- **Location**: `static/src/js/border-randomizer-simple.js` 
- **CSS**: `static/src/css/design-system.css`
- **Issue**: SVG borders extending beyond website content boundaries despite container detection attempts

### Build System
- **Copy Commands**: 
  - `npm run copy:css` - Copy CSS from src to dist
  - `npm run copy:js` - Copy JS from src to dist
- **Server**: Django dev server typically runs on `http://localhost:8000`

### Key Files
- Border JavaScript: `static/src/js/border-randomizer-simple.js`
- CSS System: `static/src/css/design-system.css`
- Home Template: `templates/home.html`

## Current Work Context
Working on fixing painter border SVG positioning to stay within content container boundaries. Using Playwright MCP for visual debugging and DOM inspection.