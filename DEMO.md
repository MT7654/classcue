# ClassCue demo and acceptance evidence

The [59-second captioned judging film](evidence/ClassCue-59s.mp4) opens with the problem for students with dyslexia, then follows the assignment, spoken correction, ruler reminder and saved explanation. The [editable Remotion composition](demo-film/index.jsx) contains the scene timings and burned-in captions. Run `npm ci` and `npm run studio` in `demo-film` to edit it, or `npm run render` to export it. The teacher clips come from the controlled demo and the actual reopened player.

The [one-minute recording](evidence/repair/ClassCue-demo.mp4) shows the deployed app receiving controlled speech, displaying an assignment and applying a later correction. The saved question replays its earlier teaching example. The soundtrack uses the actual input WAVs and the exact media delivered to the browser’s audio player. The video is edited from a Chromium DevTools screencast. [Uncut browser recording](evidence/repair/ClassCue-live-uncut.mp4) · [Current physical microphone results](TEST-REPORT.md)

## One-minute judging walkthrough

| Film time | What the judge can see or hear |
| --- | --- |
| 0:00–0:10 | Start a lesson and hear the teacher explain evaporation. The recording strip responds as the teacher speaks. |
| 0:10–0:29 | The teacher assigns two questions, then changes one requirement and one deadline. The same rows now show Q2 optional and Q3 due Friday. The edit appears 4.1 seconds after the controlled speech ends. |
| 0:29–0:34 | The teacher asks students to bring a ruler next lesson. End capture and reopen the homework. |
| 0:34–1:00 | Q3 plays the earlier explanation, the instruction and the correction. The student can rehearse privately and mark the task complete. |

The deployed physical test measured 4.4 seconds from the end of the speaker playback to the corrected homework. The newly generated Ecology challenge changed page 49 to 75, kept Sunday, and asked for clarification when a later deadline could refer to either of two tasks. [Physical test](evidence/repair/judging-room/run.json) · [Novel voice challenge](evidence/repair/judging-challenge/run.json)

## Initial local test conditions

- Windows, Chrome 158.0.8127.88 and Playwright 1.62.1. Local production build with `npm run build`. Direct endpoint checks used port 5183. The recorded golden run used `npm run preview -- --port 5184`. Network recovery used the local development server on port 5181. Base Git checkout has no HEAD commit.
- Golden lesson A–E used 24 kHz mono PCM generated with the Windows Zira voice. In the browser live run, a Web Audio input stream supplied those actual samples to the microphone boundary. The production capture, voice activity detection, WAV encoding, local persistence, HTTP endpoints, OpenAI transcription and structured extraction all ran. Only input-device acquisition was substituted. The direct service run sent the WAVs to the same two HTTP endpoints.
- The repeatable sample uses authored transcripts and operations with real source recordings. It requires no OpenAI call. The independent fresh assignment used history homework on page 28, due Wednesday, revised to page 82. It was prepared for this test. A judge can choose different wording at the venue.
- The original local recording used controlled audio at the microphone boundary. On the current release, the deployed app also passed all five turns through the real speakers and microphone, followed by reopening and playing the original three sources. [Room evidence](evidence/repair/judging-room/run.json)

## Expected and observed

