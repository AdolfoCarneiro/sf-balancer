// Esteiras do mapa. Planta: as esteiras em escala (em metros, com a cor do item).
import { visible, type Camera } from '../../model/map/camera.ts';
import type { BeltPath, Pt, Rect } from '../../model/map/geo.ts';
import { bezierAt } from '../../model/map/cards.ts';
import { BELT } from '../../model/map/sizes.ts';
import type { MapTheme } from './theme.ts';

// Caixa de uma esteira (para saber se ela aparece na tela).
export const boxOf = (pts: Pt[]): Rect => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x: x0 - BELT, y: y0 - BELT, w: x1 - x0 + 2 * BELT, h: y1 - y0 + 2 * BELT };
};

export interface WorldCtx { ctx: CanvasRenderingContext2D; cam: Camera; vw: number; vh: number; th: MapTheme; colors: Record<string, string> }

// Esteiras em escala (o contexto já em metros). cull: pula as que não aparecem.
export function strokeBelts(w: WorldCtx, belts: BeltPath[], cull: boolean): void {
  const { ctx, cam, vw, vh, th, colors } = w, px = (n: number) => n / cam.zoom;
  ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  for (const b of belts) {
    if (b.pts.length < 2 || (cull && !visible(boxOf(b.pts), cam, vw, vh))) continue;
    ctx.beginPath();
    ctx.moveTo(b.pts[0][0], b.pts[0][1]);
    for (let i = 1; i < b.pts.length; i++) ctx.lineTo(b.pts[i][0], b.pts[i][1]);
    ctx.strokeStyle = b.role === 'sink' ? th.sink : colors[b.item] ?? th.flow;
    ctx.lineWidth = Math.max(BELT, px(1.5));
    ctx.setLineDash(b.fluid ? [px(6), px(4)] : []);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

// ---- Montar: esteiras em px de tela (a de cada link vem de linkBezier, em map/cards.ts) ----

// img e rate: o item que anda em cima e quanto passa (0 = esteira parada e vazia; null = sem limite).
export type BeltLook = { color: string; fluid: boolean; short: boolean; selected: boolean; temp?: boolean; img?: HTMLImageElement | null; rate?: number | null };
type Bezier = [Pt, Pt, Pt, Pt];

// Os itens em cima da esteira, como no jogo: todos na mesma velocidade, e mais juntos quanto maior a vazão. O passo em
// px (a 100 %) é o de uma Mk4 cheia (480/min) para baixo; acima disso já é mais de uma linha e fica no mais junto.
const RIDE = 25, GAP_MIN = 34, GAP_MAX = 110, SPEED = 1 / 34;
export const FAR = 0.35;   // escala da Montar abaixo da qual os itens viram o tracejado
export const rideGap = (rate: number | null): number => (rate === null ? GAP_MIN : Math.min(GAP_MAX, Math.max(GAP_MIN, GAP_MIN * 480 / rate)));
function drawRiders(ctx: CanvasRenderingContext2D, bz: Bezier, img: HTMLImageElement, rate: number | null, time: number): void {
  // Distância andada em cada ponto da curva, para os itens andarem na mesma velocidade nas retas e nas curvas.
  const N = 28, xs: number[] = [bz[0][0]], ys: number[] = [bz[0][1]], ds: number[] = [0];
  for (let i = 1; i <= N; i++) {
    const [x, y] = bezierAt(bz, i / N);
    ds.push(ds[i - 1] + Math.hypot(x - xs[i - 1], y - ys[i - 1])); xs.push(x); ys.push(y);
  }
  const gap = rideGap(rate), end = ds[N];
  for (let d = (time * SPEED) % gap, i = 1; d < end; d += gap) {
    while (i < N && ds[i] < d) i++;
    const u = (d - ds[i - 1]) / (ds[i] - ds[i - 1] || 1);
    ctx.drawImage(img, xs[i - 1] + (xs[i] - xs[i - 1]) * u - RIDE / 2, ys[i - 1] + (ys[i] - ys[i - 1]) * u - RIDE / 2 - 1, RIDE, RIDE);
  }
}

// Curva cúbica de a (saindo na direção da) até b (chegando na direção db), como o beltPath do protótipo: as alças
// medem metade da distância no eixo da porta, no mínimo 30 px.
export function beltCurve(a: Pt, da: Pt, b: Pt, db: Pt): Path2D {
  const k = Math.max(30, Math.abs(da[0] !== 0 ? b[0] - a[0] : b[1] - a[1]) * 0.5);
  const p = new Path2D();
  p.moveTo(a[0], a[1]);
  p.bezierCurveTo(a[0] + da[0] * k, a[1] + da[1] * k, b[0] - db[0] * k, b[1] - db[1] * k, b[0], b[1]);
  return p;
}

// Esteira: sombra, os dois trilhos na cor do item e a borracha escura no meio, com os itens andando em cima (bz: a curva
// deles). Sem ícone, sem a curva ou de muito longe (far), o tracejado claro no lugar dos itens. Fluido: o cano, com um fio
// de luz e o tracejado azul por dentro. Com falta na ponta de lá: coral.
export function strokeBelt(ctx: CanvasRenderingContext2D, path: Path2D, look: BeltLook, time: number, th: MapTheme, bz?: Bezier, far = false): void {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const a = ctx.globalAlpha;
  if (look.fluid) {
    ctx.strokeStyle = look.selected ? th.ficsit : th.beltCase; ctx.lineWidth = 17; ctx.stroke(path);
    ctx.strokeStyle = '#2a628f'; ctx.lineWidth = 13; ctx.stroke(path);
    ctx.strokeStyle = '#123752'; ctx.lineWidth = 7; ctx.stroke(path);
    ctx.strokeStyle = look.short ? th.deficit : th.holo; ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]); ctx.lineDashOffset = -time / 40; ctx.stroke(path);
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
    return;
  }
  const wide = !!bz && !!look.img && !far && !look.temp;
  ctx.strokeStyle = look.selected ? th.ficsit : th.beltCase; ctx.lineWidth = wide ? (look.selected ? 24 : 21) : look.selected ? 16 : 12;
  if (look.temp) ctx.globalAlpha = a * 0.8;
  ctx.stroke(path);
  ctx.globalAlpha = a * (look.short || look.temp ? 1 : 0.55);
  ctx.strokeStyle = look.short ? th.deficit : look.temp ? th.lineHi : look.color; ctx.lineWidth = wide ? 18 : 10; ctx.lineCap = 'butt';
  ctx.stroke(path);
  ctx.globalAlpha = a;
  if (bz && look.img && !far && !look.temp) {
    ctx.strokeStyle = th.beltRubber; ctx.lineWidth = 14; ctx.stroke(path);
    if (look.rate !== 0) drawRiders(ctx, bz, look.img, look.rate ?? null, time);
    return;
  }
  ctx.strokeStyle = look.temp ? th.ficsit : look.short ? th.deficitInk : th.ink; ctx.lineWidth = 3;
  ctx.setLineDash([5, 7]); ctx.lineDashOffset = -time / 40;
  ctx.stroke(path);
  ctx.setLineDash([]); ctx.lineDashOffset = 0;
}

// Leques da Planta: de cada porta até cada fileira daquele item (o manifold), finos e na cor do item.
export function drawFans(ctx: CanvasRenderingContext2D, ports: { x: number; y: number; dir: Pt; lanes: Pt[]; item: string }[], colors: Record<string, string>, th: MapTheme): void {
  ctx.lineWidth = 2; ctx.lineCap = 'butt';
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * 0.75;
  for (const p of ports) {
    if (!p.lanes.length) continue;
    ctx.strokeStyle = colors[p.item] ?? th.flow;
    ctx.beginPath();
    const horiz = p.dir[0] !== 0;
    for (const [lx, ly] of p.lanes) {
      ctx.moveTo(p.x, p.y);
      if (horiz) { const mx = (p.x + lx) / 2; ctx.bezierCurveTo(mx, p.y, mx, ly, lx, ly); }
      else { const my = (p.y + ly) / 2; ctx.bezierCurveTo(p.x, my, lx, my, lx, ly); }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = a;
}
