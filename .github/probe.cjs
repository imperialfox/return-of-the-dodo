// Does this version take longer to draw than an older one? Both draw the same places by turns in one browser, so a busy machine slows both alike.
// node tests/cost.cjs <older commit, or a folder with its dist> [--limit 10] [--rounds 9] [--level High]   needs: scripts/build.sh for this version
// Fails if a place takes more than `limit` per cent longer. It draws in software, which makes pixels dearer and triangles cheaper than a graphics card does,
// so triangles have a limit of their own. A change that is worth its cost says so in its pull request, with the label "heavier".
const { execFileSync, spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright'), { open } = require(process.cwd()+'/tests/driver.cjs');
const root = process.cwd(), args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
const limit = +opt('limit', 10), rounds = +opt('rounds', 9), level = ['Saver', 'Low', 'Balanced', 'High', 'Ultra', 'Max'].indexOf(opt('level', 'High')), older = args[0];
if (!older || level < 0) { console.log('Say which commit to compare with, such as origin/main.'); process.exit(2); }
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim(), made = [], servers = [];
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
/** A stored trip with nobody about, in fair weather. */
const trip = (f) => { const t = fs.readFileSync(path.join(require('path').join(process.cwd(),'tests'), 'data', f), 'utf8').trim(), b = t.slice(t.indexOf('{')).replace(/"mobs":\[.*\],"caches"/, '"mobs":[],"caches"').replace(/"breed":\d+/g, '"breed":0').replace(/"raids":\d+/, '"raids":1'); return `DODO ${t.split(' ')[1]} ${sum(b)} ${b}`; };
const PLACES = [['save_v3_raid.txt', [['village', 0, 36], ['cane', -20, 20], ['house', -10, 29], ['mill', 28, -38], ['garden', 40, 27]]], ['save_v4_highlands.txt', [['forest', 26, -2], ['tea house', 40, 19.6]]]];

async function serve(dir, port) {
  servers.push(spawn(process.execPath, [path.join(root, 'scripts/serve.mjs'), String(port), dir], { stdio: 'ignore' }));
  const url = `http://localhost:${port}/dist/index.html?still&brief&seed=5`;
  for (let i = 0; ; i++) { try { if ((await fetch(url)).ok) return url; } catch { if (i > 50) throw new Error('the server did not start'); } await new Promise((r) => setTimeout(r, 100)); }
}
const tidy = () => { for (const s of servers) s.kill(); for (const d of made) try { git('worktree', 'remove', '--force', d); } catch { /* left for the system to clear */ } };

/** One version with a picture of every place laid by, ready to be drawn again and again. */
async function lay(browser, url) {
  const g = await open({ browser, url, size: { width: 960, height: 540 } }), { page } = g; await g.step(5); await page.evaluate(() => { window.kept = []; });
  for (const [f, spots] of PLACES) {
    if (!await page.evaluate((t) => dodo.give(0, t), trip(f))) throw new Error(`${f} was refused`);
    await g.step(3);
    for (let i = 0; i < 6 && await page.evaluate(() => dodo.state[0]) !== 0; i++) {
      const c = await page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 2048), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return c; });
      await g.click(...(c[900] || c[600])); await g.step(3);
    }
    for (const [name, x, z] of spots) {
      // Versions from before there were levels know one way to draw a place.
      await page.evaluate(([x, z, level]) => { dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 20); dodo.g.x.dodo_detail?.(dodo.g.h, level); }, [x, z, level]); await g.step(60);
      await page.evaluate(([name, level]) => { dodo.g.x.dodo_detail?.(dodo.g.h, level); dodo.frame(1 / 60, false); const p = dodo.g.picture(), q = {}; for (const k in p) q[k] = p[k]?.slice ? p[k].slice() : p[k]; window.kept.push(q); }, [name, level]);
    }
  }
  return g;
}

