"""Identify reopened clips and fit their speech timing against every teacher recording."""
import json
from pathlib import Path
import sys
import wave
import numpy as np

def features(path):
    with wave.open(str(path)) as f:
        assert f.getsampwidth() == 2 and f.getnchannels() == 1
        rate = f.getframerate()
        x = np.frombuffer(f.readframes(f.getnframes()), dtype="<i2").astype(float)
    hop = round(rate * .02)
    size = 2 * hop
    frames = np.lib.stride_tricks.sliding_window_view(x, size)[::hop]
    power = abs(np.fft.rfft(frames * np.hanning(size))) ** 2
    hz = np.fft.rfftfreq(size, 1 / rate)
    edges = [180, 350, 650, 1000, 1600, 2500, 4000, 6500]
    bands = np.stack([power[:, (hz >= lo) & (hz < hi)].sum(axis=1) for lo, hi in zip(edges, edges[1:])])
    # Compress energy and reject stationary background in each frequency band.
    return (bands + 1) ** .28

def match(recorded, reference):
    active = np.flatnonzero(reference.mean(axis=0) > reference.mean(axis=0).max() * .09)
    ref = reference[:, active[0]:active[-1]+1]
    def fit(speed):
        t = np.arange(0, ref.shape[1] - 1, speed)
        if len(t) > recorded.shape[1]: return (-1., 0)
        x = np.stack([np.interp(t, np.arange(len(b)), b) for b in ref])
        x -= x.mean(axis=1, keepdims=True)
        n = len(t)
        dots = np.stack([np.correlate(b, a, 'valid') for a, b in zip(x, recorded)])
        def sums(y):
            c = np.pad(np.cumsum(y, axis=1), ((0, 0), (1, 0)))
            return c[:, n:] - c[:, :-n]
        variance = np.maximum(sums(recorded**2) - sums(recorded)**2 / n, 1.)
        scores = (dots / np.sqrt((x*x).sum(axis=1)[:,None] * variance + 1)).mean(axis=0)
        i = int(np.argmax(scores))
        return (float(scores[i]), i)
    score, speed, start = max((score, speed, start) for speed in np.arange(.75, 1.71, .01) for score, start in [fit(speed)])
    return dict(correlation=round(score, 3), speed=round(speed, 3), startSeconds=round(.02*start, 3), atOriginalSpeed=round(fit(1.)[0], 3))

if __name__ == '__main__':
    folder = Path(sys.argv[1])
    references = {letter:features(Path('public/sample')/(letter+'.wav')) for letter in 'ABCDE'}
    results = {}
    for letter in 'ACD':
        path = folder/('play-'+letter+'.wav')
        if not path.exists(): continue
        played = features(path)
        candidates = {k:match(played, ref) for k,ref in references.items()}
        winner = max(candidates, key=lambda k:candidates[k]['correlation'])
        measured = candidates[letter]
        results[letter] = dict(identified=winner, **measured, passed=bool(winner==letter and abs(measured['speed']-1.)<=.025 and measured['atOriginalSpeed']>=.60), candidates=candidates)
    (folder/'clip-timing.json').write_text(json.dumps(results, indent=2))
    for letter, result in results.items():
        print(letter, result['identified'], result['speed'], result['correlation'], result['passed'])
    sys.exit(0 if len(results)==3 and all(r['passed'] for r in results.values()) else 1)

