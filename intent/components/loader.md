---
title: Loader
kind: component
component: packages/ui/src/theme.css
status: draft
---

## Purpose

**Draft:** `loader` is a pill that says something is in progress, with a spinner, a title, an optional description such as the time left, and an optional Cancel.

## When to use

- **Draft:** The products use it today: Impact Atlas and Control Center, in 2 files.

## When not to use

- **Draft:** Do not use `loader` to report that something finished or failed, because it only shows work still in progress.

## Common mistakes

- **Draft:** People show a spinner with no words, so set Figma's `Label` to say what is in progress.

## Limitations

- **Draft:** `loader` shows its description only when Figma's `Show Description` is on.

## Role

- **Draft:** Role: status

## Do and don't

- **Draft:** Do: say what is happening in Figma's `Label` and the time left in its description. Don't: leave a long task with a `loader` that offers no Cancel.
