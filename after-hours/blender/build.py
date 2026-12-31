# Soft furniture and hard props for Apartment 047. The README lists the three commands; this is the first:
#   blender -b --factory-startup -P build.py -- <work folder>
# Coordinates below are the room's own (x right, y up, z toward the visitor), in metres.
import bpy, sys, json, math, random, time
import numpy as np
from mathutils import Vector, Matrix, Euler, noise

OUT = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
random.seed(47)
T0 = time.time()
pi = math.pi
ROOM = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # room to Blender axes


def link(name, verts, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in verts], [], faces)
    mesh.update()
    o = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(o)
    return o


def apply(o):
    """Freeze modifiers into the mesh."""
    dg = bpy.context.evaluated_depsgraph_get()
    done = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    o.modifiers.clear()
    o.data = done
    return o


# ---------------------------------------------------------------- upholstery
# A cushion is sewn like a real one: six flat panels, inflated by a cloth simulation. Every panel
# keeps its own flat rectangle in the texture, so paint.py can draw stitches and wear in millimetres.
panels = []


def cushion(name, size, place, turn=(0, 0, 0), step=.021, pressure=9, shrink=-.06, channels=(), pins=None,
            hidden=(), style='leather', frames=26, dent=0, shape=None, node='soft', crown=0):
    """size: (width x, height y, depth z). channels: fractions of the height sewn flat."""
    w, h, d = size
    n = [max(2, round(s / step)) for s in size]
    index, verts, rest, faces, uvs = {}, [], [], [], []
    base = len(panels)
    sides = [('front', 2, 1), ('back', 2, -1), ('right', 0, 1), ('left', 0, -1), ('top', 1, 1), ('bottom', 1, -1)]
    for side, axis, way in sides:
        a, b = {2: (0, 1), 0: (2, 1), 1: (0, 2)}[axis]
        flip = {('front'): 1, 'back': -1, 'right': -1, 'left': 1, 'top': 1, 'bottom': -1}[side]
        panels.append(dict(name=name, side=side, w=size[a], h=size[b], style=style, hidden=side in hidden,
                           channels=list(channels) if side == 'front' else []))
        pid = base + len([p for p in panels[base:]]) - 1
        grid = {}
        for j in range(n[b] + 1):
            for i in range(n[a] + 1):
                key = [0, 0, 0]
                key[axis] = n[axis] if way > 0 else 0
                key[a], key[b] = i, j
                key = tuple(key)
                if key not in index:
                    index[key] = len(verts)
                    p = [(key[k] / n[k] - .5) * size[k] for k in range(3)]
                    rest.append(p)
                    # Round the box a little, so the fabric starts without folded corners.
                    q = [2 * p[k] / size[k] for k in range(3)]
                    r = min(size) * .16
                    inner = [max(-size[k] / 2 + r, min(size[k] / 2 - r, p[k])) for k in range(3)]
                    off = Vector([p[k] - inner[k] for k in range(3)])
                    if off.length > r:
                        off *= r / off.length
                    verts.append([inner[k] + off[k] for k in range(3)])
                grid[i, j] = index[key]
        for j in range(n[b]):
            for i in range(n[a]):
                f = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                # The picture is never mirrored: u runs to the viewer's right on every outside face.
                uv = [((c[0] / n[a]) if flip > 0 else 1 - c[0] / n[a], c[1] / n[b]) for c in f]
                if side in ('top', 'bottom'):
                    uv = [(c[0] / n[a], 1 - c[1] / n[b]) if side == 'top' else (c[0] / n[a], c[1] / n[b]) for c in f]
                ids = [grid[c] for c in f]
                p = [Vector(rest[k]) for k in ids]
                normal = (p[1] - p[0]).cross(p[2] - p[0])
                if normal[axis] * way < 0:
                    ids, uv = ids[::-1], uv[::-1]
                faces.append(ids)
                uvs.append((pid, uv))
    if shape:
        verts = [shape(*v) for v in verts]
    o = link(name, verts, faces)
    o.matrix_world = Matrix.Identity(4)
    group = o.vertex_groups.new(name='pin')
    for k, (x, y, z) in enumerate(rest):
        edge = min(w / 2 - abs(x), d / 2 - abs(z)) if False else 0
        for c in channels:
            if abs(y - (c - .5) * h) < step * .55:
                group.add([k], 1, 'REPLACE')
                # Sewn through: front and back are pulled together.
                if z > 0:
                    o.data.vertices[k].co.z -= d * .3
        if pins and pins(x, y, z):
            group.add([k], 1, 'REPLACE')
            o.data.vertices[k].co.y *= .78
            o.data.vertices[k].co.z *= .78
    cloth = o.modifiers.new('cloth', 'CLOTH')
    s = cloth.settings
    s.quality = 5
    s.mass = .25
    s.tension_stiffness = s.compression_stiffness = 26
    s.shear_stiffness = 12
    s.bending_stiffness = .9
    s.use_pressure = True
    s.uniform_pressure_force = pressure
    s.shrink_min = shrink
    s.effector_weights.gravity = 0
    s.vertex_group_mass = 'pin'
    s.pin_stiffness = 1
    s.air_damping = 4
    cloth.point_cache.frame_end = frames
    scene.frame_start, scene.frame_end = 1, frames
    for f in range(1, frames + 1):
        scene.frame_set(f)
    apply(o)
    scene.frame_set(1)
    mesh = o.data
    # Weight pressed into the seat over the years, off centre and never the same twice.
    if dent:
        cx, cz = random.uniform(-.06, .06) * w, random.uniform(-.1, .1) * d
        for k, v in enumerate(mesh.vertices):
            x, y, z = rest[k]
            if y > 0:
                g = math.exp(-(((v.co.x - cx) / (.3 * w)) ** 2 + ((v.co.z - cz) / (.3 * d)) ** 2))
                v.co.y -= dent * g * (y / (h / 2))
    # Slack leather gathers toward the seams.
    seed = Vector((random.random() * 90, random.random() * 90, 0))
    normals = [v.normal.copy() for v in mesh.vertices]
    for k, v in enumerate(mesh.vertices):
        x, y, z = rest[k]
        q = Vector((x * 9, y * 9, z * 9)) + seed
        v.co += normals[k] * (noise.noise(q) * .0045 + noise.noise(q * 2.7) * .0018)
        if crown:
            v.co.y += crown * max(0, y / h) * math.cos(pi * x / w)
    print('SEWN', name, len(verts), round(time.time() - T0, 1), flush=True)
    paint_uv(o, uvs)
    o.data.transform(ROOM @ (Matrix.Translation(place) @ Euler(turn, 'XYZ').to_matrix().to_4x4()))
    # Piping: a cord sewn along the outline of the front (or top) panel, following the finished shape.
    o['node'] = node
    o['ids'] = 1
    return o, index, n


