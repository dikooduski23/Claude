# Doc Zap's own music bed and effects for the Ottoman film (synthesised, no outside rights needed).
import numpy as np, wave, json, subprocess
SR = 44100
rng = np.random.default_rng(1453)
def T(d): return np.arange(int(d*SR))/SR
def save(path, x, stereo=False):
    x = x / max(1e-9, np.max(np.abs(x))) * 0.89
    w = wave.open(path, 'wb'); w.setnchannels(2 if stereo else 1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((x*32767).astype(np.int16).tobytes()); w.close()
def lp(x, f):
    a = np.exp(-2*np.pi*f/SR); y = np.zeros_like(x); s = 0.0
    for i in range(len(x)): s = a*s + (1-a)*x[i]; y[i] = s
    return y
def lpf(x, f, n=2):
    for _ in range(n): x = lp(x, f)
    return x
def noise(d): return rng.standard_normal(int(d*SR))

# ---- the bed: 66 s at 96 BPM, D hijaz (D Eb F# G A Bb C), a frame drum (doum-tek), an oud-like pluck line, a drone
D = 66.0; n = int(D*SR); L = np.zeros(n); R = np.zeros(n)
bpm = 96; beat = 60/bpm
def put(sig, t, g=1.0, pan=0.0):
    i = int(t*SR); j = min(n, i+len(sig))
    if i >= n: return
    L[i:j] += sig[:j-i]*g*(1-max(0,pan)); R[i:j] += sig[:j-i]*g*(1+min(0,pan))
def doum(): th = T(0.5); return (np.sin(2*np.pi*(95-50*th)*th)*np.exp(-th*8))
def tek(): th = T(0.12); return lpf(noise(0.12), 3500, 1)*np.exp(-th*45)*0.5 + np.sin(2*np.pi*420*th)*np.exp(-th*40)*0.25
def pluck(f, d=0.7):
    th = T(d); s = sum(np.sin(2*np.pi*f*k*th)/k**1.2 for k in range(1, 7))
    return s*np.exp(-th*5.5)*(1-np.exp(-th*400))
hij = [146.83, 155.56, 185.0, 196.0, 220.0, 233.08, 261.63, 293.66]
riff = [0, 1, 2, 3, 4, 3, 2, 1, 4, 5, 4, 3, 2, 1, 0, 0]
t = 0.0; k = 0
while t < D:
    b = int(round(t/beat))
    put(doum(), t, 0.55 if b % 4 in (0, 2) else 0.0)
    put(tek(), t + beat*0.5, 0.35, 0.3)
    if b % 4 == 3: put(tek(), t + beat*0.75, 0.25, -0.3)
    if b % 2 == 0:
        note = hij[riff[k % len(riff)]]; k += 1
        put(pluck(note), t, 0.22, -0.2); put(pluck(note*2, 0.4), t + beat*0.5, 0.08, 0.2)
    t += beat
th = T(D); drone = (np.sin(2*np.pi*73.42*th) + 0.5*np.sin(2*np.pi*110*th)) * 0.06 * (0.8 + 0.2*np.sin(2*np.pi*0.1*th))
L += drone; R += drone
fade = int(1.5*SR); L[-fade:] *= np.linspace(1, 0, fade); R[-fade:] *= np.linspace(1, 0, fade)
save('public/ottoman/music.wav', np.stack([L, R], 1).reshape(-1), stereo=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'public/ottoman/music.wav', '-b:a', '192k', 'public/ottoman/music.mp3'], check=True)

# ---- effects
def whoosh(d=0.6): th = T(d); return lpf(noise(d), 2200)*np.sin(np.pi*th/d)**2
def creak(d=1.2):
    th = T(d); f = 70 + 30*np.sin(2*np.pi*1.1*th); s = np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*lpf(noise(d), 2500)
    return lpf(s, 1800)*np.sin(np.pi*th/d)
def clank(): th = T(0.6); return sum(np.sin(2*np.pi*f*th)*np.exp(-th*k) for f, k in [(420, 7), (1130, 10), (2210, 14)])/2
def laugh(d=1.6):
    th = T(d); s = lpf(noise(d), 1400)*(0.5+0.5*np.abs(np.sin(2*np.pi*5.5*th)))
    return s*np.sin(np.pi*th/d)
def gasp(d=0.7): th = T(d); return (lpf(noise(d), 2500)-lpf(noise(d), 500))*np.sin(np.pi*th/d)**1.5
def boom(d=2.4): th = T(d); return lpf(noise(d), 160)*4*np.exp(-th*1.6) + np.sin(2*np.pi*45*th)*np.exp(-th*2)
def thud(): th = T(0.3); return np.sin(2*np.pi*(90-50*th)*th)*np.exp(-th*12) + lpf(noise(0.3), 600)*np.exp(-th*20)*0.5
def pop(): th = T(0.12); return np.sin(2*np.pi*(900-5000*th)*th)*np.exp(-th*35)
def steps(d=1.5):
    out = np.zeros(int(d*SR))
    for i in range(int(d*5)):
        s = thud()*0.6; j = int(i/5*SR); out[j:j+len(s)] += s[:len(out)-j]
    return out
for name, sig in [('whoosh', whoosh()), ('whoosh_short', whoosh(0.35)), ('creak', creak()), ('clank', clank()), ('laugh', laugh()),
                  ('gasp', gasp()), ('boom', boom()), ('thud', thud()), ('pop', pop()), ('steps', steps())]:
    save(f'public/ottoman/sfx/{name}.wav', sig)
print('sound ok')
