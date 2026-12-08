---
title: Button Tertiary
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `buttonTertiary` is the quiet button for actions inside rows, bars and loaders, showing its fill only when hovered or active.

## When to use

- **Draft:** The products use it today: Impact Atlas, Tokens to Ink and Control Center and 1 more, in 4 files.

## When not to use

- **Draft:** Do not use `buttonTertiary` for the one main action of a view, because its fill stays hidden until it is hovered or active.

## Common mistakes

- **Draft:** People turn off Figma's `Show Label` and leave an icon-only `buttonTertiary` with no name, so give it an aria-label that says what the action does.

## Limitations

- **Draft:** `buttonTertiary` shows no fill at rest and only shows it in the Figma `State` values `Active` or on hover.

## Role

- **Draft:** Role: button

## Do and don't

- **Draft:** Do: place `buttonTertiary` inside a row, bar or loader next to the item it acts on. Don't: use `buttonTertiary` as the standalone main call to action of a screen.
