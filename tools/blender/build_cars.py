"""
Genera coches GLTF con materiales PBR y vistas previas para GONZACAR.

Se ejecuta dentro de Blender a través del servidor MCP (puerto 9876).
Crea una escena temporal, exporta los GLB a public/models y renderiza las
miniaturas a public/cars. No modifica la escena del usuario.
"""

import bpy
import bmesh
import math
import os
import numpy as np
from mathutils import Vector, Matrix

ROOT = "/home/josemi/Projects/gonzacar"
MODELS_DIR = os.path.join(ROOT, "public", "models")
CARS_DIR = os.path.join(ROOT, "public", "cars")
TEX_DIR = os.path.join(ROOT, "public", "textures", "cars")
os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(CARS_DIR, exist_ok=True)
os.makedirs(TEX_DIR, exist_ok=True)

TEST_STYLE = None

CARS = [
    ("golf", "#E8EAED", "golf"),
    ("leon", "#E63946", "hatch"),
    ("bmw", "#3A86FF", "sedan"),
    ("audi", "#C9D1D9", "hatch"),
    ("megane", "#FFBE0B", "hatch"),
    ("scirocco", "#00D1B2", "sports"),
    ("supra", "#FF7B00", "sports"),
    ("skyline", "#4F7CFF", "sports"),
    ("m3", "#E8EAED", "sports"),
    ("chiron", "#1B3B8F", "hyper"),
    ("jesko", "#15171C", "hyper"),
    ("gt3", "#D81E2C", "sports"),
]

VARIANTS = {
    "hatch": {
        "length": 4.05, "zbot": 0.27, "wheel_r": 0.33, "wheel_w": 0.24,
        "wheel_x": 0.90, "wheel_front": 1.30, "wheel_rear": -1.28,
        "zbelt": [(-1, 0.72), (-0.85, 0.82), (-0.35, 0.86), (0.10, 0.86), (0.35, 0.84), (0.60, 0.80), (0.85, 0.76), (1, 0.70)],
        "zroof": [(-1, 0.80), (-0.90, 0.92), (-0.75, 1.10), (-0.55, 1.36), (-0.25, 1.44), (0.15, 1.44), (0.30, 1.30), (0.42, 1.02), (0.55, 0.92), (0.75, 0.88), (1, 0.78)],
        "wmax": [(-1, 0.62), (-0.90, 0.80), (-0.60, 0.89), (-0.30, 0.92), (0.20, 0.92), (0.50, 0.89), (0.80, 0.82), (1, 0.62)],
        "wroof": [(-1, 0.55), (-0.90, 0.62), (-0.60, 0.68), (-0.20, 0.70), (0.15, 0.70), (0.35, 0.64), (0.50, 0.70), (0.70, 0.74), (1, 0.52)],
        "side_win": (-0.58, 0.38), "pillar": -0.16, "pillar_w": 0.07,
        "shield": (0.16, 0.46), "rear_win": (-0.98, -0.56),
        "spoiler": "medium",
    },
    "golf": {
        "length": 4.26, "zbot": 0.17, "wheel_r": 0.325, "wheel_w": 0.24,
        "wheel_x": 0.89, "wheel_front": 1.31, "wheel_rear": -1.32,
        "zbelt": [(-1, 0.90), (-0.96, 0.93), (-0.82, 0.95), (-0.55, 0.945), (-0.20, 0.935), (0.20, 0.925), (0.45, 0.905), (0.70, 0.88), (0.85, 0.845), (1, 0.79)],
        "zroof": [(-1, 0.86), (-0.98, 0.94), (-0.945, 1.06), (-0.915, 1.18), (-0.875, 1.30), (-0.825, 1.39), (-0.76, 1.44), (-0.70, 1.45), (-0.50, 1.45), (0.10, 1.45), (0.16, 1.425), (0.28, 1.30), (0.38, 1.12), (0.46, 1.00), (0.55, 0.945), (0.70, 0.905), (0.88, 0.865), (1, 0.84)],
        "wmax": [(-1, 0.83), (-0.95, 0.85), (-0.85, 0.875), (-0.60, 0.89), (-0.20, 0.90), (0.20, 0.90), (0.50, 0.89), (0.75, 0.87), (0.90, 0.85), (1, 0.83)],
        "wroof": [(-1, 0.62), (-0.90, 0.69), (-0.75, 0.71), (-0.50, 0.72), (0.0, 0.73), (0.14, 0.725), (0.30, 0.715), (0.45, 0.715), (0.60, 0.73), (0.78, 0.745), (1, 0.75)],
        "side_win": (-0.60, 0.38), "pillar": -0.04, "pillar_w": 0.02,
        "shield": (0.10, 0.44), "rear_win": (-0.942, -0.775),
        "spoiler": "roof", "black_roof": True, "gti": True,
    },
    "sedan": {
        "length": 4.72, "zbot": 0.26, "wheel_r": 0.34, "wheel_w": 0.25,
        "wheel_x": 0.92, "wheel_front": 1.48, "wheel_rear": -1.42,
        "zbelt": [(-1, 0.76), (-0.9, 0.86), (-0.4, 0.88), (0.1, 0.88), (0.4, 0.84), (0.7, 0.79), (1, 0.70)],
        "zroof": [(-1, 0.84), (-0.9, 0.96), (-0.72, 1.16), (-0.52, 1.38), (-0.25, 1.44), (0.18, 1.44), (0.32, 1.28), (0.48, 1.00), (0.62, 0.92), (0.8, 0.88), (1, 0.78)],
        "wmax": [(-1, 0.64), (-0.9, 0.82), (-0.6, 0.91), (-0.3, 0.94), (0.2, 0.93), (0.5, 0.90), (0.8, 0.83), (1, 0.64)],
        "wroof": [(-1, 0.56), (-0.9, 0.64), (-0.6, 0.69), (-0.2, 0.71), (0.15, 0.71), (0.35, 0.65), (0.52, 0.70), (0.72, 0.75), (1, 0.54)],
        "side_win": (-0.58, 0.40), "pillar": -0.14, "pillar_w": 0.07,
        "shield": (0.18, 0.50), "rear_win": (-1.02, -0.56),
        "spoiler": "lip",
    },
    "sports": {
        "length": 4.50, "zbot": 0.22, "wheel_r": 0.34, "wheel_w": 0.29,
        "wheel_x": 0.97, "wheel_front": 1.38, "wheel_rear": -1.38,
        "zbelt": [(-1, 0.70), (-0.9, 0.80), (-0.5, 0.84), (0.0, 0.84), (0.3, 0.82), (0.6, 0.77), (1, 0.66)],
        "zroof": [(-1, 0.78), (-0.9, 0.88), (-0.72, 1.02), (-0.48, 1.22), (-0.20, 1.27), (0.08, 1.26), (0.22, 1.14), (0.38, 0.94), (0.55, 0.84), (0.8, 0.81), (1, 0.73)],
        "wmax": [(-1, 0.68), (-0.9, 0.86), (-0.6, 0.96), (-0.3, 0.99), (0.2, 0.98), (0.5, 0.93), (0.8, 0.84), (1, 0.65)],
        "wroof": [(-1, 0.56), (-0.9, 0.65), (-0.6, 0.71), (-0.2, 0.73), (0.1, 0.73), (0.28, 0.66), (0.45, 0.72), (0.7, 0.78), (1, 0.55)],
        "side_win": (-0.50, 0.30), "pillar": -0.12, "pillar_w": 0.07,
        "shield": (0.12, 0.42), "rear_win": (-0.86, -0.46),
        "spoiler": "wing",
    },
    "hyper": {
        "length": 4.62, "zbot": 0.20, "wheel_r": 0.35, "wheel_w": 0.30,
        "wheel_x": 0.99, "wheel_front": 1.42, "wheel_rear": -1.42,
        "zbelt": [(-1, 0.68), (-0.9, 0.78), (-0.5, 0.82), (0.0, 0.82), (0.3, 0.79), (0.6, 0.74), (1, 0.64)],
        "zroof": [(-1, 0.76), (-0.9, 0.86), (-0.7, 0.96), (-0.45, 1.10), (-0.18, 1.14), (0.10, 1.13), (0.24, 1.04), (0.40, 0.86), (0.58, 0.79), (0.8, 0.78), (1, 0.70)],
        "wmax": [(-1, 0.70), (-0.9, 0.88), (-0.6, 0.98), (-0.3, 1.02), (0.2, 1.00), (0.5, 0.95), (0.8, 0.84), (1, 0.66)],
        "wroof": [(-1, 0.58), (-0.9, 0.67), (-0.6, 0.72), (-0.2, 0.74), (0.1, 0.74), (0.28, 0.67), (0.46, 0.73), (0.7, 0.79), (1, 0.56)],
        "side_win": (-0.46, 0.28), "pillar": -0.10, "pillar_w": 0.07,
        "shield": (0.14, 0.43), "rear_win": (-0.80, -0.42),
        "spoiler": "bigwing",
    },
}