def paint_uv(o, uvs):
    layer = o.data.uv_layers.new(name='UVMap')
    at = 0
    pid = o.data.attributes.new('panel', 'INT', 'FACE')
    for f, (panel, uv) in enumerate(uvs):
        pid.data[f].value = panel
        for c in uv:
            layer.data[at].uv = c
            at += 1


def cord(o, index, n, axis, way, radius, node='soft', style='piping', inset=0):
    """Round cord along the border of one cushion face."""
    a, b = [k for k in range(3) if k != axis]
    end = n[axis] if way > 0 else 0

    def key(i, j):
        k = [0, 0, 0]
        k[axis], k[a], k[b] = end, i, j
        return index[tuple(k)]
    loop = [key(i, 0) for i in range(n[a])] + [key(n[a], j) for j in range(n[b])] + \
           [key(i, n[b]) for i in range(n[a], 0, -1)] + [key(0, j) for j in range(n[b], 0, -1)]
    points = [o.data.vertices[i].co.copy() for i in loop][::2]
    m = len(points)
    points = [(points[i - 1] + points[i] * 2 + points[(i + 1) % m]) / 4 for i in range(m)]
    return rope(o.name + ' cord', points, radius, node, style, True)


def rope(name, points, radius, node, style, closed=False, sides=6):
    """Tube with its own strip in the texture; points in Blender axes."""
    m = len(points)
    verts, faces, uvs = [], [], []
    pid = len(panels)
    length = sum((points[i] - points[i - 1]).length for i in range(0 if closed else 1, m))
    panels.append(dict(name=name, side='cord', w=min(length, .5), h=2 * pi * radius, style=style, hidden=False, channels=[]))
    for i, p in enumerate(points):
        before = points[i - 1] if closed or i else p
        after = points[(i + 1) % m] if closed or i < m - 1 else p
        t = (after - before).normalized()
        side = t.cross(Vector((0, 0, 1)))
        side = side.normalized() if side.length > .05 else t.cross(Vector((1, 0, 0))).normalized()
        up = side.cross(t)
        for k in range(sides):
            c = 2 * pi * k / sides
            verts.append(p + (side * math.cos(c) + up * math.sin(c)) * radius)
    for i in range(m if closed else m - 1):
        for k in range(sides):
            j, l = (i + 1) % m, (k + 1) % sides
            faces.append([i * sides + k, i * sides + l, j * sides + l, j * sides + k])
            u = [(i % 12) / 12, (i % 12 + 1) / 12]
            uvs.append((pid, [(u[0], k / sides), (u[0], (k + 1) / sides), (u[1], (k + 1) / sides), (u[1], k / sides)]))
    o = link(name, verts, faces)
    paint_uv(o, uvs)
    o['node'] = node
    return o


