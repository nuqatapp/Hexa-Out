# Hexa Away - Design Guidelines

## Brand Identity

**Purpose**: A meditative hex puzzle game where players slide tiles off the board by tapping them to move in their arrow direction. Success requires spatial thinking and planning.

**Aesthetic Direction**: **Geometric Zen** - Minimal and sophisticated with a focus on the hexagonal gameplay. Clean geometric patterns, soft gradient backgrounds, and generous whitespace create a calming yet intellectually engaging experience. The design feels premium and timeless, not gamified or toy-like.

**Memorable Element**: The hexagonal grid itself is the visual anchor. Every screen subtly references hex patterns - from background tessellations to button shapes to the app icon.

## Navigation Architecture

**Root Navigation**: Stack-Only (no tabs)
- This is a focused puzzle game with linear progression
- Players move between Home → Level Select → Game → Victory, then back

**Screen Stack**:
1. Home (entry point)
2. Level Select (modal sheet from Home)
3. Game (pushed from Level Select)
4. Victory Screen (modal from Game when level complete)
5. Settings (modal sheet from Home)

## Screen-by-Screen Specifications

### 1. Home Screen
**Purpose**: Welcome returning players, showcase progress, provide entry to gameplay

**Layout**:
- Header: Transparent, no navigation elements
- Top inset: `insets.top + Spacing.xl`
- Bottom inset: `insets.bottom + Spacing.xl`
- Root view: Non-scrollable, vertically centered content

**Components**:
- App title (large, centered, 1/3 from top)
- Animated hex pattern background (subtle, low opacity parallax effect)
- Large "Play" button (hexagonal shape, center of screen)
- Small circular buttons below Play: "Settings" (gear icon), "Info" (i icon)
- Progress indicator: "Level 23/100" in small text below title

### 2. Level Select Screen
**Purpose**: Browse and choose unlocked levels

**Layout**:
- Header: Custom transparent with left close button (X)
- Main content: Scrollable grid of level cards
- Top inset: `headerHeight + Spacing.xl`
- Bottom inset: `insets.bottom + Spacing.xl`

**Components**:
- Section headers: "Tutorial", "Easy", "Medium", "Hard"
- Level cards in 3-column grid:
  - Hexagonal card shape showing level number
  - Visual states: Locked (gray, lock icon), Available (primary color), Completed (subtle checkmark)
  - Star rating (1-3 stars based on moves vs. optimal solution)
- Empty state: Not applicable (always has levels)

### 3. Game Screen
**Purpose**: The core gameplay experience - hex board with interactive tiles

**Layout**:
- Header: Custom transparent with left back button, center level title, right menu button (3 dots)
- Main content: Non-scrollable, centered hex board
- Top inset: `headerHeight + Spacing.xl`
- Bottom inset: `insets.bottom + Spacing.xl`
- Floating elements: Game HUD anchored to bottom

**Components**:
- Hexagonal game board (centered, max 80% screen width)
- Hex cells (outlined, subtle fill)
- Tiles (solid color, directional arrow icon in center)
- Game HUD (floating bar above bottom inset):
  - Move counter (left)
  - Undo button (center-left, circular)
  - Restart button (center-right, circular)
  - Hint button (right, circular, shows lightbulb icon)
- Menu sheet (from header 3-dot button):
  - Restart level
  - Settings
  - Exit to level select

**Floating Element Safe Area**:
- Game HUD bottom position: `insets.bottom + Spacing.xl`
- HUD uses subtle drop shadow (shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.10, shadowRadius: 2)

### 4. Victory Screen
**Purpose**: Celebrate level completion, show stats, advance to next level

**Layout**:
- Native modal presentation (card style)
- Non-scrollable, vertically centered content
- Safe areas: All edges `Spacing.xl`

**Components**:
- Success illustration (centered, above title)
- "Level Complete!" headline
- Stats display:
  - Moves taken
  - Optimal solution moves
  - Star rating (1-3 stars)
- Two buttons:
  - "Next Level" (large, primary, hexagonal)
  - "Back to Levels" (secondary, text-only)

