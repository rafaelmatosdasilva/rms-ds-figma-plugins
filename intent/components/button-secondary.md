---
title: Button Secondary
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `buttonSecondary` is the button for supporting actions such as refresh, export and add.

## When to use

- **Draft:** The products use it today: Font Scaling Lab, Impact Atlas and Tokens to Ink, in 3 files.

## When not to use

- **Draft:** Do not use `buttonSecondary` for the single main action of a view or modal, which needs a more prominent button.

## Common mistakes

- **Draft:** People show only the icon by turning off Figma's `Show Label` and forget a name, so add an aria-label that names the action whenever the label is hidden.

## Limitations

- **Draft:** `buttonSecondary` has no loading state, only the Figma `State` values `Default`, `Hover` and `Disabled`.

## Role

- **Draft:** Role: button

## Do and don't

- **Draft:** Do: use `buttonSecondary` for refresh, export or add actions that sit beside the main one. Don't: put several `buttonSecondary` side by side where one of them is really the main action.
