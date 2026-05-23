# PA Career Decision Matrix — Design Brainstorm

## Context
A personal, reflective decision-making tool for a new PA graduate (Jan-Lukas) comparing two job offers. The tone should feel warm, thoughtful, and clinical-adjacent — not corporate. It is a tool for self-discovery, not a spreadsheet.

---

<response>
<text>

## Idea A — "Clinical Clarity"
**Design Movement:** Medical Modernism meets Editorial Calm

**Core Principles:**
- Clean, high-contrast layout that feels like a well-designed medical journal
- Data is the hero — scores and weights are always visible and readable
- Warmth through typography and color, not decoration
- Reflective prompts feel like a clinician's intake form — structured but human

**Color Philosophy:**
- Background: warm off-white (#F9F6F1) — like quality paper
- Primary: deep teal (#0D6E6E) — clinical authority without coldness
- Accent: amber (#D97706) — warmth and decision energy
- Text: near-black charcoal (#1C1917)
- Muted: soft sage (#E8F0EF)

**Layout Paradigm:**
- Asymmetric two-column: left panel = factors + weights, right panel = live scoring + results
- Sticky results panel on desktop; tabbed on mobile
- Factors listed as rows with inline sliders

**Signature Elements:**
- Thin horizontal rules between sections (1px teal)
- Score bars that animate on change
- Reflective prompt cards with a subtle left border accent

**Interaction Philosophy:**
- Every slider change immediately updates the score visualization
- Weights feel like "importance dials" — satisfying to adjust
- Prompts appear contextually based on which factor is being scored

**Animation:**
- Score bars: 300ms ease-out fill animation
- Number counters: smooth increment/decrement on change
- Section entrances: 40ms stagger fade-up

**Typography System:**
- Display: DM Serif Display (headings, job names)
- Body: Inter (labels, descriptions)
- Monospace: JetBrains Mono (scores, numbers)

</text>
<probability>0.08</probability>
</response>

<response>
<text>

## Idea B — "Compass" (CHOSEN)
**Design Movement:** Warm Modernism — the aesthetic of a thoughtful therapist's office meets a well-designed field notebook

**Core Principles:**
- Feels like a personal instrument, not a corporate tool
- Weighted scoring is tactile and satisfying — sliders feel meaningful
- Reflective prompts are woven into the experience, not bolted on
- The result is a revelation, not just a calculation

**Color Philosophy:**
- Background: deep forest green (#1A2E1F) — grounded, serious, alive
- Surface: warm dark (#243028) — card backgrounds
- Primary accent: warm gold (#E8B84B) — decision, clarity, light
- Secondary: muted sage (#7A9E7E) — calm, clinical
- Text: warm cream (#F5F0E8)
- Destructive/alert: terracotta (#C0614A)

**Layout Paradigm:**
- Single-page vertical scroll on mobile; split-panel on desktop
- Left: interactive matrix (factors, weights, scores)
- Right: sticky live results panel with radar chart and score comparison
- Header with job names as persistent anchors

**Signature Elements:**
- Compass rose SVG motif in header (subtle, decorative)
- Score bars styled as field-notebook progress indicators
- Reflective prompt cards with a warm amber left border and italic serif text

**Interaction Philosophy:**
- Sliders have satisfying tactile feedback (scale on grab)
- Scores update with smooth animated transitions
- "Gut check" section at bottom strips away all weights and asks the body-based question

**Animation:**
- Radar chart: morphs smoothly as scores change (300ms ease-in-out)
- Score totals: count-up animation on change
- Cards: subtle lift on hover (translateY -2px, shadow increase)
- Entrance: staggered fade-up at 50ms intervals

**Typography System:**
- Display: Playfair Display (headings, section titles) — warmth and authority
- Body: Source Sans 3 (labels, descriptions) — readable, clean
- Numbers: DM Mono (scores, weights) — precise, clinical

</text>
<probability>0.09</probability>
</response>

<response>
<text>

## Idea C — "Blueprint"
**Design Movement:** Technical Drafting meets Human-Centered Design

**Core Principles:**
- Feels like a decision architect's workspace
- Grid-based but broken intentionally — asymmetric accents
- Numbers are celebrated, not hidden
- The process of weighting feels like calibrating an instrument

**Color Philosophy:**
- Background: near-white (#F4F6F8) — drafting paper
- Primary: cobalt blue (#1E40AF) — technical precision
- Accent: electric yellow (#FBBF24) — highlight, attention
- Text: dark slate (#0F172A)
- Muted: light steel (#CBD5E1)

**Layout Paradigm:**
- Dashboard grid: 3-column on desktop, single column on mobile
- Factor cards in a masonry-style grid
- Results panel floats at the top as a persistent scorecard

**Signature Elements:**
- Dashed border accents (blueprint grid aesthetic)
- Factor cards with corner-clipped geometry
- Score displayed as a large typographic number

**Interaction Philosophy:**
- Weights set via segmented button groups (1-5 importance)
- Scores set via star-style rating or number input
- Blueprint "print view" export option

**Animation:**
- Cards: scale-in from 0.96 on mount
- Score: flip counter animation
- Weight buttons: ripple effect on select

**Typography System:**
- Display: Space Grotesk (headings) — technical, modern
- Body: IBM Plex Sans (body) — engineering heritage
- Numbers: IBM Plex Mono (scores)

</text>
<probability>0.07</probability>
</response>

---

## Selected Approach: **Idea B — "Compass"**

Warm Modernism with a deep forest green palette, gold accents, and a field-notebook aesthetic. The tool should feel like a personal instrument for self-discovery — warm, grounded, and clinically thoughtful.
