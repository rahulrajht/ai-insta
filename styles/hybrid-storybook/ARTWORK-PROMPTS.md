# Raja Sher Singh — production artwork brief

This is the approved visual target for the Hybrid Storybook 2D pipeline: polished Indian storybook/cartoon illustration, expressive and richly detailed, not geometric vector art.

## Character design lock prompt

Create one original, premium-quality Indian children's storybook cartoon character named Raja Sher Singh. Full-body, adult village folk-hero with a warm, confident and slightly mischievous expression; appealing expressive eyes, carefully designed nose and mouth, clear eyebrows, subtle skin shading, clean confident ink contours, richly rendered fabric folds and ornament details. He wears a distinctive saffron/terracotta kurta with cream trim, a mustard-gold traditional turban with a small tasteful jewel, dark churidar trousers, traditional brown mojari shoes and a simple waist sash. Use appealing stylized proportions (not photorealistic, not chibi): large readable head, believable hands, articulated arms and legs, consistent anatomy. Warm Indian picture-book art direction, painterly light and soft material texture, nuanced shadows, polished professional animation-film concept art.

Show a neutral full-body front view on a perfectly plain neutral background, centered, entire silhouette visible, hands and feet not cropped. No text, no watermark, no props obscuring the body, no extra people, no multiple versions in one frame.

## Model-sheet prompt

Using the exact same locked Raja Sher Singh design, create a clean character model sheet with front, three-quarter, side and back views plus close-up expression studies (neutral, happy, surprised, worried, speaking). Every view must preserve identical face, turban, costume, palette, body proportions and accessories. Orthographic turnaround, consistent scale and lighting, clear separation between views, neutral background. Do not redesign the character between views. No labels or text.

## Layer extraction specification

The model sheet is a design reference, not a rig-ready asset. Export separate transparent PNG layers on the same 1024×1536 canvas, with exact registration and no resizing or shifting:
- body.png: torso, kurta, sash and neck base
- head.png: head, ears, hair/turban; omit eyes and mouth overlays
- eyes-open.png and eyes-closed.png: eye region only, exact same placement
- mouth-neutral.png, mouth-talk-1.png, mouth-talk-2.png: mouth region only, exact same placement
- left-arm.png, right-arm.png: full arm silhouettes, shoulder joint aligned to the documented pivot
- left-leg.png, right-leg.png: full leg silhouettes, hip joint aligned to the documented pivot
Keep hidden overlap behind joints so rotation never reveals holes. Do not paint a background into any layer. Preserve antialiased transparent edges. Never invent a different face, costume or body proportions for a separate layer.

## Background prompt template

Create a vertical 9:16 Indian storybook environment plate for [SCENE]. Detailed hand-painted village architecture and believable regional props, layered foreground/midground/background, atmospheric perspective, rich natural textures, warm cinematic golden-hour light, soft directional shadows, foliage detail, nuanced color grading and clean composition. Keep the central lower third reasonably uncluttered for the recurring character. No people, no text, no logos, no watermark. Deliver separate registered depth plates where possible: distant sky/hills, midground buildings/trees, foreground foliage/props.

## Acceptance checklist

- The face and costume match the design lock in every view and every layer.
- Transparent layers share exact dimensions and registration.
- Hands, arms, legs and head have clean overlap at joints.
- Eye and mouth overlays align at native resolution.
- No baked-in captions, logos or watermarks.
- The character remains readable at phone size and looks polished in a rendered 1080×1920 MP4.
- Do not call a prompt-generated single flattened image a rigged character; rigging requires the separate transparent layers.
