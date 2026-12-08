---
title: Button Quaternary
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `buttonQuaternary` is the ghost button, an icon or a label with no fill or border until hovered, for the smallest actions right beside what they act on.

## When to use

- **Draft:** The products use it today: Tokens to Ink and Impact Atlas, in 2 files.

## When not to use

- **Draft:** Do not use `buttonQuaternary` for an action that must be found at a glance, since it shows no fill or border at rest.

## Common mistakes

- **Draft:** People place `buttonQuaternary` away from the thing it changes, so keep it right beside the item it acts on.

## Limitations

- **Draft:** `buttonQuaternary` has no disabled or loading state, only the Figma `State` values `Default` and `Hover`.

## Role

- **Draft:** Role: button

## Do and don't

- **Draft:** Do: use `buttonQuaternary` for a small action inside a row, next to the value it changes. Don't: use `buttonQuaternary` as the main action of a view or modal.
