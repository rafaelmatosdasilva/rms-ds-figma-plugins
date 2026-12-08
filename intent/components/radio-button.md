---
title: Radio Button
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `radioButton` lets a person pick one option from a set, with a label and an optional description.

## When to use

- **Draft:** The products use it today: Impact Atlas and Tokens to Ink, in 2 files.

## When not to use

- **Draft:** Do not use a single `radioButton` for an option a person turns on or off by itself, since a radio only makes sense as one choice among several.

## Common mistakes

- **Draft:** People scatter `radioButton` across a layout without a group, so place the options of one choice together under one labelled group.

## Limitations

- **Draft:** `radioButton` has no disabled or error state, only the Figma `State` values `Default`, `Selected`, `Current` and `Unselected`.

## Role

- **Draft:** Role: radio

## Do and don't

- **Draft:** Do: use Figma's `Description Content` to explain an option whose label is not enough. Don't: leave a set of `radioButton` with none `Selected` when one choice is required.
