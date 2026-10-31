/* PatilWebsmith - 3D scenes (three.js r128, loaded from CDN). Elements with data-scene="name" get a canvas. */
(function () {
  'use strict';
  if (!window.THREE) return; /* offline / CDN blocked: pages still work without the 3D */
  var T = THREE;
  var SKY = 0x7dd3fc, BLUE = 0x38bdf8, DEEP = 0x0284c7, ICE = 0xe0f2fe, WHITE = 0xffffff;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pointer = { x: 0, y: 0 };
  window.addEventListener('pointermove', function (e) {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
  }, { passive: true });

  /* ---------- helpers ---------- */
  function mat(c, o) {
    return new T.MeshStandardMaterial({ color: c, metalness: 0.55, roughness: 0.25, transparent: o != null && o < 1, opacity: o == null ? 1 : o });
  }
  function basic(c, o, wire) {
    return new T.MeshBasicMaterial({ color: c, wireframe: !!wire, transparent: o != null, opacity: o == null ? 1 : o });
  }
  function mesh(geo, m) { return new T.Mesh(geo, m); }
  function edges(m, color, op) {
    var l = new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: color, transparent: true, opacity: op == null ? 0.6 : op }));
    m.add(l); return l;
  }
  function distortSphere(r, color, amp, speed) {
    var geo = new T.SphereGeometry(r, 48, 32);
    var base = geo.attributes.position.array.slice();
    var m = mesh(geo, new T.MeshStandardMaterial({ color: color, metalness: 0.6, roughness: 0.15 }));
    var frame = 0;
    m.userData.tick = function (t) {
      var p = geo.attributes.position.array;
      for (var i = 0; i < p.length; i += 3) {
        var x = base[i], y = base[i + 1], z = base[i + 2];
        var d = 1 + amp * Math.sin(x * 1.6 + t * speed) * Math.sin(y * 1.6 + t * speed * 0.8) * Math.sin(z * 1.6 + t * speed * 1.2);
        p[i] = x * d; p[i + 1] = y * d; p[i + 2] = z * d;
      }
      geo.attributes.position.needsUpdate = true;
      if ((frame++ & 1) === 0) geo.computeVertexNormals();
    };
    return m;
  }
  function sprite() {
    var c = document.createElement('canvas'); c.width = c.height = 32;
    var x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    return new T.CanvasTexture(c);
  }
  function sparkles() {
    var n = 36, pos = new Float32Array(n * 3), seed = [], i;
    for (i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 8; pos[i * 3 + 1] = (Math.random() - 0.5) * 6; pos[i * 3 + 2] = (Math.random() - 0.5) * 4;
      seed.push(Math.random() * 6.28);
    }
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    var pts = new T.Points(geo, new T.PointsMaterial({ size: 0.14, map: sprite(), color: 0xbae6fd, transparent: true, depthWrite: false, opacity: 0.9 }));
    pts.userData.tick = function (t) {
      for (var k = 0; k < n; k++) pos[k * 3 + 1] += Math.sin(t * 0.5 + seed[k]) * 0.003;
      geo.attributes.position.needsUpdate = true;
    };
    return pts;
  }
  function gearMesh(r, teeth, color) {
    var g = new T.Group(), body = mesh(new T.CylinderGeometry(r, r, 0.5, 48), mat(color));
    body.rotation.x = Math.PI / 2; g.add(body);
    for (var i = 0; i < teeth; i++) {
      var a = (i / teeth) * Math.PI * 2, tooth = mesh(new T.BoxGeometry(0.36, r * 0.36, 0.5), mat(color));
      tooth.position.set(Math.cos(a) * (r + 0.16), Math.sin(a) * (r + 0.16), 0); tooth.rotation.z = a; g.add(tooth);
    }
    g.add(mesh(new T.TorusGeometry(r * 0.4, 0.1, 16, 48), mat(ICE)));
    return g;
  }
  function satelliteRing(radius, tiltX, tiltY) {
    var g = new T.Group();
    g.add(mesh(new T.TorusGeometry(radius, 0.02, 12, 160), basic(ICE)));
    var s = mesh(new T.SphereGeometry(0.13, 20, 20), basic(WHITE)); s.position.x = radius; g.add(s);
    g.rotation.set(tiltX, tiltY, 0); return g;
  }

  /* ---------- shapes: each returns { obj, tick(t, dt) } ---------- */
  var SHAPES = {
    orb: function () {
      var g = new T.Group(), cage = mesh(new T.IcosahedronGeometry(2.3, 1), basic(SKY, 0.3, true));
      var core = distortSphere(1.3, BLUE, 0.18, 1.6), ring = satelliteRing(2.7, 1.15, 0.3);
      g.add(cage, core, ring);
      return { obj: g, tick: function (t, dt) {
        cage.rotation.y += dt * 0.12; ring.rotation.z += dt * 0.6; core.userData.tick(t); g.position.y = Math.sin(t * 1.4) * 0.12;
      } };
    },
    cage: function () { /* home: sits behind the floating poster */
      var g = new T.Group(), cage = mesh(new T.IcosahedronGeometry(2.9, 1), basic(SKY, 0.25, true));
      var inner = mesh(new T.DodecahedronGeometry(2.1, 0), basic(ICE, 0.18, true));
      var r1 = satelliteRing(3.2, 1.2, 0.2), r2 = satelliteRing(2.6, 0.4, 1.0);
      g.add(cage, inner, r1, r2);
      return { obj: g, tick: function (t, dt) {
        cage.rotation.y += dt * 0.1; inner.rotation.x -= dt * 0.15; r1.rotation.z += dt * 0.5; r2.rotation.z -= dt * 0.4;
      } };
    },
    cubes: function () {
      var spec = [[-1.4, -1.0, 0, 1.3, SKY], [0.05, -1.1, 0.2, 1.1, ICE], [1.45, -1.0, -0.1, 1.3, BLUE],
                  [-0.7, 0.3, 0.1, 1.0, DEEP], [0.75, 0.25, 0, 1.15, SKY], [0, 1.5, 0.1, 0.95, ICE]];
      var g = new T.Group(), items = [];
      g.rotation.set(0.25, 0.4, 0);
      spec.forEach(function (s) {
        var m = mesh(new T.BoxGeometry(s[3], s[3], s[3]), mat(s[4])); m.position.set(s[0], s[1], s[2]);
        edges(m, WHITE, 0.35); g.add(m); items.push({ m: m, y: s[1] });
      });
      return { obj: g, tick: function (t, dt) {
        g.rotation.y += dt * 0.18;
        items.forEach(function (it, i) { it.m.position.y = it.y + Math.sin(t * (1 + i * 0.15) + i) * 0.12; it.m.rotation.z = Math.sin(t * 0.8 + i) * 0.08; });
      } };
    },
    towers: function () {
      var bars = [1.3, 2.3, 1.7, 3.1, 2.1, 1.5], g = new T.Group();
      g.rotation.set(0.35, 0.5, 0); g.position.y = -0.8; g.scale.setScalar(0.9);
      var base = mesh(new T.BoxGeometry(5.4, 0.2, 2), mat(DEEP)); base.position.y = -0.15; g.add(base);
      bars.forEach(function (h, i) {
        var m = mesh(new T.BoxGeometry(0.6, h, 0.6), mat(i % 2 ? SKY : ICE, 0.88));
        m.position.set((i - 2.5) * 0.85, h / 2, i % 2 ? 0.35 : -0.35); edges(m, WHITE, 0.7); g.add(m);
      });
      return { obj: g, tick: function (t, dt) { g.rotation.y += dt * 0.2; } };
    },
    gear: function () {
      var wrap = new T.Group(), g1 = gearMesh(1.5, 12, SKY), g2 = gearMesh(1, 8, ICE);
      g1.position.set(-0.9, -0.3, 0); g2.position.set(1.75, 0.85, 0);
      wrap.rotation.set(0.25, -0.45, 0); wrap.add(g1, g2);
      return { obj: wrap, tick: function (t, dt) { g1.rotation.z += dt * 0.4; g2.rotation.z -= dt * 0.6; wrap.position.y = Math.sin(t * 1.1) * 0.15; } };
    },
    target: function () {
      var g = new T.Group();
      var a = new T.Group(), b = new T.Group(), c = new T.Group();
      a.add(mesh(new T.TorusGeometry(2.4, 0.07, 16, 120), mat(SKY)));
      b.add(mesh(new T.TorusGeometry(1.75, 0.07, 16, 120), mat(ICE)));
      c.add(mesh(new T.TorusGeometry(1.1, 0.07, 16, 120), mat(BLUE))); c.rotation.z = 0.8;
      var core = mesh(new T.SphereGeometry(0.5, 32, 32), new T.MeshStandardMaterial({ color: WHITE, emissive: BLUE, emissiveIntensity: 0.8 }));
      g.add(a, b, c, core);
      return { obj: g, tick: function (t, dt) { a.rotation.x += dt * 0.5; b.rotation.y -= dt * 0.7; c.rotation.x += dt * 0.9; g.position.y = Math.sin(t * 1.2) * 0.15; } };
    },
    network: function () {
      var n = 28, pts = [], g = new T.Group(), i, j;
      for (i = 0; i < n; i++) {
        var y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
        pts.push(new T.Vector3(Math.cos(th) * r, y, Math.sin(th) * r).multiplyScalar(2.2 + (i % 3) * 0.15));
      }
      var seg = [];
      for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) if (pts[i].distanceTo(pts[j]) < 1.9) seg.push(pts[i], pts[j]);
      g.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(seg), new T.LineBasicMaterial({ color: SKY, transparent: true, opacity: 0.55 })));
      pts.forEach(function (p, k) {
        var s = mesh(new T.SphereGeometry(k % 5 === 0 ? 0.17 : 0.1, 16, 16),
          new T.MeshStandardMaterial({ color: k % 5 === 0 ? WHITE : SKY, emissive: BLUE, emissiveIntensity: 0.6 }));
        s.position.copy(p); g.add(s);
      });
      var core = distortSphere(0.75, BLUE, 0.22, 2); g.add(core);
      return { obj: g, tick: function (t, dt) { g.rotation.y += dt * 0.2; core.userData.tick(t); } };
    },
    cross: function () {
      var g = new T.Group(), w = new T.Group();
      w.add(mesh(new T.BoxGeometry(1.1, 3.2, 0.9), mat(ICE)), mesh(new T.BoxGeometry(3.2, 1.1, 0.9), mat(ICE)), mesh(new T.BoxGeometry(1.15, 1.15, 1), mat(BLUE)));
      var ring = mesh(new T.TorusGeometry(2.6, 0.03, 12, 120), basic(SKY)); ring.rotation.x = 1.2;
      g.add(w, ring);
      return { obj: g, tick: function (t, dt) { w.scale.setScalar(1 + Math.sin(t * 2) * 0.04); ring.rotation.z += dt * 0.5; g.position.y = Math.sin(t * 1.2) * 0.15; } };
    },
    plate: function () {
      var g = new T.Group(), tilt = new T.Group(), spin = new T.Group();
      tilt.rotation.x = 1.0;
      var disc = mesh(new T.CylinderGeometry(2.3, 1.9, 0.15, 64), mat(ICE)); disc.rotation.x = Math.PI / 2;
      var rim = mesh(new T.TorusGeometry(2.2, 0.12, 16, 96), mat(SKY)); rim.position.z = 0.08;
      var main = mesh(new T.SphereGeometry(0.55, 32, 32), mat(BLUE)); main.position.z = 0.4;
      spin.add(disc, rim, main);
      for (var i = 0; i < 5; i++) {
        var a = (i / 5) * Math.PI * 2, s = mesh(new T.SphereGeometry(0.25, 24, 24), mat(i % 2 ? SKY : DEEP));
        s.position.set(Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0.25); spin.add(s);
      }
      tilt.add(spin); g.add(tilt);
      return { obj: g, tick: function (t, dt) { spin.rotation.z += dt * 0.35; g.position.y = Math.sin(t * 1.2) * 0.15; } };
    },
    books: function () {
      var spec = [[2.9, 0.5, 2.1, SKY], [2.6, 0.45, 1.9, ICE], [2.8, 0.5, 2.0, BLUE], [2.3, 0.4, 1.7, DEEP]];
      var g = new T.Group(), y = -1.1;
      g.rotation.x = 0.35;
      spec.forEach(function (s, i) {
        var m = mesh(new T.BoxGeometry(s[0], s[1], s[2]), mat(s[3]));
        m.position.y = y + s[1] / 2; y += s[1] + 0.06; m.rotation.y = (i % 2 ? -1 : 1) * 0.18 * (i + 1); edges(m, WHITE, 0.7); g.add(m);
      });
      return { obj: g, tick: function (t, dt) { g.rotation.y += dt * 0.22; g.position.y = Math.sin(t * 1.1) * 0.12; } };
    },
    frames: function () {
      var g = new T.Group();
      function cube(s, color) {
        var grp = new T.Group(), m = mesh(new T.BoxGeometry(s, s, s), basic(color, 0.06)); edges(m, color, 1); grp.add(m); return grp;
      }
      var a = cube(3.2, SKY), b = cube(2.2, ICE), c = cube(1.3, BLUE);
      var core = mesh(new T.SphereGeometry(0.3, 24, 24), new T.MeshStandardMaterial({ color: WHITE, emissive: BLUE, emissiveIntensity: 0.9 }));
      g.add(a, b, c, core);
      return { obj: g, tick: function (t, dt) { a.rotation.y += dt * 0.25; b.rotation.x -= dt * 0.35; c.rotation.y += dt * 0.5; g.position.y = Math.sin(t * 1.2) * 0.15; } };
    },
    globe: function () {
      var g = new T.Group(), holder = new T.Group();
      holder.rotation.set(0.35, -1.295, 0);
      holder.add(mesh(new T.SphereGeometry(2, 40, 40), basic(SKY, 0.28, true)));
      holder.add(mesh(new T.SphereGeometry(1.97, 48, 48), new T.MeshStandardMaterial({ color: 0x03324d, metalness: 0.4, roughness: 0.5 })));
      var lat = (16.7 * Math.PI) / 180, lon = (74.2 * Math.PI) / 180, r = 2.05; /* Kolhapur */
      var pin = mesh(new T.SphereGeometry(0.1, 16, 16), new T.MeshStandardMaterial({ color: WHITE, emissive: SKY, emissiveIntensity: 1.5 }));
      pin.position.set(r * Math.cos(lat) * Math.sin(lon), r * Math.sin(lat), r * Math.cos(lat) * Math.cos(lon));
      holder.add(pin); g.add(holder);
      return { obj: g, tick: function (t, dt) { holder.rotation.y += dt * 0.25; pin.scale.setScalar(1 + 0.35 * Math.sin(t * 3)); g.position.y = Math.sin(t) * 0.1; } };
    }
  };

  /* ---------- mount a scene into an element ---------- */
  function mount(el) {
    var build = SHAPES[el.getAttribute('data-scene')];
    if (!build) return;
    var renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = T.sRGBEncoding;
    el.appendChild(renderer.domElement);

    var scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 0.1, 100);
    cam.position.set(0, 0, 9);
    scene.add(new T.AmbientLight(0xffffff, 0.75));
    var dir = new T.DirectionalLight(0xffffff, 1.1); dir.position.set(4, 5, 6); scene.add(dir);
    var p1 = new T.PointLight(BLUE, 1.2); p1.position.set(-6, -3, 3); scene.add(p1);
    var p2 = new T.PointLight(WHITE, 0.8); p2.position.set(5, 3, -4); scene.add(p2);

    var rig = new T.Group(), shape = build(), sp = sparkles();
    rig.add(shape.obj); scene.add(rig); scene.add(sp);

    function size() {
      var w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      if (reduce) renderer.render(scene, cam);
    }
    size();
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(el); else window.addEventListener('resize', size);

    if (reduce) { shape.tick(0, 0); renderer.render(scene, cam); return; }

    var raf = 0, last = 0, t = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
      var k = 1 - Math.exp(-3 * dt); /* ease toward the pointer */
      rig.rotation.x += (-pointer.y * 0.35 - rig.rotation.x) * k;
      rig.rotation.y += (pointer.x * 0.6 - rig.rotation.y) * k;
      shape.tick(t, dt); sp.userData.tick(t);
      renderer.render(scene, cam);
    }
    /* only render while visible */
    var io = new IntersectionObserver(function (es) {
      var v = es[0].isIntersecting;
      if (v && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
      if (!v && raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { rootMargin: '160px' });
    io.observe(el);
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-scene]'), mount);
})();