soft = []
SEATS = (-.43, .22, .87)
# In the cushion's own frame "front" is the padded face; turning by 90 degrees points it at the room.
for i, z in enumerate(SEATS):
    seat = cushion(f'seat{i}', (.655, .19, .76), (-2.105, .365, z), (0, pi / 2, 0), hidden=('bottom', 'back'),
                   dent=(.012, .03, .018)[i], pressure=11, style='patched' if i == 2 else 'leather', step=.022, crown=.012)
    soft += [seat[0], cord(*seat, 1, 1, .0065), cord(*seat, 1, -1, .006)]
    lean = -.2 - (.0, .035, .015)[i]
    back = cushion(f'back{i}', (.65, .6, .17), (-2.51 + .012 * i % .02, .735 - (.0, .012, .004)[i], z + (.0, .006, -.004)[i]), (lean, pi / 2, 0), hidden=('back',),
                   channels=(.2, .4, .6, .8), pressure=15, step=.0205)
    soft += [back[0], cord(*back, 2, 1, .0065)]
for s, z in ((-1, -.875), (1, 1.315)):
    arm = cushion(f'arm{s}', (.17, .15, .95), (-2.17, .655, z), (0, pi / 2 * 0, 0), hidden=(), pressure=12, step=.024, dent=.008)
    # The arm runs front to back, so turn it a quarter.
    arm[0].data.transform(ROOM @ Matrix.Translation((-2.17, .655, z)) @ Matrix.Rotation(pi / 2, 4, 'Y') @ Matrix.Translation((2.17, -.655, -z)) @ ROOM.inverted())
    soft += [arm[0], cord(*arm, 1, 1, .006)]
# Loose cushions, each with its own cut.
kuro = cushion('kuro', (.5, .36, .12), (-2.27, .665, .8), (-.42, pi / 2 - .1, .07), pressure=13, style='kuro', step=.017, shrink=-.08)
soft += [kuro[0], cord(*kuro, 2, 1, .005, style='cordblack')]
roll = cushion('roll', (.52, .22, .22), (-2.23, .585, -.5), (.1, pi / 2 + .2, 0), pressure=17, style='roll', step=.019,
               pins=lambda x, y, z: abs(abs(x) - .135) < .012, shrink=-.1)
soft += [roll[0]]
pvc = cushion('pvc', (.4, .37, .13), (-2.26, .665, .27), (-.36, pi / 2 + .14, -.12), pressure=20, style='none', step=.019, node='pvc', shrink=-.09)
pvc[0]['node'] = 'pvc'

# Chair upholstery: the padded face looks at the desk, the shell behind it comes with the hard parts.
CH = Vector((1.41, 0, -.76))


def bucket(x, y, z):
    # Side bolsters curl toward the sitter, shoulders are narrower than the hips.
    u = x / .26
    return [x * (1 - .16 * max(0, y / .4)), y, z + .075 * abs(u) ** 2.6]


seat = cushion('chairseat', (.53, .11, .5), CH + Vector((0, .545, -.02)), (.05, 0, 0), hidden=('bottom',), pressure=12, style='mesh', dent=.02, step=.022)
soft += [seat[0], cord(*seat, 1, 1, .005, node='chair', style='cordred')]
rest = cushion('chairback', (.52, .8, .1), CH + Vector((0, 1.0, .275)), (.13, pi, 0), hidden=('back',), channels=(.16, .3, .44, .58), pressure=13,
               style='mesh', step=.021, shape=bucket)
soft += [rest[0], cord(*rest, 2, 1, .005, node='chair', style='cordred')]
head = cushion('chairhead', (.3, .13, .08), CH + Vector((0, 1.31, .235)), (.13, pi, 0), hidden=('back',), pressure=14, style='leather', step=.02)
soft += [head[0]]
for o in (seat[0], rest[0], head[0]):
    o['node'] = 'chair'

# Blanket thrown over the arm: real cloth falling on the finished sofa.
for o in soft:
    # Only what the blanket can touch; every extra body makes the fall slower to work out.
    if o.name in ('arm1', 'seat2', 'back2', 'kuro'):
        c = o.modifiers.new('hit', 'COLLISION')
        o.collision.thickness_outer = .008
        o.collision.cloth_friction = 40
W, L, nw, nl = .62, .98, 44, 68
verts, faces, uvs = [], [], []
pid = len(panels)
panels.append(dict(name='throw', side='front', w=W, h=L, style='throw', hidden=False, channels=[]))
for j in range(nl + 1):
    for i in range(nw + 1):
        x = -2.0 + (i / nw - .5) * W
        z = 1.245 + (j / nl - .5) * L
        verts.append(ROOM @ Vector((x + .03 * math.sin(j * .16), .775 + .008 * math.sin(i * .5 + j * .13), z + .012 * math.sin(i * .35))))
