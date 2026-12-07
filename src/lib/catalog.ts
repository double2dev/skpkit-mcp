export interface TaskSpec {
  taskType:
    | 'downgrade_v17'
    | 'skb_to_skp'
    | 'skp_to_stl'
    | 'skp_to_glb'
    | 'skp_to_ifc'
    | 'skp_to_step'
    | 'skp_to_dxf'
    | 'skp_to_dwg'
    | 'skp_to_obj'
    | 'skp_to_dae'
    | 'stl_to_skp'
    | 'obj_to_skp'
    | 'dwg_to_skp'
    | 'dxf_to_skp';
  name: string;
  direction: 'downgrade' | 'export' | 'import' | 'recovery';
  inputExtensions: string[];
  outputFormat: string;
  url: string;
  targetSoftware: string[];
  maxSizeFreeMb: number;
  maxSizePaidMb: number;
  maxSizeLifetimeMb: number;
  anonAllowed: boolean;
  anonMaxSizeMb?: number;
  preserves: string[];
  limitations: string[];
}

export const SKPKIT_TASKS: TaskSpec[] = [
  {
    taskType: 'downgrade_v17',
    name: 'SketchUp Version Downgrader (v17.0.1 Universal)',
    direction: 'downgrade',
    inputExtensions: ['.skp', '.skb'],
    outputFormat: '.skp (v17.0.1)',
    url: 'https://skpkit.com/downgrade-sketchup-file',
    targetSoftware: ['SketchUp 2017', 'SketchUp 2018', 'SketchUp 2019', 'SketchUp 2020', 'SketchUp 2021', 'V-Ray legacy'],
    maxSizeFreeMb: 50,
    maxSizePaidMb: 100,
    maxSizeLifetimeMb: 150,
    anonAllowed: false,
    preserves: ['3D faces & edges', 'Groups & component definitions/instances', 'Layers/Tags', 'Materials & embedded textures', 'UV coordinates'],
    limitations: ['Dynamic Component proprietary formulas and Live Components are flattened to standard geometry', 'Extension-specific attributes may be stripped'],
  },
  {
    taskType: 'skb_to_skp',
    name: 'SKB Backup Recovery to SKP',
    direction: 'recovery',
    inputExtensions: ['.skb'],
    outputFormat: '.skp (v17.0.1)',
    url: 'https://skpkit.com/convert/skb-to-skp',
    targetSoftware: ['SketchUp 2017–2026'],
    maxSizeFreeMb: 50,
    maxSizePaidMb: 100,
    maxSizeLifetimeMb: 150,
    anonAllowed: false,
    preserves: ['Recoverable geometry', 'Components & layers', 'Materials & textures'],
    limitations: ['Severely truncated crash files with corrupted headers cannot be reconstructed'],
  },
  {
    taskType: 'skp_to_stl',
    name: 'SKP to Binary STL (3D Printing)',
    direction: 'export',
    inputExtensions: ['.skp', '.skb'],
    outputFormat: '.stl (binary)',
    url: 'https://skpkit.com/convert/skp-to-stl',
    targetSoftware: ['Bambu Studio', 'PrusaSlicer', 'Ultimaker Cura', 'Meshmixer'],
    maxSizeFreeMb: 50,
    maxSizePaidMb: 100,
    maxSizeLifetimeMb: 150,
    anonAllowed: true,
    anonMaxSizeMb: 15,
    preserves: ['Triangulated 3D mesh geometry'],
    limitations: ['STL does not store colors, textures, or SketchUp layers/tags', 'Non-manifold SketchUp models may still need slicer repair'],
  },
  {
    taskType: 'skp_to_glb',
    name: 'SKP to GLB / glTF 2.0 (Web & AR)',
    direction: 'export',
    inputExtensions: ['.skp', '.skb'],
    outputFormat: '.glb',
    url: 'https://skpkit.com/convert/skp-to-glb',
    targetSoftware: ['Three.js', 'Babylon.js', 'Apple AR Quick Look', 'Blender', 'Unreal Engine'],
    maxSizeFreeMb: 50,
    maxSizePaidMb: 100,
    maxSizeLifetimeMb: 150,
    anonAllowed: false,
    preserves: ['3D mesh', 'Embedded textures & materials', 'Y-up web coordinate orientation'],
    limitations: ['SketchUp scenes/cameras are not exported as glTF animations'],
  },
  {
    taskType: 'skp_to_ifc',
    name: 'SKP to IFC4 (BIM / Revit)',
    direction: 'export',
    inputExtensions: ['.skp', '.skb'],
    outputFormat: '.ifc (IFC4, zipped if >10 MB)',
    url: 'https://skpkit.com/convert/skp-to-ifc',
    targetSoftware: ['Autodesk Revit', 'Graphisoft Archicad', 'BIMcollab', 'Solibri'],
    maxSizeFreeMb: 50,
    maxSizePaidMb: 100,
    maxSizeLifetimeMb: 150,
    anonAllowed: false,
    preserves: ['IFC4 spatial structure', 'Mesh geometry', 'Component hierarchy & tags'],
    limitations: ['Exports as IFC4 geometric entities (not native parametric Revit Families)', 'ASCII exports >500k triangles are capped'],
  },
  {
    taskType: 'skp_to_step',
    name: 'SKP to STEP / STP (AP214)',
    direction: 'export',
    inputExtensions: ['.skp', '.skb'],
    outputFormat: '.step (ISO-10303-21 AP214, zipped if >10 MB)',
    url: 'https://skpkit.com/convert/skp-to-step',
    targetSoftware: ['SolidWorks', 'Autodesk Fusion 360', 'Rhino 3D', 'Onshape', 'Mastercam'],
    maxSizeFreeMb: 50,
    maxSizePaidMb: 100,
    maxSizeLifetimeMb: 150,
    anonAllowed: false,
    preserves: ['Millimeter-scale Faceted B-Rep surface geometry'],
    limitations: ['Produces Faceted B-Rep (polygonal faces), not analytic NURBS cylinders/fillets'],
  },
  {
    taskType: 'skp_to_dxf',
    name: 'SKP to AutoCAD DXF',
    direction: 'export',
    inputExtensions: ['.skp', '.skb'],
    outputFormat: '.dxf (zipped if >10 MB)',
    url: 'https://skpkit.com/convert/skp-to-dxf',
    targetSoftware: ['AutoCAD', 'LibreCAD', 'QCAD', 'LightBurn', 'CNC routers'],
    maxSizeFreeMb: 50,
    maxSizePaidMb: 100,
    maxSizeLifetimeMb: 150,
    anonAllowed: false,
    preserves: ['3D polyface mesh', 'Layer structure'],
    limitations: ['Textures and raster materials are not included in DXF'],
  },
  {
    taskType: 'skp_to_dwg',
    name: 'SKP to AutoCAD DWG',
    direction: 'export',
    inputExtensions: ['.skp', '.skb'],
    outputFormat: '.dwg',
    url: 'https://skpkit.com/convert/skp-to-dwg',
    targetSoftware: ['Autodesk AutoCAD', 'BricsCAD', 'DraftSight', 'ZWCAD'],
    maxSizeFreeMb: 50,
    maxSizePaidMb: 100,
    maxSizeLifetimeMb: 150,
    anonAllowed: false,
    preserves: ['3D polyface geometry', 'Layer mapping'],
    limitations: ['Textures/materials are omitted; complex scenes are converted as 3D meshes'],
  },
  {
    taskType: 'skp_to_obj',
    name: 'SKP to Wavefront OBJ + MTL',
    direction: 'export',
    inputExtensions: ['.skp', '.skb'],
    outputFormat: '.zip (.obj + .mtl + textures)',
    url: 'https://skpkit.com/convert/skp-to-obj',
    targetSoftware: ['Blender', 'Autodesk Maya', '3ds Max', 'Cinema 4D', 'ZBrush'],
    maxSizeFreeMb: 50,
    maxSizePaidMb: 100,
    maxSizeLifetimeMb: 150,
    anonAllowed: false,
    preserves: ['Mesh geometry', 'UVs', 'Materials (.mtl) & texture files'],
    limitations: ['Packaged as .zip so .mtl and texture paths stay intact'],
  },
  {
    taskType: 'skp_to_dae',
    name: 'SKP to Collada DAE',
    direction: 'export',
    inputExtensions: ['.skp', '.skb'],
    outputFormat: '.zip (.dae + textures/)',
    url: 'https://skpkit.com/convert/skp-to-dae',
    targetSoftware: ['Lumion', 'Twinmotion', 'D5 Render', 'Blender'],
    maxSizeFreeMb: 50,
    maxSizePaidMb: 100,
    maxSizeLifetimeMb: 150,
    anonAllowed: false,
    preserves: ['3D geometry', 'Component hierarchy', 'Materials & textures/ folder'],
    limitations: ['Packaged as .zip archive'],
  },
  {
    taskType: 'stl_to_skp',
    name: 'STL Mesh to SketchUp (.skp)',
    direction: 'import',
    inputExtensions: ['.stl'],
    outputFormat: '.skp (v17.0.1)',
    url: 'https://skpkit.com/convert/stl-to-skp',
    targetSoftware: ['SketchUp 2017–2026'],
    maxSizeFreeMb: 25,
    maxSizePaidMb: 25,
    maxSizeLifetimeMb: 25,
    anonAllowed: false,
    preserves: ['Triangulated mesh geometry'],
    limitations: ['Hard cap: 25 MB and <=100,000 triangles to keep SketchUp responsive'],
  },
  {
    taskType: 'obj_to_skp',
    name: 'OBJ Mesh to SketchUp (.skp)',
    direction: 'import',
    inputExtensions: ['.obj'],
    outputFormat: '.skp (v17.0.1)',
    url: 'https://skpkit.com/convert/obj-to-skp',
    targetSoftware: ['SketchUp 2017–2026'],
    maxSizeFreeMb: 25,
    maxSizePaidMb: 25,
    maxSizeLifetimeMb: 25,
    anonAllowed: false,
    preserves: ['Mesh geometry'],
    limitations: ['Hard cap: 25 MB and <=100,000 triangles'],
  },
  {
    taskType: 'dwg_to_skp',
    name: 'AutoCAD DWG to SketchUp (.skp)',
    direction: 'import',
    inputExtensions: ['.dwg'],
    outputFormat: '.skp (v17.0.1)',
    url: 'https://skpkit.com/convert/dwg-to-skp',
    targetSoftware: ['SketchUp 2017–2026'],
    maxSizeFreeMb: 25,
    maxSizePaidMb: 25,
    maxSizeLifetimeMb: 25,
    anonAllowed: false,
    preserves: ['2D/3D CAD entities', 'CAD layer-to-SketchUp Tag mapping'],
    limitations: ['Hard cap: 25 MB; text/dimensions/hatch patterns may not import as editable geometry'],
  },
  {
    taskType: 'dxf_to_skp',
    name: 'AutoCAD DXF to SketchUp (.skp)',
    direction: 'import',
    inputExtensions: ['.dxf'],
    outputFormat: '.skp (v17.0.1)',
    url: 'https://skpkit.com/convert/dxf-to-skp',
    targetSoftware: ['SketchUp 2017–2026'],
    maxSizeFreeMb: 25,
    maxSizePaidMb: 25,
    maxSizeLifetimeMb: 25,
    anonAllowed: false,
    preserves: ['CAD entities', 'Layer-to-Tag mapping'],
    limitations: ['Hard cap: 25 MB'],
  },
];

