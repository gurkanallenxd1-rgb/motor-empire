#!/usr/bin/env python3
"""
Builds authored glTF 2.0 (.glb) 3D assets for Motor Empire v0.23 Stage 4.1.1:
  - assets/3d/models/lift-10.glb  (reference: assets/platforms/lift-10.webp)
  - assets/3d/models/lift-20.glb  (reference: assets/platforms/lift-20.webp)
  - assets/3d/models/pad-10.glb   (reference: assets/platforms/pad-10.webp)
  - assets/3d/models/pad-20.glb   (reference: assets/platforms/pad-20.webp)
Each GLB embeds multi-mesh PBR geometry and 512x512 procedural PNG textures
(baseColor, roughness/metallic, normal) generated with numpy + Pillow.
"""
import io
import json
import math
import struct
from pathlib import Path
import numpy as np
from PIL import Image

OUT_DIR = Path(__file__).resolve().parent.parent / 'assets' / '3d' / 'models'
OUT_DIR.mkdir(parents=True, exist_ok=True)


def png_bytes(arr: np.ndarray) -> bytes:
    img = Image.fromarray(arr.astype(np.uint8))
    buf = io.BytesIO()
    img.save(buf, format='PNG', optimize=True)
    return buf.getvalue()


def make_diamond_plate_textures(size=512):
    """Generates diamond-plate color, normal, and metallicRoughness PNGs."""
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    u = (x / size) * 16.0
    v = (y / size) * 8.0
    fu = np.mod(u, 1.0) - 0.5
    fv = np.mod(v, 1.0) - 0.5
    # Alternating 45 deg and -45 deg raised lugs
    cell = (np.floor(u).astype(int) + np.floor(v).astype(int)) % 2
    c45 = 0.7071
    rx = np.where(cell == 0, fu * c45 - fv * c45, fu * c45 + fv * c45)
    ry = np.where(cell == 0, fu * c45 + fv * c45, -fu * c45 + fv * c45)
    lug = np.clip(1.0 - np.maximum(np.abs(rx) / 0.24, np.abs(ry) / 0.08), 0.0, 1.0)
    lug = np.power(lug, 0.45)

    # Base color: dark gunmetal steel with brighter specular raised lugs
    noise = ((np.sin(x * 0.7) * np.cos(y * 0.9)) * 4.0)
    base = np.clip(58 + lug * 44 + noise, 0, 255)
    col = np.stack([base, base * 1.02, base * 1.06, np.full_like(base, 255)], axis=-1)

    # Normal map from height gradient
    gy, gx = np.gradient(lug * 1.6)
    nx = np.clip(128 - gx * 120, 0, 255)
    ny = np.clip(128 - gy * 120, 0, 255)
    nz = np.full_like(nx, 250)
    norm = np.stack([nx, ny, nz, np.full_like(nx, 255)], axis=-1)

    # glTF metallicRoughness: G = roughness, B = metallic
    rough = np.clip(138 - lug * 56, 40, 220)
    metal = np.clip(185 + lug * 50, 120, 250)
    mr = np.stack([np.zeros_like(rough), rough, metal, np.full_like(rough, 255)], axis=-1)

    return png_bytes(col), png_bytes(norm), png_bytes(mr)


def make_marble_textures(size=512, dark=True):
    """Generates dark charcoal or cream veined marble color + normal + roughness."""
    y, x = np.mgrid[0:size, 0:size].astype(np.float32) / size
    vein1 = np.sin(x * 11.0 + y * 7.5 + np.sin(x * 19.0 - y * 13.0) * 0.9) * 0.5 + 0.5
    vein2 = np.sin(x * 27.0 - y * 18.0 + vein1 * 2.4) * 0.5 + 0.5
    streak = np.power(1.0 - np.abs(vein1 * 2.0 - 1.0), 4.5) * 0.7 + np.power(1.0 - np.abs(vein2 * 2.0 - 1.0), 6.0) * 0.4
    if dark:
        r = np.clip(40 + streak * 64 + vein2 * 10, 0, 255)
        g = np.clip(43 + streak * 66 + vein2 * 10, 0, 255)
        b = np.clip(48 + streak * 68 + vein2 * 11, 0, 255)
    else:
        r = np.clip(234 - streak * 54 - vein2 * 8, 0, 255)
        g = np.clip(228 - streak * 58 - vein2 * 10, 0, 255)
        b = np.clip(217 - streak * 62 - vein2 * 12, 0, 255)
    col = np.stack([r, g, b, np.full_like(r, 255)], axis=-1)

    gy, gx = np.gradient(streak * 0.4)
    norm = np.stack([np.clip(128 - gx * 60, 0, 255), np.clip(128 - gy * 60, 0, 255), np.full_like(r, 253), np.full_like(r, 255)], axis=-1)

    rough = np.clip((52 if not dark else 46) + streak * 32, 24, 140)
    metal = np.full_like(rough, 14)
    mr = np.stack([np.zeros_like(rough), rough, metal, np.full_like(rough, 255)], axis=-1)
    return png_bytes(col), png_bytes(norm), png_bytes(mr)


