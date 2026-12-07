# Domain Glossary

Canonical domain terms for `portfolio-website`.

## Portfolio Page
A top-level section of the public portfolio (`home`, `projects`, `roadmap`, `about`) or the private Homelab gate (`me`). Only public Portfolio Pages appear in navigation search and site-wide indexing.

## Catalog
The canonical directory of public Portfolio Pages and Projects, plus the Roadmap's topics and career paths. Provides the single source of truth for project numbering, tags, random project selection, and documents indexed for Site Search.

## Roadmap
The learning roadmap's data and progress: the Roadmap Topics, the Career Paths, and the learner's completion of the topics. Progress sits over the Preference Store; the "x / N" totals derive from the length of the topic list, never from a hard-coded number.

## Navigation
Which Portfolio Page is showing, URL hash alignment, scroll placement, and what follows a route change. Resolves initial and control hashes, suppresses top-of-page scrolling when navigating to a specific target element, and notifies subscribers through one mechanism. Navigating to the page already showing, with a follow-up, runs the follow-up only: subscribers are not told again.

## Intro Splash
The full-viewport entry overlay shown once per tab session to visitors when storage is allowed (or on `#intro` / `#stay`). Acts as a blocking overlay over the loaded Home page so background scrolling and lower shortcuts stay disabled until dismissed or faded out.

## Overlay
A modal or blocking surface layered over the active Portfolio Page (the Topic Detail dialog, the Site Search dialog, or the Intro Splash) that enforces stack precedence, locks background scrolling, traps keyboard focus symmetrically while inerting closed dialogs, blocks lower global shortcuts under blocking surfaces, and restores focus to its opener if still attached on dismissal.

## Preference Store
Client-side persistence for visitor theme, glass settings, sound choice, roadmap topic completion, recent searches, game high scores, and session-level Intro Splash state, with safe fallbacks when storage is unavailable or corrupt. The sole owner of both persistent and session storage access across the app.

## Appearance
The one writer of theme and glass onto the root element and the `theme-color` metas. It reads and saves preferences through the Preference Store, holds current state (so controls render from state and blocked storage still changes the look), reports whether the glass look can be drawn, and notifies subscribers whenever theme, glass settings, or environment support change.

## Sound Board
The policy for game and widget sounds: on/off, throttling, silence while the page is hidden, and the vocabulary of sound names. The engine behind it is a swappable synth (`{ ready, unlock, play }`): WebAudio in the browser, a recording synth in tests.

## Playable Widget
An interactive or timed home tile (`Live Clock`, `Flip Board`, `Blocks`, `Pong`, `Eyes`, `Project Dice`) managed by one host runtime that pauses timers and motion whenever its Portfolio Page leaves Home or the browser tab hides, notifies siblings when an interactive game starts, and redraws when Appearance changes.

## Checkerboard Grid
A responsive grid or list of cards (the project index, the platform cards) where adjacent visible items alternate between two edge treatments, whatever the number of columns after wrapping. Solved from the cards' measured positions.
