---
name: t2i-prompting
description: Text-to-image prompting patterns and techniques
---

# Text-to-Image (T2I) Prompting

Comprehensive guide to crafting effective text-to-image prompts for FLUX models.

## Prompt Structure Framework

### Basic Formula

``` text
[Subject] + [Action] + [Style] + [Context] + [Lighting] + [Technical]
```

### Expanded Framework

``` text
[Main Subject] - who/what is the focus
[Attributes] - characteristics, details, clothing
[Action/Pose] - what they're doing
[Environment] - where, setting, background
[Style/Medium] - artistic approach
[Lighting] - light source, quality, mood
[Composition] - framing, camera angle
[Technical] - camera, lens, film stock
```

## Subject Types

### People/Portraits

``` text
A distinguished professor in his 60s with silver hair and round spectacles,
wearing a tweed jacket with leather elbow patches, deep-set thoughtful eyes,
slight smile suggesting hidden wisdom
```

### Animals

``` text
A majestic snow leopard with piercing blue-grey eyes, thick spotted fur
dusted with snowflakes, powerful muscular build, alert posture on a
rocky outcrop
```

### Objects/Products

``` text
A vintage Leica M3 camera with worn brass edges showing decades of use,
black leather covering with patina, sitting on weathered wooden table
```

### Landscapes

``` text
A dramatic fjord at dawn, steep granite cliffs rising from mirror-still
water, wisps of morning mist, distant snow-capped peaks catching first
golden light
```

### Architecture

``` text
A brutalist concrete apartment building in late afternoon light, geometric
shadows creating abstract patterns, warm sunlight contrasting with cool
grey concrete
```

## Style Categories

### Photorealistic

#### Modern Digital

``` text
shot on Sony A7IV, clean and sharp, high dynamic range, professional color grading
```

#### Film Photography

``` text
shot on Kodak Portra 400, natural film grain, organic colors, slight warmth
```

#### Vintage Digital (2000s)

``` text
early digital camera aesthetic, slight noise, flash photography, candid feel
```

#### 80s Film

``` text
80s film photography, film grain, warm color cast, soft focus, nostalgic
```

### Artistic Styles

#### Oil Painting

``` text
classical oil painting style, visible brushstrokes, rich colors, dramatic lighting
```

#### Watercolor

``` text
delicate watercolor painting, soft edges, transparent washes, paper texture visible
```

#### Digital Art

``` text
polished digital illustration, clean lines, vibrant colors, professional concept art
```

#### Anime/Manga

``` text
anime style, large expressive eyes, clean linework, cel shading, vibrant palette
```

## Lighting Patterns

### Portrait Lighting

``` text
Rembrandt lighting - 45 degree key light creating triangle shadow on cheek
Butterfly lighting - overhead key creating shadow under nose
Split lighting - 90 degree side light, half face in shadow
Loop lighting - slight angle creating small nose shadow
```

### Natural Lighting

``` text
Golden hour - warm, soft, directional light 1 hour before sunset
Blue hour - cool, ambient light just after sunset
Overcast - soft, even, diffused lighting
Harsh midday - strong contrast, defined shadows
```

### Atmospheric

``` text
Volumetric light - visible light rays through fog/dust
Rim lighting - backlight creating edge glow
Practical lighting - visible light sources in scene
Neon glow - colorful artificial urban lighting
```

## Camera and Lens Simulation

### Camera Bodies

``` text
Shot on Hasselblad X2D - medium format, exceptional detail
Shot on Canon 5D Mark IV - professional DSLR quality
Shot on Leica M10 - rangefinder character, smooth tonality
Shot on iPhone 15 Pro - computational photography look
```

### Lens Characteristics

``` text
85mm f/1.4 - classic portrait, creamy bokeh
24mm f/2.8 - wide angle, environmental
50mm f/1.2 - natural perspective, shallow DOF
135mm f/2 - compressed perspective, smooth background
Macro lens - extreme close-up detail
Tilt-shift lens - miniature effect or architectural correction
```

### Technical Settings

``` text
f/1.4 - extremely shallow depth of field
f/2.8 - moderate background blur
f/8 - sharp throughout, landscape
f/16 - maximum sharpness, long exposure
ISO 100 - clean, no noise
ISO 3200 - visible grain, low light
```

## Composition Techniques

### Framing

``` text
extreme close-up - filling frame with detail
close-up - head and shoulders
medium shot - waist up
full shot - entire body
wide shot - subject in environment
establishing shot - location focus
```

### Angles

``` text
eye level - natural, relatable
low angle - powerful, imposing
high angle - diminished, overview
Dutch angle - tension, unease
bird's eye - pattern, layout
worm's eye - dramatic upward view
```

### Composition Rules

``` text
rule of thirds - subject at intersection points
centered composition - symmetry, stability
leading lines - guiding eye to subject
frame within frame - natural framing elements
negative space - minimalist, breathing room
```

## Complete Example Prompts

### Editorial Portrait

``` text
A fashion editorial portrait of a young woman with striking features and
high cheekbones, wearing an avant-garde geometric collar in silver, dramatic
side lighting creating strong shadows, shot on Hasselblad with 100mm lens
at f/2.8, studio background with subtle gradient, high fashion magazine style
```

### Product Photography

``` text
A premium wireless headphone product shot, matte black finish with rose gold
accents, floating at slight angle against pure white background, soft even
lighting eliminating harsh shadows, reflection visible on glossy surface below,
commercial catalog style, ultra sharp focus throughout
```

### Landscape

``` text
A misty morning in ancient redwood forest, towering trees disappearing into
fog above, ferns covering forest floor in layers of green, single shaft of
golden sunlight breaking through canopy, shot on large format camera, rich
detail in bark textures, Ansel Adams inspired black and white with deep tones
```

### Architectural

``` text
Modern minimalist beach house at golden hour, floor-to-ceiling glass walls
reflecting sunset colors, clean white concrete and natural wood, infinity
pool merging with ocean horizon, architectural photography style, wide angle
showing full structure, warm evening light
```