def make_walnut_textures(size=512):
    """Generates vertical walnut slat wood texture + normal."""
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    slat = np.mod(x / (size / 16.0), 1.0)
    gap = (slat < 0.14).astype(np.float32)
    grain = np.sin(y * 0.18 + np.sin(x * 0.45) * 1.8) * 0.5 + 0.5
    r = np.where(gap > 0.5, 34, np.clip(110 + grain * 32, 0, 255))
    g = np.where(gap > 0.5, 24, np.clip(72 + grain * 22, 0, 255))
    b = np.where(gap > 0.5, 18, np.clip(45 + grain * 14, 0, 255))
    col = np.stack([r, g, b, np.full_like(r, 255)], axis=-1)
    gy, gx = np.gradient(1.0 - gap)
    norm = np.stack([np.clip(128 - gx * 120, 0, 255), np.clip(128 - gy * 40, 0, 255), np.full_like(r, 248), np.full_like(r, 255)], axis=-1)
    return png_bytes(col), png_bytes(norm)


def box_mesh(cx, cy, cz, sx, sy, sz, rx=0.0, ry=0.0, rz=0.0, uv_scale=(1.0, 1.0)):
    """Creates a box (24 verts, 12 tris) transformed by Euler XYZ + translation."""
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    faces = [
        # normal, 4 corners, uvs
        ((0, 0, 1), [(-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]),
        ((0, 0, -1), [(hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz)]),
        ((1, 0, 0), [(hx, -hy, hz), (hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz)]),
        ((-1, 0, 0), [(-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz)]),
        ((0, 1, 0), [(-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz), (-hx, hy, -hz)]),
        ((0, -1, 0), [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz)]),
    ]
    cx_r, sx_r = math.cos(rx), math.sin(rx)
    cy_r, sy_r = math.cos(ry), math.sin(ry)
    cz_r, sz_r = math.cos(rz), math.sin(rz)

    def xform(x, y, z, is_vec=False):
        # Rx -> Ry -> Rz
        y1 = y * cx_r - z * sx_r
        z1 = y * sx_r + z * cx_r
        x2 = x * cy_r + z1 * sy_r
        z2 = -x * sy_r + z1 * cy_r
        x3 = x2 * cz_r - y1 * sz_r
        y3 = x2 * sz_r + y1 * cz_r
        return (x3, y3, z2) if is_vec else (x3 + cx, y3 + cy, z2 + cz)

    pos, nrm, uvs, idx = [], [], [], []
    us, vs = uv_scale
    for i, (n, corners) in enumerate(faces):
        base = i * 4
        tn = xform(*n, is_vec=True)
        for j, c in enumerate(corners):
            pos.append(xform(*c))
            nrm.append(tn)
            uvs.append([(0 if j in (0, 3) else us), (0 if j in (0, 1) else vs)])
        idx.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    return pos, nrm, uvs, idx