### 5. Settings Screen
**Purpose**: App preferences and account info

**Layout**:
- Native modal sheet (form sheet on iOS)
- Header: Default modal header with close button
- Main content: Scrollable form
- Top inset: `Spacing.xl`
- Bottom inset: `insets.bottom + Spacing.xl`

**Components**:
- Profile section:
  - Avatar (hexagonal frame with generated avatar)
  - Display name field
- Game settings:
  - Sound toggle
  - Haptic feedback toggle
  - Show hints toggle
- Stats section:
  - Total levels completed
  - Total hints used
- Footer:
  - Privacy Policy link
  - Terms of Service link
  - App version number

## Design System

### Color Palette
**Principle**: Soft, muted tones with a single bold accent. Geometric zen aesthetic with calming gradients.

**Colors** (hex values):
- Primary: `#4A90E2` (Serene blue - for active tiles, buttons)
- Primary Dark: `#2E5C8A` (Pressed states)
- Accent: `#F5A623` (Gold - for hints, stars, success moments)
- Background: `#F8F9FA` (Soft off-white)
- Surface: `#FFFFFF` (Cards, modals)
- Surface Secondary: `#E8EDF2` (Hex cells, disabled tiles)
- Text Primary: `#1A1A1A` (Headings, level numbers)
- Text Secondary: `#6B7280` (Body text, stats)
- Success: `#10B981` (Completed levels)
- Error: `#EF4444` (Blocked moves - brief flash only)
- Border: `#D1D5DB` (Hex outlines, dividers)

**Gradients**:
- Background gradient (top to bottom): `#F8F9FA` → `#E8EDF2`

### Typography
**Font**: Poppins (Google Font) for a modern, geometric feel with friendly readability
- Pair with System Default for small body text if needed

**Type Scale**:
- Headline (app title): Poppins Bold, 36pt
- Title (screen titles): Poppins SemiBold, 24pt
- Subtitle (level names): Poppins Medium, 18pt
- Body: Poppins Regular, 16pt
- Caption (stats, hints): Poppins Regular, 14pt
- Label (buttons): Poppins Medium, 16pt

### Visual Design
- All touchable elements have 0.6 opacity on press
- No emojis - use Feather icons from @expo/vector-icons
- Hexagonal buttons use flat fill, no gradients
- Drop shadows only on floating HUD (specified above)
- Tile removal animation: scale + fade out (300ms)
- Tile slide animation: smooth position transition (400ms ease-out)

## Assets to Generate

### Required Assets

1. **icon.png** (1024×1024)
   - Hexagonal icon with a single directional arrow in center
   - Uses Primary color on white background
   - WHERE USED: App icon on device home screen

2. **splash-icon.png** (1024×1024)
   - Same as app icon
   - WHERE USED: Splash screen during app launch

3. **empty-levels.png** (800×600)
   - Abstract illustration of interconnected hexagons forming a path
   - Minimal, line-art style in Text Secondary color
   - WHERE USED: Level Select screen if all levels locked (shouldn't happen, but fallback)

4. **success-celebration.png** (600×600)
   - Geometric starburst with small hexagons radiating outward
   - Uses Primary and Accent colors
   - WHERE USED: Victory Screen above headline

5. **avatar-default.png** (200×200)
   - Simple geometric avatar (hexagon with abstract pattern inside)
   - Uses Primary color
   - WHERE USED: Settings screen profile section

### Recommended Assets

6. **home-background-pattern.svg** (Vector)
   - Seamless hexagonal tessellation pattern
   - Very subtle, low opacity
   - WHERE USED: Animated background on Home Screen

7. **tutorial-hint-arrow.png** (Transparent PNG, 100×100)
   - Glowing arrow pointing to suggest move
   - Uses Accent color with soft glow
   - WHERE USED: Tutorial levels when hint is active

**Asset Style**: All illustrations use clean geometric shapes, minimal detail, and match the color palette. Avoid gradients in illustrations - use flat colors only.