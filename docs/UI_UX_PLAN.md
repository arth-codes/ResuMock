# UI/UX Plan — ResuMock

## Design Philosophy
- Clean, minimal, credible — this should read like a real product, not a student project. Reference sources: Mobbin (real shipped SaaS screens), Land-book/Lapa Ninja (landing page), LeetCode/HackerRank (test-taking UX), Notion/Linear (dashboard patterns).
- Calm, focused visual language for the test screen specifically — no distracting colors or motion during a timed test.
- Consistent design tokens across every screen from the first one built, not retrofitted later.

## Design System (Locked)
Deliberately distinct from SplitSense's sage-green/terracotta/no-purple-gradient palette — ResuMock is a different kind of product ("sleek tech/AI" vs. SplitSense's "calm utility"), so a different visual language is intentional, not drift.

**Color tokens** (derived from the locked reference image — confirm exact hex values in Stitch/Figma once generated):
| Token | Approx. value | Usage |
|---|---|---|
| `--color-bg-light` | `#F3F0FB` (lavender-white gradient) | Landing/light-mode section backgrounds |
| `--color-bg-dark` | `#15131F` (near-black charcoal) | Feature bands, dark sections, sidebar |
| `--color-accent` | `#C8FF4D` (neon lime) | Primary CTA buttons, small icon highlights — used sparingly, never as a large fill |
| `--color-accent-gradient` | `#7C5CFA` → `#B49CFF` (purple gradient) | Single emphasized headline word/phrase only — not body text, not repeated per screen |
| `--color-text-primary` | Charcoal/black | Headlines, primary body text |
| `--color-text-inverse` | Off-white | Text on dark backgrounds |

**Typography:** Clean sans-serif. Bold, tight-tracking all-caps for small labels (e.g., "NEXT-GEN GADGETS"-style eyebrow text); large, bold sentence-case for headlines. One consistent body font/weight across all screens.

**Spacing scale:** Generous whitespace, consistent padding/margin units (4/8/16/24/32px).

**Component conventions:**
- Buttons: rounded pill shape, neon-lime fill for primary actions, dark/outline for secondary — high contrast, one accent color only
- Dark feature bands (icon + heading + short description, multi-column) — reusable for "why ResuMock" sections and possibly Report highlights
- Persistent icon sidebar (home/dashboard-style icons) — reused specifically for the **Dashboard app-shell nav**, not the Landing Page, since it's an in-app pattern rather than a marketing-page pattern
- One accent color used sparingly throughout — avoid multiple competing colors per screen

This is the fixed reference fed into Stitch for every screen — restate only the token table (not the full reasoning) in each new Stitch/Antigravity prompt to keep context small.

## Screen Inventory (From APP_FLOW.md)
| Screen | Key UI elements |
|---|---|
| Landing Page | Hero section, app name/tagline, supporting visuals, embedded login/signup form |
| Dashboard | Start-new-interview card, history preview, progress trend chart, resume management, bookmarks, AI assistant widget, nav (Home/Settings) |
| Test Setup | Resume upload button + success state, role dropdown, company input, difficulty indicator, Start button |
| Test Screen | Question panel, single answer box (text/Monaco toggle), Next/Previous buttons, master timer, progress indicator (e.g., "Question 4 of 10") |
| Processing Screen | Loading state shown while the 3 parallel grading calls run |
| Report Screen | Overall score, SWOT panel, per-question breakdown (score/feedback/time/test-case pass-fail), integrity flags, chatbot panel, return-to-dashboard button |
| History | List/table of past sessions (date, role, company, score), click-through to full report |
| Settings | Account details form, logout button, delete-account (destructive action, needs confirmation state) |

## Component Inventory (Track and Reuse Across Screens)
Maintain this list as screens get built — reference it in every new Stitch prompt so components aren't regenerated from scratch:
- Primary/secondary button
- Input field (text, dropdown, file upload)
- Card (used in Dashboard, History, Report)
- Navigation bar / sidebar
- Modal/confirmation dialog (used for delete-account, submit-test confirmation)
- Badge/tag (difficulty level, integrity flag, phase label)
- Timer component
- Chat widget (used in both Dashboard pre-test assistant and Report follow-up chatbot — same component, different context)

## Responsive & Accessibility Notes
- Test Screen and Report Screen should be usable on tablet width at minimum — students may test on varied devices.
- Sufficient color contrast for score/feedback text, especially on colored badges (integrity flags, difficulty tags).
- Timer and navigation controls need clear focus states for keyboard use.

## Reference Workflow (Stitch-Specific)
1. Load design tokens into Stitch first (or extract from a chosen reference URL) before generating any screen.
2. For structural/layout reference, feed Stitch live URLs (LeetCode for Test Screen, Notion/Linear for Dashboard).
3. For a specific component pattern, feed Stitch a Mobbin screenshot as image input rather than describing it in text.
4. Export each locked screen's DESIGN.md/tokens forward into the next screen's prompt to maintain consistency.
