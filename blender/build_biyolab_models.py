"""
BiyoLab 3D — Blender 5.3 UV-Mapped 3D Asset Builder & Cycles Studio Renderer
Builds 5 web-optimized, smooth-shaded, NanoBanana UV-skin-mapped 3D models:
  1. models/blender_germination_dish.glb
  2. models/blender_xylem_celery.glb
  3. models/blender_food_rack.glb
  4. models/blender_microscope.glb
  5. models/blender_yunus_hoca.glb
Saves packed master file: blender/biyolab_3d_master.blend
Renders studio Cycles hero image: renders/05_blender_cycles_studio.png
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Euler

ROOT = "/home/Yunus/Downloads/lise ödev pdfleri/biyoloji_3d_lab"
TEX_DIR = os.path.join(ROOT, "textures")
MOD_DIR = os.path.join(ROOT, "models")
BLEND_DIR = os.path.join(ROOT, "blender")
RENDER_DIR = os.path.join(ROOT, "renders")

os.makedirs(MOD_DIR, exist_ok=True)
os.makedirs(BLEND_DIR, exist_ok=True)
os.makedirs(RENDER_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def load_image_cached(path):
    name = os.path.basename(path)
    if name in bpy.data.images:
        return bpy.data.images[name]
    img = bpy.data.images.load(path, check_existing=True)
    img.name = name
    return img


def make_uv_material(name, img_path, roughness=0.42, metallic=0.05, alpha=1.0, emission_color=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (500, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (180, 0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    if emission_color is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = emission_color
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    elif emission_color is not None and "Emission" in bsdf.inputs:
        bsdf.inputs["Emission"].default_value = emission_color

    if img_path and os.path.exists(img_path):
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.location = (-180, 0)
        tex.image = load_image_cached(img_path)
        tex.interpolation = "Linear"
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_solid_material(name, color, roughness=0.35, metallic=0.0, alpha=1.0, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (color[0], color[1], color[2], 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    if emission_strength > 0 and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (color[0], color[1], color[2], 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def smooth_shade(obj):
    if obj.type != "MESH":
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def assign_quadrant_uv(obj, col, row, mode="box", margin=0.03):
    """
    Cleanly maps a Blender mesh into one 2x2 quadrant of a NanoBanana UV skin sheet.
    col: 0 (left) | 1 (right)
    row: 0 (top in image space) | 1 (bottom in image space)
    """
    if obj.type != "MESH":
        return
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    uv_layer = bm.loops.layers.uv.verify()

    # Bounds in local object space
    xs = [v.co.x for v in bm.verts]
    ys = [v.co.y for v in bm.verts]
    zs = [v.co.z for v in bm.verts]
    min_x, max_x = (min(xs), max(xs)) if xs else (-1, 1)
    min_y, max_y = (min(ys), max(ys)) if ys else (-1, 1)
    min_z, max_z = (min(zs), max(zs)) if zs else (-1, 1)
    dx = max(1e-5, max_x - min_x)
    dy = max(1e-5, max_y - min_y)
    dz = max(1e-5, max_z - min_z)

    u_min = col * 0.5 + margin
    u_span = 0.5 - margin * 2.0
    # Blender V=1 is TOP of image, V=0 is BOTTOM of image
    v_top = (1.0 - row * 0.5) - margin
    v_span = 0.5 - margin * 2.0

    for face in bm.faces:
        n = face.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in face.loops:
            co = loop.vert.co
            if mode == "front_face":
                u_loc = (co.x - min_x) / dx
                v_loc = (co.z - min_z) / dz
            elif mode == "planar_xy":
                u_loc = (co.x - min_x) / dx
                v_loc = (co.y - min_y) / dy
            else:
                if az >= ax and az >= ay:
                    u_loc = (co.x - min_x) / dx
                    v_loc = (co.y - min_y) / dy
                elif ax >= ay:
                    u_loc = (co.y - min_y) / dy
                    v_loc = (co.z - min_z) / dz
                else:
                    u_loc = (co.x - min_x) / dx
                    v_loc = (co.z - min_z) / dz
            u_loc = max(0.0, min(1.0, u_loc))
            v_loc = max(0.0, min(1.0, v_loc))
            loop[uv_layer].uv = (u_min + u_loc * u_span, v_top - (1.0 - v_loc) * v_span)

    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def add_to_collection(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def export_collection_glb(col, filepath):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in col.objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_materials="EXPORT",
        export_texcoords=True,
        export_normals=True,
        export_yup=True,
    )
    print(f"[EXPORTED GLB] {filepath} ({os.path.getsize(filepath)} bytes)")


def build_germination_dish(col, mat_bot, mat_glass, mat_paper, mat_root):
    # Petri dish base + rim (centered around X=0, Y=0, bottom Z=0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=1.10, depth=0.05, location=(0, 0, 0.025))
    base = bpy.context.active_object
    base.name = "Germ_Dish_Base"
    base.data.materials.append(mat_glass)
    smooth_shade(base)
    add_to_collection(base, col)

    # Rim torus
    bpy.ops.mesh.primitive_torus_add(major_segments=28, minor_segments=10, major_radius=1.09, minor_radius=0.026, location=(0, 0, 0.24))
    rim = bpy.context.active_object
    rim.name = "Germ_Dish_Rim"
    rim.data.materials.append(mat_glass)
    smooth_shade(rim)
    add_to_collection(rim, col)

    # Damp filter paper disc
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=1.00, depth=0.03, location=(0, 0, 0.06))
    paper = bpy.context.active_object
    paper.name = "Germ_Filter_Paper"
    paper.data.materials.append(mat_paper)
    smooth_shade(paper)
    add_to_collection(paper, col)

    # 5 sculpted kidney bean seeds + sprouts UV-mapped to botanical atlas (top-left=bean, top-right=leaf)
    seed_pos = [(-0.50, -0.35, 0.4), (0.48, -0.32, -0.5), (0.02, 0.04, 0.1), (-0.46, 0.44, -0.6), (0.44, 0.40, 0.7)]
    for i, (sx, sy, rotz) in enumerate(seed_pos):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.135, location=(sx, sy, 0.145))
        bean = bpy.context.active_object
        bean.name = f"Germ_Bean_{i}"
        bean.scale = (1.35, 0.90, 0.68)
        bean.rotation_euler = (0, 0, rotz)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        bean.data.materials.append(mat_bot)
        assign_quadrant_uv(bean, 0, 0)  # Top-Left: bean seed coat
        smooth_shade(bean)
        add_to_collection(bean, col)

        # Curved sprout stem
        h = 0.42 + (i % 3) * 0.14
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.026, depth=h, location=(sx - 0.04, sy, 0.18 + h * 0.5))
        stem = bpy.context.active_object
        stem.name = f"Germ_Stem_{i}"
        stem.rotation_euler = (0.12, -0.14, rotz)
        stem.data.materials.append(mat_bot)
        assign_quadrant_uv(stem, 1, 0)  # Top-Right: botanical green
        smooth_shade(stem)
        add_to_collection(stem, col)

        # Pair of cotyledon leaves
        for side in (-1, 1):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.12, location=(sx - 0.05 + side * 0.11, sy + 0.02, 0.18 + h))
            leaf = bpy.context.active_object
            leaf.name = f"Germ_Leaf_{i}_{side}"
            leaf.scale = (1.35, 0.62, 0.22)
            leaf.rotation_euler = (0.18, side * 0.48, rotz)
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
            leaf.data.materials.append(mat_bot)
            assign_quadrant_uv(leaf, 1, 0)  # Top-Right: leaf
            smooth_shade(leaf)
            add_to_collection(leaf, col)

        # Root tip curving along paper
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.028, radius2=0.008, depth=0.38, location=(sx + 0.18, sy + 0.14, 0.095))
        rt = bpy.context.active_object
        rt.name = f"Germ_Root_{i}"
        rt.rotation_euler = (math.pi / 2, 0, -0.9 + rotz * 0.4)
        rt.data.materials.append(mat_root)
        smooth_shade(rt)
        add_to_collection(rt, col)


def make_open_glass_cylinder(name, radius, depth, location, mat_glass, vertices=24, thickness=0.024):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=location)
    obj = bpy.context.active_object
    obj.name = name
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    # Üst kapağı silerek gerçek içi boş laboratuvar camı oluştur
    top_faces = [f for f in bm.faces if f.normal.z > 0.7]
    bmesh.ops.delete(bm, geom=top_faces, context="FACES")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()
    sol = obj.modifiers.new(name="Solidify", type="SOLIDIFY")
    sol.thickness = thickness
    sol.offset = -1.0
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=sol.name)
    obj.data.materials.append(mat_glass)
    smooth_shade(obj)
    return obj


def build_xylem_celery(col, mat_bot, mat_glass, mat_blue_liq, mat_petal):
    # Hollow open-top borosilicate beaker
    bk = make_open_glass_cylinder("Xylem_Beaker", 0.80, 1.90, (0, 0, 0.95), mat_glass, vertices=28, thickness=0.028)
    add_to_collection(bk, col)

    bpy.ops.mesh.primitive_torus_add(major_segments=28, minor_segments=10, major_radius=0.80, minor_radius=0.032, location=(0, 0, 1.90))
    rim = bpy.context.active_object
    rim.name = "Xylem_Beaker_Rim"
    rim.data.materials.append(mat_glass)
    smooth_shade(rim)
    add_to_collection(rim, col)

    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.73, depth=1.18, location=(0, 0, 0.65))
    liq = bpy.context.active_object
    liq.name = "Xylem_Dye_Liquid"
    liq.data.materials.append(mat_blue_liq)
    smooth_shade(liq)
    add_to_collection(liq, col)

    # Ribbed celery stalk UV-mapped to botanical emerald leaf/stalk quadrant
    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.22, depth=3.15, location=(-0.10, 0.02, 1.72))
    stalk = bpy.context.active_object
    stalk.name = "Xylem_Celery_Stalk"
    stalk.scale = (1.28, 0.72, 1.0)
    stalk.rotation_euler = (0, 0.08, 0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    stalk.data.materials.append(mat_bot)
    assign_quadrant_uv(stalk, 1, 0)
    smooth_shade(stalk)
    add_to_collection(stalk, col)

    # Sculpted celery leaf cluster
    for k in range(5):
        ang = (k / 5.0) * math.pi * 2.0
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.26, location=(-0.22 + math.cos(ang) * 0.25, math.sin(ang) * 0.22, 3.42 + (k % 2) * 0.14))
        lf = bpy.context.active_object
        lf.name = f"Xylem_Celery_Leaf_{k}"
        lf.scale = (1.35, 0.75, 0.20)
        lf.rotation_euler = (0.35, 0.42, ang)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        lf.data.materials.append(mat_bot)
        assign_quadrant_uv(lf, 1, 0)
        smooth_shade(lf)
        add_to_collection(lf, col)

    # White carnation flower head with cyan-tinted outer petals
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.055, depth=2.95, location=(0.24, -0.05, 1.62))
    fst = bpy.context.active_object
    fst.name = "Xylem_Flower_Stem"
    fst.rotation_euler = (0, -0.10, 0)
    fst.data.materials.append(mat_bot)
    assign_quadrant_uv(fst, 1, 0)
    smooth_shade(fst)
    add_to_collection(fst, col)

    for p in range(8):
        ang = (p / 8.0) * math.pi * 2.0
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.21, location=(0.40 + math.cos(ang) * 0.22, -0.05 + math.sin(ang) * 0.22, 3.16))
        pet = bpy.context.active_object
        pet.name = f"Xylem_Petal_{p}"
        pet.scale = (1.2, 0.8, 0.18)
        pet.rotation_euler = (0.3, 0.35, ang)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        pet.data.materials.append(mat_petal)
        smooth_shade(pet)
        add_to_collection(pet, col)


def build_food_rack(col, mat_equip, mat_glass, mat_liq_purple, mat_liq_amber, mat_liq_cyan, mat_liq_clear):
    # Walnut rack base (top-left quadrant)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.09))
    base = bpy.context.active_object
    base.name = "Food_Rack_Walnut_Base"
    base.scale = (5.4, 1.25, 0.18)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.object.modifier_add(type="BEVEL")
    base.modifiers["Bevel"].width = 0.03
    base.modifiers["Bevel"].segments = 2
    base.data.materials.append(mat_equip)
    assign_quadrant_uv(base, 0, 0)  # walnut
    smooth_shade(base)
    add_to_collection(base, col)

    # Anodized gunmetal side posts & rails (top-right quadrant)
    for sx in (-2.55, 2.55):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, 0, 0.96))
        post = bpy.context.active_object
        post.name = f"Food_Rack_Post_{sx}"
        post.scale = (0.14, 1.02, 1.75)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        post.data.materials.append(mat_equip)
        assign_quadrant_uv(post, 1, 0)  # gunmetal
        smooth_shade(post)
        add_to_collection(post, col)

    for rz in (1.05, 1.78):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, rz))
        bar = bpy.context.active_object
        bar.name = f"Food_Rack_Bar_{rz}"
        bar.scale = (5.2, 0.72, 0.07)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        bar.data.materials.append(mat_equip)
        assign_quadrant_uv(bar, 1, 0)
        smooth_shade(bar)
        add_to_collection(bar, col)

    liq_mats = [mat_liq_amber, mat_liq_clear, mat_liq_purple, mat_liq_purple, mat_liq_cyan]
    for i in range(5):
        tx = -1.9 + i * 0.95
        tb = make_open_glass_cylinder(f"Food_Tube_{i}", 0.22, 2.15, (tx, 0, 1.32), mat_glass, vertices=20, thickness=0.020)
        add_to_collection(tb, col)

        bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.185, depth=1.22, location=(tx, 0, 0.88))
        lq = bpy.context.active_object
        lq.name = f"Food_Liquid_{i}"
        lq.data.materials.append(liq_mats[i])
        smooth_shade(lq)
        add_to_collection(lq, col)

    # Sculpted orange slice UV-mapped to citrus quadrant (bottom-right)
    bpy.ops.mesh.primitive_cylinder_add(vertices=22, radius=0.38, depth=0.12, location=(-0.95, 1.15, 0.08))
    orange = bpy.context.active_object
    orange.name = "Food_Sample_Orange"
    orange.data.materials.append(mat_equip)
    assign_quadrant_uv(orange, 1, 1)  # citrus
    smooth_shade(orange)
    add_to_collection(orange, col)


def build_microscope(col, mat_equip, mat_glass, mat_glow_cyan, mat_red, mat_yellow, mat_blue):
    # Heavy beveled gunmetal base
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.16))
    base = bpy.context.active_object
    base.name = "Scope_Base"
    base.scale = (2.25, 3.0, 0.32)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.object.modifier_add(type="BEVEL")
    base.modifiers["Bevel"].width = 0.06
    base.modifiers["Bevel"].segments = 2
    base.data.materials.append(mat_equip)
    assign_quadrant_uv(base, 1, 0)  # gunmetal
    smooth_shade(base)
    add_to_collection(base, col)

    # Brass condenser housing + glowing LED lens
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.34, depth=0.22, location=(0, -0.35, 0.42))
    cond = bpy.context.active_object
    cond.name = "Scope_Condenser"
    cond.data.materials.append(mat_equip)
    assign_quadrant_uv(cond, 0, 1)  # brass
    smooth_shade(cond)
    add_to_collection(cond, col)

    mat_scope_led = make_solid_material("Mat_Scope_LED", (0.72, 0.88, 0.98), roughness=0.12, emission_strength=0.65)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.22, depth=0.06, location=(0, -0.35, 0.54))
    led = bpy.context.active_object
    led.name = "Scope_LED"
    led.data.materials.append(mat_scope_led)
    smooth_shade(led)
    add_to_collection(led, col)

    # Sculpted curved C-arm using Bezier/curve mesh
    curve_data = bpy.data.curves.new("Scope_Arm_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = 0.21
    curve_data.bevel_resolution = 8
    spline = curve_data.splines.new("BEZIER")
    pts = [(0, 1.05, 0.30), (0, 1.38, 1.55), (0, 0.92, 2.85), (0, 0.0, 3.30)]
    spline.bezier_points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        bp = spline.bezier_points[i]
        bp.co = p
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"
    arm_obj = bpy.data.objects.new("Scope_C_Arm", curve_data)
    add_to_collection(arm_obj, col)
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.convert(target="MESH")
    arm_obj = bpy.context.active_object
    arm_obj.data.materials.append(mat_equip)
    assign_quadrant_uv(arm_obj, 1, 0)
    smooth_shade(arm_obj)

    # Mechanical stage + glass specimen slide
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.30, 1.65))
    stage = bpy.context.active_object
    stage.name = "Scope_Stage"
    stage.scale = (1.72, 1.60, 0.10)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    stage.data.materials.append(mat_equip)
    assign_quadrant_uv(stage, 1, 0)
    smooth_shade(stage)
    add_to_collection(stage, col)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.32, 1.72))
    slide = bpy.context.active_object
    slide.name = "Scope_Slide"
    slide.scale = (1.32, 0.45, 0.03)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    slide.data.materials.append(mat_glass)
    smooth_shade(slide)
    add_to_collection(slide, col)

    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.16, depth=0.04, location=(0, -0.32, 1.74))
    spec = bpy.context.active_object
    spec.name = "Scope_Specimen_Spot"
    spec.data.materials.append(mat_blue)
    smooth_shade(spec)
    add_to_collection(spec, col)

    # Revolving brass nosepiece turret + 3 color-ringed objectives
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.45, depth=0.18, location=(0, -0.32, 2.92))
    turret = bpy.context.active_object
    turret.name = "Scope_Turret"
    turret.data.materials.append(mat_equip)
    assign_quadrant_uv(turret, 0, 1)  # brass
    smooth_shade(turret)
    add_to_collection(turret, col)

    ring_mats = [mat_red, mat_yellow, mat_blue]
    lens_lens = [0.46, 0.58, 0.72]
    for k in range(3):
        ang = (k / 3.0) * math.pi * 2.0
        ox = math.sin(ang) * 0.24
        oy = -0.32 - math.cos(ang) * 0.24
        bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.08, depth=lens_lens[k], location=(ox, oy, 2.86 - lens_lens[k] * 0.5))
        ob = bpy.context.active_object
        ob.name = f"Scope_Objective_{k}"
        ob.data.materials.append(mat_equip)
        assign_quadrant_uv(ob, 0, 1)
        smooth_shade(ob)
        add_to_collection(ob, col)

        bpy.ops.mesh.primitive_torus_add(major_segments=14, minor_segments=6, major_radius=0.084, minor_radius=0.018, location=(ox, oy, 2.86 - lens_lens[k] * 0.72))
        bd = bpy.context.active_object
        bd.name = f"Scope_ObjBand_{k}"
        bd.data.materials.append(ring_mats[k])
        smooth_shade(bd)
        add_to_collection(bd, col)

    # Upper optical head + inclined eyepiece tube + brass collar
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.29, depth=0.68, location=(0, -0.22, 3.38))
    head = bpy.context.active_object
    head.name = "Scope_Head"
    head.data.materials.append(mat_equip)
    assign_quadrant_uv(head, 1, 0)
    smooth_shade(head)
    add_to_collection(head, col)

    eye_center = Vector((0.0, -0.58, 3.92))
    eye_rot_x = -0.62
    eye_len = 0.92
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.17, depth=eye_len, location=eye_center, rotation=(eye_rot_x, 0, 0))
    eye = bpy.context.active_object
    eye.name = "Scope_Eyepiece"
    eye.data.materials.append(mat_equip)
    assign_quadrant_uv(eye, 1, 0)
    smooth_shade(eye)
    add_to_collection(eye, col)

    # Pirinç oküler halkasını silindirin gerçek üst eksen ucuna sıfır boşlukla oturt
    # rotation_euler=(-0.62, 0, 0) -> lokal +Z ekseni = (0, -sin(-0.62), cos(-0.62)) = (0, sin(0.62), cos(0.62))
    # Silindir eğimi kameraya (-Y) dönmesi için işaret kontrolü: R_x(rx) * (0,0,1) = (0, -sin(rx), cos(rx))
    eye_axis = Vector((0.0, -math.sin(eye_rot_x), math.cos(eye_rot_x))).normalized()
    collar_loc = eye_center + eye_axis * (eye_len * 0.5)
    bpy.ops.mesh.primitive_torus_add(major_segments=20, minor_segments=8, major_radius=0.172, minor_radius=0.026, location=collar_loc, rotation=(eye_rot_x, 0, 0))
    ecap = bpy.context.active_object
    ecap.name = "Scope_Eyepiece_Brass"
    ecap.data.materials.append(mat_equip)
    assign_quadrant_uv(ecap, 0, 1)
    smooth_shade(ecap)
    add_to_collection(ecap, col)

    # Coarse/fine brass focus knobs
    for kx in (-0.42, 0.42):
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.25, depth=0.18, location=(kx, 1.18, 1.38), rotation=(0, math.pi / 2, 0))
        kn = bpy.context.active_object
        kn.name = f"Scope_Focus_Knob_{kx}"
        kn.data.materials.append(mat_equip)
        assign_quadrant_uv(kn, 0, 1)  # brass
        smooth_shade(kn)
        add_to_collection(kn, col)


def make_smooth_curve_tube(name, points, bevel_depth, bevel_res, mat, uv_col=None, uv_row=None):
    curve_data = bpy.data.curves.new(f"{name}_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = bevel_depth
    curve_data.bevel_resolution = bevel_res
    curve_data.use_fill_caps = True
    spline = curve_data.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for i, p in enumerate(points):
        bp = spline.bezier_points[i]
        bp.co = p
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.scene.collection.objects.link(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    obj = bpy.context.active_object
    obj.data.materials.append(mat)
    if uv_col is not None and uv_row is not None:
        assign_quadrant_uv(obj, uv_col, uv_row)
    smooth_shade(obj)
    return obj


def build_yunus_hoca(col, mat_yunus, mat_equip, mat_glow_cyan, mat_skin_tone):
    mat_dark_frame = make_solid_material("Mat_Yunus_DarkFrame", (0.07, 0.08, 0.11), roughness=0.28, metallic=0.35)
    mat_eye_dark = make_solid_material("Mat_Yunus_Eye", (0.11, 0.07, 0.05), roughness=0.08, metallic=0.0)
    mat_eye_white = make_solid_material("Mat_Yunus_EyeWhite", (0.98, 0.99, 1.0), roughness=0.10, metallic=0.0)
    mat_smile = make_solid_material("Mat_Yunus_Smile", (0.42, 0.14, 0.11), roughness=0.52)
    mat_coat_clean = make_solid_material("Mat_Yunus_CoatClean", (0.84, 0.88, 0.92), roughness=0.58)
    mat_pants_clean = make_solid_material("Mat_Yunus_PantsClean", (0.045, 0.068, 0.115), roughness=0.72)
    mat_hair_clean = make_solid_material("Mat_Yunus_HairClean", (0.075, 0.036, 0.018), roughness=0.45)
    mat_tie = make_solid_material("Mat_Yunus_Tie", (0.028, 0.28, 0.34), roughness=0.65, metallic=0.0, emission_strength=0.0)
    mat_flask_glass = make_solid_material("Mat_Yunus_FlaskGlass", (0.82, 0.93, 0.98), roughness=0.05, metallic=0.04, alpha=0.22)
    mat_flask_liq = make_solid_material("Mat_Yunus_FlaskLiq", (0.04, 0.48, 0.42), roughness=0.12, metallic=0.0, alpha=0.88)
    mat_ped_ring = make_solid_material("Mat_Yunus_PedRing", (0.09, 0.46, 0.68), roughness=0.25, emission_strength=0.45)

    # 1. İnce şık alüminyum kaide + gömülü turkuaz halka
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.56, depth=0.07, location=(0, 0, 0.035))
    ped = bpy.context.active_object
    ped.name = "Yunus_Pedestal"
    ped.data.materials.append(mat_equip)
    assign_quadrant_uv(ped, 1, 0)
    smooth_shade(ped)
    add_to_collection(ped, col)

    bpy.ops.mesh.primitive_torus_add(major_segments=28, minor_segments=8, major_radius=0.54, minor_radius=0.016, location=(0, 0, 0.07))
    pring = bpy.context.active_object
    pring.name = "Yunus_Pedestal_Glow"
    pring.data.materials.append(mat_ped_ring)
    smooth_shade(pring)
    add_to_collection(pring, col)

    # 2. Bacaklar & Yuvarlatılmış Ayakkabılar (kaideye sıfır oturur)
    for lx in (-0.145, 0.145):
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.112, depth=0.86, location=(lx, 0, 0.50))
        leg = bpy.context.active_object
        leg.name = f"Yunus_Leg_{lx}"
        leg.data.materials.append(mat_pants_clean)
        smooth_shade(leg)
        add_to_collection(leg, col)

        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.115, location=(lx, -0.065, 0.115))
        shoe = bpy.context.active_object
        shoe.name = f"Yunus_Shoe_{lx}"
        shoe.scale = (0.98, 1.48, 0.62)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        shoe.data.materials.append(mat_dark_frame)
        smooth_shade(shoe)
        add_to_collection(shoe, col)

    # 3. Akıcı 6-halkalı loft gövde & laboratuvar önlüğü (Subsurf ile sıfır keskin köşe)
    rings = [
        (0.76, 0.34, 0.24),
        (0.95, 0.31, 0.22),
        (1.22, 0.28, 0.20),
        (1.48, 0.33, 0.23),
        (1.70, 0.37, 0.24),
        (1.83, 0.18, 0.15),
    ]
    bm = bmesh.new()
    segs = 18
    ring_verts = []
    for rz, rx, ry in rings:
        rv = []
        for i in range(segs):
            a = (i / segs) * math.pi * 2.0
            rv.append(bm.verts.new((math.cos(a) * rx, math.sin(a) * ry, rz)))
        ring_verts.append(rv)
    for r_i in range(len(ring_verts) - 1):
        r0 = ring_verts[r_i]
        r1 = ring_verts[r_i + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
    bm.faces.new(list(reversed(ring_verts[0])))
    bm.faces.new(ring_verts[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    torso_mesh = bpy.data.meshes.new("Yunus_LabCoat_Mesh")
    bm.to_mesh(torso_mesh)
    bm.free()
    torso = bpy.data.objects.new("Yunus_LabCoat", torso_mesh)
    bpy.context.scene.collection.objects.link(torso)
    torso.data.materials.append(mat_coat_clean)
    sub = torso.modifiers.new("Subsurf", type="SUBSURF")
    sub.levels = 1
    sub.render_levels = 2
    bpy.ops.object.select_all(action="DESELECT")
    torso.select_set(True)
    bpy.context.view_layer.objects.active = torso
    bpy.ops.object.modifier_apply(modifier=sub.name)
    smooth_shade(torso)
    add_to_collection(torso, col)

    # Göğse sıfır oturan mat turkuaz gömlek/kravat detayı
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.085, radius2=0.032, depth=0.42, location=(0, -0.228, 1.56), rotation=(math.pi, 0, 0))
    tie = bpy.context.active_object
    tie.name = "Yunus_Tie"
    tie.scale = (1.0, 0.25, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    tie.data.materials.append(mat_tie)
    smooth_shade(tie)
    add_to_collection(tie, col)

    # 4. Boyun (gövdeyi başa kesintisiz bağlar)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.115, depth=0.28, location=(0, 0, 1.92))
    neck = bpy.context.active_object
    neck.name = "Yunus_Neck"
    neck.data.materials.append(mat_skin_tone)
    smooth_shade(neck)
    add_to_collection(neck, col)

    # 5. Omuzların içine kesintisiz giren kıvrımlı kollar + el + Erlenmayer balonu
    arm_r = make_smooth_curve_tube(
        "Yunus_Arm_Right",
        [(-0.28, 0.0, 1.66), (-0.43, -0.05, 1.46), (-0.44, -0.27, 1.32)],
        bevel_depth=0.095, bevel_res=5, mat=mat_coat_clean
    )
    add_to_collection(arm_r, col)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.085, location=(-0.44, -0.32, 1.31))
    hand_r = bpy.context.active_object
    hand_r.name = "Yunus_Hand_Right"
    hand_r.data.materials.append(mat_skin_tone)
    smooth_shade(hand_r)
    add_to_collection(hand_r, col)

    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.115, radius2=0.04, depth=0.26, location=(-0.44, -0.35, 1.46))
    flask = bpy.context.active_object
    flask.name = "Yunus_Flask"
    flask.data.materials.append(mat_flask_glass)
    smooth_shade(flask)
    add_to_collection(flask, col)

    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.095, radius2=0.045, depth=0.14, location=(-0.44, -0.35, 1.40))
    flask_liq = bpy.context.active_object
    flask_liq.name = "Yunus_Flask_Liquid"
    flask_liq.data.materials.append(mat_flask_liq)
    smooth_shade(flask_liq)
    add_to_collection(flask_liq, col)

    arm_l = make_smooth_curve_tube(
        "Yunus_Arm_Left",
        [(0.28, 0.0, 1.66), (0.44, -0.01, 1.42), (0.42, -0.05, 1.12)],
        bevel_depth=0.095, bevel_res=5, mat=mat_coat_clean
    )
    add_to_collection(arm_l, col)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.082, location=(0.42, -0.05, 1.07))
    hand_l = bpy.context.active_object
    hand_l.name = "Yunus_Hand_Left"
    hand_l.data.materials.append(mat_skin_tone)
    smooth_shade(hand_l)
    add_to_collection(hand_l, col)

    # 6. Pürüzsüz heykellenmiş kafa & sempatik yüz hatları (TEK gözlük, çift gözlük yok!)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=22, ring_count=16, radius=0.31, location=(0, 0, 2.26))
    head = bpy.context.active_object
    head.name = "Yunus_Head"
    head.scale = (0.94, 0.90, 1.06)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    head.data.materials.append(mat_skin_tone)
    smooth_shade(head)
    add_to_collection(head, col)

    # Kulaklar
    for ex in (-0.29, 0.29):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.068, location=(ex, 0.01, 2.25))
        ear = bpy.context.active_object
        ear.name = f"Yunus_Ear_{ex}"
        ear.scale = (0.55, 0.72, 1.0)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        ear.data.materials.append(mat_skin_tone)
        smooth_shade(ear)
        add_to_collection(ear, col)

    # Şık koyu kestane saç hacmi (başın üst ve arka kısmına temiz oturur)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=0.325, location=(0, 0.055, 2.38))
    hair = bpy.context.active_object
    hair.name = "Yunus_Hair"
    hair.scale = (0.98, 0.96, 0.80)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    hair.data.materials.append(mat_hair_clean)
    smooth_shade(hair)
    add_to_collection(hair, col)

    # Ön saç perçemi (doğal silhouette)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.19, location=(0.04, -0.15, 2.49))
    bang = bpy.context.active_object
    bang.name = "Yunus_Hair_Bang"
    bang.scale = (1.35, 0.65, 0.52)
    bang.rotation_euler = (0.2, 0.14, 0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bang.data.materials.append(mat_hair_clean)
    smooth_shade(bang)
    add_to_collection(bang, col)

    # Gözler + beyaz parlama noktaları
    for side in (-1, 1):
        gx = side * 0.105
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=10, radius=0.040, location=(gx, -0.268, 2.285))
        ey = bpy.context.active_object
        ey.name = f"Yunus_Eye_{side}"
        ey.data.materials.append(mat_eye_dark)
        smooth_shade(ey)
        add_to_collection(ey, col)

        bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.013, location=(gx + 0.014, -0.303, 2.299))
        hi = bpy.context.active_object
        hi.name = f"Yunus_EyeHi_{side}"
        hi.data.materials.append(mat_eye_white)
        smooth_shade(hi)
        add_to_collection(hi, col)

        # Kaş
        brow = make_smooth_curve_tube(
            f"Yunus_Brow_{side}",
            [(gx - 0.048, -0.265, 2.352), (gx, -0.275, 2.365), (gx + 0.048, -0.265, 2.352)],
            bevel_depth=0.013, bevel_res=3, mat=mat_hair_clean
        )
        add_to_collection(brow, col)

        # TEK çift şık gözlük çerçevesi
        bpy.ops.mesh.primitive_torus_add(major_segments=18, minor_segments=6, major_radius=0.072, minor_radius=0.011, location=(gx, -0.285, 2.282), rotation=(math.pi / 2, 0, 0))
        gl = bpy.context.active_object
        gl.name = f"Yunus_Glasses_{side}"
        gl.data.materials.append(mat_dark_frame)
        smooth_shade(gl)
        add_to_collection(gl, col)

        # Gözlük yan sapı
        temple = make_smooth_curve_tube(
            f"Yunus_GlassTemple_{side}",
            [(side * 0.175, -0.285, 2.282), (side * 0.288, -0.10, 2.275), (side * 0.285, 0.02, 2.26)],
            bevel_depth=0.008, bevel_res=3, mat=mat_dark_frame
        )
        add_to_collection(temple, col)

    # Gözlük köprüsü
    bridge = make_smooth_curve_tube(
        "Yunus_GlassBridge",
        [(-0.036, -0.288, 2.288), (0.0, -0.296, 2.294), (0.036, -0.288, 2.288)],
        bevel_depth=0.009, bevel_res=3, mat=mat_dark_frame
    )
    add_to_collection(bridge, col)

    # Küçük burun
    bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.036, location=(0, -0.290, 2.215))
    nose = bpy.context.active_object
    nose.name = "Yunus_Nose"
    nose.scale = (0.85, 0.92, 0.78)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    nose.data.materials.append(mat_skin_tone)
    smooth_shade(nose)
    add_to_collection(nose, col)

    # Sıcak tebessüm
    smile = make_smooth_curve_tube(
        "Yunus_Smile",
        [(-0.088, -0.260, 2.155), (0.0, -0.282, 2.128), (0.088, -0.260, 2.155)],
        bevel_depth=0.012, bevel_res=3, mat=mat_smile
    )
    add_to_collection(smile, col)


def setup_studio_and_render(cols):
    # Arrange all 5 collections into a crisp showcase diorama for Cycles hero render
    offsets = {
        "germination": (-2.9, -0.8, 0.0),
        "xylem": (-0.9, -0.3, 0.0),
        "food": (1.6, -1.6, 0.0),
        "microscope": (4.0, 0.2, 0.0),
        "yunus": (-5.0, 1.0, 0.0),
    }
    rotations = {
        "yunus": (0, 0, -0.32),
        "microscope": (0, 0, 0.45),
        "food": (0, 0, -0.18),
    }
    for key, col in cols.items():
        ox, oy, oz = offsets[key]
        rz = rotations.get(key, (0, 0, 0))[2]
        pivot = bpy.data.objects.new(f"Stage_{key}", None)
        bpy.context.scene.collection.objects.link(pivot)
        pivot.location = (ox, oy, oz)
        pivot.rotation_euler = (0, 0, rz)
        for obj in col.objects:
            obj.parent = pivot

    # Dark studio slate floor & cyclorama backdrop
    bpy.ops.mesh.primitive_plane_add(size=40.0, location=(0, 0, 0))
    floor = bpy.context.active_object
    floor.name = "Studio_Floor"
    floor.data.materials.append(make_solid_material("Mat_Studio_Floor", (0.04, 0.06, 0.095), roughness=0.45, metallic=0.18))

    bpy.ops.mesh.primitive_plane_add(size=36.0, location=(0, 9.5, 6.0), rotation=(math.pi / 2, 0, 0))
    wall = bpy.context.active_object
    wall.name = "Studio_Wall"
    wall.data.materials.append(make_solid_material("Mat_Studio_Wall", (0.02, 0.035, 0.06), roughness=0.9))

    # 3-point Cycles softbox area lighting
    def add_area(name, loc, target, energy, color, size):
        bpy.ops.object.light_add(type="AREA", location=loc)
        lt = bpy.context.active_object
        lt.name = name
        lt.data.energy = energy
        lt.data.color = color
        lt.data.size = size
        direction = Vector(target) - Vector(loc)
        lt.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    add_area("Key_Softbox", (5.5, -7.5, 8.0), (-0.5, 0.0, 1.4), 1600, (1.0, 0.96, 0.90), 5.0)
    add_area("Rim_Cyan", (-7.0, 5.5, 5.5), (-0.5, 0.0, 1.5), 1100, (0.48, 0.80, 1.0), 4.5)
    add_area("Fill_Cool", (-5.5, -6.5, 3.8), (-0.5, 0.0, 1.2), 620, (0.68, 0.88, 1.0), 4.0)

    # Studio Camera
    bpy.ops.object.camera_add(location=(-0.3, -12.8, 5.2))
    cam = bpy.context.active_object
    cam.name = "Studio_Camera"
    cam.data.lens = 36
    direction = Vector((-0.3, 0.0, 1.45)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam

    # World background
    world = bpy.data.worlds.new("BiyoLab_World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.025, 0.04, 0.07, 1.0)
        bg.inputs["Strength"].default_value = 0.65

    # Cycles settings (Blender 5.3 compatible)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    if hasattr(scene.render, "use_persistent_data"):
        scene.render.use_persistent_data = True
    scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"

    # Pack all NanoBanana UV skin sheets into master .blend!
    try:
        bpy.ops.file.pack_all()
    except Exception as e:
        print(f"[WARN] pack_all skipped: {e}")

    blend_path = os.path.join(BLEND_DIR, "biyolab_3d_master.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"[SAVED BLEND] {blend_path} ({os.path.getsize(blend_path)} bytes)")

    render_path = os.path.join(RENDER_DIR, "05_blender_cycles_studio.png")
    scene.render.filepath = render_path
    bpy.ops.render.render(write_still=True)
    print(f"[RENDERED CYCLES] {render_path} ({os.path.getsize(render_path)} bytes)")


def main():
    clear_scene()

    bot_path = os.path.join(TEX_DIR, "uv_atlas_botanical.png")
    eq_path = os.path.join(TEX_DIR, "uv_atlas_lab_equipment.png")
    yh_path = os.path.join(TEX_DIR, "uv_skin_yunus_hoca.png")

    mat_bot = make_uv_material("Mat_UV_Botanical", bot_path, roughness=0.45, metallic=0.02)
    mat_equip = make_uv_material("Mat_UV_LabEquipment", eq_path, roughness=0.30, metallic=0.45)
    mat_yunus = make_uv_material("Mat_UV_YunusHoca", yh_path, roughness=0.52, metallic=0.02)

    mat_glass = make_solid_material("Mat_Borosilicate_Glass", (0.86, 0.94, 1.0), roughness=0.03, metallic=0.04, alpha=0.15)
    mat_paper = make_solid_material("Mat_Filter_Paper", (0.92, 0.94, 0.96), roughness=0.92)
    mat_root = make_solid_material("Mat_Root_Cream", (0.94, 0.89, 0.78), roughness=0.65)
    mat_petal = make_solid_material("Mat_Carnation_Petal", (0.78, 0.91, 1.0), roughness=0.42)
    mat_skin_tone = make_solid_material("Mat_Yunus_Skin", (0.76, 0.46, 0.31), roughness=0.52)
    mat_glow_cyan = make_solid_material("Mat_Glow_Cyan", (0.18, 0.76, 0.98), roughness=0.18, emission_strength=2.2)

    mat_liq_blue = make_solid_material("Mat_Liq_Blue", (0.03, 0.30, 0.86), roughness=0.08, alpha=0.78)
    mat_liq_purple = make_solid_material("Mat_Liq_Purple", (0.09, 0.05, 0.40), roughness=0.10, alpha=0.90)
    mat_liq_amber = make_solid_material("Mat_Liq_Amber", (0.74, 0.30, 0.02), roughness=0.10, alpha=0.86)
    mat_liq_cyan = make_solid_material("Mat_Liq_Cyan", (0.08, 0.56, 0.92), roughness=0.10, alpha=0.82)
    mat_liq_clear = make_solid_material("Mat_Liq_Clear", (0.92, 0.96, 0.98), roughness=0.06, alpha=0.65)
    mat_red = make_solid_material("Mat_Obj_Red", (0.90, 0.20, 0.22), roughness=0.3)
    mat_yellow = make_solid_material("Mat_Obj_Yellow", (0.95, 0.80, 0.15), roughness=0.3)
    mat_blue = make_solid_material("Mat_Obj_Blue", (0.16, 0.48, 0.94), roughness=0.3)

    cols = {}
    for key in ("germination", "xylem", "food", "microscope", "yunus"):
        c = bpy.data.collections.new(f"Col_{key}")
        bpy.context.scene.collection.children.link(c)
        cols[key] = c

    build_germination_dish(cols["germination"], mat_bot, mat_glass, mat_paper, mat_root)
    build_xylem_celery(cols["xylem"], mat_bot, mat_glass, mat_liq_blue, mat_petal)
    build_food_rack(cols["food"], mat_equip, mat_glass, mat_liq_purple, mat_liq_amber, mat_liq_cyan, mat_liq_clear)
    build_microscope(cols["microscope"], mat_equip, mat_glass, mat_glow_cyan, mat_red, mat_yellow, mat_blue)
    build_yunus_hoca(cols["yunus"], mat_yunus, mat_equip, mat_glow_cyan, mat_skin_tone)

    # Export individual standalone GLBs centered at origin (0,0,0)
    export_collection_glb(cols["germination"], os.path.join(MOD_DIR, "blender_germination_dish.glb"))
    export_collection_glb(cols["xylem"], os.path.join(MOD_DIR, "blender_xylem_celery.glb"))
    export_collection_glb(cols["food"], os.path.join(MOD_DIR, "blender_food_rack.glb"))
    export_collection_glb(cols["microscope"], os.path.join(MOD_DIR, "blender_microscope.glb"))
    export_collection_glb(cols["yunus"], os.path.join(MOD_DIR, "blender_yunus_hoca.glb"))

    # Arrange all 5 models into showcase scene, save packed .blend & render Cycles hero PNG!
    setup_studio_and_render(cols)


if __name__ == "__main__":
    main()
