"""Test still: S1 hook - the dike-keeper heaves the sluice wheel, water bursts out (golden hour).
blender -b --factory-startup --python shot_hook.py -- <out.jpg>
"""
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.dirname(HERE)]
import bpy
from mathutils import Vector
import dz, sets

out = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else os.path.join(HERE, "hook.jpg")

dz.reset()
dz.world(top="#2f86ff", horizon="#ffbf73", strength=1.0)
dz.sun(rot=(math.radians(64), 0, math.radians(-150)), energy=3.0, col="#ffe2b8")

sets.polder()
sets.dike(y=4.2, h=2.4)
SX, SY = -2.6, 2.2
sets.sluice(x=SX, y=SY, gate_open=0.5)
sets.water_burst(src=(SX, SY - 0.6, 0.15), length=6.0, width=1.2, dirx=0.8)
sets.windmill(loc=(-12, 30, 0), turn=25, sail_rot=18)
sets.windmill(loc=(26, 46, 0), turn=-20, sail_rot=40, scale=0.85)
sets.cottage(loc=(7, 16, 0))
sets.cow((5, 4, 0), turn=-130, scale=0.8)

# keeper: right of the channel, facing the camera 3/4, heaving the winch wheel in front of him
kpos = Vector((0.2, 0.4, 0.0))
facing = 20.0
f = math.radians(facing)
fwd = Vector((math.sin(f), -math.cos(f), 0))
right = Vector((math.cos(f), math.sin(f), 0))
wc = kpos + fwd * 0.6 - right * 0.1 + Vector((0, 0, 0.92))
sets.wheel(wc, fwd, r=0.36)
dz.cyl(wc - Vector((0, 0, 0.47)), 0.08, 0.95, "#5a3a22")   # post under the axle
dz.rod(wc, Vector((SX + 0.6, SY - 0.35, 2.55)), 0.025, "#c9b48a", w=0.008, caps=False)  # rope to the gate


def to_local(p):
    d = Vector(p) - kpos
    return (d.dot(right), -d.dot(fwd), d.z)

hl = wc - right * 0.40 + Vector((0, 0, 0.12))
hr = wc + right * 0.30 + Vector((0, 0, 0.30))
dz.person("keeper", kpos, facing=facing, coat="#e5602b", pants="#2c3e66", face_kind="determined",
          hat="cap", hat_col="#2b2f3a", hands={"l": to_local(hl), "r": to_local(hr)},
          legs="stride", tint="#ff7a7a", head_tilt=(-4, 0, -8))

dz.point((SX + 0.5, SY - 2.5, 1.2), energy=150, col="#ffd28a", r=0.6)

face_pt = kpos + Vector((0, 0, 1.55))
CAM = [float(v) for v in os.environ.get("CAM", "-1.7,-2.6,0.95").split(",")]
AIM = [float(v) for v in os.environ.get("AIM", "-0.5,0.6,1.15").split(",")]
cam_loc = Vector(CAM)
dz.camera(loc=cam_loc, aim=Vector(AIM), lens=float(os.environ.get("LENS", "24")), fstop=2.8,
          focus=(face_pt - cam_loc).length)
dz.frame_report({"face": face_pt, "hat_top": face_pt + Vector((0, 0, 0.5)), "feet": kpos,
                 "wheel": wc, "gate": (SX, SY - 0.3, 1.5), "water_mid": (SX + 0.8 * 3.5, SY - 4.1, 0.4),
                 "mill": (-12, 30, 8)})
if os.environ.get("DRY") != "1":
    dz.render(out, samples=32)