for j in range(nl):
    for i in range(nw):
        k = j * (nw + 1) + i
        faces.append([k, k + nw + 1, k + nw + 2, k + 1])
        uvs.append((pid, [(i / nw, 1 - j / nl), (i / nw, 1 - (j + 1) / nl), ((i + 1) / nw, 1 - (j + 1) / nl), ((i + 1) / nw, 1 - j / nl)]))
throw = link('throw', verts, faces)
floor = link('floor', [ROOM @ Vector(v) for v in ((-4, .03, -3), (4, .03, -3), (4, .03, 3), (-4, .03, 3))], [[0, 3, 2, 1]])
side = link('side', [ROOM @ Vector((-2.65 + .98 * a, .06 + .55 * b, 1.235 + .16 * c)) for a in (0, 1) for b in (0, 1) for c in (0, 1)],
            [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]])
for o in (floor, side):
    o.modifiers.new('hit', 'COLLISION')
    o.collision.thickness_outer = .008
    o.collision.cloth_friction = 30
cloth = throw.modifiers.new('cloth', 'CLOTH')
s = cloth.settings
s.quality = 6
s.mass = .32
s.tension_stiffness = s.compression_stiffness = 16
s.bending_stiffness = 1.6
s.shear_stiffness = 6
s.air_damping = 1.5
cloth.collision_settings.use_self_collision = True
cloth.collision_settings.distance_min = .006
cloth.collision_settings.self_distance_min = .006
cloth.collision_settings.collision_quality = 3
cloth.point_cache.frame_end = 70
scene.frame_end = 70
for f in range(1, 71):
    scene.frame_set(f)
    if f % 10 == 0:
        print('FALL', f, round(time.time() - T0, 1), flush=True)
apply(throw)
scene.frame_set(1)
paint_uv(throw, uvs)
throw['node'] = 'throw'
bpy.data.objects.remove(floor)
bpy.data.objects.remove(side)
for o in soft:
    o.modifiers.clear()

# ---------------------------------------------------------------- hard parts
# Named by palette colour; room.js gives them its own worn metal, so they need no pictures.
hard = {}
palette = {}


def give(o, colour, group):
    if colour not in palette:
        palette[colour] = bpy.data.materials.new(colour)
    o.data.materials.clear()
    o.data.materials.append(palette[colour])
    hard.setdefault(group, []).append(o)
    return o


def bevel(o, width, segments=2, angle=.6):
    m = o.modifiers.new('b', 'BEVEL')
    m.width, m.segments, m.limit_method, m.angle_limit = width, segments, 'ANGLE', angle
    m.harden_normals = False
    for p in o.data.polygons:
        p.use_smooth = True
    w = o.modifiers.new('n', 'WEIGHTED_NORMAL')
    w.keep_sharp = False
    return apply(o)


def block(group, colour, at, size, r=.004, turn=(0, 0, 0), frame=Matrix.Identity(4), seg=2, taper=None):
    v = [Vector((a * size[0] / 2, b * size[1] / 2, c * size[2] / 2)) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    if taper:
        v = [Vector(taper(*p)) for p in v]
    o = link(colour, v, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]])
    bevel(o, min(r, min(size) * .45), seg)
    o.data.transform(ROOM @ frame @ Matrix.Translation(at) @ Euler(turn, 'XYZ').to_matrix().to_4x4())
    return give(o, colour, group)


def slab(group, colour, outline, depth, at, r=.004, turn=(0, 0, 0), frame=Matrix.Identity(4), seg=2):
    """Outline in x,y pushed along z."""
    n = len(outline)
    v = [Vector((x, y, s * depth / 2)) for s in (-1, 1) for x, y in outline]
    o = link(colour, v, [list(range(n))[::-1], [n + i for i in range(n)]] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)])
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    bevel(o, r, seg)
    o.data.transform(ROOM @ frame @ Matrix.Translation(at) @ Euler(turn, 'XYZ').to_matrix().to_4x4())
    return give(o, colour, group)


def rod(group, colour, points, r, frame=Matrix.Identity(4), closed=False, res=8, smooth=True):
    curve = bpy.data.curves.new('rod', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = r
    curve.bevel_resolution = 2 if r < .02 else 3
    curve.use_fill_caps = True
    curve.resolution_u = res
    sp = curve.splines.new('BEZIER' if smooth else 'POLY')
    pts = sp.bezier_points if smooth else sp.points
    pts.add(len(points) - 1)
    for p, q in zip(pts, points):
        if smooth:
            p.co = q
            p.handle_left_type = p.handle_right_type = 'AUTO'
        else:
            p.co = (*q, 1)
    sp.use_cyclic_u = closed
    o = bpy.data.objects.new('rod', curve)
    scene.collection.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o)
    o = bpy.data.objects.new(colour, mesh)
    scene.collection.objects.link(o)
    for p in mesh.polygons:
        p.use_smooth = True
    mesh.transform(ROOM @ frame)
    return give(o, colour, group)


