# Shared brief for all 4 merge prototypes (read fully)

Project: c:\Users\Amos\Downloads\TheLearningLabs (static site, classic <script> tags, NO ES modules, NO npm).
Goal: merge the 3D campus game with the 2D study rooms. You build ONE prototype file.

## Files you can use (read them first)
- `vendor/three.min.js` — Three.js r147 UMD (global THREE). Load as `<script src="../../vendor/three.min.js"></script>`.
- `prototypes/merge/toon-kit.js` — window.ToonKit. THE 3D LOOK. Build every 3D object from it so the style matches
  (flat pastel toon shading, slate ink outlines, crease lines, seafoam sky, cartoon clouds). Read the whole file.
  Key API: `K.setup(container,{fov|ortho,view,alpha})` -> {renderer,scene,camera,onFrame(fn(dt,t)),pause,play,pick(ev,objs),project(v3)};
  `K.sky(scene)`, `K.lights(scene,{shadowSize})`, `K.clouds(scene,n,radius,height)`, `K.campus()` -> {group,hubs:{learn,search,lab,quiz,rooms:{obj,door,angle,type}},radius};
  `K.building('classroom'|'lab'|'tower'|'hall'|'library')`, `K.courier()` (userData.walk(t,amount)), `K.pip()` (userData.flap(t,speed)),
  `K.box/cyl/sph/mesh(geom,color,{ink,lines})`, `K.tree/bush/lamp/bench/vending/cone/signpost/sign(text,w,h)`, `K.road(points,width,{closed})`,
  `K.camTween(camera, lookVec3)` -> {to(pos,look,secs,cb), update(dt), busy()}, palette `K.C`.
  You MAY add small local helpers in your own file, but do not edit toon-kit.js (other agents share it).
- `prototypes/labs/index.html` — the approved 2D rooms. Load any room inside an iframe with
  `../labs/index.html?tab=learn|search|lab|quiz|rooms&embed=1` (embed hides its nav). Switch tab without reloading:
  `iframe.contentWindow.postMessage({tll:'go', tab:'lab'}, '*')`. The Lab tab embeds a real PhET sim.
- 2D UI style for any HUD/panels you draw yourself (copy these tokens): fonts `Bricolage Grotesque` (800, headings) + `Figtree` (body 500-700)
  + `Space Mono` (tiny uppercase labels) from Google Fonts; ink `#1f2a33`, bg mist `#eaf3ef`, white plates with `2px solid #1f2a33`,
  radius 12-16px, hard offset shadow `3px 3px 0 #1f2a33` (hover -1px/-1px + 4px shadow; active +3px/+3px no shadow), teal `#5fd6c1`,
  teal-ink `#137566`, mustard `#f2b33d`, brick `#d2553f`. Headline highlight: `background:linear-gradient(transparent 58%,rgba(95,214,193,.55) 58% 92%,transparent 92%)`.
  ZERO emojis. ZERO blurred glassmorphism. Short words, not paragraphs.

## Quality bar (the user has rejected many AI-looking attempts — be a real game UI designer)
- It must feel like a cozy illustrated game (reference: messenger.abeto.co — stylised ligne-claire 3D town, minimal square HUD buttons),
  AND stay usable/professional. Every screen: one clear focus, little text, no dead space, nothing overlapping.
- Smooth camera moves (camTween), idle life (Pip flaps/bobs, clouds drift, clock hands turn), hover feedback on clickable 3D things
  (scale-bounce + label tag that follows `project()`), cursor:pointer.
- Pause rendering when the 3D is hidden/offscreen.
- Desktop first (1280-1440 wide). Must not error in console.

## Verification (mandatory before you report back)
1. Syntax: extract inline scripts and check with `node -e` + `vm.Script`.
2. Screenshots via headless Chrome (SwiftShader WebGL) using the ready-made script:
   `node C:\Users\Amos\.gemini\antigravity\brain\158b977e-f1fe-4490-b92b-c9293eeddd3d\scratch\shoot.js <outDir> 1366 800 3000 name=prototypes/merge/<file>.html name2=prototypes/merge/<file>.html@@<js to run, e.g. click something>`
   Put outDir under `C:\Users\Amos\.gemini\antigravity\brain\158b977e-f1fe-4490-b92b-c9293eeddd3d\scratch\merge_<yourId>`.
   Note: iframes pointing to phet.colorado.edu will be blank in headless runs; that's fine.
3. LOOK at every PNG with read_file. Fix anything ugly, overlapping, washed out, empty or broken. Re-shoot. Iterate at least twice.
4. Report: file path, what the merge concept does, controls, and the final screenshot paths.