export function recommendTasks(query: string): TaskSpec[] {
  const q = query.toLowerCase();
  const scored = SKPKIT_TASKS.map((task) => {
    let score = 0;
    if (task.taskType.toLowerCase().includes(q)) score += 10;
    if (task.name.toLowerCase().includes(q)) score += 8;
    if (task.outputFormat.toLowerCase().includes(q)) score += 6;
    for (const sw of task.targetSoftware) {
      if (sw.toLowerCase().includes(q) || q.includes(sw.toLowerCase())) score += 8;
    }
    for (const ext of task.inputExtensions) {
      if (q.includes(ext.replace('.', ''))) score += 3;
    }
    // Common synonyms
    if ((q.includes('revit') || q.includes('bim') || q.includes('archicad')) && task.taskType === 'skp_to_ifc') score += 12;
    if ((q.includes('solidworks') || q.includes('fusion') || q.includes('cnc') || q.includes('stp')) && task.taskType === 'skp_to_step') score += 12;
    if ((q.includes('3d print') || q.includes('bambu') || q.includes('cura') || q.includes('prusa')) && task.taskType === 'skp_to_stl') score += 12;
    if ((q.includes('autocad') || q.includes('cad')) && (task.taskType === 'skp_to_dwg' || task.taskType === 'skp_to_dxf')) score += 9;
    if ((q.includes('lumion') || q.includes('twinmotion')) && task.taskType === 'skp_to_dae') score += 12;
    if ((q.includes('web') || q.includes('three') || q.includes('ar ') || q.includes('gltf')) && task.taskType === 'skp_to_glb') score += 12;
    if ((q.includes('blender') || q.includes('maya') || q.includes('3ds')) && (task.taskType === 'skp_to_obj' || task.taskType === 'skp_to_glb')) score += 10;
    if ((q.includes('downgrade') || q.includes('older') || q.includes('2017') || q.includes('2018') || q.includes('2020') || q.includes('2021') || q.includes('vff')) && task.taskType === 'downgrade_v17') score += 12;
    if ((q.includes('backup') || q.includes('crash') || q.includes('skb')) && task.taskType === 'skb_to_skp') score += 12;
    return { task, score };
  });

  const matched = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score).map((s) => s.task);
  return matched.length > 0 ? matched.slice(0, 4) : SKPKIT_TASKS.slice(0, 5);
}
