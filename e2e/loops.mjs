/**
 * Per-loop scenarios + the real pass between loops. Each loop scenario walks the player's route through the house
 * (R1 → R2 → hall → door 9) with the simulation running, so that loop's triggers and sequences fire exactly as in play.
 * Add loop N here as `N: async (t) => { ... }` ending at door 9; `pass(t, N)` then takes the stairwell into loop N+1.
 */
const R = Math.PI;
const EAST = -R / 2, NORTH = 0;

/** walk the house route; `at(name)` lets a loop hook checks at named points */
async function route(t, at = async () => {}) {
  await t.teleport(0, 1.2, NORTH); await t.advance(0.5); await at('R1');
  await t.teleport(0, -4.4, NORTH); await t.advance(0.5);
  await t.teleport(1.2, -4.5, EAST); await t.advance(5); await at('R2'); // 5 s: lets a bathroom scene play out
  await t.teleport(2.7, -4.5, EAST); await t.advance(1); await at('pastBath');
  await t.teleport(6, -4.5, EAST); await t.advance(0.5);
  await t.teleport(9.3, -4.5, EAST); await t.advance(0.5); await at('door9');
}

/** one real pass: door 9 → stairwell → stair-bottom door → portal → basement doorway → next loop */
export async function pass(t, n) {
  const before = (await t.state()).loop;
  await t.aim('store'); await t.press('KeyE'); await t.advance(1.5);
  let s = await t.state(); t.check(`pass ${n}: door 9 opens`, s.store.open);
  await t.teleport(11.4, -4.5, EAST, -0.2); await t.advance(1);
  s = await t.state(); t.check(`pass ${n}: door 9 shuts + locks behind on the stair`, !s.store.open && s.store.locked);
  await t.teleport(14.95, -4.5, EAST, -2.04); await t.advance(0.5); await t.aim('stairBottom');
  s = await t.state(); t.check(`pass ${n}: stair-bottom door closed, E prompt, portal off`, !s.bottom && s.prompt && !s.portal, JSON.stringify({ bottom: s.bottom, prompt: s.prompt, portal: s.portal }));
  await t.press('KeyE'); await t.advance(1.5);
  s = await t.state(); t.check(`pass ${n}: stair-bottom + basement doors open, portal on`, s.bottom && s.basement.open && s.portal);
  await t.shot(`pass${n}_portal`);
  await t.teleport(15.72, -4.5, EAST, -2.04); // the next step crosses the portal plane (real PortalSystem code)
  const q = await t.pos();
  s = await t.state();
  t.check(`pass ${n}: crossed to the basement doorway`, q.z < 3.2 && Math.abs(q.x) < 0.6 && Math.abs(q.y) < 0.1 && !s.bottom, JSON.stringify(q));
  await t.teleport(0, 1.2, NORTH); await t.advance(0.5);
  s = await t.state(); t.check(`pass ${n}: basement door shuts + locks → loop ${before + 1}`, s.loop === before + 1 && !s.basement.open && s.basement.locked);
}

