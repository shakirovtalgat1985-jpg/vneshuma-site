---
name: vneshuma-premium
description: Use for «Вне шума» website design, especially the homepage, fleet selection, routes, Jimny 360 previews, and mobile or visual quality reviews.
---

# «Вне шума»: design and QA

Read the repository AGENTS.md first. Check the live experience or a local copy before changing a design. The goal is an editorial outdoor brand: real trips and our actual fleet, a clear offer, calm motion, good typography and fast use on mobile. Do not copy generic gradients, oversized ornament or elaborate motion from upstream examples.

## Use all five where they fit

1. **UI/UX Pro Max** (`$ui-ux-pro-max`): baseline for type, color, accessibility, responsive layout and unbiased UX alternatives; retain existing brand constraints.
2. **Taste** (`$design-taste-frontend`): design direction, visual hierarchy and image curation; choose an ownable design grounded in Kazan and our Jimny photographs.
3. **Impeccable** (`$impeccable`): independent visual critique and accessibility review; prioritize the first screen, route cards, fleet controls and booking clarity rather than applying every suggestion.
4. **Playwright** (`$playwright`): verify actual flows on local/staging first, narrow mobile and desktop, reduced motion and keyboard. Record screenshots and regressions, including the 360° loop and carousel. Do not send live booking requests as a test without specific permission.
5. **img2threejs** (`$img2threejs`): use a side-by-side standalone prototype for our khaki Jimny. Work from an authorized reference. Do not send private photos to third-party services, enable paid services, infer invisible details as measured, or replace the current photo/video based on an unverified reconstruction. Assess appearance, weight and responsiveness on mobile before any swap; maintain a still image and reduced-motion behavior.

The pinned source and manual setup are located in `tools/premium-skills/` from the repository root. Discover available skills first. If unavailable, report the limitation or start a local preview using installed tools; do not silently claim the five were run. Do not execute arbitrary remote bootstrap or agent hooks.

## Keep the site working

First-screen visitor questions: what is rented, where and what to click next. Dated availability, booking semantics, route URLs and metadata are not debug fixtures. Keep date controls below the cars unless the owner directs a change. Preserve a clear route to human confirmation; no live test submission or portfolio publication by default. Preview before redesign deployment and identify components that were actually verified.