def bend(points, r):
    """Round the corners of a tube path, the way a pipe bender does."""
    out = [Vector(points[0])]
    for a, b, c in zip(points, points[1:], points[2:]):
        a, b, c = Vector(a), Vector(b), Vector(c)
        p, q = b + (a - b).normalized() * r, b + (c - b).normalized() * r
        out += [p * (1 - t) ** 2 + b * 2 * t * (1 - t) + q * t * t for t in (0, .2, .4, .6, .8, 1)]
    return out + [Vector(points[-1])]


def disc(group, colour, at, r, h, axis='y', r2=None, sides=28, b=.002, frame=Matrix.Identity(4)):
    r2 = r if r2 is None else r2
    v = [Vector((math.cos(2 * pi * i / sides) * q, y, -math.sin(2 * pi * i / sides) * q)) for y, q in ((-h / 2, r), (h / 2, r2)) for i in range(sides)]
    o = link(colour, v, [list(range(sides))[::-1], [sides + i for i in range(sides)]] + [[i, (i + 1) % sides, sides + (i + 1) % sides, sides + i] for i in range(sides)])
    bevel(o, min(b, h * .4, r * .4), 2, .9)
    turn = {'y': Matrix.Identity(4), 'x': Matrix.Rotation(-pi / 2, 4, 'Z'), 'z': Matrix.Rotation(pi / 2, 4, 'X')}[axis]
    o.data.transform(ROOM @ frame @ Matrix.Translation(at) @ turn)
    return give(o, colour, group)


def bolt(group, at, axis='x', r=.011, frame=Matrix.Identity(4)):
    disc(group, 'steel', at, r * 1.35, .003, axis, frame=frame, sides=16, b=.0008)
    off = {'x': (.004, 0, 0), 'y': (0, .004, 0), 'z': (0, 0, .004)}[axis]
    disc(group, 'steel', Vector(at) + Vector(off), r, .008, axis, sides=6, b=.0012, frame=frame)


# Sofa frame: two bent tube sleds, a pressed back pan, side plates cut from old train panels.
for z in (-.875, 1.315):
    s = 1 if z > 0 else -1
    rod('sofa', 'steel', bend([(-2.72, .57, z), (-2.72, .045, z), (-1.66, .045, z), (-1.66, .57, z)], .09), .021, smooth=False)
    out = [(-.52, -.2), (.4, -.2), (.5, -.1), (.5, .2), (-.52, .2), (-.56, .14), (-.56, -.12)]
    slab('sofa', 'black', out, .05, (-2.17, .37, z), .006)
    slab('sofa', 'enamel', [(-.4, -.13), (.28, -.13), (.38, -.04), (.38, .12), (-.4, .12)], .012, (-2.17, .37, z + s * .03), .004)
    for x, y in ((-2.52, .27), (-2.52, .46), (-1.83, .46), (-1.93, .27)):
        bolt('sofa', (x, y, z + s * .036), 'z', frame=Matrix.Identity(4))
    for x in (-2.6, -1.78):
        disc('sofa', 'black', (x, .021, z), .036, .014)
block('sofa', 'black', (-2.2, .225, .22), (.98, .05, 2.13), .008)
for z in (-.75, -.1, .54, 1.19):
    block('sofa', 'steel', (-2.2, .188, z), (.96, .028, .04), .004)
block('sofa', 'steel', (-1.716, .232, .22), (.018, .072, 2.13), .005)
for z in (-.75, -.1, .54, 1.19):
    bolt('sofa', (-1.705, .232, z), 'x', .008)
slab('sofa', 'black', [(-1.07, -.38), (1.07, -.38), (1.07, .3), (1.0, .37), (-1.0, .37), (-1.07, .3)], .03, (-2.655, .72, .22), .008, (0, pi / 2, 0),
     Matrix.Translation((-2.655, .72, .22)) @ Matrix.Rotation(.17, 4, 'Z') @ Matrix.Translation((2.655, -.72, -.22)))
rod('sofa', 'steel', bend([(-2.68, .98, -.86), (-2.74, 1.165, -.8), (-2.74, 1.165, 1.24), (-2.68, .98, 1.3)], .07), .017, smooth=False)
for z in (-.1, .54):
    rod('sofa', 'steel', [(-2.7, 1.02, z), (-2.74, 1.165, z)], .01, smooth=False)
# Webbing straps on the bolster, with ladder buckles.
F = Matrix.Translation((-2.23, .585, -.5)) @ Euler((.1, pi / 2 + .2, 0), 'XYZ').to_matrix().to_4x4()
for x in (-.135, .135):
    rod('sofa', 'black', [(x, .1 * math.cos(a), .1 * math.sin(a)) for a in np.linspace(0, 2 * pi, 24, endpoint=False)], .008, F, True, 1)
    block('sofa', 'steel', (x, .075, .075), (.034, .036, .008), .003, (-pi / 4, 0, 0), F)

