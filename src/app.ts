import {
  newLesson,
  apply,
  outstanding,
  type Lesson,
  type Item,
  type Segment,
  type Op,
  type Fields,
} from "./model";
import * as db from "./storage";
import { microphone } from "./capture";
import { words, sampleOps } from "./sample";

const root = document.querySelector<HTMLElement>("#app")!;
const live = document.querySelector<HTMLElement>("#announce")!;
const $ = (s: string) => root.querySelector<HTMLElement>(s);
const escape = (x: unknown) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
const btn = (action: string, label: string, kind = "", id = "") =>
  `<button type="button" class="${kind}" data-action="${action}" data-id="${escape(id)}">${label}</button>`;
let lesson: Lesson | undefined,
  view: "home" | "live" | "work" = "home",
  mic: Awaited<ReturnType<typeof microphone>> | undefined;
let cursor = 0,
  hearingSpeech = false,
  held = false,
  paused = false,
  ending = false,
  interactions = Promise.resolve(),
  queue = Promise.resolve(),
  clipUrl = "",
  activeClip = "",
  practice: MediaRecorder | undefined,
  practiceSaving = Promise.resolve();
let notice = "",
  startTime = 0;
function announce(s: string) {
  live.textContent = s;
}
function error(e: unknown) {
  notice = e instanceof Error ? e.message : String(e);
  announce(notice);
  const el = $("#notice");
  if (el) el.textContent = notice;
}
function clearPlayer() {
  const a = root.querySelector<HTMLAudioElement>("#clip audio");
  a?.pause();
  if (a && mic) void mic.setPlayback(false);
  if (clipUrl) URL.revokeObjectURL(clipUrl);
  clipUrl = "";
  activeClip = "";
  $("#clip")?.remove();
}
function stopPractice() {
  if (practice?.state === "recording") {
    practice.stop();
    practice.stream.getTracks().forEach((t) => t.stop());
  }
}
const title = (l: Lesson) => escape(l.subject);
const date = (l: Lesson) =>
  new Date(l.started).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const fmt = (v: number) =>
  Math.floor(v / 60) + ":" + String(Math.floor(v % 60)).padStart(2, "0");
const missing = (l: Lesson) => l.segments.filter((s) => s.status !== "done");
const meta = (i: Item) =>
  [
    i.question ? "Question " + escape(i.question) : "",
    i.page ? "Page " + escape(i.page) : "",
    i.requirement === "material"
      ? "Materials reminder"
      : i.requirement === "optional"
        ? "Optional"
        : "Required",
    i.due ? "Due " + escape(i.due) : "",
  ]
    .filter(Boolean)
    .join(' <span aria-hidden="true">·</span> ');
