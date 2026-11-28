"""Encode the recorded Chrome frames and the exact input/replay media used by the test."""
import bisect
import json
import os
from pathlib import Path
import subprocess
import tempfile
import wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

ffmpeg = os.environ.get("FFMPEG", "ffmpeg")
root = Path(os.environ.get("CLASSCUE_FRAME_ROOT", tempfile.gettempdir()))
live = Path(os.environ.get("CLASSCUE_LIVE_FRAMES", root / "classcue-screen-live"))
output_dir = Path(os.environ.get("CLASSCUE_FILM_OUTPUT", "evidence"))
output_dir.mkdir(parents=True, exist_ok=True)
sample = live if "CLASSCUE_LIVE_FRAMES" in os.environ else root / "classcue-screen-fixture"
timelines = {p: json.loads((p / "timeline.json").read_text()) for p in (live, sample)}
def event(folder, name):
    return next((x["at"] for x in timelines[folder]["events"] if x["name"] == name), None)
def audio(path):
    with wave.open(str(path)) as src:
        assert src.getnchannels() == 1 and src.getsampwidth() == 2 and src.getframerate() == 24000
        return np.frombuffer(src.readframes(src.getnframes()), dtype="<i2")
def evidence():
    scores = {}
    for letter in "ACD":
        event_data = next((e for e in timelines[live]["events"] if e["name"] == f"play {letter}"), None)
        if not event_data:
            continue
        actual = Path(event_data["audio"])
        if not actual.exists():
            continue
        def envelope(x):
            x = x.astype(float)
            return np.sqrt(np.mean(x[:len(x)//240*240].reshape(-1,240)**2,axis=1))
        out = envelope(audio(actual))
        scores[letter] = {}
        for candidate in "ABCDE":
            ref = envelope(audio(f"public/sample/{candidate}.wav"))
            width = min(len(ref), len(out)) - 40
            best = max(np.corrcoef(out[o:o+width],ref[r:r+width])[0,1] for o in range(min(45,len(out)-width)+1) for r in range(0,min(40,len(ref)-width)+1,2))
            scores[letter][candidate] = round(float(best),3)
    if scores:
        (actual.parent / "acoustic.json").write_text(json.dumps(scores,indent=2))
    return scores

def make(uncut=False):
    proof = live if event(live,"play A") is not None else sample
    live_label = os.environ.get("CLASSCUE_CAPTURE_LABEL", "OpenAI live service / controlled microphone")
    replay_label = "Saved live lesson" if proof == live else "Labelled sample / saved lesson"
    c = event(live,"input C")
    d = event(live,"input D")
    a = event(proof,"play A")
    change = next(e for e in timelines[proof]["events"] if e["name"] == "play D")
    report_path = Path(change["audio"]).parent / "run.json"
    run = json.loads(report_path.read_text()) if report_path.exists() else {}
    deadline_caption = "Only question three is due Friday"
    correction = next((t for t in run.get("latencies", []) if t["letter"] == "D"), {})
    latency = correction.get("speechEndToRenderedCommitMs")
    if isinstance(latency, (float, int)):
        deadline_caption = f"Friday saved on Q3 in {latency / 1000:.1f} seconds"
    change_duration = min(7, np.ceil(len(audio(change["audio"])) / 24000 * 2) / 2)
    practice_duration = 10 - change_duration
    scenes = [(live,0,2,"ClassCue",live_label),
              (live,event(live,"input A"),8,"In class now",live_label),
              (live,c,8.5,"Two questions on page 32",live_label),
              (live,d-1,1,"Two required questions",live_label),
              (live,d,7,"Question two becomes optional",live_label),
              (live,event(live,"input E")-2.5,2.5,deadline_caption,live_label),
              (live,event(live,"input E"),2.5,"Bring a ruler next lesson",live_label),
              (proof,max(a-2,0),2,"Reopen homework",replay_label),
              (proof,a,8,"Hear the explanation",replay_label),
              (proof,event(proof,"play C"),8.5,"Hear the instruction",replay_label),
              (proof,change["at"],change_duration,"Hear the change",replay_label),
              (proof,timelines[proof]["end"]-practice_duration,practice_duration,"Practice privately, then mark complete",replay_label)]
    assert sum(s[2] for s in scenes)==60
    if uncut:
        scenes=[(live,0,timelines[live]['end'],'ClassCue / uncut browser test',live_label)]
    output=output_dir / ('ClassCue-live-uncut.mp4' if uncut else 'ClassCue-demo.mp4')
    fps=12
    fontdir=Path(os.environ.get("WINDIR","C:/Windows"))/"Fonts"
    font=ImageFont.truetype(str(fontdir/"segoeuib.ttf"),24)
    label=ImageFont.truetype(str(fontdir/"segoeui.ttf"),20)
    with tempfile.TemporaryDirectory() as tmp:
        silent=Path(tmp)/"screen.mp4"
        proc=subprocess.Popen([ffmpeg,"-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s","1280x960","-r",str(fps),"-i","pipe:0","-c:v","libx264","-crf","21","-pix_fmt","yuv420p","-preset","veryfast",str(silent)],stdin=subprocess.PIPE)
        mix=[]
        for folder,start,duration,title,subtitle in scenes:
            track=np.zeros(int(duration*24000),dtype=np.int16)
            tl=timelines[folder]
            for e in tl['events']:
                src=audio(e['audio'])
                offset=round((e['at']-start)*24000)
                begin=max(0,offset);trim=max(0,-offset);n=min(len(src)-trim,len(track)-begin)
                if n>0:track[begin:begin+n]=src[trim:trim+n]
            mix.append(track)
            times=[f["at"] for f in tl["frames"]]
            last=None
            for i in range(round(duration*fps)):
                idx=max(0,bisect.bisect_right(times,start+i/fps)-1)
                if idx!=last:
                    frame=Image.new("RGB",(1280,960),"#172C46")
                    # Hold the actual desktop screenshot from this run so both
                    # corrected rows stay in frame during the deadline caption.
                    frame_path = folder / tl["frames"][idx]["file"]
                    if not uncut and title == deadline_caption:
                        frame_path = report_path.parent / "after-correction.png"
                    with Image.open(frame_path) as opened:
                        img=ImageOps.contain(opened.convert("RGB"),(1280,900))
                    frame.paste(img,((1280-img.width)//2,0))
                    draw=ImageDraw.Draw(frame);draw.text((32,911),title,font=font,fill="white")
                    draw.text((1248,919),subtitle,font=label,anchor="ra",fill="#DBE8FF")
                    pixels=frame.tobytes();last=idx
                proc.stdin.write(pixels)
        proc.stdin.close();assert proc.wait()==0
        soundtrack=Path(tmp)/"audio.wav"
        with wave.open(str(soundtrack),"wb") as out:
            out.setparams((1,2,24000,0,"NONE","not compressed"));out.writeframes(np.concatenate(mix).tobytes())
        subprocess.run([ffmpeg,"-v","error","-y","-i",str(silent),"-i",str(soundtrack),"-c:v","copy","-c:a","aac","-b:a","96k","-movflags","+faststart",output],check=True)
if __name__=="__main__":
    print(evidence());make();make(uncut=True)