# ---------------------------------------------------------------------------
# utils

def srgb_hex(value):
    value = value.lstrip("#")
    rgb = [int(value[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]

    def linear(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (*[linear(c) for c in rgb], 1.0)


def save_texture(name, array, colorspace="sRGB"):
    h, w = array.shape[:2]
    if array.shape[2] == 3:
        alpha = np.ones((h, w, 1), dtype=np.float32)
        array = np.concatenate([array, alpha], axis=2)
    rgba = np.clip(array, 0, 1).astype(np.float32)
    img = bpy.data.images.new(name, width=w, height=h, alpha=True)
    img.colorspace_settings.name = colorspace
    img.pixels.foreach_set(np.flipud(rgba).reshape(-1))
    path = os.path.join(TEX_DIR, name + ".png")
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    img.pack()
    return img


def normal_from_height(hm, strength=1.0):
    dx = np.roll(hm, -1, axis=1) - np.roll(hm, 1, axis=1)
    dy = np.roll(hm, -1, axis=0) - np.roll(hm, 1, axis=0)
    n = np.dstack([-dx * strength, -dy * strength, np.ones_like(hm)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n * 0.5 + 0.5


def make_textures():
    rng = np.random.default_rng(2026)

    # flakes de pintura: normal map sutil
    hm = rng.normal(0.5, 0.08, (128, 128)).astype(np.float32)
    flake = normal_from_height(hm, strength=0.9)
    flake_img = save_texture("paint_flake_normal", flake, "Non-Color")

    # carbono: tejido 2x2
    carbon = np.zeros((256, 256, 3), dtype=np.float32)
    for y in range(256):
        for x in range(256):
            cell = ((x // 12) + (y // 12)) % 2
            strand = math.sin((x + y) * 0.7) * 0.02
            v = (0.035 if cell else 0.075) + strand + rng.normal(0, 0.006)
            carbon[y, x] = (max(0, v * 1.05), max(0, v), max(0, v * 0.95))
    carbon_img = save_texture("carbon_twill", carbon, "sRGB")

    # dibujo de neumático: surcos
    hm = np.zeros((256, 512), dtype=np.float32)
    for x in range(512):
        groove = 0.5 + 0.5 * math.sin(x * 0.10)
        for y in range(256):
            hm[y, x] = groove * 0.4 + 0.3 * math.sin((x + y) * 0.22)
    tire_normal = normal_from_height(hm, strength=2.2)
    tire_img = save_texture("tire_tread_normal", tire_normal, "Non-Color")

    # matrícula GZ
    plate = np.ones((128, 256, 3), dtype=np.float32)
    plate[:, :, :] = 0.92
    glyphs = {
        "G": ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
        "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
        "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
        "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    }

    def text_tex(name, text, w, h, bg, fg, scale, tracking):
        img = np.zeros((h, w, 3), dtype=np.float32)
        img[:, :, :] = bg
        text_w = len(text) * 5 * scale + (len(text) - 1) * tracking * scale
        ox = int((w - text_w) / 2)
        oy = int((h - 7 * scale) / 2)
        for ci, ch in enumerate(text):
            glyph = glyphs[ch]
            for gy, row in enumerate(glyph):
                for gx, bit in enumerate(row):
                    if bit == "1":
                        y0 = oy + gy * scale
                        x0 = ox + (ci * (5 + tracking) + gx) * scale
                        img[y0:y0 + scale, x0:x0 + scale] = fg
        return save_texture(name, img, "sRGB")

    gti_red_img = text_tex("gti_badge_red", "GTI", 256, 96, (0.55, 0.01, 0.015), (0.93, 0.93, 0.92), 9, 2)
    gti_side_img = text_tex("gti_badge_side", "GTI", 256, 64, (0.01, 0.012, 0.015), (0.72, 0.76, 0.80), 5, 2)

    # panal para la parrilla inferior
    honey = np.zeros((256, 256, 3), dtype=np.float32)
    honey[:, :, :] = 0.006
    ctx_w = 256
    s = 17
    for row in range(-1, 10):
        for col in range(-1, 8):
            cx = col * s * 1.5
            cy = row * s * 1.732 + (s * 0.866 if col % 2 else 0)
            pts = []
            for k in range(6):
                ang = math.pi / 3 * k + math.pi / 6
                pts.append((int(cx + math.cos(ang) * s), int(cy + math.sin(ang) * s)))
            for k in range(6):
                x0, y0 = pts[k]
                x1, y1 = pts[(k + 1) % 6]
                steps = max(abs(x1 - x0), abs(y1 - y0), 1)
                for st in range(steps):
                    px = int(x0 + (x1 - x0) * st / steps)
                    py = int(y0 + (y1 - y0) * st / steps)
                    if 0 <= px < 256 and 0 <= py < 256:
                        honey[py, px] = (0.22, 0.23, 0.24)
    honey_img = save_texture("grille_honeycomb", honey, "sRGB")
    ox = 78
    for ch in "GZ":
        glyph = glyphs[ch]
        for gy, row in enumerate(glyph):
            for gx, bit in enumerate(row):
                if bit == "1":
                    y0 = 24 + gy * 11
                    x0 = ox + gx * 11
                    plate[y0:y0 + 11, x0:x0 + 11] = 0.03
        ox += 68
    plate[8:16, 8:248] = 0.03
    plate[-16:-8, 8:248] = 0.03
    plate[8:120, 8:16] = 0.03
    plate[8:120, 240:248] = 0.03
    # la vista trasera refleja la textura: guardarla espejada para que se lea bien
    plate = np.fliplr(plate)
    plate_img = save_texture("plate_gz", plate, "sRGB")

    return flake_img, carbon_img, tire_img, plate_img, gti_red_img, gti_side_img, honey_img


def make_material(name, color=(0.5, 0.5, 0.5, 1), metallic=0.0, roughness=0.5,
                  coat=0.0, coat_rough=0.03, emission=None, emission_strength=0.0,
                  alpha=1.0, normal_img=None, base_img=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color if len(color) == 4 else (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Coat Weight"].default_value = coat
    bsdf.inputs["Coat Roughness"].default_value = coat_rough
    bsdf.inputs["Alpha"].default_value = alpha
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1) if len(emission) == 3 else emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if normal_img:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = normal_img
        tex.interpolation = "Linear"
        nrm = nodes.new("ShaderNodeNormalMap")
        nrm.inputs["Strength"].default_value = 0.025
        links.new(tex.outputs["Color"], nrm.inputs["Color"])
        links.new(nrm.outputs["Normal"], bsdf.inputs["Normal"])
    if base_img:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = base_img
        tex.interpolation = "Linear"
        links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    mat.diffuse_color = color if len(color) == 4 else (*color, 1)
    return mat


def add_uv_box(obj, scale=0.5):
    mesh = obj.data
    uv = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        n = poly.normal
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index].co
            if abs(n.x) >= abs(n.y) and abs(n.x) >= abs(n.z):
                u, w = v.y * scale + 0.5, v.z * scale + 0.5
            elif abs(n.y) >= abs(n.z):
                u, w = v.x * scale + 0.5, v.z * scale + 0.5
            else:
                u, w = v.x * scale + 0.5, v.y * scale + 0.5
            uv.data[li].uv = (u, w)


def add_uv_cylinder_x(obj, width):
    mesh = obj.data
    uv = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index].co
            u = (math.atan2(v.z, v.y) / (2 * math.pi)) % 1.0
            w = (v.x / width) + 0.5
            uv.data[li].uv = (u, w)


def add_plane_uv(obj):
    mesh = obj.data
    uv = mesh.uv_layers.new(name="UVMap")
    xs = [v.co.x for v in mesh.vertices]
    zs = [v.co.z for v in mesh.vertices]
    minx, maxx, minz, maxz = min(xs), max(xs), min(zs), max(zs)
    sx = max(1e-6, maxx - minx)
    sz = max(1e-6, maxz - minz)
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index].co
            uv.data[li].uv = (1.0 - (v.x - minx) / sx, (v.z - minz) / sz)


def make_object(name, verts, faces, collection, mat=None, parent=None, smooth=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.validate()
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    if parent:
        obj.parent = parent
    if mat:
        mesh.materials.append(mat)
    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True
    return obj


def make_box(name, size, location, collection, mat, parent=None, bevel=0.0, rot=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, verts=bm.verts, vec=size)
    if rot:
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=rot)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.location = location
    if parent:
        obj.parent = parent
    if mat:
        mesh.materials.append(mat)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
    return obj


def make_cylinder_x(name, radius, depth, location, collection, mat, parent=None, segments=32):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segments,
        radius1=radius, radius2=radius, depth=depth,
    )
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 4, "Y"))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.location = location
    if parent:
        obj.parent = parent
    if mat:
        mesh.materials.append(mat)
    return obj


def profile(t, pts):
    if t <= pts[0][0]:
        return pts[0][1]
    for (t0, v0), (t1, v1) in zip(pts, pts[1:]):
        if t <= t1:
            f = (t - t0) / (t1 - t0) if t1 > t0 else 0.0
            return v0 + (v1 - v0) * f
    return pts[-1][1]


def build_body(cfg, style, collection, mat_paint, mat_glass, body_group, mat_black=None):
    L = cfg["length"]
    zbot = cfg["zbot"]
    N = 34
    loops = []
    for i in range(N):
        t = -1.0 + 2.0 * i / (N - 1)
        y = t * L / 2
        zb = profile(t, cfg["zbelt"])
        zr = profile(t, cfg["zroof"])
        wm = profile(t, cfg["wmax"])
        twf = cfg["wheel_front"] / (L / 2)
        twr = cfg["wheel_rear"] / (L / 2)
        fender = 0.12 if style == "golf" else 0.20 if style in ("sports", "hyper") else 0.18
        wm += fender * (
            math.exp(-pow((t - twf) / 0.12, 2)) +
            math.exp(-pow((t - twr) / 0.12, 2))
        )
        wr = profile(t, cfg["wroof"])
        half = [
            (0.0, zbot),
            (wm * 0.55, zbot),
            (wm * 0.92, zbot + 0.055),
            (wm * 0.99, (zbot + zb) * 0.5),
            (wm * 0.97, zb),
            (wr, zr - 0.025),
            (wr * 0.55, zr),
        ]
        loop = [(0.0, y, zbot)]
        loop += [(x, y, z) for x, z in half[1:]]
        loop += [(0.0, y, zr)]
        loop += [(-x, y, z) for x, z in reversed(half[1:])]
        loops.append(loop)

    verts = []
    for loop in loops:
        verts.extend(loop)
    ring = len(loops[0])
    faces = []
    for i in range(N - 1):
        for j in range(ring):
            a = i * ring + j
            b = i * ring + (j + 1) % ring
            c = (i + 1) * ring + (j + 1) % ring
            d = (i + 1) * ring + j
            faces.append((a, b, c, d))

    # tapas delanteras/traseras
    for end, sign in ((0, -1), (N - 1, 1)):
        center_index = len(verts)
        loop = loops[end]
        cy = sign * L / 2
        cz = zbot + (profile(1 if sign > 0 else -1, cfg["zbelt"]) - zbot) * 0.5
        verts.append((0.0, cy, cz))
        for j in range(ring):
            a = end * ring + j
            b = end * ring + (j + 1) % ring
            if sign > 0:
                faces.append((a, b, center_index))
            else:
                faces.append((b, a, center_index))

    body = make_object(f"body_{style}", verts, faces, collection, mat_paint, smooth=True)

    # suavizado de la chapa
    bpy.context.view_layer.objects.active = body
    mod = body.modifiers.new("Subdivision", "SUBSURF")
    mod.levels = 2
    mod.render_levels = 2
    bpy.ops.object.modifier_apply(modifier=mod.name)

    # recortar pasos de rueda
    cutter_mat = make_material("__cutter", (0.5, 0.5, 0.5, 1), roughness=1)
    for side in (-1, 1):
        for wy in (cfg["wheel_front"], cfg["wheel_rear"]):
            cutter = make_cylinder_x(
                f"cut_{style}_{side}_{wy}", cfg["wheel_r"] + 0.045, 0.55,
                (side * cfg["wheel_x"], wy, cfg["wheel_r"]),
                collection, cutter_mat, segments=32,
            )
            boolean = body.modifiers.new("WheelArch", "BOOLEAN")
            boolean.operation = "DIFFERENCE"
            boolean.object = cutter
            boolean.solver = "EXACT"
            bpy.context.view_layer.objects.active = body
            bpy.ops.object.modifier_apply(modifier=boolean.name)
            bpy.data.objects.remove(cutter, do_unlink=True)

    # el boolean añade el material del cortador; dejar solo pintura
    body.data.materials.clear()
    body.data.materials.append(mat_paint)
    for poly in body.data.polygons:
        poly.material_index = 0

    add_uv_box(body, scale=0.55)

    if cfg.get("black_roof") and mat_black:
        body.data.materials.append(mat_black)
        for poly in body.data.polygons:
            c = poly.center
            n = poly.normal
            t = c.y / (L / 2)
            b_pillar = (
                -0.075 < t < -0.005 and abs(n.x) > 0.25
                and c.z > profile(t, cfg["zbelt"]) + 0.04
            )
            if (-0.73 < t < 0.17 and n.z > 0.5 and c.z > profile(t, cfg["zbelt"]) + 0.30) or b_pillar:
                poly.material_index = 1

    build_windows(cfg, style, collection, mat_glass, body_group, L)
    return body


def make_panel(name, rows, collection, mat, parent):
    cols = len(rows[0])
    verts = [p for row in rows for p in row]
    faces = []
    for r in range(len(rows) - 1):
        for c in range(cols - 1):
            a = r * cols + c
            b = a + 1
            d = (r + 1) * cols + c
            e = d + 1
            faces.append((a, b, e, d))
    obj = make_object(name, verts, faces, collection, mat, parent=parent, smooth=True)
    return obj


def build_windows(cfg, style, collection, mat_glass, parent, L):
    mat_glass.use_backface_culling = False

    def roof_panel(name, t0, t1, width_factor):
        rows = []
        for i in range(7):
            t = t0 + (t1 - t0) * i / 6
            y = t * L / 2
            w = profile(t, cfg["wroof"]) * width_factor
            z = profile(t, cfg["zroof"]) + 0.007
            rows.append([(-w, y, z), (w, y, z)])
        return make_panel(name, rows, collection, mat_glass, parent)

    roof_panel(f"rear_glass_{style}", cfg["rear_win"][0], cfg["rear_win"][1], 0.75)
    roof_panel(f"windshield_{style}", cfg["shield"][0], cfg["shield"][1], 0.75)

    a, b = cfg["side_win"]
    pillar = cfg["pillar"]
    gap = cfg["pillar_w"]
    ranges = [(a, pillar - gap), (pillar + gap, b)]
    for side in (-1, 1):
        for idx, (t0, t1) in enumerate(ranges):
            rows = []
            for i in range(6):
                t = t0 + (t1 - t0) * i / 5
                y = t * L / 2
                zb = profile(t, cfg["zbelt"])
                zr = profile(t, cfg["zroof"])
                wb = profile(t, cfg["wmax"])
                wr = profile(t, cfg["wroof"])
                row = []
                for f in (0.06, 0.92):
                    x = wb + (wr - wb) * f + side * 0.006
                    z = zb + (zr - zb) * f
                    row.append((side * x, y, z))
                rows.append(row)
            make_panel(f"side_glass_{style}_{side}_{idx}", rows, collection, mat_glass, parent)


def build_wheel(style, cfg, side, position, collection, mats, parent, front):
    x, y, z = position
    steer = None
    corner = ("F" if front else "R") + ("L" if side < 0 else "R")
    if front:
        steer = bpy.data.objects.new(f"Steer{corner}_{style}", None)
        collection.objects.link(steer)
        steer.parent = parent
        steer.location = (x, y, z)
        wheel_parent = steer
        wheel_loc = (0, 0, 0)
    else:
        wheel_parent = parent
        wheel_loc = (x, y, z)

    wheel = bpy.data.objects.new(f"Wheel{corner}_{style}", None)
    collection.objects.link(wheel)
    wheel.parent = wheel_parent
    wheel.location = wheel_loc

    tire = make_cylinder_x(
        f"tire_{style}_{side}_{front}", cfg["wheel_r"], cfg["wheel_w"],
        (0, 0, 0), collection, mats["tire"], parent=wheel, segments=32,
    )
    add_uv_cylinder_x(tire, cfg["wheel_w"])
    outer = side
    make_cylinder_x(
        f"rim_{style}_{side}_{front}", cfg["wheel_r"] * 0.7, cfg["wheel_w"] + 0.01,
        (0, 0, 0), collection, mats["rimDark"], parent=wheel, segments=24,
    )
    make_cylinder_x(
        f"lip_{style}_{side}_{front}", cfg["wheel_r"] * 0.76, 0.022,
        (outer * (cfg["wheel_w"] / 2 + 0.003), 0, 0), collection, mats["chrome"],
        parent=wheel, segments=24,
    )
    make_cylinder_x(
        f"face_{style}_{side}_{front}", cfg["wheel_r"] * 0.7, 0.03,
        (outer * (cfg["wheel_w"] / 2 + 0.02), 0, 0), collection, mats["rimFace"] if cfg.get("gti") else mats["rimDark"],
        parent=wheel, segments=24,
    )
    make_cylinder_x(
        f"hub_{style}_{side}_{front}", cfg["wheel_r"] * 0.16, 0.055,
        (outer * (cfg["wheel_w"] / 2 + 0.04), 0, 0), collection, mats["chrome"],
        parent=wheel, segments=16,
    )
    # radios de aleación
    spoke_w = 0.09 if cfg.get("gti") else 0.038
    for k in range(5):
        ang = k * (2 * math.pi / 5)
        spoke = make_box(
            f"spoke_{style}_{side}_{front}_{k}", (0.035, spoke_w, cfg["wheel_r"] * 1.42),
            (0, 0, 0), collection, mats["rim"], parent=wheel,
            rot=Matrix.Rotation(ang, 4, "X"),
        )
        spoke.location = (outer * (cfg["wheel_w"] / 2 + 0.038), 0, 0)
    return wheel, steer


def build_details(style, cfg, body_group, collection, mats):
    L = cfg["length"]
    half = L / 2
    zbot = cfg["zbot"]
    zr_rear = profile(-0.8, cfg["zroof"])
    zr_front = profile(0.85, cfg["zroof"])
    wf = profile(0.8, cfg["wmax"])
    wr = profile(-0.8, cfg["wmax"])

    # faldones y splitter
    aero_mat = mats["gloss"] if cfg.get("gti") else mats["carbon"]
    for side in (-1, 1):
        make_box(
            f"skirt_{style}_{side}", (0.08, 1.9, 0.12),
            (side * (wf - 0.015), 0, zbot + 0.02),
            collection, aero_mat, parent=body_group, bevel=0.015,
        )
    make_box(f"splitter_{style}", (1.55, 0.34, 0.06), (0, half - 0.13, zbot + 0.01),
             collection, aero_mat, parent=body_group, bevel=0.02)
    make_box(f"diffuser_{style}", (1.55, 0.32, 0.08), (0, -half + 0.12, zbot + 0.01),
             collection, aero_mat, parent=body_group, bevel=0.015)

    # parrilla / branquias
    if cfg.get("gti"):
        # parrilla superior de panal, línea roja y logo GTI
        make_box(f"grille_{style}", (0.92, 0.055, 0.095), (0, half + 0.002, zbot + 0.54),
                 collection, mats["honeycomb"], parent=body_group, bevel=0.008)
        make_box(f"grille_redline_{style}", (0.93, 0.018, 0.022),
                 (0, half + 0.038, zbot + 0.578), collection, mats["gtiRed"],
                 parent=body_group, bevel=0.004)
        front_badge = make_box(f"gti_badge_{style}", (0.13, 0.014, 0.048),
                 (0.27, half + 0.041, zbot + 0.542), collection, mats["gtiRed"],
                 parent=body_group)
        add_plane_uv(front_badge)
        make_box(f"lower_grille_frame_{style}", (1.24, 0.05, 0.215),
                 (0, half - 0.005, zbot + 0.21), collection, mats["gloss"],
                 parent=body_group, bevel=0.016)
        make_box(f"lower_grille_{style}", (1.14, 0.045, 0.17),
                 (0, half + 0.014, zbot + 0.21), collection, mats["honeycomb"],
                 parent=body_group, bevel=0.012)
        for side in (-1, 1):
            make_box(f"bumper_wing_{style}_{side}", (0.10, 0.05, 0.22),
                     (side * 0.58, half - 0.002, zbot + 0.24),
                     collection, mats["gloss"], parent=body_group, bevel=0.012)
            side_badge = make_box(
                f"gti_side_badge_{style}_{side}", (0.014, 0.10, 0.038),
                (side * 0.895, 0.92, zbot + 0.60),
                collection, mats["caliper"], parent=body_group, bevel=0.004,
            )
            side_badge.rotation_euler = (0, 0, 0)
    else:
        make_box(f"grille_{style}", (1.02, 0.06, 0.18), (0, half - 0.02, zbot + 0.30),
                 collection, mats["dark"], parent=body_group, bevel=0.01)

    # faros
    for side in (-1, 1):
        if cfg.get("gti"):
            make_box(
                f"headlight_housing_{style}_{side}", (0.40, 0.055, 0.145),
                (side * 0.56, half - 0.012, zbot + 0.54),
                collection, mats["dark"], parent=body_group, bevel=0.018,
                rot=Matrix.Rotation(side * 0.10, 4, "Z"),
            )
            make_box(
                f"headlight_{style}_{side}", (0.33, 0.035, 0.08),
                (side * 0.56, half + 0.018, zbot + 0.545),
                collection, mats["head"], parent=body_group, bevel=0.012,
                rot=Matrix.Rotation(side * 0.10, 4, "Z"),
            )
            make_box(
                f"drl_{style}_{side}", (0.27, 0.02, 0.016),
                (side * 0.56, half + 0.040, zbot + 0.585),
                collection, mats["head"], parent=body_group,
            )
        else:
            make_box(
                f"headlight_housing_{style}_{side}", (0.52, 0.06, 0.16),
                (side * 0.54, half - 0.015, zbot + 0.50),
                collection, mats["dark"], parent=body_group, bevel=0.02,
            )
            make_box(
                f"headlight_{style}_{side}", (0.43, 0.04, 0.075),
                (side * 0.54, half + 0.018, zbot + 0.50),
                collection, mats["head"], parent=body_group, bevel=0.015,
            )

    # pilotos traseros
    if cfg.get("gti"):
        make_box(
            f"tail_band_{style}", (1.34, 0.03, 0.145),
            (0, -half - 0.010, zbot + 0.54), collection, mats["gloss"],
            parent=body_group, bevel=0.008,
        )
        for side in (-1, 1):
            make_box(
                f"taillight_{style}_{side}", (0.42, 0.06, 0.105),
                (side * 0.53, -half - 0.045, zbot + 0.54),
                collection, mats["brake"], parent=body_group, bevel=0.010,
            )
        make_box(
            f"tail_chrome_{style}", (0.62, 0.025, 0.014),
            (0, -half - 0.038, zbot + 0.54),
            collection, mats["chrome"], parent=body_group,
        )
        for side in (-1, 1):
            make_box(
                f"rear_reflector_{style}_{side}", (0.10, 0.03, 0.035),
                (side * 0.50, -half - 0.026, zbot + 0.075),
                collection, mats["brake"], parent=body_group, bevel=0.006,
            )
        rear_badge = make_box(
            f"gti_rear_badge_{style}", (0.13, 0.014, 0.048),
            (0.55, -half - 0.026, zbot + 0.42),
            collection, mats["gtiRed"], parent=body_group,
        )
        add_plane_uv(rear_badge)
        rear_uv = rear_badge.data.uv_layers.active
        for poly in rear_badge.data.polygons:
            if poly.normal.y < -0.5:
                for li in poly.loop_indices:
                    rear_uv.data[li].uv.x = 1.0 - rear_uv.data[li].uv.x
        make_box(
            f"rear_bumper_black_{style}", (1.24, 0.04, 0.19),
            (0, -half - 0.004, zbot + 0.13), collection, mats["gloss"],
            parent=body_group, bevel=0.012,
        )
    else:
        for side in (-1, 1):
            make_box(
                f"taillight_{style}_{side}", (0.58, 0.045, 0.13),
                (side * 0.58, -half - 0.014, zbot + 0.50),
                collection, mats["brake"], parent=body_group, bevel=0.014,
            )
        make_box(
            f"taillight_bar_{style}", (0.50, 0.035, 0.035),
            (0, -half - 0.016, zbot + 0.50),
            collection, mats["brake"], parent=body_group,
        )
        make_box(
            f"rear_panel_{style}", (1.48, 0.05, 0.22),
            (0, -half + 0.005, zbot + 0.50),
            collection, mats["dark"], parent=body_group, bevel=0.01,
        )

    if cfg.get("gti"):
        for side in (-1, 1):
            make_box(
                f"crease_{style}_{side}", (0.02, 2.35, 0.018),
                (side * 0.892, 0.0, zbot + 0.63),
                collection, mats["paint"], parent=body_group, bevel=0.004,
            )
            for hy in (0.10, -0.62):
                make_box(
                    f"handle_{style}_{side}_{hy}", (0.014, 0.16, 0.028),
                    (side * 0.898, hy, zbot + 0.70),
                    collection, mats["chrome"], parent=body_group, bevel=0.005,
                )

    # matrícula
    plate_mesh = make_object(
        f"plate_{style}",
        [(-0.23, -half - 0.035, zbot + 0.17), (0.23, -half - 0.035, zbot + 0.17),
         (0.23, -half - 0.035, zbot + 0.33), (-0.23, -half - 0.035, zbot + 0.33)],
        [(0, 1, 2, 3)], collection, mats["plate"], parent=body_group,
    )
    add_plane_uv(plate_mesh)

    # escapes
    ex_x = 0.55 if cfg.get("gti") else 0.32
    ex_z = zbot + 0.10 if cfg.get("gti") else zbot + 0.05
    for side in (-1, 1):
        ex = make_cylinder_x(f"exhaust_{style}_{side}", 0.06 if cfg.get("gti") else 0.055,
                             0.22 if cfg.get("gti") else 0.18,
                             (side * ex_x, -half - 0.04, ex_z),
                             collection, mats["chrome"], parent=body_group, segments=16)
        ex.rotation_euler = (0, 0, math.pi / 2)

    # espejos
    mirror_mat = mats["gloss"] if cfg.get("gti") else mats["paint"]
    for side in (-1, 1):
        make_box(f"mirror_{style}_{side}", (0.17, 0.11, 0.075),
                 (side * (wf + 0.09), 0.62, zbot + 0.70),
                 collection, mirror_mat, parent=body_group, bevel=0.03)

    # alerón
    if cfg["spoiler"] in ("wing", "bigwing", "medium"):
        big = cfg["spoiler"] == "bigwing"
        medium = cfg["spoiler"] == "medium"
        wing_y = -half + 0.30
        wing_z = zr_rear + (0.24 if big else 0.14 if medium else 0.17)
        wing_w = 1.82 if big else 1.5 if medium else 1.68
        make_box(f"wing_{style}", (wing_w, 0.36, 0.055),
                 (0, wing_y, wing_z), collection, mats["carbon"],
                 parent=body_group, bevel=0.02)
        for side in (-1, 1):
            make_box(f"wing_endplate_{style}_{side}", (0.025, 0.46, 0.24),
                     (side * (wing_w / 2 - 0.01), wing_y, wing_z + 0.02),
                     collection, mats["carbon"], parent=body_group, bevel=0.008)
            make_box(f"wing_support_{style}_{side}", (0.06, 0.16, wing_z - zr_rear + 0.06),
                     (side * 0.55, wing_y, (wing_z + zr_rear) / 2),
                     collection, mats["carbon"], parent=body_group, bevel=0.01)
        make_box(f"duck_{style}", (1.48, 0.22, 0.06),
                 (0, -half + 0.34, zr_rear + 0.015), collection, mats["paint"],
                 parent=body_group, bevel=0.015)
        make_box(f"antenna_{style}", (0.025, 0.025, 0.26),
                 (0, -half + 0.62, zr_rear + 0.32), collection, mats["dark"],
                 parent=body_group, bevel=0.005)
    elif cfg["spoiler"] == "small":
        make_box(f"wing_{style}", (1.22, 0.20, 0.05),
                 (0, -half + 0.18, zr_rear + 0.06), collection, mats["carbon"],
                 parent=body_group, bevel=0.015)
    elif cfg["spoiler"] == "roof":
        roof_z = profile(-0.73, cfg["zroof"])
        make_box(f"roof_spoiler_{style}", (1.32, 0.22, 0.05),
                 (0, -half + 0.57, roof_z + 0.012), collection, mats["gloss"],
                 parent=body_group, bevel=0.012)
        make_box(f"roof_spoiler_lip_{style}", (1.18, 0.12, 0.028),
                 (0, -half + 0.65, roof_z + 0.048), collection, mats["gloss"],
                 parent=body_group, bevel=0.008)
        make_box(f"roof_brakelight_{style}", (0.46, 0.012, 0.018),
                 (0, -half + 0.455, roof_z + 0.020), collection, mats["brake"],
                 parent=body_group, bevel=0.003)
    elif cfg["spoiler"] == "lip":
        make_box(f"lip_{style}", (1.25, 0.12, 0.035),
                 (0, -half + 0.12, zr_rear + 0.03), collection, mats["paint"],
                 parent=body_group, bevel=0.01)


def build_car(style, collection, mats, paint_mat):
    cfg = VARIANTS[style]
    root = bpy.data.objects.new(f"Car_{style}", None)
    collection.objects.link(root)

    body_group = bpy.data.objects.new(f"Body_{style}", None)
    collection.objects.link(body_group)
    body_group.parent = root

    body = build_body(cfg, style, collection, paint_mat, mats["glass"], body_group, mats.get("gloss") if cfg.get("black_roof") else None)
    body.parent = body_group

    for side in (-1, 1):
        for front in (True, False):
            wy = cfg["wheel_front"] if front else cfg["wheel_rear"]
            build_wheel(style, cfg, side, (side * cfg["wheel_x"], wy, cfg["wheel_r"]),
                        collection, mats, root, front)

    if cfg.get("gti"):
        for side in (-1, 1):
            for front in (True, False):
                wy = cfg["wheel_front"] if front else cfg["wheel_rear"]
                make_box(
                    f"caliper_{style}_{side}_{front}", (0.012, 0.10, 0.16),
                    (side * (cfg["wheel_x"] + 0.129), wy - 0.15, cfg["wheel_r"]),
                    collection, mats["caliper"], parent=root, bevel=0.008,
                )

    # pozos de rueda oscuros para tapar el interior del recorte
    for side in (-1, 1):
        for wy in (cfg["wheel_front"], cfg["wheel_rear"]):
            make_cylinder_x(
                f"well_{style}_{side}_{wy}", cfg["wheel_r"] + 0.07, 0.26,
                (side * (cfg["wheel_x"] - 0.16), wy, cfg["wheel_r"]),
                collection, mats["dark"], parent=body_group, segments=24,
            )

    build_details(style, cfg, body_group, collection, mats)
    return root, body_group


# ---------------------------------------------------------------------------
# scene / materials / preview

def join_car_parts(style, collection, root, body_group):
    meshes = [o for o in root.children_recursive if o.type == "MESH"]
    for obj in meshes:
        if any(m and m.name.startswith("Carbon") for m in obj.data.materials):
            if not obj.data.uv_layers:
                add_uv_box(obj)

    # aplicar biseles antes de unir
    for obj in list(meshes):
        if obj.type != "MESH":
            continue
        if not obj.modifiers:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        for mod in list(obj.modifiers):
            try:
                bpy.ops.object.modifier_apply(modifier=mod.name)
            except Exception:
                try:
                    obj.modifiers.remove(mod)
                except Exception:
                    pass

    # una sola malla para toda la carrocería
    body = None
    for obj in meshes:
        if obj.name.startswith(f"body_{style}"):
            body = obj
            break
    body_meshes = [o for o in root.children_recursive if o.type == "MESH" and o is not None and o.parent and (o.parent == body_group or o.parent.parent == body_group)]
    if body and len(body_meshes) > 1:
        bpy.ops.object.select_all(action="DESELECT")
        for o in body_meshes:
            o.select_set(True)
        bpy.context.view_layer.objects.active = body
        bpy.ops.object.join()

    # una sola malla por rueda (mantiene el empty para girar)
    for corner in ("FL", "FR", "RL", "RR"):
        wheel_empty = None
        for obj in root.children_recursive:
            if obj.type == "EMPTY" and (obj.name == f"Wheel{corner}_{style}" or obj.name.startswith(f"Wheel{corner}_{style}.")):
                wheel_empty = obj
                break
        if not wheel_empty:
            continue
        wheel_meshes = [o for o in wheel_empty.children if o.type == "MESH"]
        if len(wheel_meshes) <= 1:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        for o in wheel_meshes:
            o.select_set(True)
        tire = next((o for o in wheel_meshes if o.name.startswith("tire_")), wheel_meshes[0])
        bpy.context.view_layer.objects.active = tire
        bpy.ops.object.join()


def setup_materials(flake_img, carbon_img, tire_img, plate_img, gti_red_img, gti_side_img, honey_img, style):
    paint = make_material(
        f"Paint_{style}", srgb_hex("#BFC4C9"), metallic=0.55, roughness=0.23,
        coat=1.0, coat_rough=0.035, normal_img=flake_img,
    )
    glass = make_material("Glass", (0.006, 0.009, 0.014, 1), metallic=0.35, roughness=0.06, coat=1.0)
    tire = make_material("Tire", (0.012, 0.012, 0.014, 1), roughness=0.9, normal_img=tire_img)
    rim = make_material("Rim", (0.62, 0.64, 0.67, 1), metallic=0.75, roughness=0.3)
    rim_dark = make_material("RimDark", (0.03, 0.033, 0.038, 1), metallic=0.45, roughness=0.42)
    rim_face = make_material("RimFace", (0.14, 0.15, 0.17, 1), metallic=0.55, roughness=0.34)
    caliper = make_material("Caliper", (0.6, 0.035, 0.02, 1), metallic=0.25, roughness=0.4)
    chrome = make_material("Chrome", (0.72, 0.74, 0.78, 1), metallic=1.0, roughness=0.12)
    carbon = make_material("Carbon", (0.07, 0.07, 0.075, 1), metallic=0.35, roughness=0.36, base_img=carbon_img)
    dark = make_material("Dark", (0.015, 0.016, 0.018, 1), metallic=0.2, roughness=0.5)
    gloss = make_material("Gloss", (0.006, 0.007, 0.009, 1), metallic=0.5, roughness=0.08, coat=1.0, coat_rough=0.02)
    brake = make_material("BrakeLight", (0.35, 0.01, 0.005, 1), metallic=0.1, roughness=0.2,
                          emission=(1.0, 0.015, 0.005), emission_strength=3.5)
    head = make_material("Headlight", (0.9, 0.85, 0.7, 1), metallic=0.1, roughness=0.15,
                         emission=(1.0, 0.92, 0.7), emission_strength=3.0)
    plate = make_material("Plate", (0.9, 0.9, 0.9, 1), metallic=0.0, roughness=0.5, base_img=plate_img)
    gti_red = make_material("GTIRed", (0.55, 0.01, 0.015, 1), metallic=0.1, roughness=0.42, base_img=gti_red_img)
    gti_side = make_material("GTISide", (0.01, 0.012, 0.015, 1), metallic=0.3, roughness=0.42, base_img=gti_side_img)
    honeycomb = make_material("Honeycomb", (0.01, 0.01, 0.01, 1), metallic=0.2, roughness=0.65, base_img=honey_img)
    return {
        "paint": paint, "glass": glass, "tire": tire, "rim": rim, "rimDark": rim_dark, "rimFace": rim_face,
        "caliper": caliper, "chrome": chrome, "carbon": carbon, "dark": dark,
        "gloss": gloss, "brake": brake, "head": head, "plate": plate,
        "gtiRed": gti_red, "gtiSide": gti_side, "honeycomb": honeycomb,
    }


def setup_preview(scene):
    scene.render.engine = "BLENDER_EEVEE"
    try:
        scene.eevee.taa_render_samples = 128
    except Exception:
        pass
    scene.render.resolution_x = 640
    scene.render.resolution_y = 400
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Standard"
    try:
        scene.view_settings.look = "None"
    except Exception:
        pass
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0

    world = bpy.data.worlds.new("GZ_World")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.025, 0.03, 0.038, 1)
    bg.inputs[1].default_value = 0.55
    scene.world = world

    cam_data = bpy.data.cameras.new("GZ_Camera")
    cam_data.lens = 68
    cam = bpy.data.objects.new("GZ_Camera", cam_data)
    scene.collection.objects.link(cam)
    cam.location = (4.6, -8.4, 2.85)
    target = Vector((0, 0, 0.66))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam

    def area(name, loc, energy, size, color):
        lamp = bpy.data.lights.new(name, "AREA")
        lamp.energy = energy
        lamp.shape = "DISK"
        lamp.size = size
        lamp.color = color
        obj = bpy.data.objects.new(name, lamp)
        scene.collection.objects.link(obj)
        obj.location = loc
        obj.rotation_euler = (target - obj.location).to_track_quat("-Z", "Y").to_euler()
        return obj

    area("Key", (4.5, -4.5, 6.0), 1000, 5.0, (1.0, 0.94, 0.86))
    area("Fill", (-5.0, -2.5, 3.2), 420, 6.0, (0.78, 0.88, 1.0))
    area("Rim", (0.0, 5.5, 5.2), 800, 4.0, (1.0, 0.98, 0.95))
    area("Top", (0.0, 0.0, 7.2), 320, 5.0, (1.0, 1.0, 1.0))
    area("RearFill", (5.0, 3.0, 2.8), 320, 4.0, (0.9, 0.95, 1.0))
    return cam


def purge_orphans():
    for _ in range(4):
        for obj in list(bpy.data.objects):
            if obj.users == 0:
                bpy.data.objects.remove(obj, do_unlink=True)
        for mesh in list(bpy.data.meshes):
            if mesh.users == 0:
                bpy.data.meshes.remove(mesh)
        for mat in list(bpy.data.materials):
            if mat.users == 0:
                bpy.data.materials.remove(mat)
        for img in list(bpy.data.images):
            if img.users == 0:
                bpy.data.images.remove(img)
        for coll in list(bpy.data.collections):
            if coll.users == 0:
                bpy.data.collections.remove(coll)


def main():
    purge_orphans()
    # evitar restos de ejecuciones previas
    for name in ("GZ_TMP",):
        sc = bpy.data.scenes.get(name)
        if sc:
            bpy.data.scenes.remove(sc)
    for mat_name in ("__probe__",):
        mat = bpy.data.materials.get(mat_name)
        if mat:
            bpy.data.materials.remove(mat)

    orig_scene = bpy.context.window.scene
    scene = bpy.data.scenes.new("GZ_TMP")
    bpy.context.window.scene = scene
    scene.render.engine = "BLENDER_EEVEE"

    flake_img, carbon_img, tire_img, plate_img, gti_red_img, gti_side_img, honey_img = make_textures()

    styles = [TEST_STYLE] if TEST_STYLE else list(VARIANTS.keys())
    built = {}
    for style in styles:
        coll = bpy.data.collections.new(f"GZ_{style}")
        scene.collection.children.link(coll)
        mats = setup_materials(flake_img, carbon_img, tire_img, plate_img, gti_red_img, gti_side_img, honey_img, style)
        root, body_group = build_car(style, coll, mats, mats["paint"])
        join_car_parts(style, coll, root, body_group)
        built[style] = {"coll": coll, "root": root, "mats": mats}

        # exportar
        for o in scene.objects:
            try:
                o.select_set(False)
            except Exception:
                pass
        root.select_set(True)
        for child in root.children_recursive:
            child.select_set(True)
        bpy.context.view_layer.objects.active = root
        path = os.path.join(MODELS_DIR, f"{style}.glb")
        bpy.ops.export_scene.gltf(
            filepath=path,
            export_format="GLB",
            use_selection=True,
            use_active_scene=True,
            export_apply=True,
            export_yup=True,
            export_materials="EXPORT",
            export_cameras=False,
            export_lights=False,
            export_animations=False,
        )

    # preview
    setup_preview(scene)
    preview_cars = [(cid, col, style) for cid, col, style in CARS if style in built]
    if TEST_STYLE:
        preview_cars = [c for c in preview_cars if c[2] == TEST_STYLE]

    for cid, color_hex, style in preview_cars:
        for s, info in built.items():
            info["coll"].hide_render = (s != style)
        paint = built[style]["mats"]["paint"]
        bsdf = paint.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = srgb_hex(color_hex)
        scene.render.filepath = os.path.join(CARS_DIR, f"{cid}.png")
        bpy.ops.render.render(write_still=True)

    # limpiar
    bpy.context.window.scene = orig_scene
    bpy.data.scenes.remove(scene)
    purge_orphans()

    files = []
    for style in built:
        p = os.path.join(MODELS_DIR, f"{style}.glb")
        if os.path.exists(p):
            files.append((style, os.path.getsize(p)))
    previews = []
    for cid, _, style in preview_cars:
        p = os.path.join(CARS_DIR, f"{cid}.png")
        if os.path.exists(p):
            previews.append((cid, os.path.getsize(p)))

    return {
        "styles": styles,
        "glb": files,
        "previews": previews,
        "test_style": TEST_STYLE,
    }


result = main()
