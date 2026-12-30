# Glass Home and brand introduction

Home and the landing page use option C, **Soft Mint Glow**: soft mint and teal CSS gradients over the existing navy palette, with reflective glass card edges. No photograph is loaded for the background. Question and case surfaces retain their readable backgrounds. High-contrast and forced-color modes remove the decorative glow; the effect has no parallax or continuous animation.

## Introduction

The approved logo concept replaces the original Home video with a silent, frameless 2.2-second CSS/SVG introduction. The silver/teal RR appears within 0.7 seconds; one thin mint ECG draws from 0.65 to 1.25 seconds and fades completely by 1.5 seconds. A restrained glint crosses the metal from 1.25 to 1.7 seconds, then the welcome dissolves into the real, mounted Home screen from 1.95 to 2.2 seconds. Only the main brand line, **See More. Miss Less.**, accompanies the mark. There is no looping or recorded Home screenshot.

Automatic playback remains limited to the first authenticated Home visit for each account on each device/browser profile. Skip is available immediately; Escape, image failure, completion and a five-second loading watchdog release Home. The 2.2-second motion begins only after the logo loads. The app menu offers **Replay introduction**. The original video remains available on the landing page.

Reduced-motion users enter Home immediately. Explicit replay uses the clean still logo with a **Continue to Home** button. The receipt is a device presentation preference (`rr.brand-intro.seen.v1:` plus encoded account ID), separate from learning progress. It is not a cloud completion record. Clearing browser data or using a new device can show the introduction again. If local storage is unavailable, the current tab still remembers it.

## Navigation

Overview, Topics and History use document navigation. Repeated-switch testing exposed an intermittent client transition that received its response but left the previous page and URL in place. Native section links reliably commit the requested page. Returning to History reloads its pagination; saved answers, grades, records and cloud progress are retained.

App-menu destinations (Glossary, Settings, Account and Replay introduction) also use document links. These cross-feature visits reload the workspace rather than depending on a stalled client transition. The theme button keeps its immediate in-page behavior. Only Home mounts the introduction and its query/auth/preferences subscriptions.

## Feedback wording

**Explain each answer** and **Review at the end** state when explanations appear. Stored `guided`/`check` values, question definitions, answer keys, revisions and grading remain unchanged. Deferred sets end with **Finish and review**; Rapid Rounds retains **Submit round**.

## Previous background reference

`public/brand/clinical-atmosphere.webp` remains in the repository as an unused design reference. The active Soft Mint Glow background uses CSS gradients and does not request this photograph. The generated image is 1536 by 1024 pixels, 20,950 bytes; the source PNG was encoded to WebP without resizing or cropping. It depicts equipment only and contains no client information. Existing logo files and the original video are preserved. The Home introduction adds `/brand/rapidrounds-intro-clean.png`, a 1254 by 1254 RGBA clean concept plate derived from the existing metallic RR. It removes orbital trails, the floating dot and baked ECG so that a single SVG ECG and soft masked glint can animate independently. No external video or image service is called during playback. Only this exact static brand plate is added to the public-resource allowlist, so logo loading does not require an Auth or membership lookup. Learning pages and APIs keep their existing access rules.

Clean-logo generation brief: preserve the nested silver/teal RR silhouette, proportions, perspective and material; remove orbit loops, trails, floating dots, the dark ECG and diffuse halo; repair exposed metal; transparent background; no words or new shapes. The approved concept was generated with the built-in image tool and copied unchanged into the review branch. The live Home beneath it remains interactive after the introduction closes.

Generation brief: premium photographic background only, landscape 3:2; deep navy/slate worktop, subtle teal/mint reflected light and polished steel; softly focused stethoscope at the upper right, gauze and brushed tray at the lower left; quiet central negative space. No people, clients, words, logos, ECG graphics, monitors, medication, needles or watermarks.

## Release boundaries and verification

Only the shared review branch/deployment is updated. Challenge storage remains disabled; main, hosted authentication settings and the production database are unchanged. No database migration or new email is involved.

Browser coverage includes Home/landing at 320, 390 and 1440 pixels in both themes, accessibility scans, larger text/high contrast, manual replay/focus/Skip/Escape, and synthetic authenticated-account introduction checks. Full regression and CI results are recorded in the pull request for the released commit. Browser fixtures intercept Auth and progress requests and do not provision real accounts.