# Office chair: cast star base, twin casters, tilt box, ribbed shell.
C = Matrix.Translation(CH)
for i in range(5):
    R = C @ Matrix.Rotation(i * .4 * pi + .3, 4, 'Y')
    block('chair', 'black', (.185, .105, 0), (.31, .05, .06), .012, (0, 0, -.1), R,
          taper=lambda x, y, z: (x, y * (1 - .45 * (x > 0)) - (.006 if x > 0 else 0), z * (1 - .42 * (x > 0))))
    disc('chair', 'steel', (.325, .078, 0), .009, .05, frame=R)
    for s in (-1, 1):
        disc('chair', 'black', (.335, .036, s * .017), .036, .02, 'z', frame=R, b=.005, sides=22)
        disc('chair', 'steel', (.335, .036, s * .0275), .016, .003, 'z', frame=R, sides=16)
    block('chair', 'black', (.33, .06, 0), (.062, .032, .06), .012, frame=R)
disc('chair', 'black', (0, .125, 0), .062, .09, r2=.05, frame=C, b=.006)
disc('chair', 'black', (0, .25, 0), .034, .2, frame=C)
disc('chair', 'steel', (0, .38, 0), .021, .16, frame=C)
block('chair', 'black', (0, .455, .01), (.2, .06, .3), .012, frame=C)
block('chair', 'black', (0, .483, -.02), (.5, .022, .47), .01, frame=C)
rod('chair', 'steel', [(.09, .455, -.03), (.2, .45, -.05), (.27, .455, -.05)], .006, C)
block('chair', 'orange', (.285, .455, -.05), (.04, .014, .022), .005, frame=C)
for s in (-1, 1):
    rod('chair', 'steel', bend([(s * .12, .455, .12), (s * .12, .455, .3), (s * .085, .75, .33), (s * .085, 1.12, .385)], .06), .013, C, smooth=False)
    rod('chair', 'steel', bend([(s * .16, .47, .02), (s * .31, .47, .02), (s * .31, .69, .02)], .05), .014, C, smooth=False)
    block('chair', 'black', (s * .31, .62, .02), (.034, .13, .055), .01, frame=C)
    slab('chair', 'black', [(-.045, -.15), (.045, -.15), (.05, .06), (.036, .15), (-.036, .15), (-.05, .06)], .028, (s * .31, .71, -.02), .011, (pi / 2, 0, 0), C, 3)
    bolt('chair', (s * .327, .6, .02), 'x', .006, C)
B = C @ Matrix.Translation((0, 1.0, .335)) @ Matrix.Rotation(.13, 4, 'X')
shell = [(-.17, -.36), (.17, -.36), (.235, -.2), (.245, .1), (.2, .33), (.13, .4), (-.13, .4), (-.2, .33), (-.245, .1), (-.235, -.2)]
slab('chair', 'black', shell, .03, (0, 0, 0), .011, frame=B, seg=3)
slab('chair', 'carbon', [(x * .78, y * .84) for x, y in shell], .014, (0, 0, .018), .005, frame=B)
for i in range(6):
    w = .3 - .022 * i
    slab('chair', 'black', [(-w / 2, -.012), (0, -.03), (w / 2, -.012), (w / 2, .006), (0, -.012), (-w / 2, .006)], .012, (0, -.2 + i * .072, .029), .003, frame=B)
for s in (-1, 1):
    rod('chair', 'rust', [(s * .15, -.31, .019), (s * .206, -.17, .019), (s * .214, .09, .019), (s * .176, .29, .019), (s * .11, .352, .019)], .0055, B)
block('chair', 'steel', (0, .3, .024), (.2, .05, .01), .004, frame=B)

# Desk frame: welded box section with gussets, a cable tray and a lifted back rail.
for x in (.15, 2.55):
    for z in (-2.06, -1.43):
        block('desk', 'black', (x, .372, z), (.062, .7, .062), .006)
        disc('desk', 'black', (x, .014, z), .038, .028, b=.004)
        disc('desk', 'steel', (x, .036, z), .017, .02)
    block('desk', 'black', (x, .69, -1.745), (.05, .06, .57), .006)
    block('desk', 'black', (x, .13, -1.745), (.04, .04, .57), .006)
    s = 1 if x < 1 else -1
    slab('desk', 'steel', [(0, 0), (s * .13, 0), (0, -.13)], .008, (x + s * .03, .72, -1.43), .002)
    for q in (.028, .085):
        bolt('desk', (x + s * (.03 + q), .7, -1.426), 'z', .006)
