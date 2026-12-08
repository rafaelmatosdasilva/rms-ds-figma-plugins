---
title: Status Bar
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `statusBar` is the bar that groups status items and controls of a view in one row.

## When to use

- **Draft:** The products use it today: Impact Atlas, in 1 file.

## When not to use

- **Draft:** Do not use `statusBar` as the bar for a view's main actions.

## Common mistakes

- **Draft:** People add a divider on a wrapper below `statusBar`, so use its own Figma `Show Divider Line Bottom` instead of adding another.

## Limitations

- **Draft:** `statusBar` draws its top and bottom lines only when Figma's `Show Divider Line Top` and `Show Divider Line Bottom` are on.

## Role

- **Draft:** Role: toolbar

## Do and don't

- **Draft:** Do: put the groups of status items in Figma's `Slot` of `statusBar`. Don't: wrap `statusBar` in a container with its own border.
