---
title: Highlight Selector
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `highlightSelector` is the marker drawn over the spot of a problem on a preview, such as a clipped text layer, and selected it marks the one the person pinned.

## When to use

- **Draft:** The products use it today: Font Scaling Lab, in 1 file.

## When not to use

- **Draft:** Do not use `highlightSelector` outside a preview, because it marks a spot on the preview itself.

## Common mistakes

- **Draft:** People mark every problem as pinned, so set the Figma `State` to `Selected` only on the one the person pinned and leave the rest `Default`.

## Limitations

- **Draft:** `highlightSelector` carries no text, so the problem it marks must be described elsewhere.

## Do and don't

- **Draft:** Do: place `highlightSelector` over the exact spot of the problem on the preview. Don't: show more than one `highlightSelector` as `Selected` at once.