block('desk', 'black', (1.35, .69, -2.06), (2.34, .06, .045), .006)
slab('desk', 'steel', [(-.05, .05), (-.05, -.04), (.05, -.04), (.05, .05), (.044, .05), (.044, -.034), (-.044, -.034), (-.044, .05)], 1.5, (1.2, .63, -1.98), .001, (0, pi / 2, 0))
block('desk', 'steel', (1.365, .8, -1.313), (2.69, .034, .014), .004)
for i in range(9):
    bolt('desk', (.15 + i * .304, .8, -1.306), 'z', .005)

# Arcade: a desk-top cabinet built around a small picture tube. Local frame, screen toward +z.
A = Matrix.Identity(4)
profile = [(-.2, 0), (.2, 0), (.215, .03), (.215, .085), (.1, .15), (.078, .165), (.02, .43), (.095, .475), (.11, .57), (.095, .585), (-.17, .585), (-.2, .55)]
for s in (-1, 1):
    slab('arcade', 'black', [(-z, y) for z, y in profile], .02, (s * .196, 0, 0), .004, (0, pi / 2, 0), A)
block('arcade', 'black', (0, .3, -.18), (.375, .54, .02), .004)
block('arcade', 'black', (0, .014, 0), (.375, .024, .4), .004)
block('arcade', 'rust', (0, .056, .203), (.374, .064, .014), .004)
top = math.atan2(.065, .115)
block('arcade', 'steel', (0, .117, .157), (.374, .012, .14), .003, (top, 0, 0))
tilt = math.atan2(.058, .265)
S = Matrix.Translation((0, .297, .047)) @ Matrix.Rotation(-tilt, 4, 'X')
# Bezel: four chamfered bars around the tube.
for s in (-1, 1):
    block('arcade', 'black', (s * .158, 0, .002), (.057, .272, .022), .006, (0, s * -.32, 0), S)
    block('arcade', 'black', (0, s * .142, .002), (.374, .022, .024), .005, (s * .3, 0, 0), S)
for x, y in ((-.168, .122), (.168, .122), (-.168, -.122), (.168, -.122)):
    bolt('arcade', (x, y, .013), 'z', .004, S)
block('arcade', 'black', (0, .452, .055), (.374, .012, .085), .003, (-.5, 0, 0))
for i in range(9):
    block('arcade', 'steel', (-.14 + i * .035, .4515, .062), (.018, .004, .05), .001, (-.5, 0, 0))
block('arcade', 'black', (0, .582, -.035), (.375, .014, .27), .004)
for s in (-1, 1):
    block('arcade', 'steel', (s * .1, .056, .2125), (.046, .042, .006), .002)
    block('arcade', 'black', (s * .1, .056, .2165), (.005, .024, .003), .0008)
for i in range(7):
    block('arcade', 'steel', (0, .12 + i * .05, -.192), (.26, .012, .006), .002)
for x, z in ((-.17, -.17), (.17, -.17), (-.17, .17), (.17, .17)):
    disc('arcade', 'black', (x, -.004, z), .016, .014)
P = Matrix.Translation((0, .126, .157)) @ Matrix.Rotation(top, 4, 'X')
for x, c in ((-.142, 'yellow'), (.142, 'pink')):
    disc('arcade', 'black', (x, .004, .012), .019, .006, frame=P)
    disc('arcade', c, (x, .011, .012), .0135, .012, frame=P, b=.003)
disc('arcade', 'black', (0, .004, 0), .036, .008, frame=P)
# Wheel: its own node, it turns with the player.
for a in (0, 1, 2):
    c = pi / 2 + a * 2 * pi / 3
    rod('wheel', 'steel', [(0, 0, 0), (.044 * math.cos(c), .044 * math.sin(c), .004)], .005, smooth=False)
rod('wheel', 'black', [(.05 * math.cos(a), .05 * math.sin(a), .005) for a in np.linspace(0, 2 * pi, 20, endpoint=False)], .0085, closed=True, res=2)
rod('wheel', 'orange', [(.05 * math.cos(a), .05 * math.sin(a), .0062) for a in np.linspace(pi / 2 - .22, pi / 2 + .22, 4)], .0088)
disc('wheel', 'rust', (0, 0, .004), .015, .016, 'z')
disc('wheel', 'black', (0, 0, -.017), .008, .03, 'z')

# Light switch: a knife switch in a cast box, with a throw handle on its own node.
block('switch', 'black', (0, 0, .018), (.13, .2, .036), .01, seg=3)
block('switch', 'yellow', (0, 0, .038), (.108, .176, .006), .004)
block('switch', 'black', (0, -.002, .043), (.03, .11, .008), .003)
for x in (-.045, .045):
    for y in (-.078, .078):
        bolt('switch', (x, y, .042), 'z', .005)
rod('switch', 'black', [(0, .1, .018), (0, .2, .018), (.0, .34, .01)], .011)
block('handle', 'steel', (0, .035, 0), (.014, .07, .012), .003)
disc('handle', 'rust', (0, .078, 0), .013, .036, 'x', b=.005)