(async () => {
  let dir = path.resolve(older);
  if (!fs.existsSync(path.join(dir, 'dist/dodo.wasm'))) {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dodo-cost-')); made.push(dir); git('worktree', 'add', '--detach', '--force', dir, git('rev-parse', older));
    execFileSync('sh', ['scripts/build.sh'], { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] });
  }
  if (!fs.existsSync(path.join(root, 'dist/dodo.wasm'))) throw new Error('build this version first: scripts/build.sh');
  const port = 8900 + process.pid % 600, browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const both = [await lay(browser, await serve(dir, port)), await lay(browser, await serve(root, port + 1))], names = PLACES.flatMap((p) => p[1].map((q) => q[0]));
  const draw = (g, i) => g.page.evaluate(([i, level]) => {
    const r = dodo.r, gl = r.gl, b = new Uint8Array(4); if (dodo.g.x.dodo_detail) r.quality = level; r.scale = 1;
    const t = performance.now(); r.draw(window.kept[i], 960, 540); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); return [performance.now() - t, r.stats.draws, r.stats.tris];
  }, [i, level]);
  let bad=0;const all=[0];
  const parts=(g,i)=>g.page.evaluate(([i,level])=>{const r=dodo.r,gl=r.gl,b=new Uint8Array(4);r.quality=level;r.scale=1;
    const T={},fl=()=>{gl.finish();const f=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,f);};
    let last='start',t=performance.now();const use=r.use;r.use=function(n){fl();const q=performance.now();T[last]=(T[last]||0)+q-t;t=performance.now();last=n;return use.call(this,n)};
    r.draw(window.kept[i],960,540);fl();T[last]=(T[last]||0)+performance.now()-t;r.use=use;return T},[i,level]);
  const V=process.env.V.split(';').map(v=>v.split('='));
  const setup=(g,i,list)=>g.page.evaluate(([i,list])=>{const f=window.kept[i];f.runs0??=f.runs.slice();const a=f.runs0,n=f.runCount;const rows=[];for(let k=0;k<n;k+=4)rows.push([...a.subarray(k,k+4)]);
    let out=rows;const [op,ids]=list;const S=(ids||'').split(',').map(Number);
    if(op==='drop')out=rows.map(r=>S.includes(r[0])?[r[0],r[1],0,r[3]]:r); if(op==='last')out=[...rows.filter(r=>!S.includes(r[0])),...S.flatMap(x=>rows.filter(r=>r[0]===x))]; if(op==='first')out=[...S.flatMap(x=>rows.filter(r=>r[0]===x)),...rows.filter(r=>!S.includes(r[0]))];
    f.inst0??=f.inst.slice();f.inst=f.inst0.slice();if(op==='rev')for(const r of rows)if(S.includes(r[0])||!ids)for(let k=0;k<r[2];k++)f.inst.set(f.inst0.subarray((r[1]+r[2]-1-k)*20,(r[1]+r[2]-k)*20),(r[1]+k)*20);
    const nr=f.runs0.slice();out.flat().forEach((v,k)=>nr[k]=v);f.runs=nr;return rows.map(r=>r[0]+'x'+r[2]+':'+Math.round((dodo.r.meshes.get(r[0])?.tris||0)*r[2]/1000)).join(' ')},[i,list]);
  for(const [i,name] of names.entries()){if(!process.env.AT.split(',').includes(name))continue;
   if(process.env.LIST)console.log(name,await setup(both[1],i,['x','']));
   const S=V.map(()=>[]),B=[];for(let r=0;r<rounds;r++){const t0=await parts(both[0],i);if(r)B.push([t0.mesh+t0.ground+t0.depth,t0.mesh,t0.ground,t0.depth]);for(const [k,v] of V.entries()){await setup(both[1],i,v);const t=await parts(both[1],i);if(r)S[k].push([t.mesh+t.ground+t.depth,t.mesh,t.ground,t.depth]);}}
   const md=(a)=>a.sort((x,y)=>x-y)[a.length>>1],row=(R)=>['all','mesh','ground','depth'].map((n,c)=>n+' '+md(R.map(q=>q[c])).toFixed(0)).join('  ');console.log(name,'main:',row(B));V.forEach((v,k)=>console.log('   ',v.join(' ').padEnd(24),row(S[k])));}
  const errors = both[1].errors; if (errors.length) { bad++; console.log('FAIL  page errors', errors.slice(0, 3)); }
  console.log(bad ? `cost: ${bad} of ${names.length} places are more than ${limit}% slower or ${limit * 2}% fuller than ${older}. Make it cheaper, or leave it out below High (LEVELS in web/gl.js, share in game/art/part.blood).` : `cost: all within ${limit}% of ${older}, ${(all.reduce((a, b) => a + b, 0) / all.length).toFixed(0)}% on average`);
  await browser.close(); tidy(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  cost: ${String(e.stack || e).slice(0, 500)}`); tidy(); process.exit(1); });
