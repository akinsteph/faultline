# Faultline design system

## Dials
Variance 6 | Motion 4 | Density 6

## Atmosphere
An engineering workbench, not a marketing page. A warm neutral paper surface frames a dark, legible tabletop on which systems can be inspected. The lesson and the evidence sit together. On small screens, the current lesson and its interactive evidence come first.

## Signature
The fault table: an isometric, spatial trace of components, explicit state changes and failures synchronized to the learner's event rail. The same table appears throughout the course, with the accessible text snapshot beside or beneath it. The geometry encodes component type, event state and connection; no decorative animation.

## Palette
- Paper #f5f4ee: page
- Linen #ebece4: secondary surface
- Ink #202b2a: primary text and dark tabletop
- Deep charcoal #182624: scene
- Forest #28634f: selected, actionable, measured emphasis
- Slate #63716c: secondary labels
- Rust #a34e3a: meaningful fault and failure, not a decorative accent
- White #ffffff: input surfaces and contrast

## Typography
Public Sans for interface and lesson typography (system sans fallback). System monospace for code, numerical values and event indices. Clear sentence case and short line length. Native spacing, weight 630 for major titles.

## Components
A single primary action at each stage. Flat lists with dividers and clear current, completed and locked states. Full visible labels, keyboard-operable buttons, inputs with explicit associated labels. Small radii, borders only when they communicate grouping. Skeleton only while the optional 3D canvas initializes; textual evidence remains visible. Errors explain recovery. The local code runner retains its terminal-like surface.

## Layout
Persistent course navigator and a focused work area, with the evidence next to explanation. Grid-first with readable widths, no centered hero. One column under 768 px and no horizontal page scroll. Tap targets 44 px minimum.

## Motion
The event rail is the controller. Three.js animates a short pulse along affected edges when stepping an event, and stops at rest; no perpetual animation. Reduced motion renders the end frame directly. The 2D snapshot is the baseline and an accessible fallback.

## Bans
No neon, gradient headers, glass cards, pulse badges, filler labels, stock images, generic three-card rows, or misleading measurements. No pure black. No autoplay. Sample/modelled data has an explicit label. No motion that changes layout. No ads or telemetry.