export const LOOPS = {
  1: async (t, q) => {
    const st = t.stageAtReady;
    t.check('staged loading: basement door locked until stage 2, then unlocked', (st.loaded || st.basementLocked) && !(await t.state()).basement.locked, JSON.stringify(st));
    let s = await t.state(); t.check('loop 1: radio present & silent', s.loop === 1 && !s.radioPlaying);
    for (const [name, x, z, yaw, y, axis] of [['stairwell', 12.5, -4.5, EAST, -0.6, 'x'], ['house stair', 4.0, -2.2, NORTH, 1.2, 'z']]) {
      await t.view(x, z, yaw, 0, y); await t.advance(0.6);
      const a = await t.pos(); await t.advance(2); const c = await t.pos();
      t.check(`no sliding on the ${name}`, Math.abs(c[axis] - a[axis]) < 0.03 && Math.abs(c.y - a.y) < 0.03, `d${axis}=${(c[axis] - a[axis]).toFixed(3)}`);
    }
    if (q === 'mobile') {
      const lit = (x0, x1, y0) => t.eval(([x0, x1, y0]) => { let ok = false; game.scene.traverse((o) => { if (o.isPointLight && o.intensity > 1 && o.position.x > x0 && o.position.x < x1 && o.position.y > y0) ok = true; }); return ok; }, [x0, x1, y0]);
      await t.view(1.5, -4.5, EAST); await t.advance(1);
      t.check('mobile: door-9 bulb lit by the pool from R2', await lit(8.8, 9.6, 2.0));
      await t.view(14.0, -4.5, EAST, 0, -2.04); await t.advance(1);
      t.check('mobile: stair bulb lit by the pool', await lit(11, 14, -1));
    }
    if (q === 'low') { // shadow cache (LightingSystem): idle = no re-render; a door swinging (rotation only) near the shadow light = re-render
      await t.view(8.5, -4.5, EAST); await t.advance(1.5);
      const r = await t.eval(() => {
        const L = game.scene.children.find((o) => o.isPointLight && o.castShadow);
        L.shadow.needsUpdate = false; game.debugAdvance(0.5); const idle = L.shadow.needsUpdate;
        L.shadow.needsUpdate = false; game.doors.store.open(); game.debugAdvance(0.5); return { idle, moving: L.shadow.needsUpdate };
      });
      t.check('shadow cache: idle scene does not re-render, a swinging door does', !r.idle && r.moving, JSON.stringify(r));
      await t.eval(() => { game.doors.store.close(); game.debugAdvance(3); });
    }
    await t.view(0, 1.2, NORTH);
    await route(t, async (p) => {
      if (p === 'R2') { const s = await t.state(); t.check('loop 1: no bathroom scene', s.control === 1 && !s.bath.locked); }
      if (p === 'R1') await t.shot('loop1_R1');
    });
  },
  2: async (t) => {
    let s = await t.state(); t.check('loop 2: radio crackling, door 9 unlocked again', s.radioPlaying && !s.store.locked);
    await route(t, async (p) => {
      if (p === 'R2') { s = await t.state(); t.check('loop 2: bathroom scene played → door shut + locked, control back', s.bath.locked && Math.abs(s.bath.rot) < 0.02 && s.control === 1); }
    });
  },
  3: async (t) => {
    await t.advance(1.5);
    let s = await t.state();
    t.check('loop 3: radio silent, bathroom locked, door 9 wide open', !s.radioPlaying && s.bath.locked && s.store.open);
    await t.advance(2.5); // dying lamps stutter ≤ 3 s, then stay out
    const lamps = await t.eval(() => {
      const L = game.furn.lamps, k = (id) => L.find((l) => l.id === id);
      const dying = L.filter((l) => l.tag === 'lamp' && !['sconceP', 'eastBulb', 'stairBulb'].includes(l.id));
      return { dead: dying.filter((l) => l.driver && l.driver() === 0).length, of: dying.length, dim: k('sconceP').driver?.() ?? -1, east: !!k('eastBulb').driver, stair: !!k('stairBulb').driver };
    });
    t.check('loop 3: house lamps dead, R1 sconce dim, door-9 + stair bulbs spared', lamps.dead === lamps.of && lamps.of >= 8 && lamps.dim > 0 && lamps.dim <= 0.4 && !lamps.east && !lamps.stair, JSON.stringify(lamps));
    const dimMin = await t.sampleMin(4, "game.furn.lamps.find((l) => l.id === 'sconceP').driver()", 0.05);
    t.check('loop 3: dim sconce flickers', dimMin < 0.1, `min ${dimMin.toFixed(3)}`);
    await route(t, async (p) => {
      if (p === 'R1') await t.shot('loop3_R1');
      if (p === 'pastBath') { s = await t.state(); t.check('loop 3: past the bathroom door, door 9 still open', s.store.open); await t.shot('loop3_hall_open'); }
      if (p === 'door9') { s = await t.state(); t.check('loop 3: near door 9, it slammed + locked', !s.store.open && s.store.locked); }
    });
    await t.aim('store'); await t.press('KeyE'); await t.advance(1);
    s = await t.state(); t.check('loop 3: E does not open door 9', !s.store.open && s.store.locked);
    await t.teleport(6, -4.6, R / 2);
    const rattle = await t.sampleMax(6, 'Math.abs(game.doors.bath.handle.rotation.z)', 0.05);
    let k = await t.eval(() => ({ knocks: game.knockScene.knocks, phase: game.knockScene.phase }));
    t.check('loop 3: bathroom handle keeps rattling, no knocks', rattle > 0.1 && k.knocks === 0 && k.phase === 'rattle', `rattle=${rattle.toFixed(2)} ${JSON.stringify(k)}`);
    await t.teleport(1.9, -4.6, R); await t.advance(3);
    k = await t.eval(() => ({ knocks: game.knockScene.knocks, phase: game.knockScene.phase }));
    t.check('loop 3: close by, still only rattling (waits for E)', k.knocks === 0 && k.phase === 'rattle', JSON.stringify(k));
    await t.aim('bath'); await t.press('KeyE'); await t.advance(1);
    k = await t.eval(() => ({ knocks: game.knockScene.knocks, phase: game.knockScene.phase }));
    t.check('loop 3: E on the bathroom door → three bangs within 1 s', k.knocks === 3 && k.phase === 'done', JSON.stringify(k));
    const after = await t.sampleMax(3, 'Math.abs(game.doors.bath.handle.rotation.z)', 0.05);
    t.check('loop 3: then silence (no more rattling)', after < 0.01, `rattle=${after.toFixed(3)}`);
    await t.shot('loop3_bath');
    t.check('loop 3: bathroom interior still hidden', !(await t.eval(() => game.bathroom.group.visible)));
    await t.teleport(9.3, -4.5, EAST); await t.advance(2.5); // knocks + 2 s of silence → door 9 returns
    const d9 = await t.eval(() => { const d = game.doors.store; return { locked: d.locked, open: d.isOpen, ajar: d.ajar }; });
    t.check('loop 3: door 9 unlocks and stands ajar (not fully open)', !d9.locked && !d9.open && d9.ajar, JSON.stringify(d9));
  },
  4: async (t) => {
    await t.advance(1);
    const b = await t.eval(() => {
      let cry = false; game.bathroom.anchor.traverse((o) => { if (o.type === 'Audio' && o.isPlaying) cry = true; });
      const L = game.furn.lamps, dying = L.filter((l) => l.tag === 'lamp' && !['sconceP', 'eastBulb', 'stairBulb'].includes(l.id));
      return { shown: game.bathroom.group.visible, cry, torch: L.find((l) => l.id === 'flashlight').driver(), dead: dying.filter((l) => l.driver && l.driver() === 0).length, of: dying.length, dim: L.find((l) => l.id === 'sconceP').driver() };
    });
    t.check('loop 4: bathroom interior shown, baby crying, flashlight lit', b.shown && b.cry && b.torch === 1, JSON.stringify(b));
    t.check('loop 4: lights unchanged (house dead, R1 sconce dim)', b.dead === b.of && b.dim > 0, JSON.stringify(b));
    const bath = () => t.eval(() => { const d = game.doors.bath; return { locked: d.locked, open: d.isOpen, ajar: d.ajar, rot: Math.abs(d.pivot.rotation.y) }; });
    const torch = () => t.eval(() => { const v = game.bathroom.torchPos(new game.player.position.constructor()); return { x: v.x, y: v.y, z: v.z, taken: game.bathroom.taken, vis: game.bathroom.group.visible }; });
    await t.teleport(0, 1.2, NORTH); await t.advance(1);
    let d = await bath(); t.check('loop 4: bathroom door stays shut while far from the first light', d.locked && !d.ajar, JSON.stringify(d));
    const t0 = await torch();
    await t.teleport(0, -0.2, NORTH); await t.advance(2.5); // reaching the dim R1 sconce → the door is heard opening a crack
    d = await bath(); t.check('loop 4: at the first light the bathroom door unlocks and opens a crack (~20°), not fully', !d.locked && !d.open && d.rot > 0.2 && d.rot < 0.6, JSON.stringify(d));
    const t1 = await torch();
    t.check('loop 4: flashlight still lies behind the door leaf', Math.hypot(t1.x - t0.x, t1.z - t0.z) < 0.05, JSON.stringify([t0, t1]));
    await t.shot('loop4_gap');
    await t.teleport(1.9, -4.2, R); await t.aim('bath'); await t.press('KeyE'); await t.advance(7);
    d = await bath(); t.check('loop 4: E opens the door fully', d.open && d.rot > 1.2, JSON.stringify(d));
    const t2 = await torch();
    const moved = Math.hypot(t2.x - t1.x, t2.z - t1.z);
    t.check('loop 4: the opening door pushed the flashlight out into the room (≥ 0.35 m), still inside it', moved > 0.35 && t2.x > 1.3 && t2.x < 3.1 && t2.z > -3.2 && t2.z < -1.3, JSON.stringify({ moved, t2 }));
    await t.advance(4);
    const t3 = await torch();
    t.check('loop 4: it has come to rest', Math.hypot(t3.x - t2.x, t3.z - t2.z) < 0.02, JSON.stringify([t2, t3]));
    const cry = await t.eval(() => { let p = false; game.bathroom.anchor.traverse((o) => { if (o.type === 'Audio' && o.isPlaying) p = true; }); return p; });
    t.check('loop 4: crying stops once the door is open', !cry);
    // walk in, face it, E: picked up (message), shown at the player's side, a spot light follows the view
    await t.teleport(t3.x, t3.z - 0.8, R);
    await t.eval(() => { const P = game.player, v = game.bathroom.torchPos(new game.player.position.constructor()).setY(0.65).sub(P.eyePos()); P.yaw = Math.atan2(-v.x, -v.z); P.pitch = Math.atan2(v.y, Math.hypot(v.x, v.z)); game.debugAdvance(0.1); });
    t.check('loop 4: E prompt on the flashlight', (await t.state()).prompt);
    await t.press('KeyE'); await t.advance(0.5);
    const ex = await t.eval(() => ({ open: !document.getElementById('examine').classList.contains('hidden'), held: game.flashlight.held, taken: game.bathroom.taken, control: game.player.control, title: document.getElementById('examine-title').textContent }));
    t.check('loop 4: E opens the examine view (flashlight off the floor, controls frozen, not yet held)', ex.open && ex.taken && !ex.held && ex.control === 0 && ex.title === 'Flashlight', JSON.stringify(ex));
    await t.page.waitForTimeout(600); // let the second canvas draw a few frames
    const box = await t.page.evaluate(() => { const r = document.getElementById('examine').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    const yaw0 = await t.eval(() => game.flashlight.view.yaw);
    await t.page.mouse.move(box.x, box.y); await t.page.mouse.down(); await t.page.mouse.move(box.x + 160, box.y + 20, { steps: 8 }); await t.page.mouse.up();
    const yaw1 = await t.eval(() => game.flashlight.view.yaw);
    t.check('loop 4: dragging turns the flashlight', Math.abs(yaw1 - yaw0) > 0.5, `yaw ${yaw0.toFixed(2)} → ${yaw1.toFixed(2)}`);
    await t.shot('loop4_examine');
    await t.page.screenshot({ path: t.shots ? `${t.shots}/${t.label}_loop4_examine_dom.png` : '/tmp/examine.png' });
    await t.page.click('#examine-close'); await t.advance(1);
    const h = await t.eval(() => ({ held: game.flashlight.held, spot: game.flashlight.spot.intensity, control: game.player.control, open: !document.getElementById('examine').classList.contains('hidden') }));
    t.check('loop 4: X closes the view → flashlight in hand, spot on, control back', h.held && h.spot > 10 && h.control === 1 && !h.open, JSON.stringify(h));
    await t.eval(() => { game.input.press('KeyF'); game.debugAdvance(1); });
    const off = await t.eval(() => game.flashlight.spot.intensity);
    t.check('loop 4: F switches the light off', off < 0.5, `spot ${off}`);
    await t.eval(() => { game.input.press('KeyF'); game.debugAdvance(1); });
    t.check('loop 4: F switches it on again', (await t.eval(() => game.flashlight.spot.intensity)) > 10);
    await t.eval(() => { game.player.yaw = Math.PI; game.player.pitch = 0; game.debugAdvance(0.3); });
    await t.shot('loop4_held');
    t.check('loop 4: no second pickup prompt', !(await t.state()).prompt);
  },
};
export const LAST_LOOP = Math.max(...Object.keys(LOOPS).map(Number));
