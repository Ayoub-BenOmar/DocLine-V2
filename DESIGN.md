---
version: alpha
name: DocLine
description: "A Moroccan healthcare platform with a clear directory, simple forms, and focused clinical workspaces."
colors:
  primary: "#2CAFAA"
  ink: "#0F4C4A"
  hover: "#1B7A76"
  tint: "#E6F6F5"
  paper: "#F4FBFA"
  line: "#CDE5E3"
  signal: "#9FDDD9"
typography:
  body:
    fontFamily: "Segoe UI, system-ui, sans-serif"
  display:
    fontFamily: "Segoe UI, system-ui, sans-serif"
  index:
    fontFamily: "ui-monospace, Consolas, monospace"
rounded:
  card: "18px"
  control: "10px"
spacing:
  control: "44px"
---

# DocLine

## Overview

DocLine helps Moroccan patients find doctors and manage appointments. Doctors manage availability and visits. Administrators manage access and the directory. The public home retains its sections, illustrations, and wording.

## Colors

Deep teal anchors navigation and headings. The main teal carries actions, focus, links, and brand accents. Dark teal provides high-contrast button states. A light teal tint marks selected destinations and overview panels. Paper separates the workspace from white surfaces.

## Typography

Use large Segoe UI headings and tabular figures. Use monospace only for workspace and account index labels. Use lining tabular numerals for metrics.

## Layout

The shared site header sits above all routes. A compact workspace rail wraps into a labeled row on narrow screens. The overview opens with a soft periwinkle panel and compact figures. Auth forms use a white panel alongside an illustrated ink panel. Tables own horizontal scroll and the document owns vertical scroll.

## Components

The canonical runtime source is Frontend/frontend-app/src/styles.css. The palette maps to --workspace-accent, --workspace-ink, --workspace-tint, --workspace-paper, --workspace-line, and --workspace-signal. Display and index styles use --font-display and --font-index. Card and action geometry reuse --radius-card and --radius-btn.

Place text feedback beside the affected form field or action. Use the shared confirmation dialog for destructive and access-changing actions. Keep navigation labels visible at all widths.

## Accessibility

Use visible keyboard focus, reduced motion, and clear action labels. Native selects and date inputs retain platform-owned popups.
