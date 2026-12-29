// A helper while the game loads: it runs a copy of the game that nobody plays, builds the models and textures it is told to, and hands them over.
// It never sees a save or a raid, and is sent home when the loading is done.
import { Game, make } from './bridge.js';
let game;
onmessage = async ({ data }) => {
  if (data instanceof WebAssembly.Module) { game = new Game((await WebAssembly.instantiate(data, {})).exports, [1, 0]); postMessage(null); return; }
  const done = data.map((job) => [job, make(game, job)]);
  postMessage(done, done.flatMap(([, m]) => (!m ? [] : m.buf ? [m.buf, m.idx.buffer] : [m.buffer])));
};
