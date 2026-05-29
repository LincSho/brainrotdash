# Brainrot Dash Roadmap

## Goal
Build a single-page static web application that captures the fast, rhythm-based platforming feel of Brainrot Dash using minimal external imports.

## Phase 1: Foundation
1. Create a simple static HTML file with a canvas element and basic styling.
2. Set up a minimal JavaScript entrypoint without external libraries.
3. Implement a start/menu screen with:
   - Game title
   - Play button
   - Settings/options placeholder
   - High score display placeholder
4. Add simple keyboard/touch input handling for starting the game.

## Phase 2: Player and Camera Basics
1. Add the player icon and physics state.
2. Implement jump mechanics and gravity.
3. Add a scrolling camera that follows the player.
4. Build a basic level renderer with simple shapes and blocks.
5. Add basic collision detection between player and obstacles.

## Phase 3: Core Gameplay Loop
1. Implement continuous forward movement and jump timing.
2. Add death/restart flow and menu return.
3. Track score by distance traveled.
4. Add basic UI overlays for score, lives, and progress.
5. Polish controls for responsive arcade feel.

## Phase 4: Level Design and Obstacles
1. Build an obstacle system with spikes, gaps, and moving blocks.
2. Add level segments that can be reused to create variety.
3. Implement simple visual feedback for hits and jumps.
4. Add audio stubs or placeholder sound effect hooks.

## Phase 5: Procedural Generation
1. Create a procedural level generator that builds levels from predefined segments.
2. Introduce difficulty scaling through speed, obstacle density, and gap size.
3. Add a seed or replayable pattern system for consistent runs.
4. Tune generation so levels feel fair and rhythm-based.

## Phase 6: Polish and Addictiveness
1. Refine player movement, jump arcs, and collision feel.
2. Add visual polish: parallax backgrounds, particle effects, and smooth transitions.
3. Implement an engaging menu with animated buttons and level preview.
4. Add progression mechanics: daily/weekly challenge, best score list, or difficulty levels.
5. Final success criteria: procedurally generated levels are fun, increasingly difficult, and highly addictive.

## Success Definition
The project is successful when the app is a static SPA with:
- A polished start/menu screen
- Responsive jump-based gameplay
- Procedurally generated levels
- Graduated difficulty and replay value
- Minimal external imports and simple deployment
