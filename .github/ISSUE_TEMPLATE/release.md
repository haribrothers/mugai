---
name: Release
about: What is checked by hand before a version is published
title: "Release <version>"
labels: release
---

Whoever checks a line writes the device and its system behind it.

## Before
- [ ] The nightly run is green
- [ ] `CHANGELOG.md` says what is new, in words for the people who use Mugai

## It starts
- [ ] Mac with Apple silicon:
- [ ] Mac with Intel:
- [ ] Windows 10, x64:
- [ ] Windows 11, x64:
- [ ] Windows 11, arm64:
- [ ] Ubuntu, X11:
- [ ] Ubuntu, Wayland:
- [ ] Debian:
- [ ] Fedora:
- [ ] iPhone:
- [ ] iPad:
- [ ] Android phone:

## Only a device can show it
<!-- Every story that a test can't reach adds its line here. -->

## Speed
<!-- The numbers of `pnpm speed`, one table for each device. -->
