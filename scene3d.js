/* ゴキブリポーカー v1.3.6 — real low-poly 3D background (Three.js r128).
   A dirty hut interior rendered at low internal resolution with vertex
   snapping, flat-shaded primitive-built figures seated around a table.
   DOM UI stays on top; this layer never intercepts input. */
(function () {
  'use strict';
  if (!window.THREE) return;

  var INTERNAL_W = 512, INTERNAL_H = 236;
  var SNAP = { value: new THREE.Vector2(220.0, 102.0) };

  /* ---------- procedural low-res textures ---------- */
  function canvasTex(w, h, draw, repX, repY) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX || 1, repY || 1);
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.encoding = THREE.sRGBEncoding;
    return t;
  }
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  function drawWood(ctx, w, h, base, dark, light, planks, vertical) {
    var r = rnd(1234 + base);
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    var step = (vertical ? w : h) / planks;
    for (var p = 0; p < planks; p++) {
      var off = p * step;
      ctx.fillStyle = 'rgba(0,0,0,0.20)';
      if (vertical) ctx.fillRect(off, 0, 2, h); else ctx.fillRect(0, off, w, 2);
      ctx.fillStyle = 'rgba(255,235,190,0.10)';
      if (vertical) ctx.fillRect(off + 2, 0, 1, h); else ctx.fillRect(0, off + 2, w, 1);
      for (var g = 0; g < 26; g++) {
        ctx.strokeStyle = 'rgba(20,10,4,' + (0.05 + r() * 0.13).toFixed(2) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (vertical) {
          var gx = off + 3 + r() * (step - 5);
          ctx.moveTo(gx, 0); ctx.bezierCurveTo(gx + r() * 4 - 2, h * 0.33, gx + r() * 4 - 2, h * 0.66, gx, h);
        } else {
          var gy = off + 3 + r() * (step - 5);
          ctx.moveTo(0, gy); ctx.bezierCurveTo(w * 0.33, gy + r() * 4 - 2, w * 0.66, gy + r() * 4 - 2, w, gy);
        }
        ctx.stroke();
      }
      if (r() > 0.45) { /* knot */
        var kx = vertical ? off + step / 2 : r() * w, ky = vertical ? r() * h : off + step / 2;
        ctx.strokeStyle = dark; ctx.beginPath(); ctx.arc(kx, ky, 2.5, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.arc(kx, ky, 1.2, 0, 7); ctx.stroke();
      }
    }
    for (var s = 0; s < 260; s++) { /* grime speckle */
      ctx.fillStyle = 'rgba(0,0,0,' + (r() * 0.16).toFixed(2) + ')';
      ctx.fillRect(r() * w, r() * h, 1.5, 1.5);
    }
    ctx.fillStyle = light; ctx.globalAlpha = 0.05; ctx.fillRect(0, 0, w, 6); ctx.globalAlpha = 1;
  }
  var wallTex = canvasTex(128, 128, function (c, w, h) { drawWood(c, w, h, '#4a3420', '#1c0f06', '#ffe9bb', 4, true); }, 3, 1);
  var floorTex = canvasTex(128, 128, function (c, w, h) { drawWood(c, w, h, '#3d2a16', '#180c04', '#ffdf9e', 5, false); }, 4, 3);
  var tableTex = canvasTex(128, 128, function (c, w, h) { drawWood(c, w, h, '#5d3d20', '#241204', '#ffe9bb', 4, false); }, 2, 2);
  var clothTex = canvasTex(64, 64, function (ctx, w, h) {
    var r = rnd(77);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    for (var y = 0; y < h; y += 2) for (var x = 0; x < w; x += 2) {
      var v = 205 + Math.floor(r() * 45);
      ctx.fillStyle = 'rgb(' + v + ',' + (v - 8) + ',' + (v - 22) + ')';
      ctx.fillRect(x, y, 2, 2);
    }
    for (var s = 0; s < 60; s++) { ctx.fillStyle = 'rgba(30,18,8,0.25)'; ctx.fillRect(r() * w, r() * h, 2, 1); }
  }, 2, 2);
  var webTex = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var ctx = c.getContext('2d');
    ctx.strokeStyle = 'rgba(230,225,210,0.75)'; ctx.lineWidth = 1;
    var cx = 4, cy = 4, i, a;
    for (i = 0; i < 9; i++) { a = i / 8 * Math.PI / 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 124, cy + Math.sin(a) * 124); ctx.stroke(); }
    for (var ring = 14; ring < 124; ring += 13) {
      ctx.beginPath();
      for (i = 0; i <= 8; i++) { a = i / 8 * Math.PI / 2; var rr = ring - (i % 2) * 3; var px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke();
    }
    var t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    return t;
  })();
  var glowTex = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,205,130,0.9)'); g.addColorStop(0.35, 'rgba(255,170,80,0.35)'); g.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  var shaftTex = (function () {
    var c = document.createElement('canvas'); c.width = 16; c.height = 128;
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,196,110,0.38)'); g.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 16, 128);
    return new THREE.CanvasTexture(c);
  })();

  /* ---------- renderer / scene ---------- */
  var container = document.createElement('div');
  container.id = 'scene3d';
  document.body.appendChild(container);

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
    if (!renderer.getContext()) throw new Error('no webgl context');
  } catch (e) {
    /* WebGL unavailable: remove the (empty, near-black) 3D layer so the
       classic 2D background of style.css shows through as the fallback. */
    if (container.parentNode) container.parentNode.removeChild(container);
    return;
  }
  renderer.setPixelRatio(1);
  renderer.setSize(INTERNAL_W, INTERNAL_H, false);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0503);
  scene.fog = new THREE.Fog(0x0a0503, 9.5, 16);

  var camera = new THREE.PerspectiveCamera(57, INTERNAL_W / INTERNAL_H, 0.1, 40);
  /* v1.2.6: move the camera closer to the table so the player feels
     seated at it rather than watching from the doorway */
  var CAM_POS = new THREE.Vector3(0, 2.02, 2.98);
  var CAM_TGT = new THREE.Vector3(0, 0.92, -0.85);
  camera.position.copy(CAM_POS);

  function snapify(mat) {
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uSnap = SNAP;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform vec2 uSnap;')
        .replace('#include <project_vertex>', [
          '#include <project_vertex>',
          'vec2 gpNdc = gl_Position.xy / gl_Position.w;',
          'gpNdc = floor(gpNdc * uSnap + 0.5) / uSnap;',
          'gl_Position.xy = gpNdc * gl_Position.w;'
        ].join('\n'));
    };
    return mat;
  }
  function lam(opts) { return snapify(new THREE.MeshLambertMaterial(opts)); }
  function flat(geo) { var g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); return g; }
  function mesh(geo, mat, x, y, z, cast, recv) {
    var m = new THREE.Mesh(flat(geo), mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (cast) m.castShadow = true;
    if (recv) m.receiveShadow = true;
    return m;
  }

  /* lights */
  scene.add(new THREE.AmbientLight(0x2a1a0e, 0.85));
  var rim = new THREE.DirectionalLight(0x51638c, 0.38);
  rim.position.set(0.5, 3.4, -6.5);
  rim.target.position.set(0, 1.1, 2.5);
  scene.add(rim); scene.add(rim.target);

  /* ---------- room ---------- */
  var wallMat = lam({ map: wallTex, color: 0x9a7c5c });
  var floorMat = lam({ map: floorTex, color: 0x8a6a48 });
  var darkWoodMat = lam({ map: tableTex, color: 0x5f4630 });
  var beamMat = lam({ map: wallTex, color: 0x6a5138 });

  var floor = mesh(new THREE.PlaneGeometry(14, 10), floorMat, 0, 0, -0.6, false, true);
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  /* walls do NOT receive shadows: the lamp would otherwise throw huge
     figure silhouettes onto them that read as extra "audience" people */
  var backWall = mesh(new THREE.PlaneGeometry(14, 4.8), wallMat, 0, 2.4, -5.1, false, false);
  scene.add(backWall);
  var leftWall = mesh(new THREE.PlaneGeometry(10, 4.8), wallMat, -6.6, 2.4, -0.6, false, false);
  leftWall.rotation.y = Math.PI / 2; scene.add(leftWall);
  var rightWall = mesh(new THREE.PlaneGeometry(10, 4.8), wallMat, 6.6, 2.4, -0.6, false, false);
  rightWall.rotation.y = -Math.PI / 2; scene.add(rightWall);
  var ceil = mesh(new THREE.PlaneGeometry(14, 10), lam({ color: 0x1c110a }), 0, 4.7, -0.6);
  ceil.rotation.x = Math.PI / 2; scene.add(ceil);

  [-3.6, -0.9, 1.8].forEach(function (z) {
    scene.add(mesh(new THREE.BoxGeometry(13.4, 0.34, 0.3), beamMat, 0, 4.42, z, true, false));
  });
  [[-4.7, -4.85], [4.7, -4.85], [-5.9, -0.8], [5.9, -0.8]].forEach(function (p) {
    scene.add(mesh(new THREE.BoxGeometry(0.38, 4.7, 0.38), beamMat, p[0], 2.35, p[1], true, true));
  });

  /* shelf + junk on the back wall */
  var shelf = new THREE.Group();
  [2.05, 2.78].forEach(function (y) {
    shelf.add(mesh(new THREE.BoxGeometry(2.5, 0.09, 0.55), darkWoodMat, 0, y, 0, true, true));
  });
  var bottleCols = [0x2e4a26, 0x54401c, 0x3a2c20, 0x27343e, 0x503028];
  bottleCols.forEach(function (col, i) {
    var h = 0.34 + (i % 3) * 0.09;
    var b = mesh(new THREE.CylinderGeometry(0.085, 0.105, h, 7), lam({ map: clothTex, color: col }), -1.0 + i * 0.48, 2.05 + 0.045 + h / 2, 0, true, false);
    shelf.add(b);
    shelf.add(mesh(new THREE.CylinderGeometry(0.032, 0.05, 0.12, 6), lam({ color: col }), -1.0 + i * 0.48, 2.05 + 0.045 + h + 0.06, 0, true, false));
  });
  shelf.add(mesh(new THREE.BoxGeometry(0.5, 0.34, 0.4), darkWoodMat, 0.75, 2.78 + 0.045 + 0.17, 0, true, false));
  shelf.add(mesh(new THREE.BoxGeometry(0.36, 0.26, 0.3), lam({ map: clothTex, color: 0x6a5136 }), 0.22, 2.78 + 0.045 + 0.13, 0.02, true, false));
  shelf.position.set(3.6, 0, -4.78);
  scene.add(shelf);

  var crate = mesh(new THREE.BoxGeometry(0.72, 0.72, 0.72), darkWoodMat, -3.9, 0.36, -4.35, true, true);
  crate.rotation.y = 0.4; scene.add(crate);
  var crate2 = mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), darkWoodMat, -3.75, 1.0, -4.4, true, true);
  crate2.rotation.y = 0.15; scene.add(crate2);
  var barrel = mesh(new THREE.CylinderGeometry(0.44, 0.5, 1.0, 9), lam({ map: tableTex, color: 0x74552f }), 4.6, 0.5, -4.3, true, true);
  scene.add(barrel);
  scene.add(mesh(new THREE.BoxGeometry(0.4, 0.3, 0.3), lam({ map: clothTex, color: 0x4c3a26 }), -5.3, 0.15, -2.2, true, true));

  var web = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9),
    new THREE.MeshBasicMaterial({ map: webTex, transparent: true, opacity: 0.5, depthWrite: false }));
  web.position.set(-5.55, 3.85, -5.02); scene.add(web);
  var web2 = web.clone(); web2.position.set(5.9, 4.0, -5.02); web2.rotation.z = Math.PI / 2; scene.add(web2);

  /* ---------- table ---------- */
  var TABLE = { x: 0, z: -0.55, topY: 1.02 };
  var tableGroup = new THREE.Group();
  var top = mesh(new THREE.CylinderGeometry(2.92, 2.92, 0.13, 10), lam({ map: tableTex, color: 0xa97e52 }), 0, TABLE.topY - 0.065, 0, true, true);
  top.scale.set(1, 1, 0.62); tableGroup.add(top);
  var rimEdge = mesh(new THREE.CylinderGeometry(2.97, 2.9, 0.08, 10), lam({ map: tableTex, color: 0x6e4e2e }), 0, TABLE.topY - 0.13, 0, true, false);
  rimEdge.scale.set(1, 1, 0.62); tableGroup.add(rimEdge);
  tableGroup.add(mesh(new THREE.CylinderGeometry(0.42, 0.62, 0.85, 8), darkWoodMat, 0, 0.45, 0, true, true));
  var baseDisc = mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.1, 10), darkWoodMat, 0, 0.05, 0, false, true);
  baseDisc.scale.set(1, 1, 0.62); tableGroup.add(baseDisc);
  /* a bottle on the table. (v1.3.6: the five scattered face-down
     card props that used to sit here were removed — they are not in
     the spec, and at game size they read as faint card-shaped marks
     left on the table that could be mistaken for the current card.
     The only card on the table is now the live #table-card.) */
  var tb = mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.4, 7), lam({ map: clothTex, color: 0x2e4a26 }), -1.85, TABLE.topY + 0.2, -0.75, true, false);
  tableGroup.add(tb);
  tableGroup.position.set(TABLE.x, 0, TABLE.z);
  scene.add(tableGroup);

  /* ---------- hanging lamp (main light) ---------- */
  var lampGroup = new THREE.Group();
  var cord = mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.6, 5), lam({ color: 0x14100c }), 0, 3.85, 0);
  lampGroup.add(cord);
  var shade = mesh(new THREE.CylinderGeometry(0.17, 0.58, 0.44, 9, 1, true),
    lam({ map: clothTex, color: 0x39584a, side: THREE.DoubleSide }), 0, 2.98, 0, true, false);
  lampGroup.add(shade);
  /* shade dressing so it reads as a shaded 3D object, not a flat cone:
     a dark cap on top, a brass rim at the mouth, a warm inner disc */
  var shadeCap = mesh(new THREE.CylinderGeometry(0.05, 0.19, 0.16, 9), lam({ color: 0x1f2a24 }), 0, 3.26, 0, true, false);
  lampGroup.add(shadeCap);
  var shadeRim = mesh(new THREE.TorusGeometry(0.575, 0.028, 5, 12), lam({ color: 0x9a7a3a }), 0, 2.765, 0, true, false);
  shadeRim.rotation.x = Math.PI / 2; lampGroup.add(shadeRim);
  var shadeInner = new THREE.Mesh(new THREE.CircleGeometry(0.52, 10),
    new THREE.MeshBasicMaterial({ color: 0xd88f3e }));
  shadeInner.rotation.x = Math.PI / 2; shadeInner.position.set(0, 2.80, 0); lampGroup.add(shadeInner);
  var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
  bulb.position.set(0, 2.82, 0); lampGroup.add(bulb);
  var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }));
  glow.scale.set(1.35, 1.35, 1); glow.position.set(0, 2.82, 0); lampGroup.add(glow);
  /* light shaft: narrower and fainter so it never washes out the UI row */
  var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.9, 1.7, 12, 1, true),
    new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
  shaft.position.set(0, 2.0, 0); lampGroup.add(shaft);
  var lampLight = new THREE.PointLight(0xffb45e, 1.55, 15, 1.15);
  lampLight.position.set(0, 2.72, 0);
  lampLight.castShadow = true;
  lampLight.shadow.mapSize.set(512, 512);
  lampLight.shadow.camera.near = 0.25; lampLight.shadow.camera.far = 9;
  lampLight.shadow.bias = -0.005;
  lampGroup.add(lampLight);
  lampGroup.position.set(0, 0, TABLE.z);
  scene.add(lampGroup);

  /* ---------- low-poly seated figures ---------- */
  var CLOTH = [0x2c3038, 0x3a2a20, 0x24382c, 0x402830, 0x2e2a3c, 0x38322a];
  var SKIN = [0x9a7458, 0x86644c, 0xa37c5c, 0x8f6c50];
  var HAIR = [0x241a12, 0x17110c, 0x33241a, 0x4a3a28];

  function buildFigure(style, clothCol, skinCol, hairCol, accentCol) {
    var g = new THREE.Group();
    var cloth = lam({ map: clothTex, color: clothCol });
    var clothDark = lam({ map: clothTex, color: new THREE.Color(clothCol).multiplyScalar(0.62).getHex() });
    var skin = lam({ color: skinCol });
    var hairM = lam({ color: hairCol });
    var accent = lam({ color: new THREE.Color(accentCol).multiplyScalar(0.55).getHex(), emissive: new THREE.Color(accentCol), emissiveIntensity: 0.16 });

    /* chair */
    g.add(mesh(new THREE.BoxGeometry(0.66, 0.82, 0.07), darkWoodMat, 0, 1.16, -0.31, true, true));
    g.add(mesh(new THREE.BoxGeometry(0.64, 0.07, 0.58), darkWoodMat, 0, 0.76, -0.03, true, true));
    [[-0.27, -0.24], [0.27, -0.24], [-0.27, 0.2], [0.27, 0.2]].forEach(function (p) {
      g.add(mesh(new THREE.BoxGeometry(0.07, 0.74, 0.07), darkWoodMat, p[0], 0.37, p[1], true, false));
    });
    /* hips + torso (leaning slightly forward) */
    g.add(mesh(new THREE.BoxGeometry(0.5, 0.2, 0.36), clothDark, 0, 0.88, 0, true, false));
    var torso = new THREE.Group();
    torso.position.set(0, 0.95, 0); torso.rotation.x = 0.07;
    var chest = mesh(new THREE.CylinderGeometry(0.295, 0.235, 0.6, 7), cloth, 0, 0.32, 0, true, false);
    chest.scale.set(1, 1, 0.74); torso.add(chest);
    var shoulders = mesh(new THREE.SphereGeometry(0.295, 7, 4), cloth, 0, 0.6, 0, true, false);
    shoulders.scale.set(1.3, 0.52, 0.8); torso.add(shoulders);
    var collar = mesh(new THREE.TorusGeometry(0.155, 0.05, 5, 9), accent, 0, 0.585, 0.01, false, false);
    collar.rotation.x = Math.PI / 2 - 0.35; torso.add(collar);
    torso.add(mesh(new THREE.CylinderGeometry(0.07, 0.088, 0.16, 6), skin, 0, 0.7, 0, true, false));
    /* head */
    var head = new THREE.Group(); head.position.set(0, 0.88, 0.01);
    var skull = mesh(new THREE.SphereGeometry(0.155, 7, 5), skin, 0, 0, 0, true, false);
    skull.scale.set(0.88, 1.12, 0.95); head.add(skull);
    head.add(mesh(new THREE.BoxGeometry(0.16, 0.1, 0.15), skin, 0, -0.095, 0.015, true, false));
    head.add(mesh(new THREE.BoxGeometry(0.034, 0.055, 0.045), skin, 0, -0.015, 0.148, false, false));
    if (style === 0) { /* short hair cap */
      var cap = mesh(new THREE.SphereGeometry(0.163, 7, 4, 0, Math.PI * 2, 0, 1.85), hairM, 0, 0.014, -0.012, true, false);
      cap.scale.set(0.9, 1.12, 0.97); head.add(cap);
    } else if (style === 1) { /* bob hair */
      var bob = mesh(new THREE.SphereGeometry(0.168, 7, 5, 0, Math.PI * 2, 0, 2.25), hairM, 0, 0.01, -0.014, true, false);
      bob.scale.set(0.95, 1.16, 1.0); head.add(bob);
      head.add(mesh(new THREE.BoxGeometry(0.05, 0.2, 0.2), hairM, -0.145, -0.06, 0, true, false));
      head.add(mesh(new THREE.BoxGeometry(0.05, 0.2, 0.2), hairM, 0.145, -0.06, 0, true, false));
    } else if (style === 2) { /* cap hat */
      var brim = mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.022, 9), clothDark, 0, 0.075, 0.035, true, false);
      brim.rotation.x = 0.1; head.add(brim);
      head.add(mesh(new THREE.CylinderGeometry(0.142, 0.156, 0.115, 8), clothDark, 0, 0.135, 0, true, false));
    }
    head.rotation.y = (style - 1) * 0.07;
    torso.add(head);
    /* arms: upper arm down-forward, forearm forward onto the table */
    [-1, 1].forEach(function (s) {
      var up = new THREE.Group(); up.position.set(s * 0.335, 0.56, 0.01);
      up.rotation.set(-0.62, 0, s * 0.16);
      var upGeo = new THREE.CylinderGeometry(0.05, 0.063, 0.36, 6); upGeo.translate(0, -0.18, 0);
      up.add(mesh(upGeo, cloth, 0, 0, 0, true, false));
      var fo = new THREE.Group(); fo.position.set(0, -0.36, 0); fo.rotation.x = -1.24;
      var foGeo = new THREE.CylinderGeometry(0.04, 0.049, 0.34, 6); foGeo.translate(0, -0.17, 0);
      fo.add(mesh(foGeo, style === 1 ? skin : cloth, 0, 0, 0, true, false));
      fo.add(mesh(new THREE.BoxGeometry(0.085, 0.035, 0.15), skin, 0, -0.38, 0.03, true, false));
      up.add(fo); torso.add(up);
    });
    /* fan of cards held at chest (cardBack was the shared reddish
       card material also used by the removed table props) */
    var fanPaper = lam({ color: 0xa8905e });
    var cardBack = lam({ color: 0x8c4a3a });
    var fan = new THREE.Group(); fan.position.set(0.02, 0.24, 0.4); fan.rotation.x = -0.72;
    [-0.3, 0, 0.3].forEach(function (a, i) {
      var cd = mesh(new THREE.BoxGeometry(0.15, 0.21, 0.012), i === 1 ? fanPaper : cardBack, 0, 0, 0, true, false);
      cd.rotation.z = a; cd.position.x = Math.sin(a) * 0.07; cd.position.y = Math.abs(a) * -0.03;
      fan.add(cd);
    });
    torso.add(fan);
    g.add(torso);
    return g;
  }

  var seatGroup = new THREE.Group(); scene.add(seatGroup);
  var SEAT_ANGLES = {
    1: [0], 2: [-38, 38], 3: [-52, 0, 52], 4: [-62, -21, 21, 62], 5: [-72, -36, 0, 36, 72]
  };
  var figures = [];
  var seatAnglesCur = [];
  var aimIdxCur = null;
  function setSeats(colors) {
    while (seatGroup.children.length) {
      var old = seatGroup.children.pop();
      seatGroup.remove(old);
    }
    figures = [];
    clearTrails();
    var m = Math.max(1, Math.min(5, colors.length));
    var angles = SEAT_ANGLES[m];
    seatAnglesCur = angles.slice();
    if (aimIdxCur !== null) {
      if (aimIdxCur < seatAnglesCur.length) buildAim(aimIdxCur);
      else { aimGroup.visible = false; aimIdxCur = null; }
    }
    for (var i = 0; i < m; i++) {
      var a = angles[i] * Math.PI / 180;
      var fig = buildFigure(i % 3, CLOTH[i % CLOTH.length], SKIN[i % SKIN.length], HAIR[i % HAIR.length], colors[i] || '#888888');
      var x = TABLE.x + Math.sin(a) * 3.18;
      var z = TABLE.z - Math.cos(a) * 2.08;
      fig.position.set(x, 0, z);
      fig.lookAt(TABLE.x, 0, TABLE.z);
      var sc = 1.1 + (i % 3) * 0.03;
      fig.scale.set(sc, sc, sc);
      seatGroup.add(fig);
      figures.push({ g: fig, phase: i * 1.7 });
    }
    /* a rebuilt seat set must not lose a live highlight (v1.4.0) */
    if (highlightIdx != null) {
      if (highlightIdx >= figures.length) highlightIdx = null;
      applyHighlight();
    }
  }

  /* ---------- target-selection trail crawling on the table ----------
     A ribbon of chevrons lying flat on the real tabletop, scrolling
     toward the targeted seat, with a flat arrowhead and a pulsing ring
     at the target point. Driven by GP3D.setAim(seatIndex | null) from
     visual3d.js; seat indices match the setSeats order. */
  var chevTex = (function () {
    var c = document.createElement('canvas'); c.width = 64; c.height = 32;
    var x = c.getContext('2d');
    x.clearRect(0, 0, 64, 32);
    x.strokeStyle = 'rgba(122,32,4,0.9)'; x.lineWidth = 13; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(16, 4); x.lineTo(42, 16); x.lineTo(16, 28); x.stroke();
    x.strokeStyle = 'rgba(255,116,44,1)'; x.lineWidth = 8;
    x.beginPath(); x.moveTo(16, 4); x.lineTo(42, 16); x.lineTo(16, 28); x.stroke();
    var t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    return t;
  })();
  /* flat ribbon along a quadratic bezier on the tabletop (shared by the
     aim trail and the figure-to-figure pass trails) */
  function ribbonMesh(p0, p1, p2, mat) {
    var y = p0.y;
    var N = 26, pos = [], uv = [], idxs = [], dist = 0, prev = null, i, t, q;
    for (i = 0; i <= N; i++) {
      t = i / N;
      q = new THREE.Vector3(
        (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x, y,
        (1 - t) * (1 - t) * p0.z + 2 * (1 - t) * t * p1.z + t * t * p2.z);
      if (prev) dist += q.distanceTo(prev);
      prev = q;
      var tx = 2 * (1 - t) * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
      var tz = 2 * (1 - t) * (p1.z - p0.z) + 2 * t * (p2.z - p1.z);
      var tl = Math.sqrt(tx * tx + tz * tz) || 1; tx /= tl; tz /= tl;
      var wdt = 0.36 * (1 - t) + 0.22 * t;
      pos.push(q.x - tz * wdt / 2, y, q.z + tx * wdt / 2, q.x + tz * wdt / 2, y, q.z - tx * wdt / 2);
      uv.push(dist / 0.5, 0, dist / 0.5, 1);
      if (i < N) { var b = i * 2; idxs.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idxs);
    return new THREE.Mesh(geo, mat);
  }
  function chevMat(tex, opacity) {
    return new THREE.MeshBasicMaterial({
      map: tex, transparent: true, opacity: opacity, depthWrite: false, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2
    });
  }
  /* point on the tabletop in front of a seat; idx -1/null = my near edge.
     Kept a little in from the rim: at the rim the trail foreshortens
     into near-invisibility from the seated camera */
  function seatTablePoint(idx) {
    var y = TABLE.topY + 0.032;
    if (idx === null || idx === undefined || idx < 0) return new THREE.Vector3(TABLE.x, y, TABLE.z + 1.06);
    var a = (seatAnglesCur[idx] || 0) * Math.PI / 180;
    return new THREE.Vector3(TABLE.x + Math.sin(a) * 2.02, y, TABLE.z - Math.cos(a) * 1.06);
  }

  var aimGroup = new THREE.Group(); aimGroup.visible = false; scene.add(aimGroup);
  function buildAim(idx) {
    while (aimGroup.children.length) aimGroup.remove(aimGroup.children.pop());
    var a = (seatAnglesCur[idx] || 0) * Math.PI / 180;
    var y = TABLE.topY + 0.032;
    var p0 = new THREE.Vector3(TABLE.x, y, TABLE.z + 1.02);
    var p2 = new THREE.Vector3(TABLE.x + Math.sin(a) * 2.42, y, TABLE.z - Math.cos(a) * 1.38);
    var p1 = new THREE.Vector3(p2.x * 0.22, y, TABLE.z + 0.18);
    var rib = ribbonMesh(p0, p1, p2, chevMat(chevTex, 1));
    rib.renderOrder = 5;
    aimGroup.add(rib);
    /* flat arrowhead on the table, pointing at the seat */
    var tanEnd = new THREE.Vector3().subVectors(p2, p1).normalize();
    var headGeo = new THREE.ConeGeometry(0.17, 0.46, 4);
    headGeo.rotateX(Math.PI / 2);
    var head = new THREE.Mesh(headGeo, new THREE.MeshBasicMaterial({ color: 0xff7a30 }));
    head.position.copy(p2).addScaledVector(tanEnd, 0.16);
    head.position.y = y + 0.012;
    head.rotation.y = Math.atan2(tanEnd.x, tanEnd.z);
    head.name = 'aim-head';
    aimGroup.add(head);
    /* pulsing ring flat on the table at the target point */
    var ringGeo = new THREE.RingGeometry(0.26, 0.35, 20);
    ringGeo.rotateX(-Math.PI / 2);
    var ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
      color: 0xff7a30, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false
    }));
    ring.position.copy(p2); ring.position.y = y + 0.006;
    ring.name = 'aim-ring';
    aimGroup.add(ring);
    aimGroup.visible = true;
  }
  function setAim(idx) {
    if (idx === null || idx === undefined || idx < 0 || idx >= seatAnglesCur.length) {
      aimIdxCur = null; aimGroup.visible = false; return;
    }
    if (idx !== aimIdxCur) { aimIdxCur = idx; buildAim(idx); }
    aimGroup.visible = true;
  }

  /* ---------- pass trails between figures ----------
     Every play / pass — not just my own — draws a chevron trail crawling
     across the tabletop from the sender's seat to the receiver's seat.
     When a new segment is set, the previous trail stays on the table
     faded, so a chain of passes reads newest-first at a glance. Driven
     by GP3D.setTrail(fromIdx, toIdx) from visual3d.js; seat indices
     match the setSeats order, -1 means my seat (near edge). */
  var trailGroup = new THREE.Group(); scene.add(trailGroup);
  var trailCur = null;
  var trailPast = [];
  function makeTrailMesh(fromIdx, toIdx) {
    var p0 = seatTablePoint(fromIdx), p2 = seatTablePoint(toIdx);
    var p1 = new THREE.Vector3(
      (p0.x + p2.x) / 2 + (TABLE.x - (p0.x + p2.x) / 2) * 0.35, p0.y,
      (p0.z + p2.z) / 2 + (TABLE.z + 0.02 - (p0.z + p2.z) / 2) * 0.35);
    var tex = chevTex.clone();
    tex.needsUpdate = true;
    var m = ribbonMesh(p0, p1, p2, chevMat(tex, 0.95));
    m.renderOrder = 4;
    m.userData.tex = tex;
    return m;
  }
  function setTrail(fromIdx, toIdx) {
    if (trailCur) {
      trailCur.material.opacity = 0.20;
      trailPast.push(trailCur);
      while (trailPast.length > 4) { var old = trailPast.shift(); trailGroup.remove(old); }
    }
    trailCur = makeTrailMesh(fromIdx, toIdx);
    trailGroup.add(trailCur);
  }
  function clearTrails() {
    while (trailGroup.children.length) trailGroup.remove(trailGroup.children.pop());
    trailCur = null; trailPast = [];
  }
  /* ---------- figure highlight (v1.4.0) ----------
     While a player is being aimed at (target-selection rows) or
     looked at (front popup / seat hover), that player's figure is
     lit in the scene's own language: the figure's Lambert facets get
     a lamp-amber emissive (0xffb45e, the lamp light colour) that
     pulses gently, and a hard flat ring in the scene accent orange
     (0xff7a30, the aim colour) lies on the floor around the chair.
     No new colours, no smooth glow sprites. Driven by
     GP3D.setHighlight(seatIndex | null) from visual3d.js. */
  var highlightIdx = null;
  var hlRing = (function () {
    var geo = new THREE.RingGeometry(0.52, 0.66, 18);
    geo.rotateX(-Math.PI / 2);
    var m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: 0xff7a30, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false
    }));
    m.visible = false; m.renderOrder = 3;
    scene.add(m);
    return m;
  })();
  function hlMats(fig) {
    var out = [];
    fig.g.traverse(function (o) {
      if (o.isMesh && o.material && o.material.emissive && o.material !== darkWoodMat) out.push(o.material);
    });
    return out;
  }
  function applyHighlight() {
    if (highlightIdx === null || !figures[highlightIdx]) { hlRing.visible = false; return; }
    var fig = figures[highlightIdx];
    hlMats(fig).forEach(function (mat) {
      if (!mat.userData._hl) mat.userData._hl = { e: mat.emissive.getHex(), i: mat.emissiveIntensity };
      mat.emissive.setHex(0xffb45e);
      mat.emissiveIntensity = 0.34;
    });
    hlRing.position.set(fig.g.position.x, 0.03, fig.g.position.z);
    hlRing.visible = true;
  }
  function clearHighlightMats() {
    figures.forEach(function (fig) {
      hlMats(fig).forEach(function (mat) {
        if (mat.userData._hl) {
          mat.emissive.setHex(mat.userData._hl.e);
          mat.emissiveIntensity = mat.userData._hl.i;
          delete mat.userData._hl;
        }
      });
    });
  }
  function setHighlight(idx) {
    if (idx === null || idx === undefined || idx < 0 || idx >= figures.length) idx = null;
    if (idx === highlightIdx) { applyHighlight(); return; }
    clearHighlightMats();
    highlightIdx = idx;
    applyHighlight();
  }

  /* ---------- ambient creatures (v1.2.7, item 3) ----------
     Background life in the hut, kept small, slow and infrequent so it
     never competes with the cards, bubbles or trails: a cockroach
     scuttles across the tabletop now and then, a rat crosses the
     floor, and a fly orbits the lamp. Each runs on its own random
     schedule with a random path, built from the same flat-shaded
     primitives as the figures — real-ish proportions, no cartoon
     faces, no cast shadows. */
  function buildRoach() {
    var g = new THREE.Group();
    var shell = lam({ color: 0x4a2a12 });
    var dark = lam({ color: 0x2c1a0c });
    var body = mesh(new THREE.SphereGeometry(0.085, 7, 5), shell, 0, 0.028, 0, false, false);
    body.scale.set(0.72, 0.38, 1.25); g.add(body);
    g.add(mesh(new THREE.SphereGeometry(0.042, 6, 4), dark, 0, 0.026, 0.115, false, false));
    [-1, 1].forEach(function (s) {
      [-0.055, 0.005, 0.06].forEach(function (zo, i) {
        var leg = mesh(new THREE.BoxGeometry(0.11, 0.012, 0.018), dark, s * 0.085, 0.014, zo, false, false);
        leg.rotation.z = s * 0.5; leg.rotation.y = (i - 1) * 0.5;
        g.add(leg);
      });
      var an = mesh(new THREE.CylinderGeometry(0.0035, 0.002, 0.13, 4), dark, s * 0.03, 0.045, 0.17, false, false);
      an.rotation.x = 1.15; an.rotation.z = s * 0.35;
      g.add(an);
    });
    return g;
  }
  function buildRat() {
    var g = new THREE.Group();
    var fur = lam({ color: 0x5a4a3c });
    var furD = lam({ color: 0x40342a });
    var body = mesh(new THREE.SphereGeometry(0.16, 7, 5), fur, 0, 0.15, 0, false, false);
    body.scale.set(0.78, 0.72, 1.5); g.add(body);
    var head = mesh(new THREE.ConeGeometry(0.085, 0.22, 6), fur, 0, 0.13, 0.30, false, false);
    head.rotation.x = Math.PI / 2 - 0.15; g.add(head);
    [-1, 1].forEach(function (s) {
      var ear = mesh(new THREE.CircleGeometry(0.045, 6), furD, s * 0.075, 0.235, 0.16, false, false);
      ear.rotation.y = s * 0.4; g.add(ear);
      [-0.14, 0.14].forEach(function (zo) {
        g.add(mesh(new THREE.BoxGeometry(0.05, 0.03, 0.09), furD, s * 0.09, 0.015, zo, false, false));
      });
    });
    /* tail: a chain of thinning segments that sways while running */
    var tail = new THREE.Group(); tail.position.set(0, 0.13, -0.22);
    var skinM = lam({ color: 0x8a6a58 });
    for (var i = 0; i < 5; i++) {
      var r = 0.016 - i * 0.0022;
      var tm = mesh(new THREE.CylinderGeometry(r * 0.8, r, 0.11, 5), skinM, Math.sin(i * 0.5) * 0.03, -i * 0.008, -0.05 - i * 0.095, false, false);
      tm.rotation.x = Math.PI / 2 - 0.18;
      tail.add(tm);
    }
    g.add(tail);
    g.userData.tail = tail;
    return g;
  }
  function buildFly() {
    var g = new THREE.Group();
    var body = mesh(new THREE.SphereGeometry(0.032, 6, 4), lam({ color: 0x1f1a14 }), 0, 0, 0, false, false);
    body.scale.set(0.8, 0.75, 1.3); g.add(body);
    var wingMat = new THREE.MeshBasicMaterial({ color: 0xcfd8dc, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
    var wings = [];
    [-1, 1].forEach(function (s) {
      var wgeo = new THREE.PlaneGeometry(0.06, 0.032);
      wgeo.translate(s * 0.032, 0, 0);
      var w = new THREE.Mesh(wgeo, wingMat);
      w.position.set(0, 0.02, -0.005);
      w.rotation.x = -Math.PI / 2 + 0.35;
      g.add(w); wings.push(w);
    });
    g.userData.wings = wings;
    return g;
  }
  var ambient = [];
  function addAmbient(build, kind, firstGap) {
    var g = build();
    g.visible = false;
    scene.add(g);
    var a = { kind: kind, g: g, active: false, nextAt: firstGap, t: 0, dur: 1, from: null, ctrl: null, to: null, seed: 0, r: 0.4 };
    ambient.push(a);
    return a;
  }
  var roachA = addAmbient(buildRoach, 'roach', 5 + Math.random() * 8);
  var ratA = addAmbient(buildRat, 'rat', 12 + Math.random() * 12);
  var flyA = addAmbient(buildFly, 'fly', 4 + Math.random() * 6);
  function tableEdgePoint() {
    var a = Math.random() * Math.PI * 2;
    return new THREE.Vector3(TABLE.x + Math.sin(a) * 2.45, TABLE.topY + 0.012, TABLE.z + Math.cos(a) * 1.45);
  }
  function startAmbient(a) {
    a.active = true; a.t = 0; a.g.visible = true;
    if (a.kind === 'roach') {
      a.from = tableEdgePoint(); a.to = tableEdgePoint();
      a.ctrl = new THREE.Vector3(
        (a.from.x + a.to.x) / 2 + (Math.random() - 0.5) * 0.8, a.from.y,
        (a.from.z + a.to.z) / 2 + (Math.random() - 0.5) * 0.5);
      a.dur = Math.max(1.2, a.from.distanceTo(a.to) / 0.85);
    } else if (a.kind === 'rat') {
      var side = Math.random() < 0.5 ? -1 : 1;
      var z1 = -3.4 + Math.random() * 4.4, z2 = -3.4 + Math.random() * 4.4;
      a.from = new THREE.Vector3(side * 6.9, 0, z1);
      a.to = new THREE.Vector3(-side * 6.9, 0, z2);
      a.ctrl = new THREE.Vector3(0, 0, (z1 + z2) / 2 + (Math.random() - 0.5) * 1.2);
      a.dur = a.from.distanceTo(a.to) / 2.3;
    } else { /* fly: orbits the lamp bulb for a few seconds */
      a.dur = 4 + Math.random() * 5;
      a.seed = Math.random() * 100;
      a.r = 0.34 + Math.random() * 0.26;
    }
    if (a.kind !== 'fly') a.g.position.copy(a.from);
  }
  function stopAmbient(a, now) {
    a.active = false; a.g.visible = false;
    var gap = a.kind === 'roach' ? 10 + Math.random() * 18
      : a.kind === 'rat' ? 18 + Math.random() * 26
      : 12 + Math.random() * 18;
    a.nextAt = now + gap;
  }
  var ambTmp = new THREE.Vector3(), ambTmp2 = new THREE.Vector3();
  function quadAt(a, u, out) {
    var w0 = (1 - u) * (1 - u), w1 = 2 * (1 - u) * u, w2 = u * u;
    out.set(
      w0 * a.from.x + w1 * a.ctrl.x + w2 * a.to.x, a.from.y,
      w0 * a.from.z + w1 * a.ctrl.z + w2 * a.to.z);
    return out;
  }
  function updateAmbient(now, dt) {
    for (var i = 0; i < ambient.length; i++) {
      var a = ambient[i];
      if (!a.active) { if (now >= a.nextAt) startAmbient(a); else continue; }
      a.t += dt;
      var u = a.t / a.dur;
      if (u >= 1) { stopAmbient(a, now); continue; }
      if (a.kind === 'fly') {
        var tt = now * 6.2 + a.seed;
        a.g.position.set(
          Math.cos(tt) * a.r + Math.sin(now * 23 + a.seed) * 0.03,
          2.82 + Math.sin(now * 4.7 + a.seed) * 0.13 + Math.sin(now * 31) * 0.012,
          TABLE.z + Math.sin(tt) * a.r * 0.85);
        a.g.rotation.y = -tt;
        var ws = a.g.userData.wings || [];
        for (var wi = 0; wi < ws.length; wi++) ws[wi].rotation.z = Math.sin(now * 90 + wi * 2.4) * 0.55;
      } else {
        quadAt(a, u, ambTmp);
        quadAt(a, Math.min(1, u + 0.02), ambTmp2);
        a.g.position.copy(ambTmp);
        a.g.position.y = a.from.y + (a.kind === 'roach'
          ? Math.abs(Math.sin(now * 26)) * 0.004
          : Math.abs(Math.sin(now * 13)) * 0.012);
        a.g.rotation.y = Math.atan2(ambTmp2.x - ambTmp.x, ambTmp2.z - ambTmp.z);
        if (a.kind === 'roach') a.g.rotation.y += Math.sin(now * 9) * 0.06;
        if (a.kind === 'rat' && a.g.userData.tail) a.g.userData.tail.rotation.y = Math.sin(now * 7) * 0.18;
      }
    }
  }

  /* ---------- loop ---------- */
  var clock = new THREE.Clock();
  var firstFrame = true;
  var lastT = 0;
  function tick() {
    requestAnimationFrame(tick);
    var t = clock.getElapsedTime();
    var dt = Math.min(0.05, t - lastT); lastT = t;
    camera.position.x = CAM_POS.x + Math.sin(t * 0.11) * 0.055;
    camera.position.y = CAM_POS.y + Math.sin(t * 0.073) * 0.03;
    camera.lookAt(CAM_TGT);
    lampGroup.rotation.z = Math.sin(t * 0.45) * 0.008;
    lampGroup.rotation.x = Math.cos(t * 0.32) * 0.006;
    for (var i = 0; i < figures.length; i++) {
      var f = figures[i];
      f.g.position.y = Math.sin(t * 0.85 + f.phase) * 0.006;
      f.g.rotation.z = Math.sin(t * 0.5 + f.phase) * 0.004;
    }
    if (highlightIdx !== null && figures[highlightIdx]) {
      var hp = 0.30 + Math.sin(t * 6) * 0.11;
      hlMats(figures[highlightIdx]).forEach(function (mat) { if (mat.userData._hl) mat.emissiveIntensity = hp; });
      hlRing.material.opacity = 0.62 + Math.sin(t * 6) * 0.26;
      var hs = 1 + Math.sin(t * 6) * 0.05; hlRing.scale.set(hs, 1, hs);
    }
    if (trailCur) {
      /* the newest pass trail crawls toward its receiver */
      trailCur.userData.tex.offset.x -= dt * 1.7;
    }
    updateAmbient(t, dt);
    if (aimGroup.visible) {
      /* chevrons crawl toward the targeted seat */
      chevTex.offset.x -= dt * 1.7;
      var hd = aimGroup.getObjectByName('aim-head');
      if (hd) { var hs2 = 1 + Math.sin(t * 7) * 0.13; hd.scale.set(hs2, 1, hs2); }
      var rg = aimGroup.getObjectByName('aim-ring');
      if (rg) {
        var rp = (t % 0.9) / 0.9;
        rg.scale.set(1 + rp * 0.5, 1, 1 + rp * 0.5);
        rg.material.opacity = 0.85 * (1 - rp);
      }
    }
    renderer.render(scene, camera);
    /* projected head positions (fractions of the window) so DOM bubbles
       and name labels can anchor to the real figures even after the
       camera moved closer to the table */
    headPts = figures.map(function (f) {
      var v = new THREE.Vector3(0, 1.88, 0.05);
      f.g.localToWorld(v);
      v.project(camera);
      return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
    });
    if (firstFrame) { firstFrame = false; document.body.classList.add('has3d'); window.GP3DReady = true; }
  }
  var headPts = [];

  window.GP3D = {
    setSeats: setSeats, setAim: setAim,
    setHighlight: setHighlight,
    highlightState: function () { return { idx: highlightIdx, ring: hlRing.visible }; },
    setTrail: setTrail, clearTrails: clearTrails,
    headPoints: function () { return headPts; },
    trailState: function () { return { active: !!trailCur, past: trailPast.length }; },
    aimState: function () { return { visible: aimGroup.visible, idx: aimIdxCur }; },
    ambientState: function () { return { roach: roachA.active, rat: ratA.active, fly: flyA.active }; },
    spawnAmbient: function (kind) {
      for (var i = 0; i < ambient.length; i++) {
        if (ambient[i].kind === kind && !ambient[i].active) startAmbient(ambient[i]);
      }
    }
  };
  setSeats(['#e4572e', '#2e86e4', '#3fae4a', '#d9a41c']);
  tick();
})();
