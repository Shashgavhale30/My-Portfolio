import { useEffect, useRef, useState, useCallback } from "react";
import { resumeData, TOWN_STOPS } from "../data/resumeData";
import { arcadeSfx } from "../game/soundEffects";
import Contact from "../pages/Contact";

const WORLD_MIN_X = 160;
const WORLD_MAX_X = 6360;
const FOCAL = 480;
const CAM_Y = 148;
const CAM_Z = -430;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r1 = (a >> 16) & 255;
  const g1 = (a >> 8) & 255;
  const b1 = a & 255;
  const r2 = (b >> 16) & 255;
  const g2 = (b >> 8) & 255;
  const b2 = b & 255;
  const r = Math.round(lerp(r1, r2, t));
  const g = Math.round(lerp(g1, g2, t));
  const bl = Math.round(lerp(b1, b2, t));
  return `rgb(${r}, ${g}, ${bl})`;
}

function getSkyColors(progress) {
  const stops = [
    { p: 0.0, top: "#151238", bot: "#fb7185" },
    { p: 0.33, top: "#0c4a6e", bot: "#38bdf8" },
    { p: 0.68, top: "#3b0764", bot: "#fb923c" },
    { p: 1.0, top: "#06081a", bot: "#2e1065" },
  ];
  for (let i = 0; i < stops.length - 1; i += 1) {
    if (progress <= stops[i + 1].p) {
      const localT = (progress - stops[i].p) / (stops[i + 1].p - stops[i].p);
      return {
        top: lerpColor(stops[i].top, stops[i + 1].top, localT),
        bot: lerpColor(stops[i].bot, stops[i + 1].bot, localT),
      };
    }
  }
  return { top: "#06081a", bot: "#2e1065" };
}

const FLOATING_SKILLS = [
  { x: 960, label: "React.js", color: "#00F5D4" },
  { x: 1120, label: "Node.js", color: "#80ED99" },
  { x: 1260, label: "Terraform", color: "#FF6B6B" },
  { x: 2480, label: "Workers KV", color: "#FF9F1C" },
  { x: 3250, label: "MCP / AI", color: "#C77DFF" },
  { x: 3980, label: "React Native", color: "#4CC9F0" },
  { x: 5450, label: "SIH 2025 🏆", color: "#FFD166" },
];

