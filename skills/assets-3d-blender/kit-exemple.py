# Squelette minimal de kit.py (adapté de chibifarm/tools/blender/kit.py l.8-80).
# Dans un build_<famille>.py : sys.path.insert(0, os.path.dirname(__file__)); from kit import *
import bpy, bmesh, math


def srgb(h):
    """Hex sRGB -> linéaire : Blender stocke la Base Color en linéaire."""
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def mat(name, hex_color=None):
    """Matériau existant du .blend (palette partagée par nom), sinon un nouveau, uni."""
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
    if hex_color:
        rgb = srgb(hex_color)
        bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        bsdf.inputs['Base Color'].default_value = (*rgb, 1)
        bsdf.inputs['Roughness'].default_value = 1
        m.diffuse_color = (*rgb, 1)  # lu par l'aperçu Workbench
    return m


NAME = ''
col = root = None
count = 0


def start(name, origin=(0, 0, 0)):
    """Vide (ou crée) la collection `name` + un Empty racine du même nom : relancer un build = idempotent."""
    global NAME, col, root, count
    NAME, count = name, 0
    col = bpy.data.collections.get(name)
    if col:
        for o in list(col.all_objects):
            if o.name == name and o.type == 'EMPTY':
                origin = tuple(o.location)
            bpy.data.objects.remove(o, do_unlink=True)
    else:
        col = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(col)
    for m in list(bpy.data.meshes):
        if m.users == 0:
            bpy.data.meshes.remove(m)
    root = bpy.data.objects.new(name, None)
    root.location = origin
    col.objects.link(root)


def finish(obj, material, loc, rot=(0, 0, 0), bevel=0.0, seg=3, name=None):
    """Range l'objet dans la collection, bake le bevel, lisse par angle, parente à la racine."""
    global count
    count += 1
    obj.name = name or f'{NAME}_{count}'
    for c in obj.users_collection:
        c.objects.unlink(obj)
    col.objects.link(obj)
    obj.data.materials.clear()
    obj.data.materials.append(material)
    bpy.context.view_layer.objects.active = obj
    if bevel:
        b = obj.modifiers.new('bevel', 'BEVEL')
        b.width, b.segments, b.limit_method = bevel, seg, 'ANGLE'
        bpy.ops.object.modifier_apply(modifier=b.name)
    with bpy.context.temp_override(selected_editable_objects=[obj], object=obj, active_object=obj):
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
    obj.parent = root
    obj.location = loc
    obj.rotation_euler = rot
    return obj


def new_obj(bm):
    """bmesh -> objet (libère le bmesh)."""
    me = bpy.data.meshes.new('m')
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new('o', me)
    bpy.context.scene.collection.objects.link(obj)
    return obj
