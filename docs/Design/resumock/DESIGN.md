---
name: ResuMock
colors:
  surface: '#11150a'
  surface-dim: '#11150a'
  surface-bright: '#373b2e'
  surface-container-lowest: '#0c0f06'
  surface-container-low: '#191d12'
  surface-container: '#1d2115'
  surface-container-high: '#282b1f'
  surface-container-highest: '#33362a'
  on-surface: '#e1e4d2'
  on-surface-variant: '#c3c9af'
  inverse-surface: '#e1e4d2'
  inverse-on-surface: '#2e3225'
  outline: '#8d937c'
  outline-variant: '#434935'
  surface-tint: '#a3d724'
  primary: '#ffffff'
  on-primary: '#253500'
  primary-container: '#bef443'
  on-primary-container: '#506e00'
  inverse-primary: '#4b6700'
  secondary: '#cabeff'
  on-secondary: '#320099'
  secondary-container: '#4b1ec9'
  on-secondary-container: '#bcaeff'
  tertiary: '#ffffff'
  on-tertiary: '#3b2c37'
  tertiary-container: '#f4dceb'
  on-tertiary-container: '#725f6c'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#bef443'
  primary-fixed-dim: '#a3d724'
  on-primary-fixed: '#141f00'
  on-primary-fixed-variant: '#384e00'
  secondary-fixed: '#e6deff'
  secondary-fixed-dim: '#cabeff'
  on-secondary-fixed: '#1d0061'
  on-secondary-fixed-variant: '#491ac6'
  tertiary-fixed: '#f4dceb'
  tertiary-fixed-dim: '#d7c0cf'
  on-tertiary-fixed: '#251722'
  on-tertiary-fixed-variant: '#53424e'
  background: '#11150a'
  on-background: '#e1e4d2'
  surface-variant: '#33362a'
typography:
  display:
    fontFamily: Hanken Grotesk
    fontSize: 72px
    fontWeight: '800'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Hanken Grotesk
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.2'
  headline-md:
    fontFamily: Hanken Grotesk
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.3'
  headline-lg-mobile:
    fontFamily: Hanken Grotesk
    fontSize: 36px
    fontWeight: '700'
    lineHeight: '1.2'
  eyebrow:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '600'
    lineHeight: '1.5'
    letterSpacing: 0.1em
  body-lg:
    fontFamily: Hanken Grotesk
    fontSize: 20px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  label-md:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '500'
    lineHeight: '1.4'
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  section-v-padding: 80px
  gutter: 24px
  container-max: 1280px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 32px
---

## Brand & Style

The design system is engineered for a high-energy, tech-forward career platform. It balances the professional necessity of resume building with a vibrant, "next-gen" aesthetic that appeals to ambitious modern talent.

The visual style is **Corporate Modern with a High-Contrast edge**. It utilizes a dark-mode foundation to allow neon accents to pop, while maintaining a clean, systematic feel through generous whitespace and precise typography. The emotional response is one of confidence, innovation, and technological edge. It draws inspiration from premium hardware marketing—utilizing depth through subtle shadows and crisp, vibrant focal points.

## Colors

The palette is built on deep contrast. The primary background is a near-black charcoal, providing a high-performance canvas for the Neon Lime primary action color. 

- **Primary (Neon Lime):** Reserved for the most important calls to action and critical highlights. It represents energy and growth.
- **Secondary (Purple Gradient):** Used exclusively for text highlights and emotive brand moments to add depth and a "premium tech" feel.
- **Surface Tones:** A soft lavender-white is used for high-clarity content areas like forms and signup cards to ensure maximum readability and a momentary shift in focus.

## Typography

This design system uses **Hanken Grotesk** across all roles to ensure a sharp, contemporary, and cohesive feel. 

- **Headlines:** Set in large, bold weights with sentence-case casing to remain approachable yet authoritative.
- **Eyebrows:** All-caps with increased letter-spacing to create a clear structural hierarchy for section labeling.
- **Gradients:** Use the purple gradient for specific keywords within headlines to draw the eye toward value propositions.
- **Scaling:** Display and large headlines scale down aggressively on mobile to prevent awkward line breaks while maintaining impact.

## Layout & Spacing

The layout follows a strict **Fluid Grid** model with high-density internal content but generous external breathing room.

- **Vertical Rhythm:** A minimum of 80px vertical padding between major sections creates a premium, unhurried browsing experience.
- **Responsive Grid:** 
    - **Desktop:** 12-column grid. Feature sections utilize a 4-column span (3 per row).
    - **Tablet:** 2-column reflow for features.
    - **Mobile:** Single column stack with reduced horizontal margins (16px).
- **Single Page:** All navigation links target sections on the main page with smooth-scroll transitions.

## Elevation & Depth

Visual hierarchy is established through **Tonal Layering** and **Ambient Shadows**.

1.  **Base Layer:** The dark charcoal background serves as the foundation.
2.  **Raised Containers:** Cards and secondary sections use slightly lighter variations of the charcoal background or the Lavender-White surface for high-contrast "pop-outs".
3.  **Shadows:** Cards on light backgrounds utilize a "Soft Depth" shadow (0px 20px 40px rgba(0,0,0, 0.08)) to appear physically present without feeling heavy.
4.  **Glassmorphism:** Navigation uses a 12px backdrop blur with a semi-transparent dark background (80% opacity) to maintain context while scrolling.

## Shapes

The shape language is primarily **Rounded**, transitioning to **Pill-shaped** for interactive elements.

- **Standard Elements:** Cards, input fields, and feature blocks use a 0.5rem (8px) radius.
- **Interactive Elements:** Buttons and tags use a fully rounded "pill" radius to signify clickability and contrast with the structural grid.
- **Containers:** High-impact cards (like the Login/Signup card) should use `rounded-xl` (1.5rem / 24px) to emphasize their importance and provide a softer, more welcoming feel.

## Components

- **Primary Buttons:** High-contrast Neon Lime background (`#C8FF4D`) with dark text (`#15131F`). Pill-shaped, bold weight, with a subtle upward lift on hover.
- **Navigation:** Sticky top bar with a glassmorphism backdrop blur. Links are minimal Hanken Grotesk text. The "Login" button is a ghost-style (outline) while "Sign Up" uses the primary pill style.
- **Login/Signup Card:** Utilizes the Lavender-White background. High border-radius (24px) and a soft, diffused shadow. Input fields should be clean with 1px light-gray borders that turn Purple on focus.
- **Feature Grid:** On the dark background, feature blocks use the Purple Gradient for icons and headline highlights. Text remains white or light lavender for readability.
- **Chips/Labels:** Small, all-caps labels with Neon Lime outlines or subtle purple backgrounds for categorizing resume types or features.