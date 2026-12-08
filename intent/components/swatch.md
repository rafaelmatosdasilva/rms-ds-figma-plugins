---
title: Swatch
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `swatch` is a small square chip that shows a colour value, or a hatched chip when there is none.

## When to use

- **Draft:** The products use it today: Tokens to Ink, in 1 file.

## When not to use

- **Draft:** Do not use `swatch` as a control a person clicks, because it only shows a colour.

## Common mistakes

- **Draft:** People show an empty colour as a blank chip, so set Figma's `Filled` to `False` to show the hatched chip.

## Limitations

- **Draft:** `swatch` does not show the colour's name or value as text.

## Role

- **Draft:** Role: img

## Do and don't

- **Draft:** Do: place `swatch` next to the colour's name and value. Don't: rely on `swatch` alone to tell two close colours apart.
