# Domain Glossary

Canonical domain terms for `portfolio-website`.

## Portfolio Page
A top-level section of the public portfolio (`home`, `projects`, `roadmap`, `about`) or the private Homelab gate (`me`). Only public Portfolio Pages appear in navigation search and site-wide indexing.

## Catalog
The canonical directory of public Portfolio Pages and Projects, plus the Roadmap's topics and career paths. Provides a single source of truth for project counts, random project selection, and the documents the Site Search indexes.

## Roadmap
The learning roadmap's data and progress: the Roadmap Topics, the Career Paths, and the learner's completion of the topics. Progress is an interface over the Preference Store; the "x / N" totals come from the length of the topic list, never from a hard-coded number.

## Navigation
Which Portfolio Page is showing, and what follows a change. The route coordinator navigates (`navigate(id, opts, then)`: the follow-up runs once the new page has settled, or at once when already there) and tells subscribers (page visibility, scroll, Roadmap bars, nav chrome, progress, the `vk-route` event for the other scripts). Navigating to the page already showing, with a follow-up, runs the follow-up only: subscribers are not told again.

## Overlay
A modal surface layered over the active Portfolio Page (such as the Topic Detail dialog or the Site Search dialog) that traps keyboard focus, locks background scrolling, and restores focus to its opener on dismissal.

## Preference Store
Client-side persistence for visitor theme, glass settings, sound choice, roadmap topic completion, recent searches, and game high scores, with safe defaults when storage is unavailable or corrupt. The only thing in the app that reads or writes storage (the intro splash reads the theme and its own visit flags directly).

## Appearance
The one writer of theme and glass onto the root element and the `theme-color` metas. It takes preferences in through the Preference Store, holds the current state (so controls render from state, not from the DOM, and a blocked storage still changes the look) and reports whether the glass look can be drawn at all.

## Sound Board
The policy for game and widget sounds: on/off, throttling, silence while the page is hidden, and the vocabulary of sound names. The engine behind it is a swappable synth (`{ ready, unlock, play }`): WebAudio in the browser, a recording synth in tests.

## Playable Widget
An interactive home tile (such as Flip Board, Blocks, Pong, Eyes, or Project Dice) that pauses background motion whenever its Portfolio Page or browser tab becomes hidden, or when another Playable Widget starts.

## Checkerboard Grid
A responsive grid or list of cards (the project index, the platform cards) where adjacent visible items alternate between two edge treatments, whatever the number of columns after wrapping. Solved from the cards' measured positions.
