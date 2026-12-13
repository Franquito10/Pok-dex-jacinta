// Miniaturas articuladas. Proporciones y colores tomados de los atlas hd/n y hd/s.
import * as T from '../vendor/three.module.min.js';

const PI = Math.PI;
const ink = '#261923',
  white = '#fffdf3';
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function part(parent, geo, color, x = 0, y = 0, z = 0) {
  const mat = new T.MeshStandardMaterial({ color, roughness: 0.69 });
  const obj = new T.Mesh(geo, mat);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function ball(parent, color, x, y, z, rx, ry = rx, rz = rx, detail = 28) {
  const m = part(parent, new T.SphereGeometry(1, detail, Math.ceil(detail * 0.75)), color, x, y, z);
  m.scale.set(rx, ry, rz);
  return m;
}
function sculpt(mesh, fn) {
  const g = mesh.geometry,
    pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    pos.setXYZ(i, ...fn(x, y, z));
  }
  g.computeVertexNormals();
  return mesh;
}
function bean(parent, color, x, y, z, rx, ry, rz, taper = 0.2) {
  return sculpt(ball(parent, color, x, y, z, rx, ry, rz, 44), (a, b, c) => [
    a * (1 - b * taper),
    b,
    c * (1 - b * taper),
  ]);
}
function tube(parent, color, r, points) {
  const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
  return part(parent, new T.TubeGeometry(path, 28, r, 10, false), color);
}
function polygon(parent, color, points, d = 0.09) {
  const shape = new T.Shape(points.map((p) => new T.Vector2(...p)));
  return part(
    parent,
    new T.ExtrudeGeometry(shape, { depth: d, bevelThickness: 0.022, bevelSize: 0.022, bevelSegments: 3 }),
    color,
    0,
    0,
    -d / 2,
  );
}
function cone(parent, color, x, y, z, r, h, tilt = 0) {
  const m = part(parent, new T.ConeGeometry(r, h, 24), color, x, y, z);
  m.rotation.z = tilt;
  return m;
}

// Pinceles para los rasgos. El área visible se proyecta sobre el frente curvo de la cabeza.
function brushes(c, blink) {
  const oval = (color, x, y, rx, ry = rx, rot = 0) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, rot, 0, 2 * PI);
    c.fill();
  };
  const path = (color, d, w = 0) => {
    const p = new Path2D(d);
    if (w) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke(p);
    } else {
      c.fillStyle = color;
      c.fill(p);
    }
  };
  const eye = (x, y, r, h = r, iris = ink) => {
    if (blink) {
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(x - r, y + 2);
      c.quadraticCurveTo(x, y - r * 0.85, x + r, y + 2);
      c.stroke();
    } else {
      oval(ink, x, y, r, h);
      oval(iris === ink ? '#4a2b28' : iris, x, y + h * 0.29, r * 0.82, h * 0.6);
      if (iris === ink) oval(ink, x, y - h * 0.17, r * 0.94, h * 0.83);
      oval('#fff', x - r * 0.28, y - h * 0.38, r * 0.34);
      if (h > 12) oval('#fff', x + r * 0.38, y + h * 0.35, r * 0.12);
    }
  };
  const smile = () => path(ink, 'M81 120 Q91 127 100 119 Q109 127 119 120', 2.4);
  const laugh = () => {
    const mouth = 'M80 119 Q90 124 100 116 Q110 124 120 119 Q116 148 100 149 Q83 147 80 119Z';
    path('#722736', mouth);
    c.save();
    c.clip(new Path2D(mouth));
    oval('#ff8081', 102, 146, 18, 12);
    c.restore();
    path('#52232a', mouth, 2);
    path(ink, 'M75 118 Q88 125 100 116 Q112 125 125 118', 2.6);
  };
  return { oval, path, eye, smile, laugh, blink, c };
}

