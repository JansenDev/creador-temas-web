{
  // Un teléfono que dibuja el tema con las mismas reglas que la app, y la página toma sus colores.
  const W = 360, H = 780, TAU = Math.PI * 2;
  const lienzo = document.getElementById("pantalla"), c = lienzo.getContext("2d");
  const mandos = document.getElementById("mandos"), aviso = document.getElementById("aviso"), privada = aviso.textContent;
  c.scale(lienzo.width / W, lienzo.height / H);

  const TEMAS = {
    aurora: { a: "#0b3d4f", b: "#120b2e", colores: ["#00ff9d", "#00c8ff", "#9b5cff"], efecto: "particulas", borde: "giro" },
    noche: { a: "#02030a", b: "#1a2456", colores: ["#ffffff", "#9db8ff", "#ffe3a8"], efecto: "estrellas", borde: "respiracion" },
    neon: { a: "#1a0530", b: "#030308", colores: ["#ff2e9a", "#00e5ff"], efecto: "lluvia", borde: "cometa" },
    atardecer: { a: "#4a1942", b: "#e8623a", colores: ["#ffd166", "#ff7a59", "#ff4d8d"], efecto: "particulas", borde: "giro" },
  };
  const tema = { ...TEMAS.aurora, texto: "", foto: null };

  // Azar fijo, para que las piezas no salten al cambiar de efecto.
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const piezas = Array.from({ length: 70 }, () => Array.from({ length: 5 }, azar));
  const resto = (x) => x - Math.floor(x);
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const tono = (i, alfa) => `rgb(${rgb(tema.colores[i % tema.colores.length]).join(" ")} / ${Math.max(0, Math.min(1, alfa))})`;
  const punto = (x, y, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  };

  const EFECTOS = {
    ninguno() {},
    particulas(t) {
      piezas.forEach((a, i) => {
        const v = resto(a[1] + t * (0.02 + 0.05 * a[2]));
        const x = a[0] * W + Math.sin(t * (0.3 + a[3]) + a[4] * TAU) * 22, y = H * (1.05 - 1.1 * v);
        const r = 1 + 2.6 * a[3] * a[3], alfa = Math.sin(Math.PI * v) * (0.35 + 0.6 * a[4]);
        punto(x, y, r * 4, tono(i, alfa * 0.1));
        punto(x, y, r * 2.2, tono(i, alfa * 0.22));
        punto(x, y, r, tono(i, alfa));
      });
    },
    lluvia(t) {
      c.lineCap = "round";
      piezas.forEach((a, i) => {
        const largo = 14 + 34 * a[2], y = resto(a[1] + t * (0.45 + 0.6 * a[2])) * (H + 2 * largo) - largo;
        const x = a[0] * W * 1.2 - y * 0.08;
        c.lineWidth = 0.8 + 1.1 * a[2];
        c.strokeStyle = tono(i, 0.18 + 0.5 * a[2]);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - largo * 0.08, y + largo);
        c.stroke();
      });
    },
    estrellas(t) {
      piezas.forEach((a, i) => {
        const alfa = 0.55 + 0.4 * Math.sin(t * (0.5 + 1.6 * a[3]) + a[4] * TAU), r = 0.5 + 1.3 * a[2] * a[2];
        const x = resto(a[0] + t * 0.0015 * (0.4 + a[2])) * W, y = a[1] * H;
        if (a[2] > 0.8) punto(x, y, r * 3, tono(i, alfa * 0.15));
        punto(x, y, r, tono(i, alfa));
      });
    },
  };

  const mezcla = (t) => {
    const n = tema.colores.length, k = resto(t) * n, j = Math.floor(k);
    const p = rgb(tema.colores[j % n]), q = rgb(tema.colores[(j + 1) % n]);
    return p.map((v, i) => Math.round(v + (q[i] - v) * (k - j)));
  };
  // Posición angular de puntos repartidos por igual en el perímetro: así la luz no se acelera.
  const vueltas = Array.from({ length: 73 }, (_, i) => {
    let d = (i / 72) * 2 * (W + H), x, y;
    if (d <= H / 2) [x, y] = [W / 2, d];
    else if ((d -= H / 2) <= W) [x, y] = [W / 2 - d, H / 2];
    else if ((d -= W) <= H) [x, y] = [-W / 2, H / 2 - d];
    else if ((d -= H) <= W) [x, y] = [-W / 2 + d, -H / 2];
    else [x, y] = [W / 2, -H / 2 + (d - W)];
    return i === 72 ? 1 : resto(Math.atan2(y, x) / TAU);
  });
  const borde = (t) => {
    const fuerza = tema.borde === "respiracion" ? 0.6 - 0.4 * Math.cos(t * 1.3) : 1;
    const luz = c.createConicGradient(0, W / 2, H / 2);
    vueltas.forEach((pos, i) => {
      const p = i / 72, cola = Math.max(0, 1 - resto(t * 0.27 - p) / 0.45);
      const alfa = fuerza * (tema.borde === "cometa" ? 0.05 + 0.95 * cola * cola : 1);
      luz.addColorStop(pos, `rgb(${mezcla(p - t * (tema.borde === "cometa" ? 0.08 : 0.2)).join(" ")} / ${alfa})`);
    });
    c.strokeStyle = luz;
    for (let i = 9; i >= 0; i--) {
      c.globalAlpha = i ? 0.05 : 1;
      c.lineWidth = 5 + i * i * 0.75;
      c.beginPath();
      c.roundRect(5.5, 5.5, W - 11, H - 11, 42);
      c.stroke();
    }
    c.globalAlpha = 1;
  };

  const letra = (s, y, px, peso) => {
    c.font = `${peso} ${px}px Gabarito, system-ui, sans-serif`;
    c.fillText(s, W / 2, y, W - 50);
  };
  const dibujar = (t) => {
    if (tema.foto) {
      const f = tema.foto, e = Math.max(W / f.width, H / f.height);
      c.drawImage(f, (W - f.width * e) / 2, (H - f.height * e) / 2, f.width * e, f.height * e);
      c.fillStyle = "#0004";
    } else {
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, tema.a);
      g.addColorStop(1, tema.b);
      c.fillStyle = g;
    }
    c.fillRect(0, 0, W, H);
    EFECTOS[tema.efecto](t);
    const d = new Date();
    c.textAlign = "center";
    c.fillStyle = "#fff";
    c.shadowColor = "#000a";
    c.shadowBlur = 12;
    letra(d.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" }), 104, 17, 500);
    letra(`${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`, 184, 84, 600);
    if (tema.texto) letra(tema.texto, 350, 34, 700);
    c.shadowBlur = 0;
    borde(t);
  };

  // Con movimiento reducido se dibuja un cuadro fijo en cada cambio.
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true, pedido = 0;
  const cuadro = (ms) => {
    pedido = 0;
    dibujar(quieto.matches ? 7.3 : ms / 1000);
    if (visible && !quieto.matches) pedir();
  };
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(cuadro); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) pedir(); }).observe(lienzo);
  quieto.addEventListener("change", pedir);
  document.fonts.ready.then(pedir);
  setInterval(pedir, 20000);

  const vestir = () => {
    const r = document.documentElement.style;
    r.setProperty("--a", tema.a);
    r.setProperty("--b", tema.b);
    r.setProperty("--luz", tema.colores[0]);
    pedir();
  };
  const marcar = (grupo, valor) => { mandos.elements[grupo].value = valor; };

  mandos.addEventListener("submit", (e) => e.preventDefault());
  mandos.addEventListener("change", (e) => {
    const { name, value } = e.target;
    if (name === "tema") {
      Object.assign(tema, TEMAS[value], { foto: null });
      marcar("efecto", tema.efecto);
      marcar("borde", tema.borde);
      document.getElementById("foto").value = "";
      aviso.textContent = privada;
    } else if (name === "efecto" || name === "borde") tema[name] = value;
    vestir();
  });
  document.getElementById("texto").addEventListener("input", (e) => { tema.texto = e.target.value.trim(); pedir(); });

  // Igual que en la app: los tonos más presentes de la foto, aclarados para que se vean como luz.
  const hsv = (r, g, b) => {
    const v = Math.max(r, g, b), d = v - Math.min(r, g, b);
    const h = !d ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, v ? d / v : 0, v / 255];
  };
  const hex = (h, s, v) => "#" + [5, 3, 1].map((n) => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, "0");
  }).join("");
  const tonosDe = (img) => {
    const m = new OffscreenCanvas(64, 64).getContext("2d");
    m.drawImage(img, 0, 0, 64, 64);
    const px = m.getImageData(0, 0, 64, 64).data, cubos = Array.from({ length: 24 }, () => [0, 0, 0, 0]);
    for (let i = 0; i < px.length; i += 4) {
      const [h, s, v] = hsv(px[i], px[i + 1], px[i + 2]);
      if (s < 0.15 || v < 0.15) continue;
      const w = s * s * v, q = cubos[Math.floor(h / 15) % 24], a = (h / 360) * TAU;
      q[0] += w; q[1] += w * s; q[2] += w * Math.cos(a); q[3] += w * Math.sin(a);
    }
    const r = [];
    let mayor = 0;
    while (r.length < 4) {
      const i = cubos.reduce((m, q, k) => (q[0] > cubos[m][0] ? k : m), 0), q = cubos[i];
      if (q[0] < 4 || q[0] < mayor * 0.04) break;
      mayor = Math.max(mayor, q[0]);
      r.push([(Math.atan2(q[3], q[2]) / TAU * 360 + 360) % 360, Math.max(0.55, Math.min(1, (q[1] / q[0]) * 1.2))]);
      for (const d of [-1, 0, 1]) cubos[(i + d + 24) % 24] = [0, 0, 0, 0];
    }
    return r;
  };
  document.getElementById("foto").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const img = await createImageBitmap(f, { resizeHeight: 1560, resizeQuality: "high" });
      const t = tonosDe(img);
      tema.foto = img;
      tema.colores = t.length ? t.map(([h, s]) => hex(h, s, 1)) : ["#ffffff", "#b8c4d9"];
      if (t.length === 1) tema.colores.push(hex(t[0][0], t[0][1] * 0.4, 1));
      tema.a = t.length ? hex(t[0][0], 0.7, 0.35) : "#2a2d36";
      tema.b = t.length > 1 ? hex(t[1][0], 0.7, 0.2) : "#101218";
      aviso.textContent = "Listo: el borde y la página usan los colores de tu foto, que no se subió a ningún lado.";
      for (const r of mandos.elements.tema) r.checked = false;
      vestir();
    } catch {
      aviso.textContent = "No se pudo abrir esa imagen. Prueba con una JPG o PNG.";
    }
  });
  marcar("tema", "aurora");
  marcar("efecto", "particulas");
  marcar("borde", "giro");
  vestir();

  // El enlace ya apunta al último release; esto solo añade la versión, la fecha y el tamaño.
  fetch("https://api.github.com/repos/JansenDev/creador-temas-web/releases/latest")
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((r) => {
      const dia = new Date(r.published_at).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" });
      const apk = r.assets.find((a) => a.name === "CreadorDeTemas.apk");
      const peso = apk ? ` Solo ${Math.ceil(apk.size / 1024)} KB.` : "";
      document.getElementById("version").textContent = `Versión ${r.tag_name.replace(/^v/, "")}, del ${dia}.${peso} Gratis. Para Android 9 o posterior.`;
    })
    .catch(() => {});
}
