---
title: Panel
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `panel` is the system's one vertical surface that holds a head over a main area that scrolls, used by every product.

## When to use

- **Draft:** The products use it today: Font Scaling Lab and Impact Atlas, in 2 files.

## When not to use

- **Draft:** Do not use `panel` for a small bordered group of items inside a view, since it is a whole vertical surface with no border.

## Common mistakes

- **Draft:** People add a border around `panel` to set it apart, so leave it without one and pick the Figma `Type` `Primary` or `Secondary` instead.

## Limitations

- **Draft:** `panel` draws no border on any side and sets itself apart only through its surface.

## Role

- **Draft:** Role: region

## Do and don't

- **Draft:** Do: put titles and controls in Figma's `Head Content` and the scrolling content in `Main Content`. Don't: build a separate panel for one product when `panel` already covers it.