| Check | Fixture browser | Real OpenAI |
| --- | --- | --- |
| A teaches evaporation and B remains partner classwork. Both leave the homework list empty. | Passed. | Passed through the browser and both HTTP endpoints. |
| C assigns Q2 and Q3 on page 32. Only the specific Q3 explanation links to A. | Passed. | Passed. |
| D patches the existing IDs. Q2 becomes optional with no deadline. Q3 stays required and is due Friday. | Passed. | Passed. Changed-field provenance identifies the correction. |
| E adds a separate materials reminder and retains “next lesson”. | Passed. | Passed through the browser and HTTP endpoints. |
| Reload and open Q3. Instruction, correction and explanation play C, D and A at their own boundaries. | All three played through the browser to their natural ends. Their media bytes exactly matched the individual source files. | All three saved blobs played to completion. Acoustic comparison verifies each against its own source. |
| Record, play and discard a private answer. Complete Q3, reload and undo. | Passed. | Passed in the live browser run. |
| Fresh history assignment retains Wednesday, previous ID and no science content after changing page 28 to 82. | Independent of the science sample. | Passed through both service endpoints and the controlled microphone browser flow. |
| Denied microphone, silence, pause and recovery. | — | Denial displayed the recovery action. A second Start captured successfully. Silence produced zero turns and the paused “purple ukulele” phrase was absent after resume. |
| Network failure, previously saved work and retry. | — | Forced a failed transcription request. The reloaded lesson retained the confirmed assignment. Retry processed the original saved audio successfully after the connection returned. |
| Missing teaching evidence and deletion. | Sample deletion removed its lesson and IndexedDB audio keys. | The fresh history task displayed the missing-example message and omitted its play button. |
| Keyboard, 390 px, 1280 px and 200% zoom. | Completed the primary journey by Tab and Enter, including playing A. Native Chrome 200% zoom fit. Visible mobile homework controls met the minimum size checked. | See screenshots. |

The before-and-after screenshots show the two existing rows around the correction. The small and large views cover both the live lesson and reopened homework. [Before correction](evidence/live/before-correction.png) · [After correction](evidence/live/after-correction.png) · [390 px live](evidence/live/live-mobile.png) · [390 px homework](evidence/live/homework-mobile.png) · [Desktop homework](evidence/live/homework-desktop.png) · [Native zoom](evidence/accessibility/200-percent.png)

The detailed records contain source transcription, stable item IDs, field provenance, segment clocks, playback duration and exact checks. The acoustic comparison uses 10 ms RMS envelopes from the played source against all five reference recordings, aligning leading capture padding. This checks the audible signal independently of transcript labels. [Fixture](evidence/fixture/run.json) · [Live browser](evidence/live/run.json) · [Live acoustic comparisons](evidence/live/acoustic.json) · [Direct OpenAI calls](evidence/service.json) · [Failure recovery and fresh assignment](evidence/resilience/run.json) · [Accessibility](evidence/accessibility/run.json)

## Capture timing and defects found

The live lesson clock placed A at 0.171–8.704 s, C at 19.371–28.587 s and D at 30.464–38.229 s. Reopening Q3 played 8.533 s of A, 9.216 s of C and 7.765 s of D. A ended 2.389 s before B began. Each clip’s strongest acoustic match was its expected source (A 0.978, C 0.982, D 0.984).

The last audible sample above the test threshold to the browser’s committed DOM update measured 3.77 s for A, 3.69 s for B’s transcript, 3.26 s for C, 3.97 s for D and 3.02 s for E. These timings were measured on the runner’s network. Venue Wi-Fi performance remains unmeasured.

Earlier runs exposed a sentence-splitting silence timeout, invented deadlines, incorrect number formatting, classwork being captured as homework, and an extraction failure when the model placed a materials reminder in the wrong field. The pass results above refer to reruns after revisions, with the local origins recorded in each evidence file. A fixture check also verified manual edits preserve correction playback, a held view catches up on resume, and incoming turns preserve the selected player. [Manual edit and screen hold](evidence/fixture/edit-and-hold.json)

## Reproduce

Set `CLASSCUE_URL` to the preview origin. The browser checks require Chrome and Playwright. Run `npm ci` to install the declared Playwright dependency. The recorded run selected the bundled Playwright using `PLAYWRIGHT_PATH`. Node 24 supports running the TypeScript reducer directly for the HTTP test.

```sh
node acceptance/student.mjs
node acceptance/student.mjs --live
node acceptance/service.mjs
node acceptance/resilience.mjs
node acceptance/accessibility.mjs
node acceptance/manual-edit.mjs
```

The browser checks create fresh, disposable profiles. The sample and live runs write screen frames to the system temporary directory and selected evidence to the repository. Encoding requires Python with NumPy and Pillow, and FFmpeg. Set `FFMPEG` or provide it on PATH, then run `python acceptance/film.py` after both browser captures. Test output contains synthetic classroom content. No test needs to print or inspect the runtime key.
