---
title: Tooltip Button
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `tooltipButton` is the single info or help trigger used across every plugin, a small icon box that shows more text in a tooltip.

## When to use

- **Draft:** The products use it today: Tokens to Ink, Impact Atlas and Font Scaling Lab, in 3 files.

## When not to use

- **Draft:** Do not use `tooltipButton` for an action a person presses to make something happen, because it only carries a tooltip and is not pressable.

## Common mistakes

- **Draft:** People build their own per-plugin info icons, so use `tooltipButton` and change only the icon in Figma's `Icon` to suit the feature.

## Limitations

- **Draft:** `tooltipButton` does not take hover or active button states and does not decide its own placement, which stays with the layout that uses it.

## Role

- **Draft:** Role: button

## Do and don't

- **Draft:** Do: swap Figma's `Icon` to the glyph that fits the feature while keeping the same `tooltipButton`. Don't: attach a click action to `tooltipButton`.
