---
title: Action Bar
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `actionBar` is the toolbar that holds a view's actions, such as rescan, source chips and other buttons, in one bar.

## When to use

- **Draft:** The products use it today: Tokens to Ink, Font Scaling Lab and Impact Atlas, in 3 files.

## When not to use

- **Draft:** Do not use `actionBar` to show status or read-only information that a person cannot act on.

## Common mistakes

- **Draft:** People drop loose buttons into a view instead of grouping them, so place the view's actions in the Figma `Slot` of one `actionBar`.

## Limitations

- **Draft:** `actionBar` only paints its own background when Figma's `Show Background` is on.

## Role

- **Draft:** Role: toolbar

## Do and don't

- **Draft:** Do: put the actions that apply to the whole view into `actionBar`. Don't: put a second `actionBar` in the same view for the same set of actions.