function TownTour({
  visitedIds,
  onVisitStop,
  onOpenDossier,
}) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const rafRef = useRef(null);

  const [activeStop, setActiveStop] = useState(TOWN_STOPS[0]);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [autoCruise, setAutoCruise] = useState(false);
  const [muted, setMuted] = useState(true);
  const [cardCollapsed, setCardCollapsed] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0 });
  const billboardImgsRef = useRef({});

  useEffect(() => {
    const sources = {
      origin: resumeData.photos.profile,
      trophies: resumeData.photos.sihAward,
      "proj-vriksha": resumeData.photos.jitStartup,
    };
    Object.entries(sources).forEach(([key, src]) => {
      const img = new Image();
      img.src = src;
      billboardImgsRef.current[key] = img;
    });
  }, []);

  const simRef = useRef({
    playerX: TOWN_STOPS[0].x,
    camX: TOWN_STOPS[0].x,
    vx: 0,
    targetX: null,
    facing: 1,
    walkPhase: 0,
    keys: { left: false, right: false },
    dragging: false,
    lastPointerX: 0,
    dragVelocity: 0,
    autoCruise: false,
    activeStopId: TOWN_STOPS[0].id,
    clouds: Array.from({ length: 14 }, (_, i) => ({
      x: i * 520 + (i % 3) * 90,
      y: 65 + (i % 4) * 36,
      w: 110 + (i % 3) * 45,
      speed: 7 + (i % 3) * 4,
    })),
    stars: Array.from({ length: 65 }, (_, i) => ({
      x: ((i * 197) % 1000) / 1000,
      y: ((i * 113) % 450) / 1000,
      r: 1 + (i % 3) * 0.75,
      twinkle: i * 0.9,
    })),
    sparkles: [],
  });

  useEffect(() => {
    arcadeSfx.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    simRef.current.autoCruise = autoCruise;
  }, [autoCruise]);

  useEffect(() => {
    onVisitStop(TOWN_STOPS[0].id);
  }, [onVisitStop]);

  const glideToStop = useCallback((stop) => {
    setHasInteracted(true);
    setAutoCruise(false);
    setCardCollapsed(false);
    simRef.current.targetX = stop.x;
    simRef.current.vx = 0;
  }, []);

  // Trackpad two-finger slide & mouse wheel horizontal movement
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;

    const onWheel = (e) => {
      if (e.target.closest(".town-card-body")) return;

      e.preventDefault();
      setHasInteracted(true);
      setAutoCruise(false);
      const sim = simRef.current;
      sim.targetX = null;

      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      sim.vx += delta * 2.8;
      sim.vx = clamp(sim.vx, -1250, 1250);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Keyboard arrows / A & D
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        setHasInteracted(true);
        setAutoCruise(false);
        simRef.current.targetX = null;
        simRef.current.keys.right = true;
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        setHasInteracted(true);
        setAutoCruise(false);
        simRef.current.targetX = null;
        simRef.current.keys.left = true;
      }
    };
    const onKeyUp = (e) => {
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        simRef.current.keys.right = false;
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        simRef.current.keys.left = false;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  // Touch / Pointer swipe-drag across screen + subtle 3D card tilt
  const handlePointerDown = (e) => {
    if (
      e.target.closest(".town-hud") ||
      e.target.closest(".town-popup-card") ||
      e.target.closest(".town-bottom-bar")
    ) {
      return;
    }
    const sim = simRef.current;
    sim.dragging = true;
    sim.lastPointerX = e.clientX;
    sim.dragVelocity = 0;
    sim.targetX = null;
    setHasInteracted(true);
    setAutoCruise(false);
  };

  const handlePointerMove = (e) => {
    const sim = simRef.current;
    // Update subtle 3D card tilt based on cursor position
    if (stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const nx = (e.clientX - rect.width * 0.5) / (rect.width * 0.5);
      const ny = (e.clientY - rect.height * 0.5) / (rect.height * 0.5);
      setCardTilt({
        rx: clamp(-ny * 4.5, -5, 5),
        ry: clamp(nx * 5.5, -6, 6),
      });
    }

    if (!sim.dragging) return;
    const dx = e.clientX - sim.lastPointerX;
    sim.lastPointerX = e.clientX;
    const step = -dx * 1.45;
    sim.playerX = clamp(sim.playerX + step, WORLD_MIN_X, WORLD_MAX_X);
    sim.dragVelocity = step * 35;
    if (Math.abs(step) > 0.5) {
      sim.facing = step > 0 ? 1 : -1;
      sim.walkPhase += Math.abs(step) * 0.08;
    }
  };

  const handlePointerUp = () => {
    const sim = simRef.current;
    if (!sim.dragging) return;
    sim.dragging = false;
    sim.vx = clamp(sim.dragVelocity, -1100, 1100);
  };

  // True 3D Extruded Building Renderer + Diorama Loop
  useEffect(() => {
    let lastTime = performance.now();
    let uiTick = 0;

    const project = (wx, wy, wz, W, H, camX) => {
      const dz = Math.max(80, wz - CAM_Z);
      const scale = FOCAL / dz;
      return {
        x: W * 0.5 + (wx - camX) * scale,
        y: H * 0.63 + (CAM_Y - wy) * scale,
        scale,
      };
    };

    const drawQuad = (ctx, pts, fill, stroke = null) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.closePath();
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    };

    const draw3DBuilding = (ctx, stop, W, H, camX, isNear, now) => {
      const cx = stop.x;
      const halfW = stop.buildingType === "tower" ? 86 : 112;
      const zFront = 155;
      const zBack = 295;
      const heightMap = {
        cottage: 165,
        workshop: 185,
        studio: 225,
        tower: 285,
        ailab: 175,
        hub: 215,
        ecopark: 165,
        plaza: 195,
        postoffice: 175,
      };
      const bh = heightMap[stop.buildingType] || 180;

      const paletteMap = {
        cottage: { front: "#1e293b", side: "#0f172a", roof: "#ff5e7e" },
        workshop: { front: "#172554", side: "#0f172a", roof: "#ffd166" },
        studio: { front: "#3b0764", side: "#1e1b4b", roof: "#ff5e7e" },
        tower: { front: "#1e293b", side: "#0f172a", roof: "#ff9f1c" },
        ailab: { front: "#1e1b4b", side: "#090d24", roof: "#c77dff" },
        hub: { front: "#0c4a6e", side: "#082f49", roof: "#4cc9f0" },
        ecopark: { front: "#064e3b", side: "#022c22", roof: "#80ed99" },
        plaza: { front: "#2e1065", side: "#1e1b4b", roof: "#ffd166" },
        postoffice: { front: "#0f172a", side: "#020617", roof: "#00f5d4" },
      };
      const pal = paletteMap[stop.buildingType] || paletteMap.cottage;

      // 8 corners of the 3D extruded building box
      const fBL = project(cx - halfW, 0, zFront, W, H, camX);
      const fBR = project(cx + halfW, 0, zFront, W, H, camX);
      const fTR = project(cx + halfW, bh, zFront, W, H, camX);
      const fTL = project(cx - halfW, bh, zFront, W, H, camX);

      const bBL = project(cx - halfW, 0, zBack, W, H, camX);
      const bBR = project(cx + halfW, 0, zBack, W, H, camX);
      const bTR = project(cx + halfW, bh, zBack, W, H, camX);
      const bTL = project(cx - halfW, bh, zBack, W, H, camX);

      // Ambient 3D spotlight halo behind active building
      if (isNear) {
        const centerP = project(cx, bh * 0.55, zFront, W, H, camX);
        const halo = ctx.createRadialGradient(
          centerP.x,
          centerP.y,
          10,
          centerP.x,
          centerP.y,
          190 * centerP.scale
        );
        halo.addColorStop(0, `${stop.accent}55`);
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(centerP.x, centerP.y, 190 * centerP.scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw visible 3D side wall depending on camera X relative to building
      if (camX > cx - halfW) {
        // Right of building center -> left side wall is visible? Wait: if camX < cx, left wall visible!
      }
      if (cx > camX - halfW * 0.5) {
        drawQuad(ctx, [bBL, fBL, fTL, bTL], pal.side, `${stop.accent}44`);
      }
      if (cx < camX + halfW * 0.5) {
        drawQuad(ctx, [fBR, bBR, bTR, fTR], pal.side, `${stop.accent}44`);
      }

      // Draw 3D Roof top
      drawQuad(ctx, [fTL, fTR, bTR, bTL], pal.roof, "#ffffff33");

      // If cottage or plaza, add a 3D pitched roof pyramid!
      if (stop.buildingType === "cottage" || stop.buildingType === "plaza") {
        const peakF = project(cx, bh + 62, (zFront + zBack) * 0.5, W, H, camX);
        ctx.fillStyle = stop.buildingType === "cottage" ? "#fb7185" : "#fbbf24";
        ctx.beginPath();
        ctx.moveTo(fTL.x, fTL.y);
        ctx.lineTo(fTR.x, fTR.y);
        ctx.lineTo(peakF.x, peakF.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.stroke();
      }

      // Front Facade
      drawQuad(
        ctx,
        [fBL, fBR, fTR, fTL],
        pal.front,
        isNear ? stop.accent : "rgba(255,255,255,0.22)"
      );

      // Windows on front face
      const fw = fBR.x - fBL.x;
      const fh = fBL.y - fTR.y;
      if (fw > 24 && fh > 24) {
        const cols = 3;
        const rows = stop.buildingType === "tower" ? 4 : 2;
        for (let r = 0; r < rows; r += 1) {
          for (let c = 0; c < cols; c += 1) {
            const wx = fBL.x + fw * (0.16 + c * 0.27);
            const wy = fTR.y + fh * (0.2 + r * (0.55 / rows));
            ctx.fillStyle = isNear ? stop.accent : "rgba(148, 163, 184, 0.35)";
            ctx.fillRect(wx, wy, fw * 0.14, fh * 0.1);
          }
        }

        // Door
        ctx.fillStyle = isNear ? "#ffd166" : "#090d24";
        ctx.fillRect(fBL.x + fw * 0.4, fBL.y - fh * 0.24, fw * 0.2, fh * 0.24);

        // Glowing 3D Neon Marquee Sign on Building Front
        ctx.fillStyle = "#090d24";
        ctx.fillRect(fBL.x + fw * 0.08, fTR.y + fh * 0.04, fw * 0.84, fh * 0.13);
        ctx.strokeStyle = stop.accent;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(fBL.x + fw * 0.08, fTR.y + fh * 0.04, fw * 0.84, fh * 0.13);
        ctx.fillStyle = stop.accent;
        ctx.font = `800 ${clamp(Math.floor(fw * 0.08), 8, 13)}px monospace`;
        ctx.textAlign = "center";
        ctx.fillText(stop.shortLabel.toUpperCase(), fBL.x + fw * 0.5, fTR.y + fh * 0.125);
      }

      // Roadside 3D Photo Billboard if present
      const bImg = billboardImgsRef.current[stop.id];
      if (bImg && bImg.complete && bImg.naturalWidth > 0) {
        const bL = project(cx + halfW + 25, 0, zFront - 15, W, H, camX);
        const bR = project(cx + halfW + 135, 108, zFront - 15, W, H, camX);
        const bw = bR.x - bL.x;
        const bh2 = bL.y - bR.y;
        if (bw > 18) {
          ctx.fillStyle = "#475569";
          ctx.fillRect(bL.x + bw * 0.2, bL.y - bh2 * 0.35, 4, bh2 * 0.35);
          ctx.fillRect(bL.x + bw * 0.78, bL.y - bh2 * 0.35, 4, bh2 * 0.35);
          ctx.fillStyle = "#090d24";
          ctx.fillRect(bL.x - 3, bR.y - 3, bw + 6, bh2 * 0.72 + 6);
          ctx.drawImage(bImg, bL.x, bR.y, bw, bh2 * 0.72);
          ctx.strokeStyle = stop.accent;
          ctx.lineWidth = 2;
          ctx.strokeRect(bL.x - 3, bR.y - 3, bw + 6, bh2 * 0.72 + 6);
        }
      }
    };

    const drawLoop = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const sim = simRef.current;
      const canvas = canvasRef.current;

      // Update motion
      if (!sim.dragging) {
        if (sim.targetX !== null) {
          const diff = sim.targetX - sim.playerX;
          if (Math.abs(diff) < 3) {
            sim.playerX = sim.targetX;
            sim.targetX = null;
            sim.vx = 0;
          } else {
            const step = clamp(diff * 5.6, -1040, 1040);
            sim.playerX += step * dt;
            sim.facing = step >= 0 ? 1 : -1;
            sim.walkPhase += Math.abs(step) * dt * 0.045;
          }
        } else if (sim.autoCruise) {
          sim.vx = 230;
          sim.playerX += sim.vx * dt;
          if (sim.playerX >= WORLD_MAX_X) {
            sim.playerX = WORLD_MAX_X;
            setAutoCruise(false);
          }
          sim.facing = 1;
          sim.walkPhase += Math.abs(sim.vx) * dt * 0.045;
        } else {
          if (sim.keys.right) sim.vx += 2400 * dt;
          if (sim.keys.left) sim.vx -= 2400 * dt;

          sim.vx = clamp(sim.vx, -1250, 1250);
          sim.playerX += sim.vx * dt;
          sim.vx *= Math.pow(0.015, dt);
          if (Math.abs(sim.vx) < 4) sim.vx = 0;

          if (sim.playerX <= WORLD_MIN_X) {
            sim.playerX = WORLD_MIN_X;
            sim.vx = 0;
          } else if (sim.playerX >= WORLD_MAX_X) {
            sim.playerX = WORLD_MAX_X;
            sim.vx = 0;
          }

          if (Math.abs(sim.vx) > 8) {
            sim.facing = sim.vx > 0 ? 1 : -1;
            sim.walkPhase += Math.abs(sim.vx) * dt * 0.045;
            if (Math.random() < 0.28) {
              sim.sparkles.push({
                x: sim.playerX - sim.facing * 12,
                y: 8,
                vy: 28 + Math.random() * 45,
                life: 0.45,
                color: "#00f5d4",
              });
            }
          }
        }
      }

      sim.camX = lerp(sim.camX, sim.playerX, Math.min(1, dt * 7.5));

      // Detect nearest town stop
      let nearest = TOWN_STOPS[0];
      let bestDist = Infinity;
      for (let i = 0; i < TOWN_STOPS.length; i += 1) {
        const d = Math.abs(sim.playerX - TOWN_STOPS[i].x);
        if (d < bestDist) {
          bestDist = d;
          nearest = TOWN_STOPS[i];
        }
      }

      if (nearest.id !== sim.activeStopId) {
        sim.activeStopId = nearest.id;
        setActiveStop(nearest);
        onVisitStop(nearest.id);
        arcadeSfx.playCoin(3);
      }

      uiTick += dt;
      if (uiTick >= 0.06) {
        uiTick = 0;
        const pct = ((sim.playerX - WORLD_MIN_X) / (WORLD_MAX_X - WORLD_MIN_X)) * 100;
        setProgressPct(clamp(pct, 0, 100));
      }

      // Render 3D Perspective Town
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        const W = Math.max(320, Math.floor(rect.width));
        const H = Math.max(320, Math.floor(rect.height));
        if (canvas.width !== Math.floor(W * dpr) || canvas.height !== Math.floor(H * dpr)) {
          canvas.width = Math.floor(W * dpr);
          canvas.height = Math.floor(H * dpr);
        }

        const ctx = canvas.getContext("2d");
        ctx.save();
        ctx.scale(dpr, dpr);

        const worldProgress = clamp((sim.playerX - WORLD_MIN_X) / (WORLD_MAX_X - WORLD_MIN_X), 0, 1);
        const sky = getSkyColors(worldProgress);
        const horizonY = Math.floor(H * 0.64);

        // Sky
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, sky.top);
        skyGrad.addColorStop(1, sky.bot);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, W, horizonY);

        // Stars
        const starAlpha = clamp((worldProgress - 0.5) * 2, 0, 0.92);
        if (starAlpha > 0.02) {
          sim.stars.forEach((st) => {
            const pulse = 0.5 + 0.5 * Math.sin(now * 0.003 + st.twinkle);
            ctx.fillStyle = `rgba(255,255,255,${starAlpha * pulse})`;
            ctx.beginPath();
            ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        // Parallax Hills & Clouds
        sim.clouds.forEach((cl) => {
          cl.x += cl.speed * dt;
          const sx = ((cl.x - sim.camX * 0.16) % (W + 300)) - 120;
          ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
          ctx.beginPath();
          ctx.roundRect(sx, cl.y, cl.w, 24, 12);
          ctx.fill();
        });

        ctx.fillStyle = "rgba(15, 23, 42, 0.34)";
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        for (let x = 0; x <= W + 40; x += 40) {
          const hill = Math.sin((x + sim.camX * 0.22) * 0.004) * 36 + Math.cos((x + sim.camX * 0.22) * 0.009) * 18;
          ctx.lineTo(x, horizonY - 62 - hill);
        }
        ctx.lineTo(W, horizonY);
        ctx.closePath();
        ctx.fill();

        // 3D Ground Plane (sidewalk + street)
        const gGrad = ctx.createLinearGradient(0, horizonY, 0, H);
        gGrad.addColorStop(0, "#1e293b");
        gGrad.addColorStop(0.28, "#0f172a");
        gGrad.addColorStop(1, "#050711");
        ctx.fillStyle = gGrad;
        ctx.fillRect(0, horizonY, W, H - horizonY);

        // Perspective 3D Sidewalk Tiles & Curb Lines
        const curbTop = project(sim.camX, 0, 155, W, H, sim.camX).y;
        const curbBot = project(sim.camX, 0, -25, W, H, sim.camX).y;
        ctx.fillStyle = "#293548";
        ctx.fillRect(0, curbTop, W, curbBot - curbTop);
        ctx.strokeStyle = "rgba(0, 245, 212, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, curbBot);
        ctx.lineTo(W, curbBot);
        ctx.stroke();

        // Perspective grid lines converging toward camera X
        const tileStep = 140;
        const firstTile = Math.floor((sim.camX - 1600) / tileStep) * tileStep;
        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.lineWidth = 1.5;
        for (let wx = firstTile; wx < sim.camX + 1600; wx += tileStep) {
          const pFar = project(wx, 0, 295, W, H, sim.camX);
          const pNear = project(wx, 0, -140, W, H, sim.camX);
          ctx.beginPath();
          ctx.moveTo(pFar.x, pFar.y);
          ctx.lineTo(pNear.x, pNear.y);
          ctx.stroke();
        }

        // Depth-sort 3D buildings from edges inward so overlapping 3D sides layer cleanly
        const sortedStops = [...TOWN_STOPS].sort(
          (a, b) => Math.abs(b.x - sim.camX) - Math.abs(a.x - sim.camX)
        );
        sortedStops.forEach((stop) => {
          if (Math.abs(stop.x - sim.camX) > 1350) return;
          const isNear = Math.abs(sim.playerX - stop.x) < 230;
          draw3DBuilding(ctx, stop, W, H, sim.camX, isNear, now);
        });

        // Floating 3D Holographic Skill Orbs along the skyline
        FLOATING_SKILLS.forEach((sk, idx) => {
          if (Math.abs(sk.x - sim.camX) > 1100) return;
          const floatY = 235 + Math.sin(now * 0.003 + idx) * 14;
          const p = project(sk.x, floatY, 130, W, H, sim.camX);
          ctx.save();
          ctx.fillStyle = "rgba(9, 13, 36, 0.85)";
          ctx.strokeStyle = sk.color;
          ctx.lineWidth = 2;
          ctx.shadowColor = sk.color;
          ctx.shadowBlur = 14;
          const pillW = Math.max(76, 94 * p.scale);
          const pillH = Math.max(24, 30 * p.scale);
          ctx.beginPath();
          ctx.roundRect(p.x - pillW / 2, p.y - pillH / 2, pillW, pillH, 999);
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.fillStyle = sk.color;
          ctx.font = `800 ${clamp(Math.floor(11 * p.scale), 9, 13)}px monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(sk.label, p.x, p.y);
          ctx.restore();
        });

        // Foreground Sparkles
        for (let i = sim.sparkles.length - 1; i >= 0; i -= 1) {
          const sp = sim.sparkles[i];
          sp.life -= dt;
          if (sp.life <= 0) {
            sim.sparkles.splice(i, 1);
            continue;
          }
          sp.y += sp.vy * dt;
          const pp = project(sp.x, sp.y, 45, W, H, sim.camX);
          ctx.fillStyle = sp.color;
          ctx.globalAlpha = sp.life * 2;
          ctx.beginPath();
          ctx.arc(pp.x, pp.y, 3.8 * pp.scale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Draw Shashwati in 3D Foreground Sidewalk (wz = 45)
        const charP = project(sim.playerX, 0, 45, W, H, sim.camX);
        const s = charP.scale;
        const moving =
          Math.abs(sim.vx) > 12 ||
          sim.keys.left ||
          sim.keys.right ||
          sim.targetX !== null ||
          sim.dragging;
        const bob = moving ? Math.abs(Math.sin(sim.walkPhase)) * 5 * s : Math.sin(now * 0.004) * 2 * s;
        const stride = moving ? Math.sin(sim.walkPhase) * 14 * s : 0;

        ctx.save();
        ctx.translate(charP.x, charP.y - bob);
        ctx.scale(sim.facing, 1);

        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.beginPath();
        ctx.ellipse(0, bob, 22 * s, 7 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 7 * s;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-4 * s, -22 * s);
        ctx.lineTo(-4 * s + stride, -3 * s);
        ctx.moveTo(4 * s, -22 * s);
        ctx.lineTo(4 * s - stride, -3 * s);
        ctx.stroke();

        ctx.fillStyle = "#00f5d4";
        ctx.fillRect(-8 * s + stride, -5 * s, 12 * s, 5 * s);
        ctx.fillRect(0 - stride, -5 * s, 12 * s, 5 * s);

        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.roundRect(-16 * s, -54 * s, 12 * s, 28 * s, 5 * s);
        ctx.fill();

        ctx.fillStyle = "#ff5e7e";
        ctx.beginPath();
        ctx.roundRect(-11 * s, -56 * s, 22 * s, 34 * s, 8 * s);
        ctx.fill();

        ctx.strokeStyle = "#ff8fa3";
        ctx.lineWidth = 6 * s;
        ctx.beginPath();
        ctx.moveTo(0, -50 * s);
        ctx.lineTo(-stride * 0.7, -30 * s);
        ctx.stroke();

        ctx.fillStyle = "#f1c27d";
        ctx.beginPath();
        ctx.arc(1 * s, -69 * s, 12 * s, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(0, -72 * s, 13 * s, Math.PI * 0.85, Math.PI * 2.05);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-12 * s, -67 * s + bob * 0.3, 6 * s, 9 * s, 0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#00f5d4";
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.arc(1 * s, -70 * s, 14 * s, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();

        ctx.restore();
        ctx.restore();
      }

      rafRef.current = requestAnimationFrame(drawLoop);
    };

    rafRef.current = requestAnimationFrame(drawLoop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [onVisitStop]);

  const activeProject = activeStop.projectId
    ? resumeData.projects.find((p) => p.id === activeStop.projectId)
    : null;

  return (
    <div
      ref={stageRef}
      className="town-stage"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      <canvas ref={canvasRef} className="town-canvas" />

      {/* TOP BAR & CLICKABLE TOWN MAP */}
      <header className="town-hud">
        <div className="hud-brand">
          <img
            src={resumeData.photos.profile}
            alt={resumeData.name}
            className="hud-avatar-img"
            onClick={() =>
              setLightboxPhoto({
                src: resumeData.photos.profile,
                caption: "Shashwati Gavhale • Smart India Hackathon",
              })
            }
          />
          <div>
            <div className="hud-name">{resumeData.name.toUpperCase()}</div>
            <div className="hud-zone-label">
              {activeStop.icon} {activeStop.buildingName}
            </div>
          </div>
        </div>

        <nav className="town-map-bar" aria-label="Town Stops">
          {TOWN_STOPS.map((stop) => {
            const visited = visitedIds.includes(stop.id);
            const isCurrent = activeStop.id === stop.id;
            return (
              <button
                key={stop.id}
                type="button"
                className={`map-pill ${isCurrent ? "current" : ""} ${visited ? "visited" : ""}`}
                onClick={() => glideToStop(stop)}
              >
                <span>{stop.icon}</span>
                <span>{stop.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        <div className="hud-actions">
          <button
            type="button"
            className={`hud-btn ${autoCruise ? "active-cruise" : ""}`}
            onClick={() => {
              setHasInteracted(true);
              setAutoCruise((v) => !v);
            }}
          >
            {autoCruise ? "⏸ Pause Tour" : "🚶 Auto-Tour"}
          </button>
          <button
            type="button"
            className="hud-btn"
            onClick={() => setMuted((m) => !m)}
            title={muted ? "Enable stop chimes" : "Mute chimes"}
          >
            {muted ? "🔇" : "🔊"}
          </button>
          <button
            type="button"
            className="hud-btn dossier-cta"
            onClick={() => onOpenDossier(activeStop.dossierTab)}
          >
            📄 Full Resume ({visitedIds.length}/{TOWN_STOPS.length})
          </button>
        </div>
      </header>

      {/* CENTERPIECE 3D POP-UP SPOTLIGHT CARD (FOCUS ON SKILLS & INFO) */}
      <div className="popup-stage-wrap">
        <aside
          key={activeStop.id}
          className={`town-popup-card ${cardCollapsed ? "collapsed" : ""}`}
          style={{
            transform: `perspective(1400px) rotateX(${cardTilt.rx}deg) rotateY(${cardTilt.ry}deg)`,
            boxShadow: `0 28px 80px rgba(0, 0, 0, 0.65), 0 0 36px ${activeStop.accent}28`,
          }}
        >
          <div className="town-card-header" style={{ borderTopColor: activeStop.accent }}>
            <div>
              <span className="stop-badge" style={{ color: activeStop.accent }}>
                {activeStop.badge}
              </span>
              <h2>
                {activeStop.icon} {activeStop.buildingName}
              </h2>
            </div>
            <button
              type="button"
              className="collapse-btn"
              onClick={() => setCardCollapsed((c) => !c)}
            >
              {cardCollapsed ? "✨ Expand Info" : "👁 View 3D Town"}
            </button>
          </div>

          {!cardCollapsed && (
            <div className="town-card-body">
              {activeStop.id === "origin" && (
                <div>
                  <div className="profile-banner-row">
                    <img
                      src={resumeData.photos.profile}
                      alt="Shashwati Gavhale"
                      className="card-thumb-portrait"
                      onClick={() =>
                        setLightboxPhoto({
                          src: resumeData.photos.profile,
                          caption: "Shashwati Gavhale — Smart India Hackathon",
                        })
                      }
                    />
                    <div>
                      <div className="winner-pill">🏆 {resumeData.headlineBadge}</div>
                      <p className="card-role">{resumeData.role}</p>
                    </div>
                  </div>
                  <p className="card-text">{resumeData.summary}</p>

                  {/* Highlight top core skills right on stop 1 too */}
                  <div className="spotlight-skill-strip">
                    {["React.js", "Node.js", "PostgreSQL", "MongoDB", "Terraform", "Cloudflare Workers", "MCP"].map(
                      (s) => (
                        <span key={s} className="spotlight-chip">
                          {s}
                        </span>
                      )
                    )}
                  </div>

                  <div className="card-subbox campus-box">
                    <img
                      src={resumeData.photos.bitCampus}
                      alt="BIT Wardha Campus"
                      className="campus-thumb"
                      onClick={() =>
                        setLightboxPhoto({
                          src: resumeData.photos.bitCampus,
                          caption: "Bajaj Institute of Technology, Wardha",
                        })
                      }
                    />
                    <div>
                      <strong>🎓 {resumeData.education.institute}</strong>
                      <div>
                        {resumeData.education.degree} • CGPA {resumeData.education.cgpa} (
                        {resumeData.education.expected})
                      </div>
                    </div>
                  </div>
                  <div className="card-links-row">
                    <a href={resumeData.links.resume} target="_blank" rel="noreferrer">
                      Resume PDF ↗
                    </a>
                    <a href={resumeData.links.github} target="_blank" rel="noreferrer">
                      GitHub ↗
                    </a>
                    <a href={resumeData.links.linkedin} target="_blank" rel="noreferrer">
                      LinkedIn ↗
                    </a>
                  </div>
                </div>
              )}

              {activeStop.id === "skills" && (
                <div className="town-skills-grid-3d">
                  {resumeData.skillGroups.map((grp) => (
                    <div
                      key={grp.category}
                      className="skill-card-3d"
                      style={{ borderLeft: `3px solid ${grp.color}` }}
                    >
                      <span className="skill-cat" style={{ color: grp.color }}>
                        {grp.category}
                      </span>
                      <div className="skill-chips">
                        {grp.items.map((item) => (
                          <span key={item} className="skill-chip">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeStop.id === "experience" && (
                <div>
                  {resumeData.experience.map((exp, idx) => (
                    <div key={idx}>
                      <div className="exp-head-row">
                        <strong>{exp.role}</strong>
                        <span className="exp-highlight">{exp.highlight}</span>
                      </div>
                      <div className="card-muted">
                        {exp.company} • {exp.duration}
                      </div>
                      <ul className="card-bullets">
                        {exp.points.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {activeProject && (
                <div>
                  <div className="exp-head-row">
                    <span className="proj-tag" style={{ background: activeProject.accent }}>
                      {activeProject.tag}
                    </span>
                    <span className="card-muted">{activeProject.year}</span>
                  </div>
                  <h3 className="proj-card-title">{activeProject.title}</h3>
                  <ul className="card-bullets">
                    {activeProject.points.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                  <div className="proj-stack">
                    {activeProject.stack.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                  <div className="card-links-row" style={{ marginTop: "12px" }}>
                    <a href={activeProject.github} target="_blank" rel="noreferrer">
                      View GitHub Repo ↗
                    </a>
                  </div>
                </div>
              )}

              {activeStop.id === "trophies" && (
                <div>
                  <div className="trophy-mini-list">
                    {resumeData.achievements.map((a, i) => (
                      <div key={i} className="trophy-mini-item" style={{ borderColor: a.color }}>
                        <span style={{ color: a.color }}>🏆 {a.badge}</span>
                        <strong>{a.title}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="photo-strip-grid">
                    {[
                      { src: resumeData.photos.sihAward, caption: "Smart India Hackathon Stage & Trophies" },
                      { src: resumeData.photos.jitStartup, caption: "JIT Startup Hackathon 1st Winner" },
                      { src: resumeData.photos.networkBit, caption: "Network BIT Forum Team" },
                      { src: resumeData.photos.ngo, caption: "Light Wardha NGO Outreach" },
                      { src: resumeData.photos.readersClub, caption: "BIT Reader's Club & Campus" },
                    ].map((item) => (
                      <button
                        key={item.src}
                        type="button"
                        className="photo-tile-btn"
                        onClick={() => setLightboxPhoto(item)}
                      >
                        <img src={item.src} alt={item.caption} />
                        <span>{item.caption}</span>
                      </button>
                    ))}
                  </div>
                  <div className="card-subbox" style={{ marginTop: "10px" }}>
                    <strong>📜 Certifications</strong>
                    <ul className="card-bullets">
                      {resumeData.certifications.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="card-subbox" style={{ marginTop: "10px" }}>
                    <strong>🧭 Leadership</strong>
                    {resumeData.leadership.map((l, i) => (
                      <div key={i} style={{ marginTop: "6px", fontSize: "0.82rem" }}>
                        <strong>{l.role}</strong> ({l.period}) — {l.detail}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeStop.id === "contact" && (
                <div>
                  <p className="card-text" style={{ marginBottom: "10px" }}>
                    📍 {resumeData.location} • 📞 {resumeData.phone} • ✉ {resumeData.email}
                  </p>
                  <Contact />
                </div>
              )}
            </div>
          )}

          <div className="town-card-footer">
            <button
              type="button"
              onClick={() => {
                const idx = TOWN_STOPS.findIndex((s) => s.id === activeStop.id);
                if (idx > 0) glideToStop(TOWN_STOPS[idx - 1]);
              }}
              disabled={activeStop.id === TOWN_STOPS[0].id}
            >
              ← Prev Stop
            </button>
            <span className="progress-readout">{Math.round(progressPct)}% of Town</span>
            <button
              type="button"
              onClick={() => {
                const idx = TOWN_STOPS.findIndex((s) => s.id === activeStop.id);
                if (idx < TOWN_STOPS.length - 1) glideToStop(TOWN_STOPS[idx + 1]);
              }}
              disabled={activeStop.id === TOWN_STOPS[TOWN_STOPS.length - 1].id}
            >
              Next Stop →
            </button>
          </div>
        </aside>
      </div>

      {/* BOTTOM SLIDE GUIDE & STREET PROGRESS LINE */}
      <div className="town-bottom-bar">
        {!hasInteracted && (
          <div className="slide-hint-pill">
            👆 Slide fingers on touchpad / swipe screen / drag or use ⬅ ➡ keys to stroll through town
          </div>
        )}
        <div className="street-progress-track">
          <div className="street-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {/* PHOTO LIGHTBOX MODAL */}
      {lightboxPhoto && (
        <div className="photo-lightbox" onClick={() => setLightboxPhoto(null)}>
          <div className="lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <img src={lightboxPhoto.src} alt={lightboxPhoto.caption} />
            <div className="lightbox-bar">
              <span>{lightboxPhoto.caption}</span>
              <button type="button" onClick={() => setLightboxPhoto(null)}>
                ✕ Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TownTour;