def cyl_mesh(cx, cy, cz, r, h, seg=14, axis='y', rx=0.0, ry=0.0, rz=0.0):
    """Creates a cylinder transformed by Euler XYZ + translation."""
    pos, nrm, uvs, idx = [], [], [], []
    hh = h * 0.5
    cx_r, sx_r = math.cos(rx), math.sin(rx)
    cy_r, sy_r = math.cos(ry), math.sin(ry)
    cz_r, sz_r = math.cos(rz), math.sin(rz)

    def orient(a, b, c):
        if axis == 'x':
            return (c, a, b)
        if axis == 'z':
            return (a, c, b)
        return (a, b, c)

    def xform(x, y, z, is_vec=False):
        y1 = y * cx_r - z * sx_r
        z1 = y * sx_r + z * cx_r
        x2 = x * cy_r + z1 * sy_r
        z2 = -x * sy_r + z1 * cy_r
        x3 = x2 * cz_r - y1 * sz_r
        y3 = x2 * sz_r + y1 * cz_r
        return (x3, y3, z2) if is_vec else (x3 + cx, y3 + cy, z2 + cz)

    for i in range(seg + 1):
        th = (i / seg) * math.tau
        ct, st = math.cos(th), math.sin(th)
        for sign, v_coord in [(-1, 0.0), (1, 1.0)]:
            px, py, pz = orient(r * ct, sign * hh, r * st)
            nx, ny, nz = orient(ct, 0.0, st)
            pos.append(xform(px, py, pz))
            nrm.append(xform(nx, ny, nz, is_vec=True))
            uvs.append([i / seg, v_coord])
    for i in range(seg):
        a = i * 2
        idx.extend([a, a + 2, a + 3, a, a + 3, a + 1])
    return pos, nrm, uvs, idx


def merge_parts(parts):
    pos, nrm, uvs, idx = [], [], [], []
    for p, n, u, ix in parts:
        off = len(pos)
        pos.extend(p)
        nrm.extend(n)
        uvs.extend(u)
        idx.extend(k + off for k in ix)
    return pos, nrm, uvs, idx


def write_glb(path: Path, meshes_spec, materials_spec, images_bytes):
    """Serializes meshes, materials, and PNG images into a self-contained GLB."""
    bin_buf = bytearray()
    buffer_views = []
    accessors = []
    images = []
    textures = []

    def add_view(data: bytes, target=None):
        pad = (4 - len(bin_buf) % 4) % 4
        bin_buf.extend(b'\x00' * pad)
        offset = len(bin_buf)
        bin_buf.extend(data)
        view = {'buffer': 0, 'byteOffset': offset, 'byteLength': len(data)}
        if target is not None:
            view['target'] = target
        buffer_views.append(view)
        return len(buffer_views) - 1

    for img_bytes in images_bytes:
        bv = add_view(img_bytes)
        images.append({'bufferView': bv, 'mimeType': 'image/png'})
        textures.append({'source': len(images) - 1})

    gltf_meshes = []
    gltf_nodes = []
    for name, mat_idx, parts in meshes_spec:
        pos, nrm, uvs, idx = merge_parts(parts)
        pos_arr = np.asarray(pos, dtype=np.float32)
        nrm_arr = np.asarray(nrm, dtype=np.float32)
        uv_arr = np.asarray(uvs, dtype=np.float32)
        idx_arr = np.asarray(idx, dtype=np.uint16 if len(pos) < 65535 else np.uint32)

        bv_pos = add_view(pos_arr.tobytes(), 34962)
        bv_nrm = add_view(nrm_arr.tobytes(), 34962)
        bv_uv = add_view(uv_arr.tobytes(), 34962)
        bv_idx = add_view(idx_arr.tobytes(), 34963)

        acc_pos = len(accessors)
        accessors.append({
            'bufferView': bv_pos, 'componentType': 5126, 'count': len(pos),
            'type': 'VEC3', 'min': pos_arr.min(axis=0).tolist(), 'max': pos_arr.max(axis=0).tolist(),
        })
        acc_nrm = len(accessors)
        accessors.append({'bufferView': bv_nrm, 'componentType': 5126, 'count': len(nrm), 'type': 'VEC3'})
        acc_uv = len(accessors)
        accessors.append({'bufferView': bv_uv, 'componentType': 5126, 'count': len(uvs), 'type': 'VEC2'})
        acc_idx = len(accessors)
        accessors.append({
            'bufferView': bv_idx,
            'componentType': 5123 if idx_arr.dtype == np.uint16 else 5125,
            'count': len(idx), 'type': 'SCALAR',
        })

        gltf_meshes.append({
            'name': name,
            'primitives': [{
                'attributes': {'POSITION': acc_pos, 'NORMAL': acc_nrm, 'TEXCOORD_0': acc_uv},
                'indices': acc_idx,
                'material': mat_idx,
            }],
        })
        gltf_nodes.append({'name': name, 'mesh': len(gltf_meshes) - 1})

    doc = {
        'asset': {'version': '2.0', 'generator': 'motor-empire-v0.23-stage411'},
        'scene': 0,
        'scenes': [{'nodes': list(range(len(gltf_nodes)))}],
        'nodes': gltf_nodes,
        'meshes': gltf_meshes,
        'materials': materials_spec,
        'buffers': [{'byteLength': len(bin_buf)}],
        'bufferViews': buffer_views,
        'accessors': accessors,
    }
    if images:
        doc['images'] = images
        doc['textures'] = textures

    json_bytes = json.dumps(doc, separators=(',', ':')).encode('utf-8')
    json_pad = (4 - len(json_bytes) % 4) % 4
    json_bytes += b' ' * json_pad
    bin_pad = (4 - len(bin_buf) % 4) % 4
    bin_buf.extend(b'\x00' * bin_pad)

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_buf)
    header = struct.pack('<III', 0x46546C67, 2, total_len)
    c0 = struct.pack('<II', len(json_bytes), 0x4E4F534A)
    c1 = struct.pack('<II', len(bin_buf), 0x004E4942)
    path.write_bytes(header + c0 + json_bytes + c1 + bytes(bin_buf))
    print(f'Wrote {path.name}: {path.stat().st_size:,} bytes ({len(gltf_meshes)} meshes)')