function face(actor, parent, color, y, z, rx, ry, rz, draw, taper = 0) {
  const head = ball(parent, white, 0, y, z, rx, ry, rz, 64);
  const g = head.geometry,
    uv = g.attributes.uv,
    v = g.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      yy = v.getY(i);
    // Llevar los vértices de la nuca al borde, fuera del dibujo facial.
    uv.setXY(i, v.getZ(i) < -1e-5 ? (x > 0 ? 1 : 0) : 0.5 + x * 0.5, 0.5 + yy * 0.5);
  }
  // La costura de atrás se mantiene fuera del área pintada.
  const index = g.index,
    front = [],
    back = [];
  for (let i = 0; i < index.count; i += 3) {
    const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    (tri.some((j) => v.getZ(j) > 0.0001) ? front : back).push(...tri);
  }
  g.setIndex(front.concat(back));
  g.addGroup(0, front.length, 0);
  g.addGroup(front.length, back.length, 1);
  if (taper) sculpt(head, (a, b, c) => [a * (1 - b * taper), b, c * (1 - b * taper)]);
  const material = head.material;
  material.color.set('#fff');
  head.material = [material, new T.MeshStandardMaterial({ color, roughness: 0.69 })];
  const frames = [false, true].map((blink) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 600;
    const c = canvas.getContext('2d');
    c.scale(3, 3);
    c.fillStyle = color;
    c.fillRect(0, 0, 200, 200);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    draw(brushes(c, blink));
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  });
  material.map = frames[0];
  actor.textures.push(...frames);
  actor.blink = (closed) => {
    material.map = frames[+closed];
  };
  return head;
}
function ear(parent, x, y, z, tilt, color, tip, height = 1.4, width = 0.19) {
  const joint = group(parent, x, y, z);
  joint.rotation.z = tilt;
  const ear = bean(joint, color, 0, height * 0.45, 0, width, height * 0.55, width * 0.74, 0.24);
  if (tip) {
    const g = ear.geometry,
      v = g.attributes.position;
    const colors = [];
    for (let i = 0; i < v.count; i++) {
      const rgb = new T.Color(v.getY(i) > 0.35 ? tip : color);
      colors.push(rgb.r, rgb.g, rgb.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    ear.material.color.set('#fff');
    ear.material.vertexColors = true;
  }
  return joint;
}
const sides = [-1, 1];
function feet(root, color, x, z = 0.19, w = 0.27, h = 0.15, l = 0.42) {
  for (const s of sides) ball(root, color, x * s, h, z, w, h, l).rotation.y = s * 0.29;
}
function arms(actor, parent, col, x, y, z, angle = 0.45, len = 0.4, w = 0.18) {
  for (const s of sides) {
    const pivot = group(parent, s * x, y, z);
    ball(pivot, col, 0, -len * 0.62, 0, w, len, w);
    pivot.rotation.z = angle * s;
    actor.wave(pivot, 'z', s * 0.13, 3, 1.2 * s, s * 1.15);
  }
}
function mascot(a, sh) {
  const fur = sh ? '#ffab18' : '#ffda12',
    brown = '#92452a',
    red = sh ? '#ff5523' : '#fa3628';
  const body = group(a.root);
  bean(body, fur, 0, 0.982, 0, 0.8, 0.949, 0.67, 0.17);
  feet(a.root, fur, 0.46, 0.22, 0.23, 0.135, 0.46);
  const head = group(body, 0, 2, 0.09);
  head.rotation.z = 0.085;
  face(
    a,
    head,
    fur,
    0,
    0,
    1.045,
    0.92,
    0.91,
    ({ eye, oval, path, laugh }) => {
      for (const s of sides) {
        oval(red, 100 + 69 * s, 122, 17.8, 18);
        eye(100 + 42 * s, 90, 14, 16.1);
      }
      path(ink, 'M94 105 Q100 103 106 105 Q100 112 94 105');
      laugh();
    },
    0.085,
  );
  a.wave(head, 'z', 0.052, 1.8, 0.2, 0.14);
  a.wave(head, 'y', 0.09, 1.4, 0, -0.16);
  for (const s of sides) {
    const e = ear(head, s * 0.58, 0.57, -0.05, -s * (s > 0 ? 0.76 : 0.34), fur, '#262331', 1.34, 0.195);
    e.rotation.x = -0.17;
    a.wave(e, 'z', 0.092, 2.7, s * 2, -s * 0.31);
    const arm = group(body, s * 0.57, 1.13, 0.39);
    arm.rotation.z = s * (s < 0 ? 1.99 : 0.69);
    arm.rotation.x = -0.53;
    bean(arm, fur, 0, -0.31, 0, 0.213, 0.49, 0.215, -0.05);
    for (let i = -2; i <= 2; i++)
      ball(arm, fur, i * 0.062, -0.764 + 0.011 * i * i, 0, 0.042, 0.054, 0.053, 12);
    a.wave(arm, 'z', s < 0 ? 0.18 : 0.11, s < 0 ? 4 : 2.2, 1, s < 0 ? -0.33 : 1.54);
  }
  const tail = group(body, 0.46, 0.52, -0.44);
  tail.rotation.y = -0.25;
  polygon(tail, brown, [
    [0, 0],
    [0.46, 0.27],
    [0.27, 0.47],
    [0.61, 0.67],
    [0.73, 0.54],
    [0.49, 0.4],
    [0.64, 0.21],
    [0.08, -0.03],
  ]);
  polygon(
    tail,
    fur,
    [
      [0.55, 0.56],
      [0.93, 0.85],
      [0.63, 1.3],
      [1.77, 1.96],
      [1.7, 1.26],
      [1.06, 1.11],
      [1.28, 0.79],
      [0.71, 0.44],
    ],
    0.14,
  );
  a.wave(tail, 'z', 0.087, 2.9, 1, 0.25);
  for (const y of [0.67, 0.97]) ball(body, brown, 0, y, -0.644, 0.47, 0.081, 0.06);
  a.yaw = -0.22;
}
function puff(a, sh) {
  const col = sh ? '#ffaad1' : '#ffbdd3';
  const body = group(a.root, 0, 1.2);
  face(a, body, col, 0, 0, 1.08, 1.085, 1.04, ({ oval, eye, path, blink }) => {
    for (const s of sides) {
      if (!blink) oval('#fff', 100 + 38 * s, 98, 24, 26);
      eye(100 + 36 * s, 96, 19, 21, sh ? '#00ad86' : '#00869b');
    }
    path(ink, 'M88 121 Q100 131 112 121', 2);
  });
  for (const s of sides) {
    const e = group(body, s * 0.68, 0.72, 0);
    e.rotation.z = -s * 0.68;
    cone(e, col, 0, 0.13, 0, 0.385, 0.87);
    cone(e, '#303446', 0, 0.11, 0.11, 0.26, 0.6);
    a.wave(e, 'z', 0.05, 3, 0, s * 0.26);
  }
  tube(body, col, 0.176, [
    [0, 0.87, 0.22],
    [0.23, 0.96, 0.46],
    [0.12, 0.86, 0.7],
    [-0.085, 0.71, 0.75],
    [-0.08, 0.59, 0.85],
    [0.035, 0.61, 0.89],
  ]);
  ball(body, col, 0.035, 0.61, 0.89, 0.175);
  feet(a.root, col, 0.52, 0.03, 0.35, 0.166, 0.49);
  arms(a, body, col, 0.96, -0.02, 0.15, 1, 0.34, 0.17);
  a.wave(body, 'z', 0.1, 2.4, 0, 0.36);
}
function mole(a, sh) {
  const col = sh ? '#ba8478' : '#c28d76';
  const body = group(a.root, 0, 1.01);
  part(body, new T.CylinderGeometry(0.68, 0.68, 1.18, 42), col, 0, -0.37);
  ball(body, col, 0, 0.205, 0, 0.68, 0.731, 0.68);
  for (const s of sides) {
    const e = ball(body, ink, 0.237 * s, 0.255, 0.639, 0.067, 0.16, 0.05);
    ball(e, white, -0.18, 0.56, 0.82, 0.28, 0.185, 0.28, 12);
  }
  ball(body, sh ? '#728ffc' : '#ff9db6', 0, -0.015, 0.72, 0.28, 0.14, 0.145);
  for (let i = 0; i < 13; i++) {
    const r = (2 * PI * i) / 13;
    const rock = part(
      a.root,
      new T.DodecahedronGeometry(0.322 + 0.09 * Math.sin(i * 7)),
      i % 2 ? '#8d8794' : '#a09891',
      0.83 * Math.sin(r),
      0.14,
      0.83 * Math.cos(r),
    );
    rock.rotation.set(r, r * 3, 0.6);
  }
  a.wave(body, 'lift', 0.095, 2.3, 0, 0.28);
}
function magnet(a, sh) {
  const steel = sh ? '#e1c080' : '#b7d7e4',
    metal = '#737686';
  const body = group(a.root, 0, 1.3);
  ball(body, steel, 0, 0, 0, 0.79).material.metalness = 0.28;
  ball(body, white, 0, 0.055, 0.723, 0.36, 0.36, 0.113);
  ball(body, ink, 0, 0.055, 0.84, 0.082);
  for (const s of sides) {
    const m = group(body, s * 0.63);
    m.rotation.z = s * 0.3;
    tube(m, white, 0.15, [
      [s * 0.9, -0.36, 0],
      [s * 0.44, -0.36, 0],
      [s * 0.25, 0, 0],
      [s * 0.44, 0.36, 0],
      [s * 0.9, 0.36, 0],
    ]);
    for (const d of sides)
      part(
        m,
        new T.BoxGeometry(0.29, 0.295, 0.31),
        sh ? ink : d * s === 1 ? '#ff4046' : '#09b3ee',
        s * 0.986,
        d * 0.36,
      );
    a.wave(m, 'x', 0.38, 2, 0.5 * s, 2);
  }
  for (const [x, y, z, rx] of [
    [0, 0.92, 0, 0],
    [-0.4, -0.41, 0.55, 1.9],
    [0.4, -0.41, 0.55, 1.9],
  ]) {
    const m = group(body, x, y, z);
    m.rotation.x = rx;
    part(m, new T.CylinderGeometry(0.114, 0.114, 0.48, 20), metal);
    part(m, new T.CylinderGeometry(0.222, 0.21, 0.146, 20), '#d8dae0', 0, 0.198);
    for (const r of [0, PI / 2])
      part(m, new T.BoxGeometry(0.28, 0.012, 0.067), metal, 0, 0.275).rotation.y = r;
  }
  a.wave(body, 'lift', 0.08, 2.6, 0, 0.12);
  a.wave(body, 'z', 0.11, 2.5, 2, 0.28);
}
function sphere(a, sh, id) {
  const col = sh ? '#359fff' : '#f01638',
    lower = id === 101 ? col : '#eeeef5',
    upper = id === 101 ? '#fcfaf6' : col;
  const g = group(a.root, 0, 1);
  face(a, g, upper, 0, 0, 1, 1, 1, ({ oval, path, c }) => {
    c.fillStyle = lower;
    c.fillRect(0, 100, 200, 100);
    for (const s of sides) {
      c.save();
      c.translate(100, 0);
      c.scale(s, 1);
      if (id === 100) {
        path(ink, 'M12 98 L63 54 L60 92 Q30 89 12 98Z');
        path(white, 'M20 92 L59 62 L57 88 Q37 87 20 92Z');
        oval(ink, 34, 84, 2.6, 5);
      } else {
        path(ink, 'M4 65 Q24 11 50 39 Q29 32 4 65');
        oval(ink, 28, 79, 3.4, 8);
      }
      c.restore();
    }
    if (id === 101) {
      path(ink, 'M48 115 Q102 142 152 115 Q100 200 48 115');
      path(white, 'M53 120 Q100 144 147 120 Q100 193 53 120');
    }
  });
  part(g, new T.SphereGeometry(1, 48, 36, PI, PI, PI / 2, PI / 2), lower).scale.setScalar(1.001);
  a.wave(g, 'z', 0.12, 2.6, 0, -0.5);
}
function ditto(a, sh) {
  const color = sh ? '#71d9f7' : '#c09aef';
  const g = group(a.root, 0, 1.03);
  const m = face(a, g, color, 0, 0, 1.15, 0.94, 0.81, ({ oval, path }) => {
    for (const s of sides) oval(ink, 100 + s * 21, 79, 2.7, 3.4);
    path('#5d334d', 'M66 91 Q103 97 134 91 Q101 107 66 91');
  });
  sculpt(m, (x, y, z) => {
    const h = Math.atan2(y, x);
    const d = (0.09 * Math.cos(5 * h + 0.63) + 0.047 * Math.sin(9 * h)) * Math.pow(Math.hypot(x, y), 3);
    return [x * (1 + d - y * 0.16), Math.max(-1, y * (1 + d)), z];
  });
  a.wave(g, 'z', 0.09, 2.3, 0, -0.34);
}
function fox(a, sh) {
  const col = sh ? '#efe2c9' : '#ce833d',
    mane = sh ? '#f1faff' : '#ffe3aa';
  bean(a.root, col, 0, 0.77, -0.27, 0.53, 0.63, 0.94);
  for (const s of sides)
    for (const d of sides) {
      const limb = group(a.root, s * (d > 0 ? 0.22 : 0.38), 0.38, d > 0 ? 0.25 : -0.72);
      ball(limb, col, 0, 0, 0, 0.175, 0.43, 0.18);
      ball(limb, col, 0, -0.26, 0.055, 0.194, 0.135, 0.22);
    }
  const tail = group(a.root, 0.22, 0.59, -0.88);
  tail.rotation.z = -0.89;
  tail.rotation.x = -0.46;
  bean(tail, col, 0, 0.7, 0, 0.4, 0.75, 0.4, -0.2);
  cone(tail, mane, 0, 1.325, 0, 0.34, 0.59, -0.07);
  a.wave(tail, 'z', 0.17, 3, 1, 0.47);
  for (let i = 0; i < 10; i++) {
    const r = (i * PI) / 5;
    bean(
      a.root,
      mane,
      0.46 * Math.sin(r),
      1 + 0.09 * Math.cos(r),
      0.25 + 0.39 * Math.cos(r),
      0.29,
      0.4,
      0.31,
      -0.28,
    ).rotation.z = 0.31 * Math.sin(r);
  }
  const h = group(a.root, 0, 1.84, 0.38);
  face(
    a,
    h,
    col,
    0,
    0,
    0.84,
    0.78,
    0.78,
    ({ eye, smile, oval }) => {
      for (const s of sides) eye(100 + s * 47, 99, 12, 20);
      smile();
      oval(ink, 100, 111, 4, 2.5);
    },
    0.045,
  );
  for (const s of sides) {
    const e = ear(h, s * 0.56, 0.4, 0, -s * 0.86, col, null, 1.29, 0.223);
    bean(e, sh ? '#74574a' : '#723d26', 0, 0.59, 0.082, 0.164, 0.604, 0.111, 0.24);
    a.wave(e, 'z', 0.066, 2, s, 0.3 * s);
  }
  for (let i = -2; i <= 2; i++) cone(h, col, i * 0.118, 0.755, 0.14, 0.13, 0.32, -0.22 * i);
  a.wave(h, 'z', 0.11, 2, 0, -0.27);
  a.wave(h, 'y', 0.12, 1.3, 2, -0.18);
}
function starters(a, sh, id) {
  const plant = id === 1,
    fire = id === 4;
  const col = plant
    ? sh
      ? '#a4ea76'
      : '#67ceac'
    : fire
      ? sh
        ? '#ffd45f'
        : '#ff931f'
      : sh
        ? '#a5def3'
        : '#6bcaff';
  const belly = fire ? '#ffeb8a' : '#ffe39e';
  const neck = group(a.root, 0, plant ? 1.04 : 1.87, plant ? 0.5 : 0.15);
  face(
    a,
    neck,
    col,
    0,
    0,
    plant ? 1.01 : 0.831,
    plant ? 0.775 : 0.85,
    0.79,
    ({ eye, oval, path, smile, laugh, blink, c }) => {
      for (const s of sides) {
        if (plant) {
          const x = 100 + s * 59;
          if (!blink) {
            oval(white, x, 90, 18, 19);
            oval('#c82745', x + s * 3, 90, 14, 18);
            oval(white, x + s * 3, 84, 3, 7);
          } else eye(x, 90, 16);
        } else eye(100 + s * 49, 83, 13.8, 24, fire ? '#007887' : sh ? '#f591b7' : '#b42c53');
        oval('#673934', 100 + 9 * s, 108, 1.65, 1.35);
      }
      if (plant) {
        c.fillStyle = sh ? '#70be50' : '#33806a';
        c.rotate(-0.38);
        c.beginPath();
        c.roundRect(40, 49, 50, 24, 8);
        c.fill();
        c.rotate(0.38);
        path(c.fillStyle, 'M110 63L126 46L135 67Z M80 64L68 56L71 70Z');
        path('#772035', 'M19 121 Q100 148 181 121 Q100 183 19 121');
        path('#ff8791', 'M52 140 Q100 134 148 140 Q100 160 52 140');
        path(white, 'M44 129L51 139L54 131 M156 129L149 139L146 131');
      } else if (fire) laugh();
      else smile();
    },
    0.15,
  );
  a.wave(neck, 'z', 0.08, 2.4, 0.3, 0.28);
  a.wave(neck, 'y', 0.075, 1.9, 1, -0.28);
  if (plant) {
    for (const s of sides) {
      const e = cone(neck, col, s * 0.755, 0.52, -0.13, 0.286, 0.64, -s * 0.53);
      a.wave(e, 'z', 0.08, 3, s, s * 0.29);
      for (const z of [0.33, -0.76]) {
        ball(a.root, col, s * 0.57, 0.38, z, 0.297, 0.417, 0.33);
        for (const k of [-1, 0, 1])
          cone(a.root, white, s * 0.57 + k * 0.11, 0.11, z + 0.238, 0.058, 0.14).rotation.x = 2.05;
      }
    }
    ball(a.root, col, 0, 0.799, -0.38, 0.81, 0.61, 0.9);
    const bud = group(a.root, 0, 1.33, -0.69);
    for (let i = -2; i <= 2; i++)
      bean(
        bud,
        sh ? '#56ba7c' : i % 2 ? '#66bb3a' : '#5aad35',
        i * 0.194,
        0.03,
        0,
        0.47,
        0.83,
        0.69,
        0.45,
      ).rotation.z = i * 0.234;
    cone(bud, sh ? '#56ba7c' : '#5aad35', 0, 0.7, -0.08, 0.38, 0.68);
    a.wave(bud, 'z', 0.062, 2, 0, -0.13);
    a.yaw = -0.52;
  } else {
    bean(a.root, col, 0, 0.85, 0, 0.646, 0.827, 0.615);
    const chest = bean(a.root, belly, 0, 0.782, 0.238, 0.59, 0.704, 0.485, 0.09);
    if (!fire) {
      ball(a.root, white, 0, 0.788, -0.112, 0.79, 0.783, 0.535);
      ball(a.root, sh ? '#649b6e' : '#a65c28', 0, 0.807, -0.3, 0.747, 0.709, 0.582);
      for (const s of sides)
        tube(chest, '#c79b5a', 0.015, [
          [0.38 * s, -0.72, 0.58],
          [0.36 * s, 0, 0.94],
          [0.34 * s, 0.7, 0.664],
        ]);
      tube(chest, '#c79b5a', 0.016, [
        [-0.74, 0, 0.673],
        [0, 0, 1],
        [0.74, 0, 0.673],
      ]);
    }
    arms(a, a.root, col, 0.56, 1.074, 0.24, fire ? 1.14 : 0.79, 0.363, 0.18);
    feet(a.root, col, 0.53, 0.26, 0.239, 0.153, 0.406);
    for (const s of sides) {
      ball(a.root, col, s * 0.518, 0.41, 0.1, 0.28, 0.393, 0.308);
      if (fire)
        for (const i of [-1, 0, 1])
          cone(a.root, white, s * 0.59 + i * 0.116, 0.111, 0.587, 0.068, 0.179).rotation.x = 1.8;
    }
    const t = group(a.root, 0.21, 0.49, -0.459);
    tube(t, col, 0.148, [
      [0, 0, 0],
      [0.53, -0.18, -0.41],
      [1, 0, -0.58],
      [1.18, 0.49, -0.6],
    ]);
    if (fire) {
      const flame = group(t, 1.19, 0.56, -0.61);
      bean(flame, '#ff4a0c', 0, 0.19, 0, 0.229, 0.41, 0.207, 0.46).rotation.z = -0.13;
      bean(flame, '#ffdc28', 0, 0.06, 0.109, 0.179, 0.272, 0.14, 0.4).rotation.z = 0.21;
      a.wave(flame, 'z', 0.162, 8.4, 0, 0.28);
    } else {
      ball(t, col, 1, 0.31, -0.58, 0.41, 0.428, 0.378);
      tube(t, col, 0.105, [
        [0.8, 0.135, -0.35],
        [0.9, 0.45, -0.275],
        [1.14, 0.41, -0.249],
        [1.05, 0.29, -0.251],
      ]);
    }
    a.wave(t, 'z', 0.1, 2.6, 0.3, 0.33);
    a.yaw = -0.33;
  }
}
function ghost(a, sh) {
  const col = sh ? '#726888' : '#7451a7';
  const h = group(a.root, 0, 1.18);
  face(
    a,
    h,
    col,
    0,
    0,
    1.004,
    1.04,
    0.92,
    ({ oval, path, c, blink }) => {
      for (const s of sides) {
        c.save();
        c.translate(100, 0);
        c.scale(s, 1);
        if (!blink) {
          path('#ff5451', 'M13 94 L70 65 Q67 110 13 94');
          oval(ink, 45, 87, 3, 8);
        }
        path(ink, 'M12 95 L71 64', 3);
        c.restore();
      }
      const grin = 'M23 103 Q98 138 177 103 Q103 204 23 103';
      path(white, grin);
      path(ink, grin, 2);
      c.save();
      c.clip(new Path2D(grin));
      for (let i = 40; i < 170; i += 20) path('#66597c', 'M' + i + ' 105 v57', 1.5);
      c.restore();
    },
    0.08,
  );
  for (const s of sides) {
    cone(h, col, s * 0.803, 0.812, -0.09, 0.368, 1.02, -s * 0.68);
    bean(a.root, col, s * 0.54, 0.243, 0.108, 0.254, 0.309, 0.351);
  }
  for (let i = -2; i <= 2; i++) cone(h, col, 0.199 * i, 0.941, -0.263, 0.162, 0.442, -i * 0.22);
  arms(a, h, col, 0.816, -0.019, 0.01, 1.64, 0.453, 0.21);
  a.wave(h, 'z', 0.07, 2.5, 0, 0.25);
}
function water(a, sh) {
  const col = sh ? '#faacc8' : '#54ccf5',
    frill = sh ? '#ff9b6e' : '#c584cc';
  const h = group(a.root, 0, 1.53);
  face(a, h, col, 0, 0, 0.937, 0.651, 0.69, ({ oval, eye }) => {
    for (const s of sides) eye(100 + 42 * s, 85, 6.1, 8.6);
    oval('#5f2734', 100, 124, 8, 18);
    oval('#ed8b8f', 100, 129, 6.7, 10.4);
  });
  for (const s of sides) {
    const r = group(h, 0.79 * s, 0);
    tube(r, frill, 0.077, [
      [0, 0, 0],
      [s * 0.29, 0.072, 0],
      [s * 0.62, 0.117, 0],
    ]);
    for (const x of [0.222, 0.471])
      tube(r, frill, 0.059, [
        [s * (x + 0.08), -0.175, 0],
        [s * x, 0.062, 0],
        [s * (x - 0.077), 0.31, 0],
      ]);
    a.wave(r, 'z', 0.19, 3, s, -0.32 * s);
  }
  bean(a.root, col, 0, 0.652, 0, 0.461, 0.58, 0.391);
  for (let i = 0; i < 3; i++)
    ball(a.root, sh ? '#b87397' : '#2879a3', 0, 0.457 + 0.157 * i, 0.375, 0.19 - i * 0.04, 0.04, 0.023);
  ball(a.root, col, 0.472, 0.3, -0.448, 0.873, 0.336, 0.289).rotation.z = 0.27;
  feet(a.root, col, 0.21, 0, 0.159, 0.175, 0.284);
  a.wave(h, 'z', 0.085, 2.1, 0.1, 0.21);
}
function sleeper(a, sh) {
  const fur = sh ? '#1d489a' : '#116178',
    tummy = '#fff0ca',
    foot = '#dfbd90';
  const g = group(a.root);
  bean(g, fur, 0, 1, 0, 1.28, 1.15, 0.93, 0.11);
  ball(g, tummy, 0, 0.98, 0.292, 1.1, 1.02, 0.84);
  const head = group(g, 0, 2.003, 0.17);
  face(a, head, fur, 0, 0, 0.79, 0.671, 0.697, ({ oval, path }) => {
    path(tummy, 'M10 133 Q9 89 48 55 L100 82 L152 55 Q191 89 190 133 Q188 188 100 190 Q12 188 10 133');
    path(ink, 'M38 104 Q53 111 69 104 M131 104 Q147 111 162 104 M64 141 Q100 136 136 141', 3);
    path(white, 'M63 139L68 127L74 138 M126 138L132 127L137 139');
  });
  a.wave(head, 'x', 0.094, 1.6, 0.66, -0.27);
  for (const s of sides) {
    cone(head, fur, s * 0.546, 0.398, 0.01, 0.237, 0.507, -s * 0.466);
    const hand = group(g, 0.976 * s, 1.448, 0);
    hand.rotation.z = s * 0.695;
    bean(hand, fur, 0, -0.38, 0, 0.31, 0.627, 0.323);
    for (let k = -2; k < 3; k++)
      cone(hand, white, k * 0.1, -0.96 + 0.05 * Math.abs(k), 0, 0.047, 0.158, PI + k * 0.25);
    a.wave(hand, 'z', 0.07, 1.6, 0.78, s * 1.5);
    const limb = group(g, s * 0.895, 0.431, 0.65);
    limb.rotation.x = -0.48;
    limb.rotation.z = -s * 0.45;
    ball(limb, tummy, 0, 0, 0, 0.411, 0.488, 0.319);
    ball(limb, foot, 0, -0.084, 0.22, 0.285, 0.259, 0.109);
    for (let i = -1; i < 2; i++)
      cone(limb, white, i * 0.165, 0.479 - 0.04 * Math.abs(i), 0, 0.076, 0.228, -i * 0.3);
  }
}
function duck(a, sh) {
  const fur = sh ? '#6bdfec' : '#ffce38',
    bill = sh ? '#dbf6ee' : '#fff0b0';
  bean(a.root, fur, 0, 0.831, 0, 0.839, 0.864, 0.761, 0.13);
  const head = group(a.root, 0, 1.865, 0.113);
  face(a, head, fur, 0, 0, 0.926, 0.804, 0.841, ({ oval, blink, path }) => {
    for (const s of sides) {
      const x = 100 + s * 45;
      oval('#573020', x, 92, 24, 23);
      oval(white, x, 92, 23, 22);
      if (!blink) oval(ink, x, 92, 3.5);
      else path(ink, 'M' + (x - 15) + ' 91h30', 2);
    }
  });
  ball(head, bill, 0, -0.293, 0.806, 0.41, 0.249, 0.337);
  const beak = ball(head, bill, 0, -0.368, 1.044, 0.481, 0.196, 0.517);
  beak.rotation.x = 0.11;
  for (const s of sides) {
    ball(head, '#a7824c', s * 0.086, -0.081, 0.941, 0.023, 0.021, 0.045);
    const arm = group(a.root, s * 0.686, 1, 0.168);
    arm.rotation.z = -s * 0.377;
    bean(arm, fur, 0, 0.391, 0, 0.218, 0.589, 0.292, 0.065);
    for (const k of [-1, 0, 1]) cone(arm, fur, 0.026, 0.958, k * 0.122, 0.091, 0.318, 0.12);
    a.wave(arm, 'z', 0.059, 2.1, 0.2, s * 0.86);
    for (const i of [-1, 0, 1])
      ball(a.root, bill, s * 0.468 + i * 0.121, 0.113, 0.36, 0.144, 0.106, 0.392).rotation.y =
        s * 0.24 + i * 0.329;
  }
  for (let i = -1; i < 2; i++) {
    const v = group(head, 0, 0.736, -0.139);
    v.rotation.z = i * 0.47;
    bean(v, ink, 0, 0.172, 0, 0.041, 0.26, 0.048, -0.24);
    a.wave(v, 'z', 0.091, 2, i, 0.46 * i);
  }
  ball(a.root, fur, 0, 0.486, -0.71, 0.297, 0.246, 0.529).rotation.x = 0.46;
  a.wave(head, 'z', 0.09, 1.6, 1, 0.22);
  a.yaw = -0.25;
}
function comet(a, sh) {
  const color = sh ? '#98e5ff' : '#ffcedf';
  const floating = group(a.root, 0, 0.46);
  const h = group(floating, 0, 1.55, 0.148);
  face(
    a,
    h,
    color,
    0,
    0,
    0.796,
    0.601,
    0.641,
    ({ oval, path, blink }) => {
      for (const s of sides) {
        const x = 100 + s * 53;
        path(ink, s > 0 ? 'M121 132 Q147 91 170 73' : 'M79 132 Q53 91 30 73', 2.3);
        if (!blink) {
          oval(white, x, 111, 15, 29, 0.41 * s);
          oval('#2b74bc', x - s * 4, 115, 10, 21, 0.46 * s);
          oval('#69d9ff', x - s * 6, 124, 7, 9);
          oval(white, x - s * 2, 104, 4);
        }
      }
      path(ink, 'M93 142 Q100 148 107 142', 1.7);
    },
    0.12,
  );
  bean(floating, color, 0, 0.71, 0, 0.391, 0.688, 0.374, 0.357);
  for (const s of sides) {
    cone(h, color, s * 0.563, 0.325, -0.076, 0.236, 0.568, -s * 0.557);
    ball(floating, color, s * 0.326, 0.438, 0.1, 0.206, 0.297, 0.215);
    const foot = group(floating, s * 0.358, 0.307, 0.192);
    foot.rotation.x = -0.99;
    foot.rotation.z = 0.43 * s;
    ball(foot, color, 0, -0.181, 0, 0.158, 0.37, 0.14);
    a.wave(foot, 'x', 0.183, 3, s, -0.58);
  }
  arms(a, floating, color, 0.248, 0.983, 0.127, 1.08, 0.326, 0.095);
  const tail = group(floating, 0, 0.403, -0.215);
  tube(tail, color, 0.043, [
    [0, 0, 0],
    [-0.21, -0.326, -0.61],
    [-0.936, 0.27, -0.849],
    [-0.713, 1.415, -0.72],
    [0.477, 1.324, -0.684],
    [1.231, 0.907, -0.277],
    [1.29, 1.579, 0.032],
  ]);
  ball(tail, color, 1.24, 1.64, 0.049, 0.114, 0.29, 0.134).rotation.z = 0.424;
  a.wave(tail, 'z', 0.097, 2, 0.5, 0.178);
  a.wave(h, 'z', 0.14, 2, 0, -0.32);
  a.wave(floating, 'lift', 0.126, 2.5, 0.1, 0.18);
  a.yaw = -0.088;
}
function baby(a, sh) {
  const fur = sh ? '#ffc230' : '#ffdf39',
    black = '#2c2634';
  bean(a.root, fur, 0, 0.615, 0, 0.495, 0.596, 0.478);
  feet(a.root, fur, 0.27, 0.218, 0.148, 0.11, 0.327);
  const h = group(a.root, 0, 1.609, 0.071);
  face(a, h, fur, 0, 0, 0.965, 0.826, 0.824, ({ oval, eye, smile }) => {
    for (const s of sides) {
      oval('#ff8688', 100 + 69 * s, 121, 13, 17);
      eye(100 + 42 * s, 91, 12, 15);
    }
    oval(ink, 100, 107, 4, 2);
    smile();
  });
  for (const s of sides) {
    const e = group(h, s * 0.621, 0.482, -0.083);
    e.rotation.z = -0.65 * s;
    polygon(e, black, [
      [-0.252, -0.068],
      [-0.381, 0.596],
      [0, 1.27],
      [0.381, 0.596],
      [0.252, -0.068],
    ]);
    polygon(e, fur, [
      [-0.192, 0.019],
      [-0.24, 0.547],
      [-0.059, 0.86],
      [0, 0.73],
      [0.076, 0.871],
      [0.232, 0.55],
      [0.192, 0.019],
    ]).position.z = 0.018;
    a.wave(e, 'z', 0.083, 3, s, -s * 0.26);
  }
  a.wave(h, 'z', 0.095, 2.4, 0.5, 0.18);
  arms(a, a.root, fur, 0.389, 0.775, 0.135, 1.207, 0.306, 0.122);
  for (let i = -1; i < 2; i++) cone(a.root, black, i * 0.146, 0.79, 0.445, 0.135, 0.391, PI + i * 0.31);
  const t = group(a.root, 0.305, 0.345, -0.285);
  polygon(t, black, [
    [0, 0.052],
    [0.44, 0.29],
    [0.58, 0.082],
    [0.9, 0.29],
    [1.03, 0.03],
    [0.51, -0.145],
    [0.386, 0.083],
    [0.083, -0.023],
  ]);
  a.wave(t, 'z', 0.121, 3.6, 1, 0.47);
}
function dragon(a, sh) {
  const col = sh ? '#555362' : '#f08c29',
    skin = sh ? '#fcdba7' : '#ffe3a1',
    wing = sh ? '#872338' : '#13748a';
  bean(a.root, col, 0, 1.095, 0, 0.88, 1.087, 0.838, 0.223);
  bean(a.root, skin, 0, 0.969, 0.326, 0.768, 0.962, 0.579, 0.15);
  tube(a.root, col, 0.373, [
    [0, 1.511, 0.029],
    [0, 2.147, 0.032],
    [0, 2.678, 0.368],
  ]);
  const h = group(a.root, 0, 2.838, 0.52);
  face(a, h, col, 0, 0, 0.581, 0.548, 0.61, ({ eye, path }) => {
    for (const s of sides) {
      eye(100 + 52 * s, 92, 14, 23, '#00899e');
      path(ink, s > 0 ? 'M131 82 L177 53' : 'M69 82 L23 53', 4);
    }
  });
  ball(h, col, 0, -0.231, 0.49, 0.497, 0.266, 0.554);
  ball(h, '#762934', 0, -0.324, 0.532, 0.404, 0.157, 0.533);
  ball(h, col, 0, -0.437, 0.46, 0.442, 0.179, 0.529);
  for (const s of sides) {
    ball(h, ink, s * 0.148, -0.126, 0.964, 0.034, 0.026, 0.044);
    cone(h, col, s * 0.291, 0.487, -0.254, 0.141, 0.568, -s * 0.19).rotation.x = -0.44;
    cone(h, white, s * 0.28, -0.376, 0.904, 0.055, 0.185, PI);
    bean(a.root, col, s * 0.796, 0.637, 0.014, 0.407, 0.614, 0.514);
    ball(a.root, col, s * 0.825, 0.213, 0.342, 0.417, 0.217, 0.587);
    for (let i = -1; i <= 1; i++)
      cone(
        a.root,
        white,
        s * 0.825 + 0.213 * i,
        0.178,
        0.892 - 0.058 * Math.abs(i),
        0.113,
        0.287,
      ).rotation.x = 1.746;
    const w = group(a.root, 0.394 * s, 1.616, -0.386);
    w.scale.x = s;
    const border = [
      [0, 0],
      [0.46, 1.292],
      [1.243, 2.102],
      [1.274, 1.779],
      [1.912, 1.35],
      [2.304, 0.152],
      [1.557, 0.517],
      [1.157, 0.114],
      [0.658, 0.421],
    ];
    polygon(w, col, border, 0.114);
    polygon(
      w,
      wing,
      [
        [0.07, 0.132],
        [0.526, 1.24],
        [1.166, 1.878],
        [1.21, 1.69],
        [1.83, 1.25],
        [2.141, 0.343],
        [1.565, 0.658],
        [1.153, 0.255],
        [0.661, 0.541],
      ],
      0.032,
    ).position.z = 0.075;
    w.rotation.y = s * 0.492;
    a.wave(w, 'y', s * 0.236, 2.5, 0.84, -s * 0.439);
  }
  for (const s of sides) {
    const arm = group(a.root, s * 0.611, 1.616, 0.26);
    arm.rotation.z = 0.98 * s;
    arm.rotation.x = -0.615;
    bean(arm, col, 0, -0.36, 0, 0.171, 0.534, 0.175);
    ball(arm, col, 0, -0.849, 0, 0.162, 0.165, 0.175);
    for (let i = -1; i < 2; i++) cone(arm, white, i * 0.099, -1.001, 0.039, 0.058, 0.173, PI + i * 0.17);
    a.wave(arm, 'z', 0.183, 2, 0.187, s * 0.894);
  }
  a.wave(h, 'y', 0.12, 1.7, 0.84, 0.325);
  const t = group(a.root, 0.377, 0.69, -0.67);
  tube(t, col, 0.18, [
    [0, 0, 0],
    [0.47, -0.39, -0.631],
    [1.35, -0.395, -0.873],
    [1.764, 0.417, -0.805],
  ]);
  const fire = group(t, 1.765, 0.536, -0.796);
  bean(fire, '#ff5411', 0, 0.104, 0, 0.217, 0.443, 0.248, 0.456);
  bean(fire, '#ffce11', 0, 0, 0.098, 0.184, 0.312, 0.186, 0.581);
  a.wave(fire, 'z', 0.19, 10, 0.09, 0.34);
  a.wave(t, 'z', 0.074, 2.236, 0.2, 0.174);
  a.yaw = -0.344;
}

const models = new Map([
  [143, sleeper],
  [54, duck],
  [151, comet],
  [172, baby],
  [6, dragon],
  [25, mascot],
  [133, fox],
  [1, starters],
  [4, starters],
  [7, starters],
  [39, puff],
  [94, ghost],
  [194, water],
  [50, mole],
  [81, magnet],
  [100, sphere],
  [101, sphere],
  [132, ditto],
]);

export function build(id, shiny) {
  const animations = [];
  const actor = {
    root: new T.Group(),
    textures: [],
    yaw: -0.12,
    wave(node, axis, amount, speed, phase, power) {
      const target = axis === 'lift' ? node.position : node.rotation;
      const key = axis === 'lift' ? 'y' : axis;
      const start = target[key];
      animations.push((t, jump) => {
        target[key] = start + Math.sin(t * speed + phase) * amount + jump * power;
      });
    },
    update(t, jump) {
      for (const fn of animations) fn(t, jump);
      actor.blink?.((t + 1.1) % 3.6 < 0.126 || (t + 0.78) % 10.8 < 0.093);
    },
  };
  models.get(id)(actor, shiny, id);
  return actor;
}
