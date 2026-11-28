# ClassCue verification · 28 November 2026

**The released app passed the physical speaker-to-microphone lesson.** Q2 became optional without a deadline. Q3 retained its ID and gained Friday. A separate reminder said to bring a ruler next lesson. After End and reload, Q3 played the original assignment, correction and earlier evaporation explanation. All three microphone recordings matched their intended source at 1.00× speed. [Private ClassCue Site](https://classcue-lessons.maltoh12345.chatgpt.site) · [One-minute demo](evidence/repair/ClassCue-demo.mp4) · [Uncut demo](evidence/repair/ClassCue-live-uncut.mp4)

## Current release

Sites published source `e65848425e96dc3a33ea35665334a81a65c4a2e2` as `appgdep_6b0ac15b1d90819180c6f38db86b66cc`. The private deployment succeeded with environment revision 1. Chrome 158.0.8127.88 ran on Windows. The production build, TypeScript check and four reducer and validation tests passed. A scan found no runtime key in the generated browser or Worker files.

| Verification path | Observed result |
| --- | --- |
| Physical speakers and microphone on Sites | All five teacher turns passed in order. A taught evaporation, B created no homework, C created two required page-32 items, D updated the same rows, and E added the ruler. Both changed fields cited D. Only Q3 linked to A. End released the microphone. All three players reached their ends after reload. [Room run](evidence/repair/judging-room/run.json) · [Before D](evidence/repair/judging-room/before-correction.png) · [After D](evidence/repair/judging-room/after-correction.png) |
| Controlled audio through the deployed OpenAI service | 16 browser checks passed, including visible speech feedback, source-specific transcripts, private answer recording, replay and discard, completion after refresh, and undo. The scientific source comparisons identified A, C and D individually. [Student flow](evidence/repair/judging-live/run.json) · [Audio timing](evidence/repair/judging-live/clip-timing.json) |
| Labelled sample | 17 browser checks passed. After reopening Q3, the explanation, instruction and correction matched the original WAVs byte for byte. [Fixture run](evidence/repair/judging-fixture/run.json) |
| Fresh assignments | A new Ecology lesson changed page 49 to 75 and retained Sunday and its original ID. The subject, page numbers and day were chosen for this run. A later ambiguous spoken deadline left both tasks intact and produced a clarification. History separately changed 28 to 82 and retained Wednesday. [Novel challenge](evidence/repair/judging-challenge/run.json) · [History and recovery](evidence/repair/judging-fresh/run.json) |
| Recovery, editing and accessibility | The deployed app recovered from denied microphone access and network loss, ignored silence and the paused phrase, and retried saved audio. Confirmed deletion removed sample audio. Screen hold, source playback during updates, manual edits, keyboard navigation, 390 px controls and 200% zoom passed. [Recovery](evidence/repair/judging-fresh/run.json) · [Editing](evidence/repair/judging-edit/edit-and-hold.json) · [Accessibility](evidence/repair/judging-accessibility/run.json) |

## Powered by OpenAI judging evidence

ClassCue shows **Hearing speech** from the microphone signal before sending a request. In the controlled hosted run, the indicator appeared 151–204 ms after input began. It then showed **Transcribing with OpenAI** and **Checking lesson for updates**. OpenAI transcribed the recorded turn and extracted the homework change. The app applied it to the existing item and retained its evidence. The correction appeared 4.09 s after the last audible controlled speech. [Per-turn measurements](evidence/repair/judging-live/run.json) · [Voice feedback on screen](evidence/repair/judging-live/hearing-speech.jpg)

The room test played the teacher recordings through the Realtek speakers at a temporary 70% endpoint level with a gain-limited presentation. Chrome captured the Intel Smart Sound microphone array using native getUserMedia. The speaker and microphone had no digital connection. The test restored Windows volume and mute. Observations after physical speaker playback ended were A 3.79 s, B 2.79 s, C 3.73 s, D 4.40 s, E 3.14 s. These are single-run observations and include the browser’s polling interval. [Room timing](evidence/repair/judging-room/run.json)

Q2 retained `turn-4-i0` and Q3 retained `turn-4-i1`. The following measurements use the audio actually delivered to the reopened players. The comparison tested all five recordings and estimated playback speed independently of Chrome’s displayed rate. [Acoustic comparisons](evidence/repair/judging-room/clip-timing.json)

| Q3 action | Lesson source and time window | Actual player duration | Fitted speed | Audio correlation |
| --- | --- | ---: | ---: | ---: |
| Hear the explanation | turn-2 · 3.92–12.24 s | 8.32 s | 1.00× | 0.771 |
| Hear the instruction | turn-4 · 22.51–32.70 s | 10.19 s | 1.00× | 0.745 |
| Hear the change | turn-5 · 32.70–44.47 s | 11.77 s | 1.00× | 0.811 |

An earlier room run captured the entire assignment audio but transcribed only ten words. The revised server prompt asks for audible sentences after pauses. Reprocessing the identical recorded WAV produced 18 words, recovered the puddle instruction and linked Q3 to the earlier teaching turn. No expected lesson words or IDs were supplied to transcription. The recording path now reads the native track clock, preserves timing, and uses local speech detection to end turns. [Original missed clause](evidence/repair/release-room/run.json) · [Same-audio regression](evidence/repair/recorded-regression/run.json)

The one-minute film and the 85.58-second uncut recording show the deployed app with controlled microphone input. Their soundtracks use the teacher inputs and the actual blobs played by the browser, synchronized to input and playback events. The physical room evidence comes from its own run. [Recorded student flow](evidence/repair/judging-live/run.json)

## Earlier verification history

## Initial verified release

- Sites source commit `98fd0d5b1fd8272f3eadaa7f2c3ccb8be351d523`, deployment `appgdep_6b0aab262798819192aee3f235c9f48b`. Sites returned `succeeded` with production environment revision 1. The local parent Git repository had an unborn HEAD.
- Build command `npm run build` ran TypeScript checking, Vite and the Worker bundler. `npm test` passed all three reducer and validation tests. The build passed a byte-level check for accidental inclusion of the runtime key. The permanent credential lives in the server environment.
- Windows, Chrome 158.0.8127.88. The deployed browser used the private Site service credential strictly on that origin. Classroom input was controlled 24 kHz mono speech, played into a Web Audio input device. The app performed segmentation, WAV encoding, IndexedDB persistence, transcription, extraction and replay. [Hosted golden evidence](evidence/deployed-live/run.json) · [Hosted fresh and recovery evidence](evidence/deployed-fresh/run.json)

## What passed

| Path | Expected and observed |
| --- | --- |
| Labelled fixture | A taught evaporation. B created no homework. C created two required page-32 questions. D updated those exact IDs. Q2 became optional without a due date, Q3 stayed required and acquired Friday. E added a ruler reminder for “next lesson.” After reload, played A, C and D were byte-identical to the corresponding source WAVs. [Fixture results](evidence/fixture/run.json) |
| Local app and real OpenAI | The same golden lesson passed using controlled microphone audio. Q3's correction became visible 3.97 seconds after speech ended. The fresh history item changed from page 28 to 82 and retained Wednesday and its original ID. [Local browser proof](evidence/live/run.json) · [Eight direct service checks](evidence/service.json) |
| Deployed app and real OpenAI | Both golden and fresh lessons passed on the production origin. Q3 linked to A. Q2 had no explanation link. After End released the mic tracks, Q3 reopened and played C, D and A. The student recorded, played and discarded a private answer, then completed, refreshed and undid Q3. [Before correction](evidence/deployed-live/before-correction.png) · [After correction](evidence/deployed-live/after-correction.png) · [Reopened homework](evidence/deployed-live/homework-desktop.png) |
| Resilience | On the deployed origin, simulated denial recovered on a second Start, silence produced zero work, the paused phrase was omitted, and the fresh history lesson contained no science items. Simulated network loss preserved existing work and pending audio across reload. Retry processed that audio. Confirmed sample deletion removed both the lesson and its associated blobs. [Hosted recovery log](evidence/deployed-fresh/run.json) |
| Ordering, ambiguity and edits | Reversed delivery committed in capture order. Replayed final events left stable IDs and completion intact. An ambiguous deadline against two music assignments produced a clarification via real OpenAI extraction. A manual field edit retained source playback. Held screen updates resumed correctly. [Reducer tests](acceptance/order.test.mjs) · [Live clarification](evidence/ambiguous.json) · [Manual edit and hold](evidence/fixture/edit-and-hold.json) |
| Accessibility and design | Keyboard-only flow, visible focus, native Chrome 200% zoom and a 390 px viewport passed locally. Mobile and desktop screenshots were compared with the editable Penpot frames. The review moved task titles above metadata. [Accessibility checks](evidence/accessibility/run.json) · [Design and Mobbin references](DESIGN.md) |

## Hosted timing and audio boundaries

Speech-end to visible committed update on the test network was 3.54 s for A, 3.22 s for B, 3.57 s for C, **3.76 s for D**, and 3.11 s for E. The source offsets below use the lesson's captured-audio clock.

| Q3 playback | Source window | Player ended at | Match to original input |
| --- | --- | --- | --- |
| Hear the explanation · A | 0.597–9.216 s | 8.619 s | 0.980 |
| Hear the instruction · C | 19.371–28.587 s | 9.216 s | 0.988 |
| Hear the change · D | 30.976–38.656 s | 7.680 s | 0.983 |

B starts at 11.435 s. A finishes before B. Audio-envelope comparison against all five teacher inputs identified the expected original for each actual played blob. [Comparison results](evidence/deployed-live/playback-comparison.json)

## Initial device check

A separate Chrome probe found three audio inputs. The deployed origin permitted microphone use, and Chrome opened and immediately released the selected device. The golden and fresh automated passes above use controlled input. The consented physical follow-up is recorded below. Performance at classroom distance and on venue Wi-Fi remains unmeasured.

[One-minute demo](evidence/ClassCue-demo.mp4) · [Uncut live-service run](evidence/ClassCue-live-uncut.mp4) · [Local test details and reproduction](DEMO.md)


## Redesign and physical follow-up

The lesson library now pairs a start form with an illustrated evaporation lesson. The live layout uses a dark recording strip, mint teaching panel and ruled homework rows. Three new Mobbin references informed the lesson covers. Penpot includes eight editable editorial frames with ten verified prototype actions across desktop and mobile. [Mobbin research and Penpot links](DESIGN.md) · [Before and after](evidence/redesign/comparison.png)

The redesigned fixture passed all 16 browser checks, including completion, undo, private practice and byte-identical source playback. Keyboard-only navigation, visible focus, 390 px targets and native 200% Chrome zoom passed. A separate controlled browser run on Sites passed the golden lesson and another passed the fresh history challenge, pause, retry and deletion. The redesign recording preserves the earlier hosted run’s short correction clip. The follow-up release moved microphone PCM collection onto the audio rendering thread. [Fixture](evidence/redesign/run.json) · [Hosted golden](evidence/redesign/hosted-live/run.json) · [Hosted fresh](evidence/redesign/hosted-fresh/run.json) · [Recording caveat](evidence/redesign/MEDIA.md)

### Physical test setup

With room consent, Windows SoundPlayer played the five teacher WAVs through the Realtek speakers. The published app in Chrome 158 obtained the Intel Smart Sound microphone array through native getUserMedia. The test used a disposable browser profile and restored the prior Windows speaker mute and volume after each run. No raw room recording is included in this report.

The first run discovered the default speaker was muted. Unmuting it at 45% still produced no homework with the old capture settings. A separate one-turn diagnostic with processing disabled heard “vapor” and “evaporation” but ended at the maximum chunk length. Ambient-noise detection on the next release passed A (teaching) and B (classwork) but missed C. An extraction failure left later audio queued. [Muted run](evidence/physical/muted-attempt.json) · [Unmuted original](evidence/physical/default-aec-attempt.json) · [Diagnostic](evidence/physical/diagnostic.json) · [Intermediate room run](evidence/physical/room-adjustment.json)
### Earlier redesigned release and room result

Release `269e412d4192b9a8f022790a374ae8b8a7a5170c` is live in private Sites deployment `appgdep_6b0ab114311881918fc031e180a99b0c`. Build and type checking passed. All four ordering and validation tests passed, including an unknown-target clarification that allows an independent assignment to proceed.

The physical run began at 18:47 Singapore time. The speaker was temporarily set to 55%. Chrome reported echo cancellation off and noise suppression on. All five transcription requests and all five extraction requests returned HTTP 200. The microphone released on End, the lesson reopened after reload, and the speaker returned to its original settings. The production cover image also loaded. [Physical run evidence](evidence/physical/run.json)

| Physical check | Observed on the deployed app | Result |
| --- | --- | --- |
| A · Teaching | Showed evaporation with zero homework. | Passed |
| B · Partner exercise | Heard the classwork turn and kept the list empty. | Passed |
| C · Assignment | Created required Q2 and Q3 on page 32. Q3 had no teaching-example link. | Assignment passed; evidence link failed |
| D · Spoken correction | Q2 changed to optional on `turn-3-i0` with no deadline. Q3 retained `turn-3-i1` and remained required. Its Friday deadline was missing. | Partial |
| E · Materials | No separate ruler reminder with “next lesson” appeared during capture. | Failed |
| Reopen Q3 and replay A | Q3 reopened and retained its instruction source. The saved item had no linked explanation to play. | Failed |

Four room clips reached the 22-second capture limit. The fifth lasted 21.59 seconds. The correction transcript contained four words, including “Question” and “optional.” The run established a spoken update to an existing item. It did not establish complete room transcription or question-specific explanation replay. The earlier controlled-input checks remain documented separately.

### Controlled comparison on that earlier release

Chrome passed all 14 golden UI checks and all eight fresh-assignment and recovery checks with controlled audio at the microphone boundary. Q2 retained its ID, Q3 received Friday, and the correction appeared 5.31 seconds after speech ended. Reopening Q3 played the earlier explanation A. Comparing the actual playback blobs against the original input at normal speed gave correlations of 0.979 for A and 0.990 for C. The correction player ended after 5.931 s for a 6.700 s input WAV. D failed the original-speed acoustic check. The UI assertions and the acoustic assertion measure different outcomes. [Golden browser log](evidence/redesign/final-controlled/run.json) · [Fresh and recovery log](evidence/redesign/final-fresh/run.json) · [Media verification](evidence/redesign/MEDIA.md)
A final HTTPS fetch of the production D fixture returned 321,622 bytes. Its SHA-256 matched the repository and packaged Worker fixture (`dbd4a99e8300df280b3416c1297cf341b2ce9e91f094f37a514527baa59aad13`). The timing discrepancy remains unresolved.
