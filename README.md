# ClassCue

ClassCue records a lesson with the teacher’s permission, turns spoken assignments and corrections into locally saved homework, and replays the original instruction, change or earlier example. The sample lesson works without an API call.

## How ClassCue uses OpenAI

ClassCue helps students with dyslexia keep track of homework when a teacher changes an instruction out loud. Two server-side OpenAI calls turn each recorded speech turn into an update the student can check.

1. **Transcribe the teacher.** The browser detects speech locally and sends a short WAV to `/api/transcribe`. The server calls OpenAI’s Audio Transcriptions API with `gpt-4o-transcribe` to capture the teacher’s wording, including numbers and instructions after a pause.
2. **Interpret the change in context.** At `/api/extract`, the server sends the transcript, existing homework IDs and earlier teaching concepts to `gpt-4.1` through the Responses API. Structured Outputs return a teaching example, assignment, correction or clarification. The app validates those operations and applies them in spoken order.

For example, “Question two is optional. Only question three is due Friday” updates two existing rows. When a student reopens Q3, ClassCue follows its source link and plays the teacher’s original recording at its original speed. Private answer rehearsal stays in the browser. [Server implementation](server/api.mjs) · [Verified demo results](TEST-REPORT.md)

## Run

Use Node 24 LTS and Chrome. In this directory run:

```sh
npm ci
npm run dev
```

Open the loopback URL printed by Vite (normally http://127.0.0.1:5173). For a production build and local preview, run `npm run build` then `npm run preview` with the development server stopped. Both commands serve the same backend routes. The server reads `OPENAI_API_KEY` from the local environment or ignored `.env`. The deployed Worker uses a private Sites runtime secret.

[Hosted ClassCue](https://classcue-lessons.maltoh12345.chatgpt.site) · [Editable Penpot student flows](https://design.penpot.app/#/workspace?file-id=7d3e61e0-34c6-81f6-8009-03a9d1b3bb88&page-id=bb8e09d2-87f6-8047-8009-03abb608bd0d) · [Design research and comparisons](DESIGN.md) · [Demo report](DEMO.md) · [Deployment and verification](TEST-REPORT.md) · [59-second captioned demo](evidence/ClassCue-59s.mp4)

## Student flow

1. Choose **Start lesson** and allow microphone access. **Open sample lesson** starts a labelled fixture that advances with **Next turn**.
2. **In class now** shows the latest teaching example. **My homework** updates when a turn supplies assignment evidence. Expand a task to inspect its sources. **Pause microphone** releases the input device. **Pause screen updates** lets the student keep reading during capture.
3. Choose **End lesson** to stop collection and drain the queue. Reopen a lesson in **Saved lessons**. Expand a task to hear, edit, practise, mark complete or undo. Deleting a lesson also deletes its audio and private answer recordings.

## Data and service path

ClassCue reads timestamped PCM directly from the microphone track on supported browsers and uses an AudioWorklet at the device rate as a fallback. A local WebRTC speech detector uses short frames to find speech. Each saved turn includes a lead-in and ends after a pause or at the 22-second limit. The browser stores the audio and its lesson offsets together in IndexedDB. It uploads the same WAV to the same-origin transcription endpoint, then sends the transcript for schema-constrained extraction. The server uses OpenAI audio transcription and the Responses API. Stable item IDs, field sources and revisions survive reloads. Reopening a clip plays the stored voice at its original speed. Answer rehearsal uses a separate local recorder. The public sample audio is synthesized for testing.

The capture pipeline uses bounded HTTP transcription requests. Speech, silence thresholds, language, microphone quality and model variability can affect turn boundaries and attribution. Audio remains on the browser’s origin and is also sent to OpenAI for transcription. Browser data removal also removes saved lessons.

## Verify

Run `npm test` for ordering, duplicate delivery, provenance and clarification checks. With the app running and Google Chrome installed, set `CLASSCUE_URL` to its loopback URL, then run `npm run test:fixture`, `npm run test:live`, `node acceptance/service.mjs` and `node acceptance/resilience.mjs`. The live runs consume OpenAI API usage. In PowerShell, for example, use `$env:CLASSCUE_URL = 'http://127.0.0.1:5173'`. Fixture and live results are written to separate evidence directories.

The local speech detector uses WebRTC VAD. [Third-party notice](THIRD-PARTY-NOTICES.md)
