"""Render a calculator in the visual language of the Fluent Emoji 3D set.

SDF ray marcher. Rounded plastic body, recessed screen, a grid of raised keys
(domain repetition), one soft key light from upper left, cool fill, hemisphere
ambient, soft shadows and occlusion. Linear light out, sRGB in, alpha kept.
"""
import sys
import numpy as np
from PIL import Image

# ------------------------------------------------------------------ helpers
def sd_round_box(p, b, r):
    q = np.abs(p) - (b - r)
    outside = np.linalg.norm(np.maximum(q, 0.0), axis=-1)
    inside = np.minimum(np.max(q, axis=-1), 0.0)
    return outside + inside - r

def srgb(c):
    c = np.asarray(c, dtype=np.float64)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

MATS = []          # list of dicts, index = material id
def mat(colour, rough=0.32, spec=0.45, gloss=1.0):
    MATS.append(dict(albedo=srgb(colour), rough=rough, spec=spec, gloss=gloss))
    return len(MATS) - 1

M_BODY  = mat((0.90, 0.89, 0.87), rough=0.28, spec=0.45)
M_FRAME = mat((0.84, 0.83, 0.81), rough=0.32, spec=0.40)
M_SCR   = mat((0.09, 0.12, 0.18), rough=0.10, spec=0.80, gloss=1.4)
M_KEY   = mat((1.00, 1.00, 1.00), rough=0.24, spec=0.62)
M_OR    = mat((0.98, 0.55, 0.22), rough=0.26, spec=0.50)
M_PINK  = mat((0.93, 0.33, 0.41), rough=0.26, spec=0.50)

# ------------------------------------------------------------------ geometry
BODY_HB, BODY_R, BODY_C = np.array([0.560, 0.750, 0.100]), 0.075, np.zeros(3)
FACE_HB, FACE_R, FACE_C = np.array([0.508, 0.700, 0.062]), 0.055, np.array([0.0, 0.0, 0.044])
SCR_HB,  SCR_R,  SCR_C  = np.array([0.412, 0.150, 0.030]), 0.030, np.array([0.0, 0.470, 0.086])
KEY_HB,  KEY_R          = np.array([0.085, 0.070, 0.024]), 0.021
KEY_C                   = np.array([0.0, 0.0, 0.104])
CELL                    = np.array([0.242, -0.208])
GRID_X, GRID_Y          = 4, 4
GRID_ORIGIN             = np.array([-0.363, 0.120])

def scene(p):
    """returns (distance, material id)"""
    d_body = sd_round_box(p - BODY_C, BODY_HB, BODY_R)
    d_face = sd_round_box(p - FACE_C, FACE_HB, FACE_R)
    d_scr  = sd_round_box(p - SCR_C,  SCR_HB,  SCR_R)

    # keys: domain repetition over the 4x3 grid
    q = p - KEY_C
    cell = np.round((q[..., :2] - GRID_ORIGIN) / CELL)
    cell = np.clip(cell, [0, 0], [GRID_X - 1, GRID_Y - 1])
    centre = GRID_ORIGIN + cell * CELL
    d_key = sd_round_box(np.concatenate([q[..., :2] - centre, q[..., 2:]], axis=-1), KEY_HB, KEY_R)

    # key colour from its column / row
    cell = np.nan_to_num(cell, nan=0.0)
    ci = cell[..., 0].astype(int); cj = cell[..., 1].astype(int)
    key_mat = np.where((ci == 3) & (cj < 2), M_OR,
              np.where((ci == 3) & (cj == 2), M_PINK,
              np.where((ci == 3) & (cj == 3), M_PINK,
              np.where((ci == 2) & (cj == 3), M_OR, M_KEY))))

    dist = d_body
    mid = np.full(d_body.shape, M_BODY)
    for d, m in ((d_face, M_FRAME), (d_scr, M_SCR)):
        take = d < dist
        dist = np.where(take, d, dist)
        mid = np.where(take, m, mid)
    take = d_key < dist
    dist = np.where(take, d_key, dist)
    mid = np.where(take, key_mat, mid)
    return dist, mid

def scene_d(p):
    return scene(p)[0]

# ------------------------------------------------------------------ camera
YAW, PITCH = np.deg2rad(10.0), np.deg2rad(-10.0)
def rot_y(a):
    c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rot_x(a):
    c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
R = rot_x(PITCH) @ rot_y(YAW)
RT = R.T

def render(W, ss, fov_deg=30.0, dist=3.30):
    n = W * ss
    u = (np.arange(n) + 0.5) / n * 2 - 1
    xx, yy = np.meshgrid(u, u[::-1])
    tanf = np.tan(np.deg2rad(fov_deg) / 2)
    dirs = np.stack([xx * tanf, yy * tanf, -np.ones_like(xx)], axis=-1)
    dirs /= np.linalg.norm(dirs, axis=-1, keepdims=True)
    ro0 = RT @ np.array([0.0, 0.02, dist])
    rd = dirs @ R
    ro = np.broadcast_to(ro0, rd.shape).copy()

    t = np.zeros(rd.shape[:2]); hit = np.zeros(rd.shape[:2], bool); dead = np.zeros(rd.shape[:2], bool)
    for _ in range(120):
        p = ro + rd * t[..., None]
        d = scene_d(p)
        hit = hit | (d < 1.5e-3)
        t = np.where(hit | dead, t, t + np.maximum(d * 0.92, 2e-4))
        dead = dead | (t > 7.0)
        if (hit | dead).all():
            break
    return ro, rd, np.where(hit, t, np.nan), hit

