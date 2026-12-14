# R42 — Athletic player silhouettes and grounded movement

The broadcast players previously became extremely narrow when facing sideways. Their knees and elbows stayed almost straight, the entire body tilted around the pitch origin while running, and back numbers remained full width when the shirt turned away. These features made players look like upright cutouts even at a high screen resolution.

![Previous and R42 player rendering at the same native camera and pose inputs](assets/r42-player-comparison.png)

The comparison is a direct 1200 × 650 Canvas capture. Both rows use identical player data, direction, speed, visual phase and camera, with no image upscaling.

## Changes

- The broadcast renderer now builds an elliptical torso from lateral, forward and height coordinates. The chest, waist, shoulders and shirt sides keep their volume through a complete turn.
- Wider thighs, calves and sleeves give the silhouette an athletic build. Shorts end higher on the thigh, and the boots have separate heel, instep and toe surfaces.
- Knees use a two-segment bend toward the direction of travel. A recovering foot lifts under the body while the supporting foot remains near the pitch plane. Running elbows bend and swing opposite their corresponding legs.
- Forward lean belongs to the upper body. Normal running no longer rotates the player's ground contact. Sliding and goalkeeper dives retain their action-specific whole-body rotation.
- Walking and sprinting use different stance durations. Cadence and stride length use the same speed relationship, with a bounded cadence to avoid excessively rapid steps.
- Small contact shadows follow each foot. Idle players have contact beneath both feet; airborne heels have a lighter patch.
- The number is projected onto the shirt's back, narrowed as the player turns and clipped within the fabric. It is omitted from near-profile and front views. The back of the head also receives a deeper hair silhouette.
- Limb shading uses solid lit faces instead of allocating a new gradient for every limb. Detail also depends on projected player size: distant, unselected players omit subpixel limb highlights, trim and facial marks. Selected or close players retain them. The existing adaptive rendering budget still reduces detail and cached-pitch strip counts.

The existing team colours, position-dependent builds, goalkeeper gloves, selection ring, control arrow and player nameplates remain connected to the same player data.

## Scope

This is a procedural Canvas renderer. It does not import the archived FIFA Online 2 player mesh, skeleton or animation files. The reference informs the proportions, posture and visual separation of limbs.

No movement speed, ball physics, collision, possession, referee, fitness, player attribute or saved-career rules changed. The only animation state change is the visual gait phase. Both HTML entry points load the player engine with `r42-20261214-1` to invalidate older cached copies.

## Verification

`tests/player-visual-r42.cjs` renders through the public `ElevosPitchD0801.draw()` API in Chromium. It covers eight directions, ten movement/action states and three action phases. It rejects non-finite Canvas arguments and changes to deeply frozen player, ball and camera inputs.

Its silhouette check reads actual blue-jersey pixels rather than copying the renderer's geometry formula. In the fixed fixture, front and back torso widths are 25 px and both profile widths are 16 px. The earlier renderer fails the same regression check with a 4 px profile against a 26 px frontal torso. Normal foreground arm overlap is excluded from the narrow-profile failure condition.

A separate deterministic comparison captured 96 outfield and goalkeeper poses, plus desktop and tablet matches at frame 240. Player and ball world positions, facing, motion, possession, fitness, attributes, clock, scores and events matched the previous renderer. Visual gait phase was intentionally excluded from that gameplay-state comparison.

The direct engine, in-play controls and match presentation checks also run independently. The new player-render check is included in the v2 CI workflow.

Canvas operation counts describe rendering work, not an FPS guarantee for the player's device. Reduced gradient allocation and adaptive low-detail rendering are verified separately from visual fidelity.
