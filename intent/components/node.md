---
title: Node
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `node` is the shared card for an item in a list or graph that a person can select.

## When to use

- **Draft:** The products use it today: Impact Atlas, in 1 file.

## When not to use

- **Draft:** Do not use `node` for an item that cannot be selected or acted on.

## Common mistakes

- **Draft:** People mark a chosen item with the Figma `State` value `Hover`, so set Figma's `Selected` to `True` instead.

## Limitations

- **Draft:** `node` shows its icon only when Figma's `Show Icon` is on.

## Role

- **Draft:** Role: button

## Do and don't

- **Draft:** Do: use the Figma `State` value `Disabled` for an item that cannot be chosen right now. Don't: put a long title in Figma's `Title` of `node`.