L1 = np.array([-0.42, 0.62, 0.66]); L1 /= np.linalg.norm(L1)
L2 = np.array([0.66, 0.10, 0.55]);  L2 /= np.linalg.norm(L2)
C1 = np.array([1.00, 0.97, 0.92]) * 2.35
C2 = np.array([0.72, 0.82, 1.00]) * 0.42

def shade(ro, rd, t, hit):
    p = ro + rd * t[..., None]
    eps = 1.2e-3
    nrm = np.zeros_like(p)
    for k in range(3):
        off = np.zeros(3); off[k] = eps
        nrm[..., k] = scene_d(p + off) - scene_d(p - off)
    nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True) + 1e-9
    _d, mid = scene(p)
    alb = np.stack([m['albedo'] for m in MATS])[mid]
    rough = np.stack([m['rough'] for m in MATS])[mid]
    spec = np.stack([m['spec'] for m in MATS])[mid]
    gloss = np.stack([m['gloss'] for m in MATS])[mid]

    # soft shadow toward the key light
    res = np.ones(p.shape[:-1]); tt = np.full(p.shape[:-1], 0.014)
    for _ in range(26):
        q = p + L1 * tt[..., None]
        d = scene_d(q)
        res = np.minimum(res, np.clip(9.0 * d / np.maximum(tt, 1e-4), 0, 1))
        tt = tt + np.clip(d, 0.014, 0.20)
        if (tt > 2.0).all():
            break
    sh = np.clip(res, 0, 1) ** 1.35

    # occlusion
    occ = np.zeros(p.shape[:-1])
    for i, h in enumerate([0.012, 0.035, 0.09, 0.22]):
        occ = occ + (h - np.clip(scene_d(p + nrm * h), 0, h)) * (1.0 if i == 0 else 0.8)
    ao = np.clip(1.0 - 4.6 * occ, 0.0, 1.0)

    up = np.clip(nrm[..., 1] * 0.5 + 0.5, 0, 1)
    amb = (np.array([0.34, 0.40, 0.52]) * up[..., None] +
           np.array([0.16, 0.12, 0.10]) * (1 - up[..., None])) * 0.34

    L3 = np.array([0.05, -0.85, 0.52]); L3 /= np.linalg.norm(L3)      # warm bounce off the desk
    C3 = np.array([1.00, 0.72, 0.48]) * 0.30
    ndl1 = np.clip((nrm * L1).sum(-1), 0, 1)
    ndl2 = np.clip((nrm * L2).sum(-1), 0, 1)
    ndl3 = np.clip((nrm * L3).sum(-1), 0, 1)
    col = alb * (C1 * ndl1[..., None] * sh[..., None] + C2 * ndl2[..., None] +
                 C3 * ndl3[..., None] * ao[..., None] + amb * ao[..., None])

    V = -rd
    for L, cc, w in ((L1, C1, 1.0), (L2, C2, 0.6)):
        H = V + L; H /= np.linalg.norm(H, axis=-1, keepdims=True) + 1e-9
        ndh = np.clip((nrm * H).sum(-1), 0, 1)
        expo = np.minimum(2.0 / np.maximum(rough, 1e-3) ** 2, 3000.0)
        s = spec * gloss * ndh ** expo
        fres = (1 - np.clip((nrm * V).sum(-1), 0, 1)) ** 4
        col = col + cc * s[..., None] * (0.5 + 0.9 * fres[..., None]) * (sh[..., None] if L is L1 else 1.0)

    # broad sheen so plastic reads as plastic, not as matte card
    for L, cc in ((L1, C1), (L2, C2)):
        H = V + L; H /= np.linalg.norm(H, axis=-1, keepdims=True) + 1e-9
        ndh = np.clip((nrm * H).sum(-1), 0, 1)
        col = col + cc * (0.055 * spec[..., None]) * (ndh ** 12)[..., None]

    # cheap environment reflection for the glossy parts
    R = rd - 2 * (rd * nrm).sum(-1, keepdims=True) * nrm
    env = np.clip(R[..., 1] * 0.5 + 0.5, 0, 1) ** 1.6
    col = col + (env[..., None] * np.array([0.55, 0.62, 0.75])) * (spec * np.minimum(gloss, 1.2) * 0.05)[..., None]

    fres = (1 - np.clip((nrm * V).sum(-1), 0, 1)) ** 3
    col = col + fres[..., None] * np.array([0.30, 0.34, 0.42]) * 0.30

    col = np.clip(col, 0, None)
    col = col / (1.0 + col * 0.28)
    col = np.clip(col, 0, 1) ** (1 / 2.2)
    col = np.nan_to_num(col, nan=0.0)
    col[~hit] = 0.0
    return col

def main():
    W = 420
    ss = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    ro, rd, t, hit = render(W, ss)
    col = shade(ro, rd, t, hit)
    img = np.zeros((*hit.shape, 4))
    img[..., :3] = col
    img[..., 3] = np.where(hit, 1.0, 0.0)
    out = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8), 'RGBA')
    if ss > 1:
        out = out.resize((W, W), Image.LANCZOS)
    out.save('/workspace/calc/calc_raw.png')
    print('saved', out.size, 'hit', int(hit.sum()))

if __name__ == '__main__':
    main()
