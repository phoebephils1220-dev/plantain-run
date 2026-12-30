import type { Address } from "viem";
import { BusFront } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PlantainRun3787Abi, PlantainRun3787Address } from "../contracts";
import { chain, publicClient } from "../lib/chain";
import { G, P, T, gd, same, who, type Ctx, type Product, type View } from "../studio/kit";

const address = PlantainRun3787Address[chain.id];
const load = (user: Address) => publicClient.readContract({ address: address!, abi: PlantainRun3787Abi, functionName: "look", args: [user], authorizationList: undefined });
type Data = Awaited<ReturnType<typeof load>>;
const sample: Data = { time: T, runs: 640n, best: 482n, shields: 2n, takings: G(300), board: [{ who: P(2), best: 1240n }, { who: P(3), best: 910n }, { who: P(1), best: 482n }] };

function Road({ shields, save }: { shields: number; save: (score: number, used: number, after: () => void) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), jump = useRef(() => {}), have = useRef(shields);
  const [run, setRun] = useState(0), [over, setOver] = useState<{ score: number; used: number }>();
  useEffect(() => { have.current = shields; }, [shields]);
  useEffect(() => {
    const el = canvas.current, g = el?.getContext("2d");
    if (!el || !g) return;
    const scale = Math.min(2, devicePixelRatio || 1);
    el.width = 640 * scale; el.height = 400 * scale; g.scale(scale, scale);
    let y = 0, up = 0, jumps = 0, far = 0, last = 0, used = 0, safe = 0, frame = 0, next = 520;
    let holes: { x: number; w: number; cone: boolean }[] = [];
    jump.current = () => { if (jumps < 2) { up = 640; jumps++; } };
    const box = (x: number, top: number, w: number, h: number, colour: string, r = 0) => { g.fillStyle = colour; g.beginPath(); g.roundRect(x, top, w, h, r); g.fill(); };
    const draw = () => {
      const sky = g.createLinearGradient(0, 0, 0, 290); sky.addColorStop(0, "#ffd9a0"); sky.addColorStop(1, "#ffefd2"); g.fillStyle = sky; g.fillRect(0, 0, 640, 400);
      g.fillStyle = "#ff9f43"; g.beginPath(); g.arc(500, 90, 38, 0, 7); g.fill();
      for (let i = 0; i < 12; i++) { const x = ((i * 90 - far * .25) % 1080 + 1080) % 1080 - 100; box(x, 290 - 70 - (i * 53) % 110, 72, 200, i % 2 ? "#e2a86b" : "#d4935a"); for (let k = 0; k < 3; k++) box(x + 12 + k * 18, 250 - (i * 7) % 20, 9, 12, "#fff2d8"); }
      box(0, 290, 640, 110, "#3a3540"); box(0, 290, 640, 8, "#8f8797");
      for (let i = 0; i < 9; i++) box(((i * 90 - far) % 810 + 810) % 810 - 90, 346, 46, 6, "#ffe9a8");
      for (const h of holes) h.cone ? (g.fillStyle = "#ff5a36", g.beginPath(), g.moveTo(h.x, 318), g.lineTo(h.x + h.w / 2, 268), g.lineTo(h.x + h.w, 318), g.fill(), box(h.x + h.w * .3, 294, h.w * .4, 7, "#fff")) : (g.fillStyle = "#17131b", g.beginPath(), g.ellipse(h.x + h.w / 2, 318, h.w / 2, 11, 0, 0, 7), g.fill());
      const top = 246 - y; if (safe > 0) { g.strokeStyle = "#36c5f0"; g.lineWidth = 5; g.beginPath(); g.ellipse(125, top + 32, 72, 52, 0, 0, 7); g.stroke(); }
      box(70, top, 112, 58, "#ffc800", 13); box(70, top + 34, 112, 6, "#17151c"); box(80, top + 9, 24, 19, "#dff4ff", 4); box(109, top + 9, 24, 19, "#dff4ff", 4); box(143, top + 9, 30, 19, "#dff4ff", 6); box(174, top + 42, 10, 8, "#fff", 3);
      for (const x of [94, 158]) { g.fillStyle = "#17151c"; g.beginPath(); g.arc(x, top + 60, 13, 0, 7); g.fill(); g.fillStyle = "#cfc8d6"; g.beginPath(); g.arc(x, top + 60, 5, 0, 7); g.fill(); }
      g.fillStyle = "#17151c"; g.font = "800 26px system-ui"; g.fillText(String(Math.floor(far / 20)), 20, 40); g.font = "600 15px system-ui"; g.fillText("Shields " + (have.current - used), 20, 62);
    };
    if (!run) { holes = [{ x: 330, w: 60, cone: false }, { x: 500, w: 34, cone: true }]; draw(); return; }
    const step = (at: number) => {
      const dt = Math.min(.034, (at - (last || at)) / 1000); last = at;
      const speed = 270 + Math.min(330, far / 45); far += speed * dt; safe -= dt;
      up -= 1750 * dt; y += up * dt; if (y <= 0) { y = 0; up = 0; jumps = 0; }
      next -= speed * dt; if (next < 0) { const cone = Math.random() > .55; holes.push({ x: 660, w: cone ? 34 : 50 + Math.random() * 40, cone }); next = 260 + Math.random() * 300; }
      holes = holes.filter((h) => (h.x -= speed * dt) > -100);
      const hit = safe <= 0 && holes.some((h) => h.x < (h.cone ? 172 : 160) && h.x + h.w > (h.cone ? 80 : 96) && y < (h.cone ? 42 : 7));
      if (hit && used < have.current) { used++; safe = 1.4; }
      draw();
      if (hit && safe <= 0) return setOver({ score: Math.max(1, Math.floor(far / 20)), used });
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    const key = (e: KeyboardEvent) => { if (e.code === "Space" && !(e.target as HTMLElement).closest("button,input,dialog,summary")) { e.preventDefault(); jump.current(); } };
    addEventListener("keydown", key);
    return () => { cancelAnimationFrame(frame); removeEventListener("keydown", key); };
  }, [run]);
  const play = () => { setOver(undefined); setRun((n) => n + 1); };
  return <div className="road" onPointerDown={() => run && !over && jump.current()}><canvas ref={canvas} role="img" aria-label="A yellow danfo on a road with potholes" />
    {(!run || over) && <div className="over"><b>{over ? over.score : "Ready?"}</b><span>{over ? "That’s how far you got." : "Tap anywhere to jump."}</span><div>{over && <button type="button" className="chip" onClick={() => save(over.score, over.used, () => { setOver(undefined); setRun(0); })}>Save my score</button>}<button type="button" className="chip" onClick={play}>{over ? "Go again" : "Play"}</button></div></div>}</div>;
}

function view({ d, me, boss, go }: Ctx<Data>): View {
  const place = d.board.findIndex((s) => same(s.who, me)) + 1;
  return {
    scene: <Road shields={Number(d.shields)} save={(score, used, after) => go({ label: "Save my score", done: score + " is on Celo", method: "saveRun", args: () => [BigInt(score), BigInt(used)], after })} />,
    stats: [["Your best", String(d.best)], ["Shields", String(d.shields)], ["Runs", String(d.runs)]],
    title: place ? "You’re number " + place : "Get on the board", text: place === 1 ? "Nobody has gone further. Yet." : d.board.length ? "The one to beat is " + d.board[0].best + "." : "The board is empty, so any score gets you to the top.",
    acts: [{ label: "Buy 3 shields", done: "Shields ready", method: "buyShields", spend: G(15) }, boss && d.takings > 0n && { label: "Collect " + gd(d.takings), done: "Takings collected", method: "collect" }],
    list: { title: "Best runs", empty: "Play and save a score to be first.", cards: d.board.map((s, i) => ({ id: s.who, title: i + 1 + ". " + who(s.who, me), value: String(s.best), bar: Number(s.best) / Number(d.board[0].best) })) },
  };
}

export const product: Product<Data> = { address, abi: PlantainRun3787Abi, icon: BusFront, load, sample, view,
  layout: [["bus",["scene","words"]],["tarmac",["picture","next","extra","stats","list","how"]]],
  how: [
  "Tap, click or press space to jump. Tap again in the air for a second jump.",
  "It gets faster the further you go.",
  "Save your score to Celo. Only your best counts on the board.",
  "A shield gets you past one hit. Three cost 15 G$, and that goes to whoever runs this game.",
  "There’s no cash prize, so play for the name on the board."
] };