def build_lift_glb(out_path: Path, rail_rgb, dp_col, dp_norm, dp_mr):
    """Builds lift-10.glb (red) or lift-20.glb (bronze) matching WebP references."""
    materials = [
        # 0: Diamond-plate non-slip deck & ramp
        {
            'name': 'diamond_plate',
            'pbrMetallicRoughness': {
                'baseColorTexture': {'index': 0},
                'metallicRoughnessTexture': {'index': 2},
                'metallicFactor': 1.0,
                'roughnessFactor': 1.0,
            },
            'normalTexture': {'index': 1, 'scale': 1.1},
        },
        # 1: Painted steel rails & wheel chock (red or bronze)
        {
            'name': 'rail_steel',
            'pbrMetallicRoughness': {'baseColorFactor': [*rail_rgb, 1.0], 'metallicFactor': 0.62, 'roughnessFactor': 0.34},
        },
        # 2: Dark powder-coated frame & scissor arms
        {
            'name': 'dark_frame',
            'pbrMetallicRoughness': {'baseColorFactor': [0.11, 0.13, 0.15, 1.0], 'metallicFactor': 0.72, 'roughnessFactor': 0.42},
        },
        # 3: Chrome hydraulic piston rods & handwheel shaft
        {
            'name': 'chrome_steel',
            'pbrMetallicRoughness': {'baseColorFactor': [0.78, 0.81, 0.85, 1.0], 'metallicFactor': 0.94, 'roughnessFactor': 0.16},
        },
    ]

    # Diamond-plate deck (2.35m x 0.96m at y=0.43) + angled steel ramp (+x side)
    deck_parts = [
        box_mesh(-0.05, 0.43, 0.0, 2.35, 0.045, 0.96, uv_scale=(2.4, 1.0)),
        box_mesh(1.38, 0.23, 0.0, 0.66, 0.036, 0.94, rz=-0.62, uv_scale=(0.8, 1.0)),
    ]

    # Painted side rails, corner brackets, front wheel chock, foot pump
    rail_parts = [
        box_mesh(-0.05, 0.44, 0.51, 2.38, 0.08, 0.07),
        box_mesh(-0.05, 0.44, -0.51, 2.38, 0.08, 0.07),
        # Bracket clamps along rails
        box_mesh(-0.95, 0.45, 0.52, 0.12, 0.095, 0.09),
        box_mesh(0.0, 0.45, 0.52, 0.12, 0.095, 0.09),
        box_mesh(0.85, 0.45, 0.52, 0.12, 0.095, 0.09),
        box_mesh(-0.95, 0.45, -0.52, 0.12, 0.095, 0.09),
        box_mesh(0.0, 0.45, -0.52, 0.12, 0.095, 0.09),
        box_mesh(0.85, 0.45, -0.52, 0.12, 0.095, 0.09),
        # Front wheel chock jaws (-x end)
        box_mesh(-0.92, 0.57, -0.17, 0.30, 0.24, 0.08),
        box_mesh(-0.92, 0.57, 0.17, 0.30, 0.24, 0.08),
        box_mesh(-1.02, 0.64, 0.0, 0.14, 0.32, 0.22, rz=0.18),
        # Foot pedal hydraulic pump box
        box_mesh(-0.18, 0.05, 0.56, 0.26, 0.10, 0.18),
    ]

    # Dark base frame, scissor arms, hydraulic cylinder bodies
    frame_parts = [
        box_mesh(-0.05, 0.03, 0.42, 2.15, 0.06, 0.08),
        box_mesh(-0.05, 0.03, -0.42, 2.15, 0.06, 0.08),
        box_mesh(-1.08, 0.03, 0.0, 0.08, 0.06, 0.92),
        box_mesh(0.98, 0.03, 0.0, 0.08, 0.06, 0.92),
        # Scissor X-arms (left & right)
        box_mesh(-0.05, 0.23, 0.36, 1.68, 0.065, 0.065, rz=0.25),
        box_mesh(-0.05, 0.23, 0.36, 1.68, 0.065, 0.065, rz=-0.25),
        box_mesh(-0.05, 0.23, -0.36, 1.68, 0.065, 0.065, rz=0.25),
        box_mesh(-0.05, 0.23, -0.36, 1.68, 0.065, 0.065, rz=-0.25),
        # Twin hydraulic cylinder housings
        cyl_mesh(-0.32, 0.18, 0.14, 0.048, 0.46, axis='x', rz=0.45),
        cyl_mesh(-0.32, 0.18, -0.14, 0.048, 0.46, axis='x', rz=0.45),
        # Rubber pads inside wheel chock
        box_mesh(-0.92, 0.58, -0.12, 0.24, 0.20, 0.03),
        box_mesh(-0.92, 0.58, 0.12, 0.24, 0.20, 0.03),
    ]

    # Chrome hydraulic piston rods & handwheel screw
    chrome_parts = [
        cyl_mesh(-0.08, 0.29, 0.14, 0.024, 0.42, axis='x', rz=0.45),
        cyl_mesh(-0.08, 0.29, -0.14, 0.024, 0.42, axis='x', rz=0.45),
        cyl_mesh(-0.92, 0.66, 0.0, 0.02, 0.56, axis='z'),
        cyl_mesh(-0.92, 0.66, -0.30, 0.09, 0.025, axis='z'),
    ]

    write_glb(
        out_path,
        [
            ('deck_and_ramp', 0, deck_parts),
            ('painted_rails', 1, rail_parts),
            ('scissor_frame', 2, frame_parts),
            ('hydraulic_pistons', 3, chrome_parts),
        ],
        materials,
        [dp_col, dp_norm, dp_mr],
    )


