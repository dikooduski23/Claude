"""Dutch Water Line (1672) sets for Blender: polder, dike, sluice gate, windmill, flood water."""
import math, random
import bpy
from mathutils import Vector
import dz

GRASS = "#5fbf3a"
DIKE = "#4fa83a"
BRICK = "#b5523b"
WOOD = "#8a5a32"
WATER = "#2f8fe0"
FOAM = "#e9f7ff"


def water_mat():
    return dz.toon(WATER, name="water", dark=0.6, mid=0.85, spec=0.35)


def polder(size=160):
    g = dz.plane((0, 0, 0), (size, size), dz.tex_mat("grass", GRASS, "grass", scale=2.5), name="ground")
    # ditches cut across the fields (they matter in the cutaway later)
    for y in (6, 14, 26):
        dz.plane((0, y, 0.005), (size, 0.6), dz.toon("#2a74c0"), name="ditch")
    return g


def dike(y=3.0, h=2.2, length=120, top_w=2.0, base_w=8.0):
    """Long embankment running along X. Front face toward -Y."""
    import bmesh
    me = bpy.data.meshes.new("dike")
    bm = bmesh.new()
    L = length / 2
    prof = [(-base_w / 2, 0), (-top_w / 2, h), (top_w / 2, h), (base_w / 2, 0)]
    vs = []
    for x in (-L, L):
        vs.append([bm.verts.new((x, y + py, pz)) for py, pz in prof])
    for i in range(3):
        bm.faces.new((vs[0][i], vs[1][i], vs[1][i + 1], vs[0][i + 1]))
    bm.to_mesh(me)
    ob = bpy.data.objects.new("dike", me)
    bpy.context.collection.objects.link(ob)
    return dz.finish(ob, dz.tex_mat("dikegrass", DIKE, "grass", scale=3), w=0.04, smooth=False)


def sluice(x=-1.0, y=0.6, gate_open=0.55):
    """Brick sluice with a wooden gate lifted by `gate_open` (0..1). Water channel runs toward -Y."""
    grp = []
    bricks = dz.tex_mat("stone", "#a39282", "brick", scale=1.6)
    for px in (x - 1.0, x + 1.0):
        grp.append(dz.box((px, y, 1.3), (0.6, 1.6, 2.6), bricks, w=0.03, name="pier"))
    # lintel + dark opening behind the gate
    grp.append(dz.box((x, y, 2.75), (2.6, 1.7, 0.4), bricks, w=0.03))
    dz.box((x, y + 0.5, 1.3), (1.42, 0.2, 2.6), "#16243a", w=0)
    # gate planks in the slot
    planks = dz.tex_mat("planks", WOOD, "planks", scale=9)
    gz = 0.05 + gate_open * 1.8
    grp.append(dz.box((x, y - 0.2, gz + 0.95), (1.42, 0.14, 1.9), planks, w=0.025, name="gate"))
    for k in range(4):
        dz.box((x, y - 0.29, gz + 0.3 + k * 0.45), (1.42, 0.04, 0.06), "#4d3220", w=0.01)
    # lifting rack + wheel on the right pier
    return grp


def windmill(loc=(-14, 30, 0), turn=20, sail_rot=15, scale=1.0):
    root = dz.empty("mill", loc, (0, 0, math.radians(turn)))
    root.scale = (scale,) * 3
    body = dz.cyl((0, 0, 4), 1.8, 8, "#6b4a33", verts=8, parent=root)
    body.scale = (1, 1, 1)
    dz.cyl((0, 0, 8.4), 2.0, 0.8, "#3d2c20", verts=8, parent=root)
    cap = dz.sphere((0, 0, 8.8), 1.9, "#a3352b", scale=(1, 1, 0.7), parent=root)
    hub = dz.empty("hub", (0, -2.1, 8.6), (0, math.radians(sail_rot), 0))
    hub.parent = root
    dz.sphere((0, 0, 0), 0.35, "#3d2c20", parent=hub)
    for k in range(4):
        a = math.radians(k * 90)
        arm = dz.empty("arm", (0, 0, 0), (0, a, 0))
        arm.parent = hub
        dz.box((0, -0.05, 3.2), (0.18, 0.1, 6.2), "#efe6d2", parent=arm)
        dz.box((0.55, -0.05, 3.8), (0.9, 0.06, 4.6), "#f6efe0", w=0.02, parent=arm)
    # door + window glow
    dz.box((0, -1.72, 1.0), (0.8, 0.1, 1.6), "#3a2416", parent=root)
    dz.box((0, -1.7, 5.0), (0.5, 0.1, 0.6), dz.toon("#ffcf6a", emit=6.0), w=0.02, parent=root)
    return root


def cottage(loc=(9, 18, 0), turn=-15, col="#c9573f"):
    root = dz.empty("cottage", loc, (0, 0, math.radians(turn)))
    dz.box((0, 0, 1.4), (4, 3, 2.8), dz.tex_mat("cbrick", col, "brick", scale=3), parent=root)
    roof = dz.box((0, 0, 3.4), (4.4, 2.4, 2.4), "#3b3b44", rot=(math.radians(45), 0, 0), parent=root)
    roof.scale = (1, 1, 1)
    dz.box((0.8, -1.52, 1.4), (0.7, 0.06, 0.7), dz.toon("#ffcf6a", emit=5.0), w=0.02, parent=root)
    return root


