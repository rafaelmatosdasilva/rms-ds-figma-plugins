---
title: Card
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `card` is a bordered rounded container that groups related items, with an optional title.

## When to use

- **Draft:** The products use it today: Tokens to Ink, in 1 file.

## When not to use

- **Draft:** Do not use `card` as the main vertical surface of a view, since it is a bordered group inside one.

## Common mistakes

- **Draft:** People nest one `card` inside another, so keep a single `card` and separate its items another way.

## Limitations

- **Draft:** `card` shows its title only when Figma's `Show Title` is on.

## Role

- **Draft:** Role: group

## Do and don't

- **Draft:** Do: put items that belong together in Figma's `Slot` of one `card`. Don't: use `card` around a single item that needs no grouping.
