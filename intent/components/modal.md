---
title: Modal
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `modal` is the dialog card that asks a person to deal with one task, with a title, optional icon, content slot, actions and close button.

## When to use

- **Draft:** The products use it today: Impact Atlas and Tokens to Ink, in 2 files.

## When not to use

- **Draft:** Do not use `modal` for a message that should go away on its own, since a dialog waits for the person to act.

## Common mistakes

- **Draft:** People turn off Figma's `Show Close Button` and leave no way out, so keep a close button or an action that dismisses the `modal`.

## Limitations

- **Draft:** `modal` shows its icon, content and actions only when Figma's `Show Icon`, `Show Slot` and `Show Actions` are on.

## Role

- **Draft:** Role: dialog

## Do and don't

- **Draft:** Do: give every `modal` a clear title in Figma's `Title Content`. Don't: open one `modal` on top of another.
