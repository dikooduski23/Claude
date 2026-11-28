"""Doc Zap Blender kit: flat toon look, thick ink outlines, big-white-head cast.

Run scenes with:
  blender -b --factory-startup --python <scene.py> -- [args]
Each scene script does `import dz` (this folder is put on sys.path by the scene).

Conventions: metres, Z up, characters face -Y unless turned. Colours are hex strings.
"""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler

INK = "#14110f"
OUT_W = 0.022          # default outline thickness (m) for a ~1 m object

# ---------------------------------------------------------------- basics

def hexcol(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    # sRGB -> linear
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*c, a)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
    sc.render.film_transparent = False
    sc.eevee.taa_render_samples = 32
    try:
        sc.eevee.use_shadows = True
    except Exception:
        pass
    return sc


_mats = {}


def toon(col, name=None, bands=(0.32, 0.62), dark=0.55, mid=0.82, spec=0.0, emit=0.0):
    """Cel material: 3 flat tones from a Shader-to-RGB ramp. `emit` adds glow (k x colour)."""
    key = (col, bands, dark, mid, spec, emit)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(name or f"toon_{col}")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    base = Vector(hexcol(col)[:3])
    if emit > 0:
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = hexcol(col)
        em.inputs["Strength"].default_value = emit
        nt.links.new(em.outputs[0], out.inputs[0])
        _mats[key] = m
        return m
    dif = nt.nodes.new("ShaderNodeBsdfDiffuse")
    dif.inputs["Color"].default_value = (1, 1, 1, 1)
    s2r = nt.nodes.new("ShaderNodeShaderToRGB")
    nt.links.new(dif.outputs[0], s2r.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    els = ramp.color_ramp.elements
    els[0].position = 0.0
    els[0].color = (*(base * dark), 1)
    els[1].position = bands[0]
    els[1].color = (*(base * mid), 1)
    e3 = els.new(bands[1])
    e3.color = (*base, 1)
    nt.links.new(s2r.outputs["Color"], ramp.inputs["Fac"])
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    em.inputs["Strength"].default_value = 1.0
    final = em.outputs[0]
    if spec > 0:   # glossy highlight for water / glass / metal
        gl = nt.nodes.new("ShaderNodeBsdfGlossy")
        gl.inputs["Roughness"].default_value = 0.08
        add = nt.nodes.new("ShaderNodeMixShader")
        add.inputs[0].default_value = spec
        nt.links.new(final, add.inputs[1])
        nt.links.new(gl.outputs[0], add.inputs[2])
        final = add.outputs[0]
    nt.links.new(final, out.inputs[0])
    _mats[key] = m
    return m


def glass(col="#bfe8ff", alpha=0.28):
    m = bpy.data.materials.new("glass")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = hexcol(col)
    b.inputs["Roughness"].default_value = 0.04
    b.inputs["Alpha"].default_value = alpha
    try:
        m.surface_render_method = "BLENDED"
    except Exception:
        m.blend_method = "BLEND"
    return m


def ink_mat():
    if "ink" in _mats:
        return _mats["ink"]
    m = bpy.data.materials.new("ink")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = hexcol(INK)
    nt.links.new(em.outputs[0], out.inputs[0])
    m.use_backface_culling = True
    _mats["ink"] = m
    return m


def outline(ob, w=OUT_W):
    """Inverted-hull ink outline."""
    if w <= 0 or ob.type != "MESH":
        return ob
    ob.data.materials.append(ink_mat())
    md = ob.modifiers.new("ink", "SOLIDIFY")
    md.thickness = w
    md.offset = 1.0
    md.use_flip_normals = True
    md.use_rim = False
    md.material_offset = len(ob.data.materials) - 1
    return ob


def finish(ob, mat, w=OUT_W, smooth=True, parent=None):
    if mat is not None:
        ob.data.materials.clear()
        ob.data.materials.append(mat)
    if smooth and ob.type == "MESH":
        for p in ob.data.polygons:
            p.use_smooth = True
    outline(ob, w)
    if parent:
        ob.parent = parent
    return ob


def _active():
    return bpy.context.view_layer.objects.active


def sphere(loc, r, col, scale=(1, 1, 1), w=OUT_W, seg=32, parent=None, name=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc)
    ob = _active()
    ob.scale = scale
    if name:
        ob.name = name
    return finish(ob, toon(col) if isinstance(col, str) else col, w, parent=parent)


def box(loc, size, col, rot=(0, 0, 0), w=OUT_W, bevel=0.0, parent=None, name=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    ob = _active()
    ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        b = ob.modifiers.new("bev", "BEVEL")
        b.width = bevel
        b.segments = 2
    if name:
        ob.name = name
    return finish(ob, toon(col) if isinstance(col, str) else col, w, smooth=False, parent=parent)


def cyl(loc, r, depth, col, rot=(0, 0, 0), w=OUT_W, verts=24, parent=None, name=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    ob = _active()
    if name:
        ob.name = name
    return finish(ob, toon(col) if isinstance(col, str) else col, w, smooth=False, parent=parent)


def rod(a, b, r, col, w=OUT_W * 0.7, parent=None, caps=True):
    """Cylinder from point a to point b (stick limbs, poles, handles)."""
    a, b = Vector(a), Vector(b)
    d = b - a
    ob = cyl((a + b) / 2, r, d.length, col, w=w, verts=16, parent=None)
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    for p in ob.data.polygons:
        p.use_smooth = True
    if parent:
        ob.parent = parent
    if caps:
        sphere(a, r, col, w=w, seg=12, parent=parent)
        sphere(b, r, col, w=w, seg=12, parent=parent)
    return ob


def plane(loc, size, col, rot=(0, 0, 0), w=0, name=None):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    ob = _active()
    ob.scale = (size[0], size[1], 1)
    bpy.ops.object.transform_apply(scale=True)
    if name:
        ob.name = name
    return finish(ob, toon(col) if isinstance(col, str) else col, w, smooth=False)


def empty(name, loc=(0, 0, 0), rot=(0, 0, 0)):
    ob = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(ob)
    ob.location, ob.rotation_euler = loc, rot
    return ob


# ---------------------------------------------------------------- canvas-style textures

def tex_mat(name, col, kind="grass", scale=6.0, dark=0.62, mid=0.86):
    """Toon material whose base colour is broken up by a noise/brick/wave texture (still flat-banded)."""
    m = toon(col, name=name, dark=dark, mid=mid)
    m = m.copy()
    m.name = name
    nt = m.node_tree
    ramp = [n for n in nt.nodes if n.type == "VALTORGB"][0]
    em = [n for n in nt.nodes if n.type == "EMISSION"][0]
    mul = nt.nodes.new("ShaderNodeMix")
    mul.data_type = "RGBA"
    mul.blend_type = "MULTIPLY"
    mul.inputs["Factor"].default_value = 1.0
    coord = nt.nodes.new("ShaderNodeTexCoord")
    if kind == "brick":
        t = nt.nodes.new("ShaderNodeTexBrick")
        t.inputs["Scale"].default_value = scale
        t.inputs["Color1"].default_value = (1, 1, 1, 1)
        t.inputs["Color2"].default_value = (0.86, 0.86, 0.86, 1)
        t.inputs["Mortar"].default_value = (0.55, 0.55, 0.55, 1)
        t.inputs["Mortar Size"].default_value = 0.025
        nt.links.new(coord.outputs["Object"], t.inputs["Vector"])
        tc = t.outputs["Color"]
    elif kind == "planks":
        t = nt.nodes.new("ShaderNodeTexWave")
        t.inputs["Scale"].default_value = scale
        t.inputs["Distortion"].default_value = 3
        r2 = nt.nodes.new("ShaderNodeValToRGB")
        r2.color_ramp.interpolation = "CONSTANT"
        r2.color_ramp.elements[0].color = (0.82, 0.82, 0.82, 1)
        r2.color_ramp.elements[1].position = 0.12
        r2.color_ramp.elements[1].color = (1, 1, 1, 1)
        nt.links.new(coord.outputs["Object"], t.inputs["Vector"])
        nt.links.new(t.outputs["Fac"], r2.inputs["Fac"])
        tc = r2.outputs["Color"]
    else:  # grass / speckle / water ripples
        t = nt.nodes.new("ShaderNodeTexNoise")
        t.inputs["Scale"].default_value = scale
        t.inputs["Detail"].default_value = 2
        r2 = nt.nodes.new("ShaderNodeValToRGB")
        r2.color_ramp.interpolation = "CONSTANT"
        r2.color_ramp.elements[0].color = (0.88, 0.88, 0.88, 1)
        r2.color_ramp.elements[1].position = 0.5
        r2.color_ramp.elements[1].color = (1, 1, 1, 1)
        nt.links.new(coord.outputs["Object"], t.inputs["Vector"])
        nt.links.new(t.outputs["Fac"], r2.inputs["Fac"])
        tc = r2.outputs["Color"]
    nt.links.new(ramp.outputs["Color"], mul.inputs["A"])
    nt.links.new(tc, mul.inputs["B"])
    nt.links.new(mul.outputs["Result"], em.inputs["Color"])
    return m


# ---------------------------------------------------------------- lighting / world

def world(top="#5fb4ff", horizon="#ffd9a8", strength=1.0):
    w = bpy.data.worlds.new("sky")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes.get("Background")
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = "LINEAR"
    mapn = nt.nodes.new("ShaderNodeMapping")
    co = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = hexcol(horizon)
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[1].color = hexcol(top)
    ramp.color_ramp.elements[1].position = 0.5
    nt.links.new(co.outputs["Generated"], sep.inputs[0])
    # Generated z: 0.5 = horizon for the world sphere
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.0
    mr.inputs["From Max"].default_value = 0.55
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength
    return w


def sun(rot=(math.radians(50), 0, math.radians(30)), energy=4.0, col="#fff1d6", angle=2.0):
    d = bpy.data.lights.new("sun", "SUN")
    d.energy = energy
    d.color = hexcol(col)[:3]
    d.angle = math.radians(angle)
    ob = bpy.data.objects.new("sun", d)
    bpy.context.collection.objects.link(ob)
    ob.rotation_euler = rot
    return ob


def point(loc, energy=200, col="#ffb050", r=0.1):
    d = bpy.data.lights.new("pt", "POINT")
    d.energy = energy
    d.color = hexcol(col)[:3]
    d.shadow_soft_size = r
    ob = bpy.data.objects.new("pt", d)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    return ob


# ---------------------------------------------------------------- camera

def camera(loc, aim, lens=50, fstop=None, focus=None, name="cam"):
    c = bpy.data.cameras.new(name)
    c.lens = lens
    c.sensor_fit = "VERTICAL"
    c.sensor_height = 24 * 16 / 9 * 9 / 16 * 1.0  # 24 mm tall vertical gate
    c.sensor_width = 13.5
    c.clip_start = 0.03
    c.clip_end = 400
    ob = bpy.data.objects.new(name, c)
    bpy.context.collection.objects.link(ob)
    look(ob, loc, aim)
    if fstop:
        c.dof.use_dof = True
        c.dof.aperture_fstop = fstop
        c.dof.focus_distance = focus if focus else (Vector(aim) - Vector(loc)).length
    bpy.context.scene.camera = ob
    return ob


def look(ob, loc, aim, roll=0.0):
    ob.location = loc
    d = Vector(aim) - Vector(loc)
    q = d.to_track_quat("-Z", "Y")
    ob.rotation_mode = "XYZ"
    ob.rotation_euler = q.to_euler()
    if roll:
        ob.rotation_euler.rotate_axis("Z", math.radians(roll))


# ---------------------------------------------------------------- the cast

SKIN = "#fbf7f0"   # the big white head
FACES = {
    #        brow tilt (deg, + = inner up), brow raise, mouth kind, eye squash
    "neutral":    (0, 0.00, "smile_s", 1.0),
    "determined": (-24, -0.02, "grit", 0.8),
    "smug":       (-10, 0.00, "smirk", 0.55),
    "shock":      (18, 0.05, "o", 1.25),
    "laugh":      (12, 0.03, "laugh", 0.25),
    "worried":    (24, 0.03, "wobble", 1.05),
    "grin":       (8, 0.02, "grin", 0.8),
}


def _arc_mesh(name, pts, r):
    """Thin tube along points (brows, smiles) via a bevelled curve converted to mesh."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1)
    cu.bevel_depth = r
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    ob = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(ob)
    return ob


def face(head, r, kind="neutral", tint=None):
    """Draw an expressive face on a head sphere of radius r (head faces -Y)."""
    tilt, raise_, mouth, squash = FACES[kind]
    ink = toon(INK)
    white = toon("#ffffff", dark=1, mid=1)
    hz = r * 0.06
    for sx in (-1, 1):
        ex = sx * r * 0.34
        ey = -r * 0.9
        e = sphere((ex, ey, hz + r * 0.05), r * 0.13, ink, scale=(0.85, 0.45, 1.25 * squash), w=0, seg=16, parent=head)
        sphere((ex + r * 0.04, ey - r * 0.06, hz + r * 0.11 * squash), r * 0.04, white, w=0, seg=10, parent=head)
        # brow: inner end at x ~ 0.18r
        bz = hz + r * (0.36 + raise_ / r if r else 0.36)
        inner = (sx * r * 0.16, -r * 0.86, bz + math.sin(math.radians(tilt)) * r * 0.24)
        outer = (sx * r * 0.52, -r * 0.74, bz - math.sin(math.radians(tilt)) * r * 0.14)
        mid = ((inner[0] + outer[0]) / 2, -r * 0.84, (inner[2] + outer[2]) / 2 + r * 0.03)
        b = _arc_mesh("brow", [inner, mid, outer], r * 0.045)
        b.data.materials.append(ink)
        b.parent = head
    my = -r * 0.93
    mz = hz - r * 0.36
    if mouth == "grit":
        m = sphere((0, my + r * 0.02, mz), r * 0.26, ink, scale=(1.35, 0.35, 0.55), w=0, parent=head)
        box((0, my - r * 0.07, mz + r * 0.01), (r * 0.56, r * 0.02, r * 0.11), white, w=0, parent=head)
    elif mouth == "o":
        sphere((0, my + r * 0.03, mz - r * 0.04), r * 0.13, ink, scale=(0.9, 0.35, 1.25), w=0, parent=head)
    elif mouth in ("laugh", "grin"):
        sphere((0, my + r * 0.04, mz), r * 0.22, ink, scale=(1.25, 0.35, 0.75 if mouth == "laugh" else 0.5), w=0, parent=head)
        box((0, my - r * 0.03, mz + r * 0.07), (r * 0.36, r * 0.02, r * 0.07), white, w=0, parent=head)
    else:  # smiles / smirk / wobble as a curve
        if mouth == "smirk":
            pts = [(-r * 0.2, my, mz + r * 0.02), (0, my - r * 0.02, mz - r * 0.03), (r * 0.24, my + r * 0.02, mz + r * 0.09)]
        elif mouth == "wobble":
            pts = [(-r * 0.2, my, mz), (-r * 0.07, my - r * 0.02, mz + r * 0.03), (r * 0.07, my - r * 0.02, mz - r * 0.02), (r * 0.2, my, mz + r * 0.01)]
        else:
            pts = [(-r * 0.2, my + r * 0.02, mz + r * 0.04), (0, my - r * 0.03, mz - r * 0.05), (r * 0.2, my + r * 0.02, mz + r * 0.04)]
        c = _arc_mesh("mouth", pts, r * 0.035)
        c.data.materials.append(ink)
        c.parent = head
    if tint:  # angry cheeks
        for sx in (-1, 1):
            sphere((sx * r * 0.55, -r * 0.75, hz - r * 0.2), r * 0.12, tint, scale=(1, 0.3, 0.6), w=0, parent=head)


def person(name, loc=(0, 0, 0), facing=0.0, coat="#2f6fd6", pants="#3a3a46", face_kind="neutral",
           hat=None, hat_col="#2a2a2a", beard=None, scale=1.0, hands=None, legs="stand", tint=None, head_tilt=(0, 0, 0)):
    """A Doc Zap character. `hands` = {'l': (x,y,z), 'r': (x,y,z)} in the character's local space
    (relative to its feet, facing -Y) - arms are drawn as stick limbs to those points."""
    root = empty(name, loc, (0, 0, math.radians(facing)))
    root.scale = (scale,) * 3
    s = 1.0
    # legs
    hip_y = 0.0
    if legs == "stand":
        for sx in (-1, 1):
            rod((sx * 0.11, 0, 0.55), (sx * 0.12, -0.01, 0.06), 0.035, pants, parent=root)
            sphere((sx * 0.12, -0.06, 0.05), 0.07, "#2b211b", scale=(0.9, 1.5, 0.6), seg=16, parent=root)
    elif legs == "stride":
        rod((-0.11, 0, 0.55), (-0.16, 0.18, 0.07), 0.035, pants, parent=root)
        rod((0.11, 0, 0.55), (0.15, -0.2, 0.07), 0.035, pants, parent=root)
        sphere((-0.16, 0.14, 0.05), 0.07, "#2b211b", scale=(0.9, 1.5, 0.6), seg=16, parent=root)
        sphere((0.15, -0.26, 0.05), 0.07, "#2b211b", scale=(0.9, 1.5, 0.6), seg=16, parent=root)
    # egg body
    body = sphere((0, 0, 0.88), 0.3, coat, scale=(1.0, 0.82, 1.22), parent=root, name=name + "_body")
    # buttons / belt
    bpy.ops.mesh.primitive_torus_add(major_radius=0.25, minor_radius=0.035, location=(0, 0, 0.68))
    belt = _active()
    belt.scale = (1.0, 0.84, 0.8)
    finish(belt, toon("#3b2a1c"), w=0.01, parent=root)
    box((0, -0.235, 0.68), (0.09, 0.03, 0.07), "#f2c14e", w=0.008, parent=root)
    # head
    hr = 0.42
    head = sphere((0, 0, 1.55), hr, SKIN, parent=root, name=name + "_head")
    head.rotation_euler = tuple(math.radians(a) for a in head_tilt)
    face(head, hr, face_kind, tint)
    if beard:
        sphere((0, -hr * 0.55, -hr * 0.55), hr * 0.62, beard, scale=(1.05, 0.7, 0.75), parent=head)
        # keep mouth visible: small dark mouth over beard handled by face; beard sits below it
    if hat == "cap":          # 17th-c. Dutch flat cap, sits above the brows
        cyl((0, 0.02, hr * 0.78), hr * 1.02, hr * 0.16, hat_col, parent=head)
        sphere((0, 0.02, hr * 0.86), hr * 0.92, hat_col, scale=(1, 1, 0.42), parent=head)
    elif hat == "tricorn":
        sphere((0, 0, hr * 0.8), hr * 0.86, hat_col, scale=(1, 1, 0.5), parent=head)
        for a in (90, 210, 330):
            t = math.radians(a)
            box((math.cos(t) * hr * 0.7, math.sin(t) * hr * 0.7 - 0.0, hr * 0.78), (hr * 1.1, hr * 0.12, hr * 0.32),
                hat_col, rot=(0, 0, t + math.pi / 2), parent=head)
        sphere((0, -hr * 0.2, hr * 1.12), hr * 0.12, "#e9e3d0", parent=head)  # cockade
    elif hat == "helmet":
        sphere((0, 0, hr * 0.62), hr * 1.02, "#b9c2cc", scale=(1, 1, 0.62), parent=head)
        cyl((0, 0, hr * 0.5), hr * 1.3, hr * 0.06, "#b9c2cc", parent=head)
    # arms
    hands = hands or {"l": (-0.42, -0.1, 0.62), "r": (0.42, -0.1, 0.62)}
    for side, sx in (("l", -1), ("r", 1)):
        sh = (sx * 0.27, 0, 1.1)
        hp = hands[side]
        el = ((sh[0] + hp[0]) / 2 + sx * 0.08, (sh[1] + hp[1]) / 2 + 0.05, (sh[2] + hp[2]) / 2 - 0.06)
        rod(sh, el, 0.035, coat, parent=root)
        rod(el, hp, 0.032, coat, parent=root)
        sphere(hp, 0.075, SKIN, seg=16, parent=root, name=f"{name}_hand_{side}")
    return root


def frame_report(pts):
    """Print where named world points land in the frame (x,y in 0..1 from bottom-left; z = depth m)."""
    from bpy_extras.object_utils import world_to_camera_view
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    for name, p in pts.items():
        v = world_to_camera_view(sc, sc.camera, Vector(p))
        flag = "" if 0 <= v.x <= 1 and 0 <= v.y <= 1 and v.z > 0 else "  <-- OUT"
        print(f"FRAME {name:12s} x={v.x:5.2f} y={v.y:5.2f} d={v.z:5.2f}{flag}")


# ---------------------------------------------------------------- render

def render(path, samples=None):
    sc = bpy.context.scene
    if samples:
        sc.eevee.taa_render_samples = samples
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 94
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("WROTE", path)