async function home() {
  clearPlayer();
  stopPractice();
  view = "home";
  lesson = undefined;
  notice = "";
  const list = (await db.lessons()).sort((a, b) => b.started - a.started);
  const saved = list.map((l) => {
    const ink = Array.from(l.subject).reduce((hash, c) => hash + c.codePointAt(0)!, 0) % 4;
    return `<article class="saved-row">
      <span aria-hidden="true" class="book-cover cover-${ink} ${l.sample ? "sample-cover" : ""}"></span>
      <div><h3>${title(l)}</h3><p>${date(l)} · ${l.sample ? "Sample · " : ""}${l.state !== "saved" ? "Capture interrupted · " : ""}${missing(l).length ? "Processing pending · " : ""}${outstanding(l)} required remaining</p></div>
      ${btn("open", "Open lesson", "", l.id)}${btn("delete", "Delete", "quiet", l.id)}
    </article>`;
  }).join("");
  root.innerHTML = `
    <div class="intro library-heading"><h1>Lessons</h1><time>${escape(new Intl.DateTimeFormat(undefined,{weekday:"short",day:"numeric",month:"long"}).format(new Date()))}</time></div>
    <div class="landing">
      <section class="start panel">
        <div class="record-heading"><span class="mic-tile" aria-hidden="true"><i></i></span><h2>Start a lesson</h2></div>
        <p>With your teacher’s permission, record the lesson to keep homework and its explanation together.</p>
        <label for="subject">Subject <small>(optional)</small></label>
        <input id="subject" maxlength="90" placeholder="e.g. Science">
        ${btn("start","Start lesson","primary")}
        <p class="fine privacy">Speech is sent to OpenAI. Lesson audio is saved on this device.</p>
        <p id="notice" role="status"></p>
      </section>
      <section class="sample panel">
        <div class="art-cover"><img src="/art/evaporation.jpg" alt="" width="1200" height="800"><span class="cover-label">Sample lesson</span></div>
        <div class="sample-content"><div><p class="subject-tag">Science</p><h2>Evaporation</h2></div>
        <p>Follow a spoken homework correction, one turn at a time.</p>
        ${btn("sample","Open sample lesson","sample-link")}</div>
      </section>
    </div>
    <section class="saved"><header><h2>Saved lessons</h2><span class="total" aria-label="${list.length} saved lessons">${list.length}</span></header>
    ${saved || '<div class="empty-shelf"><span class="notebook-icon" aria-hidden="true"></span><p>Your saved lessons will appear here.</p></div>'}</section>`;
}
function status() {
  const l = lesson;
  if (!l) return;
  const el = $("#state");
  if (el) el.dataset.mode = l.sample ? "sample" : mic ? "recording" : "paused";
  if (el)
    el.textContent = ending
      ? "Finishing lesson…"
      : l.sample
        ? "Sample lesson"
        : paused
          ? "Microphone paused"
          : mic
            ? "Recording"
            : "Microphone stopped";
  const time = $("#time");
  if (time)
    time.textContent = fmt(
      l.sample ? cursor : cursor + (mic ? (Date.now() - startTime) / 1000 : 0),
    );
  const pipeline = $("#pipeline");
  if (pipeline) {
    const pending = missing(l)[0];
    let message = "";
    if (pending?.status === "failed") message = "Audio saved · processing interrupted";
    else if (mic && hearingSpeech) message = "Hearing speech";
    else if (pending) message = pending.text ? "Checking lesson for updates" : "Transcribing with OpenAI";
    else if (mic && !ending) message = "Listening for speech";
    if (pipeline.textContent !== message) pipeline.textContent = message;
  }
}
setInterval(status, 500);
function shell() {
  const l = lesson!;
  const isLive = view === "live";
  root.innerHTML = `<div class="intro">${!isLive ? btn("home", "← Lessons", "back") : ""}<p class="eyeline">${l.sample ? "Sample · " : ""}${date(l)}</p><h1>${title(l)}</h1></div>${isLive ? `<section class="recordbar"><div><strong id="state"></strong> <time id="time"></time><small id="pipeline"></small></div><div class="tools">${l.sample ? btn("next", "Next turn", "primary") : btn("mic", "Pause microphone")}${btn("end", "End lesson", "dark")}</div></section>` : ""}<p id="notice" role="status"></p><div class="${isLive ? "live-grid" : "work-grid"}">${isLive ? `<section class="panel concept"><header><span class="panel-icon">≋</span><h2>In class now</h2></header><div id="concept"></div>${btn("hold", "Pause screen updates", "quiet")}</section>` : ""}<section class="panel"><header><span class="panel-icon">☑</span><h2>My homework</h2></header><p id="count" class="fine"></p><div id="items"></div><div id="notes"></div></section></div><div id="recovery"></div><details class="transcript"><summary>Lesson transcript</summary><div id="transcript"></div></details>`;
  redraw();
  status();
}
function rowContent(i: Item) {
  return `<div class="task-line"><button type="button" class="task-title" data-action="expand" data-id="${i.id}" aria-expanded="false">${escape(i.task)} <span aria-hidden="true">⌄</span></button><div class="task-meta">${meta(i)}</div></div><div class="detail" hidden></div>`;
}
function detail(i: Item) {
  const l = lesson!,
    c = l.concepts.find((c) => c.id === i.concept);
  return `<div class="clip-tools">${btn("play", "Hear the instruction", "", i.instruction)}${i.changes.map((s) => btn("play", "Hear the change", "", s)).join("")}${c ? btn("play", "Hear the explanation", "", c.segment) : '<p class="fine">No linked teaching example.</p>'}</div><div class="clip-slot"></div>${view === "work" ? `<div class="tools">${btn("done", i.done ? "Undo completion" : "Mark complete", "primary", i.id)}${btn("practice", "Record answer", "", i.id)}<span class="note-tools"></span></div>` : ""}${btn("edit", "Edit homework", "quiet", i.id)}${i.manual.length ? `<small>Edited by you · ${escape(i.manual.join(", "))}</small>` : ""}`;
}
async function showNote(el: HTMLElement, i: Item, l: Lesson) {
  const data = await db.audio(l, "note-" + i.id);
  const tools = el.querySelector(".note-tools");
  if (tools)
    tools.innerHTML = data
      ? btn("play", "Play answer", "", "note-" + i.id) +
        btn("discard", "Discard answer", "quiet", i.id)
      : "";
}
function expand(i: Item, open: boolean) {
  const l = lesson!,
    row = document.getElementById("row-" + i.id)!,
    box = row.querySelector<HTMLElement>(".detail")!,
    toggle = row.querySelector("button")!;
  box.hidden = !open;
  toggle.setAttribute("aria-expanded", String(open));
  if (open) {
    box.innerHTML = detail(i);
    void showNote(box, i, l).catch(error);
  } else {
    if (box.querySelector("#clip")) clearPlayer();
    box.innerHTML = "";
  }
}
function redraw() {
  const l = lesson;
  if (!l) return;
  status();
  if (held && view === "live") return;
  const c = l.concepts.at(-1),
    area = $("#concept");
  if (area && area.dataset.id !== (c?.id ?? "empty")) {
    area.dataset.id = c?.id ?? "empty";
    area.innerHTML = c
      ? `<h3>${escape(c.title)}</h3><p>${escape(c.explanation)}</p>${btn("play", "Hear teaching clip", "", c.segment)}<div class="clip-slot"></div>`
      : '<p class="fine">Waiting for a teaching example.</p>';
  }
  $("#count")!.textContent = l.items.length
    ? outstanding(l) + " required remaining"
    : "";
  const list = $("#items")!;
  if (!l.items.length)
    list.innerHTML = `<p class="empty">${view === "live" ? "Listening for homework" : l.state === "interrupted" || missing(l).length ? "Capture interrupted" : "No homework captured"}</p>`;
  else list.querySelector(".empty")?.remove();
  for (const item of l.items) {
    let el = document.getElementById("row-" + item.id);
    if (!el) {
      el = document.createElement("article");
      el.id = "row-" + item.id;
      el.className = "task";
      el.innerHTML = rowContent(item);
      list.append(el);
      if (view === "work" && l.opened === item.id) expand(item, true);
    }
    el.classList.toggle("completed", item.done);
    el.querySelector(".task-meta")!.innerHTML =
      (item.done ? "Completed · " : "") + meta(item);
    const toggle = el.querySelector(".task-title")!;
    toggle.firstChild!.textContent = item.task + " ";
    const panel = el.querySelector<HTMLElement>(".detail")!;
    if (!panel.hidden) {
      const controls = panel.querySelector(".clip-tools")!;
      const scratch = document.createElement("div");
      scratch.innerHTML = detail(item);
      controls.innerHTML = scratch.querySelector(".clip-tools")!.innerHTML;
    }
  }
  $("#notes")!.innerHTML = l.notes
    .map(
      (n) =>
        `<aside><strong>Check with teacher</strong><p>${escape(n.message)}</p>${btn("play", "Hear clarification", "", n.source)}<div class="clip-slot"></div></aside>`,
    )
    .join("");
  $("#transcript")!.innerHTML =
    l.segments
      .map(
        (s) =>
          `<p><b>${fmt(s.start)}</b> ${escape(s.text || s.error || "Processing recording…")}</p>`,
      )
      .join("") +
    l.gaps
      .map((g) => `<p><b>${fmt(g.time)}</b> ${escape(g.reason)}</p>`)
      .join("");
  $("#recovery")!.innerHTML =
    missing(l).some((s) => s.status === "failed") ||
    (view === "work" && missing(l).length)
      ? `<aside>Saved audio needs processing. ${escape(missing(l)[0]?.error || "")} ${btn("retry", "Retry processing")}</aside>`
      : "";
  if (l.sample && l.segments.length === 5) {
    const b = root.querySelector<HTMLButtonElement>('[data-action="next"]');
    if (b) b.disabled = true;
  }
}
async function post(path: string, body: BodyInit, mime: string) {
  const r = await fetch("/api/" + path, {
    method: "POST",
    body,
    headers: { "Content-Type": mime },
    signal: AbortSignal.timeout(65000),
  });
  if (!r.ok) {
    const info = await r.json().catch(() => ({}));
    throw Error(info.error || "Network interrupted. Retry the saved audio.");
  }
  return r.json();
}
function enqueue(l: Lesson, savedCount = l.segments.length) {
  queue = queue
    .then(async () => {
      for (const s of l.segments.slice(0, savedCount)) {
        if (s.status === "done") continue;
        if (s.status === "failed") break;
        try {
          if (!s.text) {
            const blob = await db.audio(l, s.id);
            if (!blob) throw Error("Audio unavailable on this device");
            s.text = (await post("transcribe", blob, "audio/wav")).text;
            if (l === lesson) status();
            await db.save(l);
          }
          const ops: Op[] = s.text.trim()
            ? (
                await post(
                  "extract",
                  JSON.stringify({
                    source: s.id,
                    text: s.text,
                    items: l.items,
                    concepts: l.concepts,
                  }),
                  "application/json",
                )
              ).ops
            : [];
          apply(l, s, ops);
          await db.save(l);
          if (ops.length) announce("Lesson updated");
        } catch (e) {
          s.status = "failed";
          s.error = e instanceof Error ? e.message : "Processing failed";
          await db.save(l);
          break;
        } finally {
          if (l === lesson) redraw();
        }
      }
    })
    .catch(error);
  return queue;
}
let storing = Promise.resolve();
function capture(l: Lesson) {
  return microphone(
    cursor,
    (blob, start, end) => {
      const s: Segment = {
        id: "turn-" + (l.segments.length + 1),
        start,
        end,
        text: "",
        status: "pending",
      };
      l.segments.push(s);
      const savedCount = l.segments.length;
      storing = storing
        .then(async () => {
          await db.save(l, s.id, blob);
          enqueue(l, savedCount);
          if (lesson === l) status();
        })
        .catch((e) => {
          s.status = "failed";
          s.error = "Device storage failed";
          error(e);
        });
    },
    () => {
      pause(true);
      error(Error("Microphone interrupted. Resume to continue."));
    },
    (speaking) => {
      hearingSpeech = speaking;
      if (lesson === l) status();
    },
  );
}
function pause(interrupted = false) {
  if (!lesson) return;
  if (mic) {
    cursor = mic.stop();
    mic = undefined;
  }
  paused = true;
  lesson.gaps.push({
    time: cursor,
    reason: interrupted ? "Microphone interrupted" : "Microphone paused",
  });
  void db.save(lesson).catch(error);
  const b = $('[data-action="mic"]');
  if (b) b.textContent = "Resume microphone";
  status();
}
async function start(sample: boolean) {
  const l = newLesson(
    sample
      ? "Science"
      : (document.querySelector<HTMLInputElement>("#subject")?.value ?? ""),
    sample,
  );
  cursor = 0;
  hearingSpeech = false;
  held = false;
  paused = false;
  ending = false;
  notice = "";
  if (!sample) {
    try {
      mic = await capture(l);
      startTime = Date.now();
    } catch {
      throw Error(
        "Microphone unavailable. Allow microphone access in browser settings, then choose Start lesson again.",
      );
    }
  }
  lesson = l;
  view = "live";
  try {
    await db.save(l);
  } catch (e) {
    mic?.stop();
    mic = undefined;
    lesson = undefined;
    view = "home";
    throw e;
  }
  shell();
  announce(sample ? "Sample lesson opened" : "Recording started");
}
async function next(l: Lesson) {
  const n = l.segments.length;
  if (n >= 5) return;
  const r = await fetch("/sample/" + String.fromCharCode(65 + n) + ".wav");
  if (!r.ok) throw Error("Sample audio unavailable");
  const blob = await r.blob();
  const ctx = new AudioContext();
  let duration: number;
  try {
    duration = (await ctx.decodeAudioData(await blob.arrayBuffer())).duration;
  } finally {
    await ctx.close();
  }
  const s: Segment = {
    id: "turn-" + (n + 1),
    start: cursor,
    end: cursor + duration,
    text: words[n],
    status: "pending",
  };
  cursor = s.end;
  l.segments.push(s);
  apply(l, s, sampleOps(n, l)[0]);
  await db.save(l, s.id, blob);
  redraw();
  announce("Sample turn " + (n + 1) + " added");
}
async function play(l: Lesson, id: string, button: HTMLElement) {
  const slot = button
    .closest("article,aside,section")
    ?.querySelector<HTMLElement>(".clip-slot");
  if (!slot) return;
  clearPlayer();
  const blob = await db.audio(l, id);
  if (!blob) throw Error("This audio is unavailable.");
  clipUrl = URL.createObjectURL(blob);
  activeClip = id;
  const s = l.segments.find((s) => s.id === id);
  slot.innerHTML = `<div id="clip"><strong>${escape(button.textContent)}</strong><p>${escape(s?.text || "Your private answer")}</p>${s ? `<small>Lesson audio · ${fmt(s.start)}–${fmt(s.end)}</small>` : ""}<audio aria-label="${escape(button.textContent)}" controls src="${clipUrl}"></audio></div>`;
  const player = slot.querySelector("audio")!;
  player.defaultPlaybackRate = player.playbackRate = 1;
  player.onplay = () => { void mic?.setPlayback(true); };
  player.onpause = player.onended = () => { void mic?.setPlayback(false); };
  await player.play();
}
async function action(a: string, id: string, button: HTMLElement) {
  if (a === "start" || a === "sample") {
    await start(a === "sample");
    return;
  }
  if (a === "home") {
    await home();
    return;
  }
  if (a === "open" || a === "delete") {
    const l = (await db.lessons()).find((l) => l.id === id);
    if (!l) return;
    if (a === "delete") {
      if (confirm("Delete this lesson and all its audio from this device?")) {
        await db.remove(l);
        await home();
      }
      return;
    }
    lesson = l;
    view = "work";
    if (l.state === "live") {
      l.state = "interrupted";
      await db.save(l);
    }
    shell();
    return;
  }
  const l = lesson;
  if (!l) return;
  const i = l.items.find((i) => i.id === id);
  if (a === "mic") {
    if (mic) pause();
    else {
      mic = await capture(l);
      paused = false;
      startTime = Date.now();
      button.textContent = "Pause microphone";
      status();
    }
    return;
  }
  if (a === "next") {
    await next(l);
    return;
  }
  if (a === "hold") {
    held = !held;
    button.textContent = held
      ? "Resume screen updates"
      : "Pause screen updates";
    button.setAttribute("aria-pressed", String(held));
    redraw();
    return;
  }
  if (a === "end") {
    ending = true;
    const hadGap = l.gaps.some((g) => g.reason.includes("interrupted"));
    if (mic) {
      cursor = mic.stop();
      mic = undefined;
    }
    status();
    await storing;
    await queue;
    l.state = missing(l).length || hadGap ? "interrupted" : "saved";
    await db.save(l);
    view = "work";
    held = false;
    ending = false;
    clearPlayer();
    shell();
    announce("Lesson ended");
    return;
  }
  if (a === "retry") {
    for (const s of missing(l)) {
      s.status = "pending";
      delete s.error;
    }
    await db.save(l);
    redraw();
    announce("Retrying saved audio");
    await enqueue(l);
    if (!missing(l).length && view === "work" && !l.gaps.length) {
      l.state = "saved";
      await db.save(l);
    }
    redraw();
    return;
  }
  if (a === "play") {
    await play(l, id, button);
    return;
  }
  if (!i) return;
  if (a === "expand") {
    stopPractice();
    await practiceSaving;
    const open = button.getAttribute("aria-expanded") !== "true";
    expand(i, open);
    l.opened = open ? i.id : undefined;
    await db.save(l);
  }
  if (a === "done") {
    i.done = !i.done;
    await db.save(l);
    button.textContent = i.done ? "Undo completion" : "Mark complete";
    redraw();
  }
  if (a === "edit") {
    const form = document.createElement("form");
    form.className = "edit";
    form.innerHTML = `<h3>Edit homework</h3>${(["task", "question", "page", "due"] as Fields[]).map((f) => `<label>${f}<input name="${f}" value="${escape(i[f])}" ${f === "task" ? "required" : ""}></label>`).join("")}<label>Requirement<select name="requirement">${["required", "optional", "material"].map((v) => `<option ${i.requirement === v ? "selected" : ""}>${v}</option>`).join("")}</select></label><button>Save edit</button>`;
    button.replaceWith(form);
    form.querySelector("input")!.focus();
    form.onsubmit = (e) => {
      e.preventDefault();
      for (const [key, v] of new FormData(form)) {
        const f = key as Fields;
        if (String(v) !== (i[f] ?? "")) {
          l.history.push({
            id: i.id,
            field: f,
            old: i[f] ?? null,
            value: String(v),
            source: "manual",
          });
          i[f] = String(v);
          if (!i.manual.includes(f)) i.manual.push(f);
        }
      }
      void db
        .save(l)
        .then(() => {
          expand(i, true);
          redraw();
        })
        .catch(error);
    };
  }
  if (a === "discard") {
    if (activeClip === "note-" + id) clearPlayer();
    await db.discard(l, "note-" + id);
    expand(i, true);
  }
  if (a === "practice") {
    if (practice) {
      stopPractice();
      await practiceSaving;
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream),
      parts: Blob[] = [];
    practice = recorder;
    recorder.ondataavailable = (e) => parts.push(e.data);
    practiceSaving = new Promise((resolve) => {
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        try {
          await db.save(
            l,
            "note-" + id,
            new Blob(parts, { type: recorder.mimeType }),
          );
          if (lesson === l && document.getElementById("row-" + id))
            expand(i, true);
        } catch (e) {
          error(e);
        } finally {
          practice = undefined;
          resolve();
        }
      };
    });
    recorder.start();
    button.textContent = "Stop answer recording";
  }
}
root.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-action]");
  if (!b) return;
  const clickedView = view, clickedLesson = lesson, label = b.textContent;
  // A click on another visible control can arrive while IndexedDB is saving
  // or the audio player is starting. Run it when the preceding action settles.
  interactions = interactions.then(async () => {
    if (clickedView !== view || clickedLesson !== lesson || !b.isConnected || b.textContent !== label) return;
    await action(b.dataset.action!, b.dataset.id || "", b);
  }).catch(error);
});
const size = document.querySelector<HTMLSelectElement>("#size")!;
size.value = localStorage.getItem("cue-text-size") || "100%";
document.documentElement.style.fontSize = size.value;
size.onchange = () => {
  document.documentElement.style.fontSize = size.value;
  localStorage.setItem("cue-text-size", size.value);
};
window.addEventListener("pagehide", () => {
  mic?.stop();
  stopPractice();
});
void home().catch(error);
