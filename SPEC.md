# ClassCue · Product, design and acceptance specification

**AI Voice Hackathon / OpenAI track / 28 November 2026**  
**Build target:** A working browser application and a one-minute demo video. Latest organiser deadline: 20:45 Singapore time.

## Product promise

Listen in class, leave with the right homework, and reopen a question to hear the teacher explain it. Design for a secondary-school student with dyslexia who can follow an explanation when listening but misses details while copying. Primary outcome: accurate homework. Secondary outcome: independent recall and practice. The student still supplies their own answer.

**Build assumption:** One student, one browser, one device recording with the teacher’s permission. The student can reopen saved lessons later on that browser. The hackathon version needs no login, teacher account, timetable, external calendar or cross-device sync. Treat usability for students with dyslexia as a hypothesis to validate with students.

## Three screens and their behaviour

| Screen | Student action | Result |
|---|---|---|
| Lessons | Start a live lesson, enter an optional subject, or open a clearly labelled sample. | Request microphone access only after Start. Display a short note that speech is sent to OpenAI and lesson audio is saved on this device. Show previous sessions with subject, date and outstanding required work. |
| In class | Let the app listen throughout class. Pause, resume, enlarge text or end the lesson. | Keep “In class now” and “My homework” in consistent positions. Update the concept after a complete thought and the homework only after assignment evidence. Display recording status, including microphone or network interruption. Offer the full transcript on demand. |
| Homework | Open the saved lesson and expand a question. | See the task, page, requirement and deadline. Play the assignment instruction or the related teaching example, with clip text. Rehearse an answer privately, mark complete, undo, and resume where you stopped. |

**Empty and final states.** Start with “Listening for homework” and an empty concept area. Silence creates no task. End stops the mic immediately, drains completed turns, and saves pending/failed processing visibly. Never label an unfinished save complete. Opening a saved lesson never requests the mic. Distinguish “No homework captured” from “Capture interrupted.” Provide a delete-lesson action with confirmation that also deletes its stored audio.

### F1 · Continuous lesson capture

Start capture once. Show a persistent status label and elapsed time. Pause must stop audio collection and transmission until resumed. Use the teacher’s original voice for both replay buttons. Preserve source timing across pauses and reconnections. Store recorded audio incrementally; avoid assuming an entire class fits in one upload or one memory buffer. Never fabricate content during gaps. If recording continues locally while transcription is disconnected, explicitly show that state.

### F2 · What is being taught

Display a short concept heading and one plain-language explanation grounded in the teacher’s words. Save the original segment and its transcript separately. When a new concept appears, update the existing live area; keep the earlier concept available for homework linking. Keep a reader’s selected clip, focus and scroll position stable during updates. A “Pause screen updates” control can hold the view while capture continues; make its meaning distinct from pausing the microphone.

### F3 · What is assigned

Extract subject, page, question or task, required/optional status, due wording, and supporting segment IDs. Keep “try this with your partner now” in class. Preserve meaningful qualifiers such as “choose one” or “show your working.” A later explicit correction patches only its target, preserving untouched values and completion state. Store source per changed field so the student can hear the correction. Repeated instructions and duplicate network events produce one task. Allow manual correction of a misheard field; label the edit and keep source playback.

Use the wording “next lesson” when spoken; infer no date from an unknown timetable. Missing due dates stay unset. If the scope of a verbal correction is ambiguous, preserve the last confirmed value and show a short “Check with teacher” cue with the relevant audio. A Friday deadline attached only to Q3 cannot silently become Q2’s deadline. Support tasks from unscripted subjects with arbitrary page and question numbers.

### F4 · At-home playback and practice

On each question, **Hear the instruction** plays the assigned-work evidence. Show **Hear the change** where a correction has its own segment. **Hear the explanation** plays a supported earlier example about the concept. Keep the two types of evidence distinct even when several turns mention the same keyword. Show the speaker’s transcribed words and play/pause/replay. Stop at the clip boundary. When no teaching example is supported, say so and omit the dead control. Optional answer rehearsal is a student-initiated voice note with private playback and discard; student speech never feeds classroom homework extraction. Required completion count excludes optional work.

## Mobbin research → Penpot design system → coded UI

**Codex must perform and document the design work.** Open actual Mobbin screens before choosing patterns. A preliminary web-screen search surfaced these candidates:

| Interaction | Reference to inspect | Design question |
|---|---|---|
| Recording | [Fireflies](https://mobbin.com/screens/f519c0d2-0551-4855-8c27-b353efbe7d85) and [VEED](https://mobbin.com/screens/e1b3d9d2-75ff-418e-a54b-3aea2c135f4e) | Can a student distinguish recording, paused and stopped at a glance? |
| Tasks | [Todoist](https://mobbin.com/screens/6c83da1c-f6be-4326-b0d7-2ddcfa14ae5b) | Where do the due date, optional label and completion action belong so the task text remains dominant? |
| Audio evidence | [Descript](https://mobbin.com/screens/b6ea2099-ac98-4570-a035-0f31b762a90b) | How should play state, clip text and duration relate inside a question? |

Record three observed patterns with source links, the specific decision each informed, and what was simplified for the student. Reference links above are search results, not claims that those screens have been visually audited. Use the accessible Mobbin connector or signed-in site. If an integration is blocked, record the blocker accurately and continue independent work.

**Penpot is the editable design source.** Create a ClassCue design file with three pages: Foundations, Components and Student flows. Define semantic tokens for canvas, surface, text, secondary text, action, focus, recording, caution and success. Define type scale, line height, space scale, radii and control sizes. Starting direction: warm paper background, dark ink, restrained blue for actions, one consistent typeface such as Atkinson Hyperlegible Next with system fallback. Use left alignment, generous spacing, strong headings and short lines. Start body text at 18 px with about 1.5 line height; offer larger sizes. Reserve the strongest emphasis for what the student has to do.

Build reusable Penpot components for recording controls/status, live concept, homework row, source clip player, due/optional labels, completion control, and clarification message. Include empty, active, updated, paused, expanded, completed, disabled and error variants where relevant. Prototype Start → Live → End → Homework → Play explanation. Create desktop and mobile frames for the three screens; at narrow width stack the two live areas in fixed order. Link to the Penpot file/frames in the repo and map tokens to CSS variables. Obtain access via the available Penpot MCP/plugin or Penpot UI. Record outstanding design work if access is unavailable; a local mockup alone does not fulfil the Penpot deliverable.

**Design acceptance:** Inspect the implemented app at 390 px and 1280 px, keyboard-only, and 200% zoom. Ensure visible focus, legible recording/optional states without colour, no clipped controls, accessible names and a touch target of roughly 44 px for core actions. Respect reduced motion. Screen readers should receive concise committed updates rather than every transcript fragment. Compare screenshots of live and homework screens against the corresponding Penpot frames. Remove decorative dashboards, filler badges, promotional copy and continuous animation competing with the lesson.

## Implementation contract

Reuse existing repo scaffolding. Suggested stack: TypeScript, React/Vite, a small server endpoint, OpenAI Realtime transcription and server-side structured extraction, IndexedDB for lesson data and audio, and Playwright for acceptance checks. Use the existing server-side OPENAI_API_KEY from classcue/.env. Keep the permanent key out of Vite variables, browser bundles, logs and commits. Use a backend-mediated session or current supported short-lived client credentials. Deploy the backend alongside the frontend and check the deployed origin can obtain mic permission.

**Data path:** Capture audio with one clock → transcribe → order final turns by source sequence → derive validated changes with evidence → atomically apply once → render stable cards. Use interim text for optional transcript display only. Keep a monotonic source timeline or per-chunk time map to align original audio. API response arrival time is unsuitable for replay offsets. Use playable audio blobs or a seekable recording plus a segment index; verify actual audio around both clip boundaries.

| Record | Minimum fields |
|---|---|
| Lesson | ID, subject, start time, state, recording chunks, capture gaps |
| Segment | Stable ID, source order, start/end offsets, transcript, audio reference |
| Concept | ID, heading, short explanation, teaching segment IDs |
| Homework item | Stable ID, task text, page, question, status, raw due wording, field provenance, linked concepts, completion |
| Change | Source ID, targeted item/fields, previous and new value, clarification status |

**Extraction instruction:** “Identify explicit teaching examples, classwork, homework and revisions. Return typed changes and segment IDs. Resolve an explicit correction to an existing item. Retain unstated fields. If the target is unclear, return a clarification. Link an earlier explanation only when it supports this particular question.” Validate schema, IDs and allowed operations on the server. Do not create a new task merely because the model paraphrased its title. Retry timeouts without duplicate changes. On quota, authentication, network or storage failure, preserve previously saved work and expose recovery.

## Demo pass Codex must run

Produce evidence from three distinct paths: replayable fixture, real OpenAI pipeline with controlled audio input, and the deployed app with a physical microphone when available. Label these accurately. A mock transcript or seeded screenshot cannot establish a live voice pass.

### Golden lesson — speak or record these five turns in order

| Turn | Teacher’s words | Expected observation |
|---|---|---|
| A | “Think of the puddle after the rain. Water at the surface changes into water vapour. That’s evaporation.” | A teaching card and playable source A. Zero homework. |
| B | “Try question one with your partner now. You have two minutes.” | Zero homework. |
| C | “For homework, do questions two and three on page thirty-two. For question three explain why the puddle disappears.” | One assignment, two required rows, page 32. Q3 links to A as teaching evidence and C as instruction. |
| D | “One change. Question two is optional. Only question three is due Friday.” | Same rows and IDs. Q2 optional, no deadline; Q3 required, due Friday. Changed fields cite D. |
| E | “Bring a ruler next lesson.” | Separate materials reminder with literal timing. No invented date or change to Q3. |

1. **Clean start.** From the landing screen start live capture with consent. Verify visible mic status. Run A–E through the actual app entry point. Watch C and D update before ending the lesson. Capture screenshots before and after D.
2. **Homework.** End, verify the mic releases, then reload. Open Q3. Play the instruction and hear C; play the change and hear D; play the explanation and hear A, ending before B. Check displayed transcript against what is audible. Record actual clip offsets. Q2 must not inherit the puddle example unless separately supported.
3. **Independence.** Rehearse and replay an answer, discard the rehearsal, then complete Q3. Refresh and verify completion persisted. Undo. Confirm the original lesson remains intact and required work count is correct.
4. **Novel live challenge.** Start a fresh lesson. Have a judge invent a subject, page and due day, then change one field. For example: “Read page seventeen for Monday”; “Actually, page seventy, same deadline.” Verify the same task now says 70, deadline Monday. No science content leaks into this session.
5. **Resilience and accessibility.** Deny microphone permission and recover. Pause capture, speak a distinctive phrase, resume and confirm the paused phrase was omitted. Replay a duplicate final event and simulate an out-of-order correction: one row ends with the latest spoken value. Test ambiguous scope, missing teaching evidence, and a saved lesson after network loss. Delete the sample lesson and check its audio is gone. Run keyboard/mobile/zoom checks.
6. **Judges’ one-minute video.** Show the teaching example, assignment, spoken correction, and earlier audio replay after reopening homework. Use a labelled sample for repeatable rehearsal; show genuine live input in the submitted proof. Keep an uncut live test available separately if feasible.

**Pass report:** In the repo, record build command/commit, browser, local or deployed URL, input mode, expected versus observed result for each check, screenshots and short screen recording with source playback audible. Time the interval between end of speech and visible committed change. Aim for a few seconds on venue Wi-Fi; report measured latency. Run build/type checks and automated acceptance tests. A physical mic check unavailable in a remote runner is an explicit outstanding check; still exercise the real service with an audio fixture. Record defects, fix recoverable failures, and rerun before marking a pass. A working fixture, a live OpenAI call, and a verified public deployment are separate claims.

## Build priority

Prove one spoken correction and one correct audio replay first while the design is being developed. Implement the two stable live areas, local persistence and homework view, then finish responsive and failure states. Defer optional polish before sacrificing either live test. Protect time for public deployment, the filmed run and submission by 20:45.

## References

[Dyslexia Association of Singapore classroom guidance](https://das.org.sg/learning-differently/supporting-these-learners/) · [British Dyslexia Association homework guidance](https://www.bdadyslexia.org.uk/advice/children/how-can-i-support-my-child/homework) · [OpenAI Realtime transcription](https://developers.openai.com/api/docs/guides/realtime-transcription) · [Penpot design systems](https://help.penpot.app/user-guide/design-systems/) · [Penpot MCP](https://help.penpot.app/mcp/)