def build_pad_10_glb(out_path: Path):
    """Builds pad-10.glb: dark veined marble top, champagne-gold trim, stepped plinth."""
    m_col, m_norm, m_mr = make_marble_textures(512, dark=True)
    materials = [
        {
            'name': 'dark_marble',
            'pbrMetallicRoughness': {
                'baseColorTexture': {'index': 0},
                'metallicRoughnessTexture': {'index': 2},
                'metallicFactor': 1.0,
                'roughnessFactor': 1.0,
            },
            'normalTexture': {'index': 1, 'scale': 0.8},
        },
        {
            'name': 'gold_trim',
            'pbrMetallicRoughness': {'baseColorFactor': [0.76, 0.64, 0.42, 1.0], 'metallicFactor': 0.86, 'roughnessFactor': 0.26},
        },
        {
            'name': 'dark_base',
            'pbrMetallicRoughness': {'baseColorFactor': [0.10, 0.11, 0.13, 1.0], 'metallicFactor': 0.35, 'roughnessFactor': 0.55},
        },
        {
            'name': 'warm_led',
            'pbrMetallicRoughness': {'baseColorFactor': [1.0, 0.84, 0.52, 1.0], 'metallicFactor': 0.0, 'roughnessFactor': 0.2},
            'emissiveFactor': [0.95, 0.72, 0.32],
        },
    ]
    write_glb(
        out_path,
        [
            ('marble_top', 0, [box_mesh(0.0, 0.098, 0.0, 2.48, 0.024, 1.32, uv_scale=(1.4, 0.9))]),
            ('gold_trim', 1, [
                box_mesh(0.0, 0.078, 0.0, 2.54, 0.022, 1.38),
                box_mesh(0.0, 0.112, 0.52, 2.44, 0.008, 0.026),
                box_mesh(0.0, 0.112, -0.52, 2.44, 0.008, 0.026),
            ]),
            ('stepped_base', 2, [
                box_mesh(0.0, 0.022, 0.0, 2.68, 0.044, 1.50),
                box_mesh(0.0, 0.056, 0.0, 2.58, 0.028, 1.42),
            ]),
            ('led_reveal', 3, [box_mesh(0.0, 0.044, 0.0, 2.62, 0.010, 1.45)]),
        ],
        materials,
        [m_col, m_norm, m_mr],
    )


