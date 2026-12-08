---
title: Divider Section
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `dividerSection` is the heading of a section in a list, showing its name with an optional severity dot, a count and one action, and it stays at the top while the section scrolls.

## When to use

- **Draft:** The products use it today: Impact Atlas, Tokens to Ink and Font Scaling Lab, in 3 files.

## When not to use

- **Draft:** Do not use `dividerSection` as a plain line between items, since it is a heading that names a section.

## Common mistakes

- **Draft:** People leave the background of `dividerSection` transparent so scrolling rows show through it, so set its background explicitly to the colour of the surface it sits on.

## Limitations

- **Draft:** `dividerSection` shows the severity dot, the count and the action only when Figma's `Show Priority`, `Show Number` and `Show Button` are on.

## Role

- **Draft:** Role: heading

## Do and don't

- **Draft:** Do: start each scrolling section of a list with one `dividerSection` that names it. Don't: give `dividerSection` more than one action.
