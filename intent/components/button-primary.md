---
title: Button Primary
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `buttonPrimary` is the filled button for the one main action of a view, a modal or an empty state.

## When to use

- **Draft:** The products use it today: Tokens to Ink, Impact Atlas and Font Scaling Lab, in 3 files.

## When not to use

- **Draft:** Do not use `buttonPrimary` for a second or third action in the same view, because it marks the one main action.

## Common mistakes

- **Draft:** People place two `buttonPrimary` in one view, so keep one and move the other actions to a quieter button.

## Limitations

- **Draft:** `buttonPrimary` has no loading state, and its disabled look comes only from Figma's `Disabled` set to `True`.

## Role

- **Draft:** Role: button

## Do and don't

- **Draft:** Do: give each view, modal or empty state a single `buttonPrimary` for its main action. Don't: hide the label with Figma's `Show Label` unless the icon alone makes the action clear and an aria-label names it.
