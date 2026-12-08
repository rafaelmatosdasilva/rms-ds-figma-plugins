---
title: Overlay
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `overlay` is a full-cover scrim that covers its container and centres what is in its slot, such as a loader.

## When to use

- **Draft:** The products use it today: Control Center and Tokens to Ink, in 2 files.

## When not to use

- **Draft:** Do not use `overlay` when the content behind it should stay usable, because it covers its whole container.

## Common mistakes

- **Draft:** People give `overlay` a fixed size, so let it fill its container and take its size from where the product places it.

## Limitations

- **Draft:** `overlay` only centres what is placed in Figma's `Slot` and carries no content of its own.

## Do and don't

- **Draft:** Do: put a loader in Figma's `Slot` of `overlay` while a container's content is not ready. Don't: use `overlay` as the dialog itself.
