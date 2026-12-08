---
title: Button List
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `buttonList` is a row of a list a person picks from to open or select an item, with its icon, its title and, on hover or focus, its action.

## When to use

- **Draft:** The products use it today: Impact Atlas and Font Scaling Lab, in 2 files.

## When not to use

- **Draft:** Do not use `buttonList` for a row that only shows information and cannot be opened or selected.

## Common mistakes

- **Draft:** People make the row's action visible only on hover, so make sure it also shows on keyboard focus, as Figma's `Show Action Focus` does.

## Limitations

- **Draft:** `buttonList` has no disabled state, only the Figma `State` values `Default`, `Hover` and `Selected`.

## Role

- **Draft:** Role: button

## Do and don't

- **Draft:** Do: mark the item a person has opened with the Figma `State` value `Selected`. Don't: put more than one action in a `buttonList` row.