def build_pad_20_glb(out_path: Path):
    """Builds pad-20.glb: cream veined marble top, bronze frame, walnut wood-slat skirt, LED glow."""
    m_col, m_norm, m_mr = make_marble_textures(512, dark=False)
    w_col, w_norm = make_walnut_textures(512)
    materials = [
        {
            'name': 'cream_marble',
            'pbrMetallicRoughness': {
                'baseColorTexture': {'index': 0},
                'metallicRoughnessTexture': {'index': 2},
                'metallicFactor': 1.0,
                'roughnessFactor': 1.0,
            },
            'normalTexture': {'index': 1, 'scale': 0.8},
        },
        {
            'name': 'walnut_skirt',
            'pbrMetallicRoughness': {
                'baseColorTexture': {'index': 3},
                'metallicFactor': 0.05,
                'roughnessFactor': 0.62,
            },
            'normalTexture': {'index': 4, 'scale': 1.0},
        },
        {
            'name': 'bronze_frame',
            'pbrMetallicRoughness': {'baseColorFactor': [0.58, 0.45, 0.30, 1.0], 'metallicFactor': 0.80, 'roughnessFactor': 0.28},
        },
        {
            'name': 'warm_led',
            'pbrMetallicRoughness': {'baseColorFactor': [1.0, 0.86, 0.58, 1.0], 'metallicFactor': 0.0, 'roughnessFactor': 0.2},
            'emissiveFactor': [1.0, 0.78, 0.42],
        },
    ]
    write_glb(
        out_path,
        [
            ('marble_top', 0, [box_mesh(0.0, 0.104, 0.0, 2.52, 0.024, 1.38, uv_scale=(1.4, 0.9))]),
            ('walnut_skirt', 1, [box_mesh(0.0, 0.042, 0.0, 2.48, 0.072, 1.34, uv_scale=(3.0, 1.0))]),
            ('bronze_frame', 2, [
                box_mesh(0.0, 0.090, 0.0, 2.60, 0.022, 1.46),
                box_mesh(0.0, 0.008, 0.0, 2.62, 0.016, 1.48),
                box_mesh(0.0, 0.118, 0.54, 2.28, 0.008, 0.024),
                box_mesh(0.0, 0.118, -0.54, 2.28, 0.008, 0.024),
            ]),
            ('led_under', 3, [box_mesh(0.0, 0.077, 0.0, 2.52, 0.010, 1.38)]),
        ],
        materials,
        [m_col, m_norm, m_mr, w_col, w_norm],
    )


if __name__ == '__main__':
    dp_col, dp_norm, dp_mr = make_diamond_plate_textures(512)
    build_lift_glb(OUT_DIR / 'lift-10.glb', [0.68, 0.18, 0.17], dp_col, dp_norm, dp_mr)
    build_lift_glb(OUT_DIR / 'lift-20.glb', [0.64, 0.47, 0.29], dp_col, dp_norm, dp_mr)
    build_pad_10_glb(OUT_DIR / 'pad-10.glb')
    build_pad_20_glb(OUT_DIR / 'pad-20.glb')