def cow(loc, turn=0, scale=1.0):
    root = dz.empty("cow", loc, (0, 0, math.radians(turn)))
    root.scale = (scale,) * 3
    dz.sphere((0, 0, 1.0), 0.6, "#ffffff", scale=(1.6, 0.9, 0.85), parent=root)
    for p in ((-0.4, -0.2), (0.5, 0.25), (0.1, -0.5)):
        dz.sphere((p[0], p[1], 1.25), 0.25, "#222222", scale=(1.2, 1, 0.5), w=0, parent=root)
    dz.sphere((1.05, 0, 1.25), 0.32, "#ffffff", parent=root)
    dz.sphere((1.32, 0, 1.15), 0.18, "#f4a6a6", scale=(1, 1.3, 0.9), parent=root)
    for sx in (-0.6, 0.6):
        for sy in (-0.3, 0.3):
            dz.rod((sx, sy, 0.7), (sx, sy, 0.05), 0.07, "#ffffff", parent=root)
    return root


def water_burst(src=(-1.0, 0.2, 0.3), length=5.0, width=1.4, seed=3, dirx=0.0):
    """A frozen moment of water blasting out under the gate: a smooth glossy tongue that arcs down
    onto the field, white foam on its back, spray in the air."""
    random.seed(seed)
    wm = dz.toon("#1f86ea", name="water", dark=0.62, mid=0.84, spec=0.12)
    foam = dz.toon("#ffffff", name="foam", dark=0.82, mid=0.94)
    sx, sy, sz = src
    d = Vector((dirx, -1, 0)).normalized()
    side = Vector((-d.y, d.x, 0))
    pts = []
    for i in range(14):
        t = i / 13
        p = Vector((sx, sy, 0)) + d * (t * length)
        p.z = sz + 0.55 * (1 - t) ** 1.5 + 0.12
        pts.append(p)
    cu = bpy.data.curves.new("tongue", "CURVE")
    cu.dimensions = "3D"
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1)
        sp.points[i].radius = 0.55 + 0.9 * (i / 13)
    sp.use_endpoint_u = True
    sp.order_u = 3
    cu.bevel_depth = width * 0.5
    cu.bevel_resolution = 6
    cu.resolution_u = 24
    cu.use_fill_caps = True
    ob = bpy.data.objects.new("tongue", cu)
    bpy.context.collection.objects.link(ob)
    ob.scale = (1, 1, 1)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.convert(target="MESH")
    ob = dz._active()
    for v in ob.data.vertices:          # flatten into a sheet, keep it above ground
        v.co.z = max(0.03, sz + (v.co.z - sz) * 0.45)
    dz.finish(ob, wm, w=0.03)
    # foam ribs riding on the tongue
    for i in range(18):
        t = random.uniform(0.0, 0.95)
        p = Vector((sx, sy, 0)) + d * (t * length) + side * random.uniform(-0.45, 0.45) * width * (0.6 + t)
        p.z = sz + 0.55 * 0.45 * (1 - t) ** 1.5 + 0.12 + width * 0.22
        dz.sphere(p, random.uniform(0.09, 0.2) * (0.7 + t), foam, scale=(1.5, 1.0, 0.45), w=0.012, seg=20)
    # spray droplets in the air
    for i in range(36):
        t = random.uniform(0.0, 0.8)
        p = Vector((sx, sy, 0)) + d * (t * length) + side * random.uniform(-1, 1) * width
        p.z = sz + 0.5 + random.uniform(0, 1.4) * (1 - t)
        dz.sphere(p, random.uniform(0.02, 0.055), foam, w=0.006, seg=12)
    # flood water spreading over the field beyond the tongue
    end = Vector((sx, sy, 0)) + d * length
    dz.plane((end.x, end.y - 3, 0.02), (16, 9), wm, name="floodsheet")

def wheel(center, axis_dir, r=0.42, col="#6e4527"):
    """Winch wheel; axis_dir is the direction its axle points (unit vector in XY)."""
    ax = Vector(axis_dir).normalized()
    root = dz.empty("wheel", center)
    root.rotation_mode = "QUATERNION"
    root.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(ax)
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.035, location=(0, 0, 0))
    t = dz._active()
    dz.finish(t, dz.toon(col), w=0.012, parent=root)
    for k in range(6):
        a = math.radians(k * 60)
        dz.rod((0, 0, 0), (math.cos(a) * r, math.sin(a) * r, 0), 0.022, col, w=0.01, parent=root, caps=False)
        # handles poking out
        dz.rod((math.cos(a) * r, math.sin(a) * r, 0), (math.cos(a) * (r + 0.13), math.sin(a) * (r + 0.13), 0), 0.025, "#4a2e1a", w=0.01, parent=root)
    dz.cyl((0, 0, 0), 0.07, 0.2, "#3b2a1c", parent=root)
    return root