# ---------------------------------------------------------------- texture layout
# Same scale everywhere; faces nobody sees get a stamp-sized corner.
SIZE = 2048
visible = [p for p in panels if p['style'] != 'none']
for p in visible:
    k = .16 if p['hidden'] else {'cord': .8}.get(p['side'], 1)
    if p['side'] in ('left', 'right') and p['name'].startswith(('seat', 'back')):
        k = .45
    p['k'] = k


def layout(scale):
    x = y = tall = 0
    pad = 8
    for p in sorted(visible, key=lambda p: -p['h'] * p['k']):
        w, h = max(6, round(p['w'] * p['k'] * scale)), max(6, round(p['h'] * p['k'] * scale))
        if x + w + pad > SIZE:
            x, y, tall = 0, y + tall, 0
        p['px'] = [x + pad // 2, y + pad // 2, w, h]
        x += w + pad
        tall = max(tall, h + pad)
    return y + tall <= SIZE


scale = 1500
while not layout(scale):
    scale -= 5
print('TEXELS PER METRE', scale)
for o in soft + [throw]:
    layer, pid = o.data.uv_layers[0].data, o.data.attributes['panel'].data
    for f in o.data.polygons:
        px, py, w, h = panels[pid[f.index].value]['px']
        for l in f.loop_indices:
            u, v = layer[l].uv
            u, v = max(0, min(1, u)), max(0, min(1, v))
            layer[l].uv = ((px + u * w) / SIZE, 1 - (py + (1 - v) * h) / SIZE)

# ---------------------------------------------------------------- soft shadows where things touch
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == 'OPTIX'
scene.cycles.device = 'GPU'
scene.cycles.samples = 96
scene.world = bpy.data.worlds.new('w')
scene.world.light_settings.distance = .32
image = bpy.data.images.new('ao', SIZE, SIZE, float_buffer=False)
image.colorspace_settings.name = 'Non-Color'
bakery = bpy.data.materials.new('bake')
bakery.use_nodes = True
node = bakery.node_tree.nodes.new('ShaderNodeTexImage')
node.image = image
bakery.node_tree.nodes.active = node
bpy.ops.object.select_all(action='DESELECT')
for o in soft + [throw]:
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.materials.clear()
    o.data.materials.append(bakery)
    o.select_set(True)
bpy.context.view_layer.objects.active = soft[0]
pvc[0].hide_render = True
for group in ('arcade', 'wheel', 'switch', 'handle'):
    for o in hard[group]:
        o.hide_render = True
bpy.ops.object.bake(type='AO', margin=4, use_clear=True)
image.filepath_raw = OUT + '/ao.png'
image.file_format = 'PNG'
image.save()
json.dump(dict(size=SIZE, scale=scale, panels=visible), open(OUT + '/panels.json', 'w'))


# ---------------------------------------------------------------- export
def join(objects, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = name
    return o


out = []
for p in pvc[0].data.polygons:
    p.use_smooth = True
plain = bpy.data.materials.new('soft')
groups = {}
for o in soft + [throw, pvc[0]]:
    groups.setdefault(o['node'], []).append(o)
for name, parts in groups.items():
    o = join(parts, name if name != 'chair' else 'chairsoft')
    m = o.modifiers.new('d', 'DECIMATE')
    m.ratio = {'soft': .42, 'chair': .5, 'throw': .8, 'pvc': .5}[name]
    m.use_collapse_triangulate = True
    apply(o)
    # Collapsing edges can push a corner just past the sheet, which would stop the packer shrinking it.
    for c in o.data.uv_layers[0].data:
        c.uv = [max(0, min(1, k)) for k in c.uv]
    if 'panel' in o.data.attributes:
        o.data.attributes.remove(o.data.attributes['panel'])
    o.data.materials.clear()
    o.data.materials.append(plain)
    for p in o.data.polygons:
        p.use_smooth = True
    print('TRIS', name, len(o.data.polygons))
    out.append((o, 'soft.glb'))
for name, parts in hard.items():
    by = {}
    for o in parts:
        by.setdefault(o.data.materials[0].name, []).append(o)
    for colour, same in by.items():
        o = join(same, f'{name}-{colour}')
        o.data.materials.clear()
        o.data.materials.append(palette[colour])
        out.append((o, 'hard.glb'))
        print('TRIS', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
for file in ('soft.glb', 'hard.glb'):
    bpy.ops.object.select_all(action='DESELECT')
    for o, f in out:
        o.select_set(f == file)
    bpy.ops.export_scene.gltf(filepath=OUT + '/' + file, use_selection=True, export_format='GLB', export_yup=True,
                              export_texcoords=file == 'soft.glb', export_materials='EXPORT', export_attributes=False, export_apply=False)
bpy.ops.wm.save_as_mainfile(filepath=OUT + '/furniture.blend')
print('DONE')
