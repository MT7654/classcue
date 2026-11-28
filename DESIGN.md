# ClassCue design

## Current lesson library

Open the [desktop lesson library](https://design.penpot.app/#/workspace?file-id=7d3e61e0-34c6-81f6-8009-03a9d1b3bb88&page-id=bb8e09d2-87f6-8047-8009-03abb608bd0d&board-id=bb8e09d2-87f6-8047-8009-03b2e147acd9) or [mobile lesson library](https://design.penpot.app/#/workspace?file-id=7d3e61e0-34c6-81f6-8009-03a9d1b3bb88&page-id=bb8e09d2-87f6-8047-8009-03abb608bd0d&board-id=bb8e09d2-87f6-8047-8009-03b2e51f007e) in Penpot. The Editorial desktop journey and Editorial mobile journey connect the library, In class, Homework and earlier explanation frames.

The running app pairs a microphone form with an illustrated science lesson. The cover sits above the word “Evaporation,” its subject and its playback action. Both SuperHi and Uxcel put subject-specific artwork above each course title. Brilliant groups related topics using a common blue palette and a different illustration for each topic. The ClassCue cover depicts the puddle from the actual lesson. [SuperHi](https://mobbin.com/screens/b1f08cbd-26a2-4696-b4d3-221706b51938) · [Uxcel](https://mobbin.com/screens/35cb1f7d-b9d0-4d4a-a130-1fa4d3919e8c) · [Brilliant](https://mobbin.com/screens/4c4267e5-11b9-42e4-8d5d-85f31a207901)

The cream masthead uses serif type. Forms, transcripts and homework use sans serif. The navy recording strip holds the capture state, timer and End lesson action. The earlier teaching example appears on mint paper. A yellow rule marks the homework panel. The app groups the task title, page and deadline together on each row. [Live screen](evidence/redesign/after-correction.png) · [Saved homework](evidence/redesign/homework-desktop.png) · [Mobile homework](evidence/redesign/homework-mobile.png)

The current CSS uses navy `--text` #1C2940, warm `--canvas` #F8F6EE, `--paper` #FFFEF8, `--mint` #DEEDDF, `--butter` #FFCE54, `--action` #224BAB and `--border` #C9CABC. The screen below compares the same browser entry point at 1280 px before and after the change. [Comparison image](evidence/redesign/comparison.png) · [Standalone comparison with reference links](evidence/redesign/comparison.html)

The Penpot library includes an editable lesson cover component with a separate illustration layer. Source Serif 4 supplies the masthead in Penpot, while the browser uses Georgia. Ten prototype actions resolve to their intended frame across the two widths, including both ways to enter In class. All eight editorial frames passed the bounds check. [Desktop Penpot export](evidence/penpot/editorial-library-desktop.png) · [Mobile Penpot export](evidence/penpot/editorial-library-mobile.png)

## Original student flows

Open the editable [Student flows in Penpot](https://design.penpot.app/#/workspace?file-id=7d3e61e0-34c6-81f6-8009-03a9d1b3bb88&page-id=bb8e09d2-87f6-8047-8009-03abb608bd0d). Choose either the 390 px mobile or 1280 px desktop journey in prototype mode. Start lesson opens In class, End lesson opens saved homework, and Hear the explanation opens the playing state. Pause explanation returns to the expanded question. Playback in the design is a visual prototype. The application plays the audio.

## What the references contributed

| Observed in the specified screen | Decision for ClassCue | Student-facing simplification |
| --- | --- | --- |
| Fireflies pairs an explicit Recording label and elapsed timer with Pause and Stop buttons. VEED places a recording dot and timer above a large waveform, with Pause and Stop in the header. [Fireflies](https://mobbin.com/screens/f519c0d2-0551-4855-8c27-b353efbe7d85) · [VEED](https://mobbin.com/screens/e1b3d9d2-75ff-418e-a54b-3aea2c135f4e) | Put a text status, elapsed time and named recording actions together above the two live panels. | Keep this area small. The lesson and homework take up the reading area. |
| Todoist places a completion circle beside each task. The scheduled time appears in a smaller line under its title, and its scheduling menu opens beside the task. [Todoist](https://mobbin.com/screens/6c83da1c-f6be-4326-b0d7-2ddcfa14ae5b) | Group the spoken page, requirement and due wording under the task. Keep completion attached to that question. | Use the teacher’s wording. A timetable or date picker would require the student to interpret it again. |
| Descript puts a transcript in a narrow reading column and playback time and transport in a bar below. [Descript](https://mobbin.com/screens/b6ea2099-ac98-4570-a035-0f31b762a90b) | Place the transcript, playback state and timing inside the open question. Name each control by the evidence it plays. | The student chooses an instruction, change or teaching example directly. |

All four linked screens were visually inspected. The Fireflies, VEED and Descript frames came from Mobbin's web-screen connector. The Todoist frame was inspected on its Mobbin screen page.

## Tokens and components

The [Foundations page](https://design.penpot.app/#/workspace?file-id=7d3e61e0-34c6-81f6-8009-03a9d1b3bb88&page-id=7d3e61e0-34c6-81f6-8009-03a9d1b3bb89) contains 29 editable design tokens. Each colour token maps to a CSS custom property with the same final name.

| Penpot | CSS | Value |
| --- | --- | --- |
| color.canvas | `--canvas` | #F7F5EF |
| color.surface | `--surface` | #FFFFFF |
| color.text | `--text` | #202C35 |
| color.secondary | `--secondary` | #50616C |
| color.action | `--action` | #2457A7 |
| color.focus | `--focus` | #174AC2 |
| color.recording | `--recording` | #A43732 |
| color.caution | `--caution` | #805015 |
| color.success | `--success` | #236347 |

Atkinson Hyperlegible Next is the design typeface with system sans-serif fallback. The scale is 16, 18, 22, 28, 40 and 52 px, with a 1.5 body line-height. Body text starts at 18 px. Layout spacing uses 4, 8, 12, 16, 24, 32, 48 and 64 px. The two corner radii are 8 and 16 px. Core controls aim for 48 px with a 44 px minimum.

The [Components page](https://design.penpot.app/#/workspace?file-id=7d3e61e0-34c6-81f6-8009-03a9d1b3bb88&page-id=bb8e09d2-87f6-8047-8009-03abb60483d3) includes recording controls, recording status, live concept, homework row, source clip, requirement, due wording, completion and clarification. These are Penpot component sets with editable state variants, including empty, active, updated, paused, interrupted, expanded, completed and unavailable states where relevant. Penpot's file validator returned zero errors after creating the flows.

## Frame exports

Compare the app at the same viewport widths using the [desktop live](evidence/penpot/live-1280.png), [desktop homework](evidence/penpot/homework-1280.png), [mobile live](evidence/penpot/live-390.png) and [mobile homework](evidence/penpot/homework-390.png) frames. They show the example after the correction. In class now precedes My homework at either width. The mobile homework frame stacks evidence controls within the question.

### Implemented screen review

The [desktop capture after the correction](evidence/fixture/after-correction.png) and [mobile capture](evidence/fixture/live-mobile.png) preserve the status bar above the live panels. Both show the recording mode in text. The 1280 px app gives the concept panel more room than the equally sized Penpot columns. At 390 px both designs place the concept above homework. The sample uses Next turn for rehearsal.

The [desktop homework](evidence/fixture/homework-desktop.png) and [mobile homework](evidence/fixture/homework-mobile.png) captures show the same question, literal Friday deadline and three evidence actions. The app groups questions in a single panel, displays the selected clip inline and makes Mark complete the primary action. The narrower layout wraps the deadline and stacks the audio controls. The first screenshot review caught task metadata appearing above the task title and flagged its order for correction.

Both Penpot prototype flows have all four click connections, including the transition back from the playing state. A geometry check found no descendants extending outside the eight frames.
