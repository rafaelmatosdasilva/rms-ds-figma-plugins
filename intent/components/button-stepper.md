---
title: Button Stepper
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `buttonStepper` is a minus, value and plus row that lets a person step a number up or down or type it.

## When to use

- **Draft:** The products use it today: Font Scaling Lab, in 1 file.

## When not to use

- **Draft:** Do not use `buttonStepper` for a value that is not a number a person steps through.

## Common mistakes

- **Draft:** People style the minus and plus buttons by hand, so keep `buttonStepper` as the layout wrapper around the system's own buttons and input.

## Limitations

- **Draft:** `buttonStepper` has no props or variants of its own and only lays out its buttons and input.

## Role

- **Draft:** Role: spinbutton

## Do and don't

- **Draft:** Do: use `buttonStepper` where a person nudges a number by small steps. Don't: remove the input from `buttonStepper` so the value can no longer be typed.
