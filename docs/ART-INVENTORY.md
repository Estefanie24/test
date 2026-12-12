# Art inventory (Role 01)
Source: `Nueva carpeta.zip` (23 JPEGs generated with Gemini). **None of these is approved.** All are for internal prototype use until Google's commercial-use terms are read.

**Finding:** every image has a checkerboard *painted into* the JPEG, which fakes transparency. JPEG cannot hold transparency. I removed the background with a script (`tools` → `decheck.py` / `decheck2.py`, kept out of the app) and exported 512 px WebP files with real transparency.

| File (source) | In app as | Clean-up result | Action |
|---|---|---|---|
| Cardiovascular Tonic | potion "Ruby Heart Tonic" | Good | — |
| Circadian Sleep Potion | "Moonlit Potion" | Usable, faint pale halo | Regenerate later (optional) |
| Cognitive Focus Flask | "Starlit Flask" | Good | — |
| Collagen Joint Flask | "Pearl Flask" | Usable (white glass is hard to separate) | Regenerate on a solid background |
| Cortisol Calm Brew | "Lavender Bloom Brew" | Usable, checker visible inside the glow | **Regenerate** |
| Electrolyte Hydration Flask | "Crystal Spring Flask" | Good | — |
| Glycemic Energy Flask | "Sunburst Flask" | Usable, faint halo | Regenerate later (optional) |
| Gut Microbiome Tonic | "Rootwood Tonic" | Good | — |
| Immune Shield Flask | "Emerald Lantern Flask" | Good | — |
| Longevity Elixir | "Infinity Elixir" | **Failed**; a code-drawn placeholder is used | **Regenerate** |
| Metabolic Balance Vial | "Twin Vial" | Good | — |
| Muscle Repair Flask | "Amber Flask" | Good | — |
| Ingredient: Avocado Toast, Chicken Breast, Extra Virgin Olive Oil, Magnesium-Rich Nuts, Organic Eggs, Prebiotic Root Chicory | ingredient shelf | Good (olive oil and chicory have small fringes) | — |
| Motion-brewing feedback animations (5 sprite sheets) | not used | Frames are irregular, on a dark checkerboard | Replaced by a code-drawn CSS vortex. Kept for reference. |
| additional.jpeg (lavender flask with props) | not used | — | No role assigned yet |

## Regeneration prompts (run in AI Studio; the Gemini app is the fallback)
Use one prompt per image. The key change is the solid background.

> Fantasy potion bottle illustration, luminous biophilic fantasy style, premium digital wellness app asset. **{DESCRIPTION}**. Centered, full object visible with generous margin, soft inner glow, crisp edges. **Plain solid flat Soft Ivory background (#F2F1E9), no checkerboard, no transparency pattern, no shadow on the ground, no text, no labels.** Square 1:1.

- Infinity Elixir: *slender faceted crystal bottle with a silver stopper and a glowing lavender (#A995E8) infinity-symbol swirl inside*
- Lavender Bloom Brew: *rounded violet glass flask with a crystal stopper and a soft lavender glow, a lotus-crystal emblem on the front*
- Pearl Flask: *round pearl-white glass flask with an opal sheen and a silver infinity-knot stopper; add a faint Crystal Blue (#79BDEB) rim light so the edges separate from the background*

After generating, put the files in `Nueva carpeta` with the same names and send them. I will re-run the clean-up, which is much simpler on a solid background.
