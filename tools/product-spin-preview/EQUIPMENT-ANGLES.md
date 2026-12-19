# Discrete product views (not 360°)

Isolated proof of concept; neither module nor tests are served or imported under site/. No third-party images were acquired, transformed, embedded, or published.

- Only after product owner and exact merchant SKU are verified may “Ракурсы” expose the explicit “Фото модели” link. It opens the manufacturer/source model gallery by user action, with no tracking; no auto redirect, iframe, preload, image hotlink, or buy CTA is added.
- “Ракурсы” does not play or interpolate images. For 2–12 distinct same-product frames where reproduction rights are confirmed, provide each local asset, view label, public credit and internal evidence key; the component shows one still on opening and switches with a native select. No licensed material means no local figures. Evidence is not rendered.
- On a live rollout the verified external link should also be emitted into HTML as a progressive fallback (normal anchor within details); review links and photo rights before committing visuals. An URL being technically accepted is not evidence that the retailer page is reachable for every visitor.
- Inventory remains incomplete: radio vendor imagery shows the exact listing, not two actual rental radios together; hammock, folding grill, bath tent, stove, and carving kit require batch source/rights verification; exact samovar, SUP and binoculars not yet confirmed. Use the existing static product state when no real or external fallback qualifies.
- Tests: node --test tools/product-spin-preview/equipment-angles.test.mjs
