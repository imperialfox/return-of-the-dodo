// The relay on Cloudflare: one Hall for each party, reached at /party/<code>.
import { DurableObject } from 'cloudflare:workers';
import { Hall } from './hall.js';

export class Party extends DurableObject {
  hall = new Hall();

  // Lines are held open rather than put to sleep: the party lives in memory, and is forgotten when everybody has left.
  async fetch() {
    const [theirs, ours] = Object.values(new WebSocketPair());
    ours.accept();
    let open = true;
    const sock = { send: (t) => { if (open) try { ours.send(t); } catch { open = false; } }, close: () => { open = false; try { ours.close(1000); } catch { /* already */ } } };
    const over = () => { open = false; this.hall.gone(sock); };
    ours.addEventListener('message', (e) => this.hall.hear(sock, e.data));
    ours.addEventListener('close', over);
    ours.addEventListener('error', over);
    return new Response(null, { status: 101, webSocket: theirs });
  }
}

export default {
  async fetch(request, env) {
    const code = new URL(request.url).pathname.match(/^\/party\/([A-Z2-9]{6})$/)?.[1];
    if (!code) return new Response('The dodos meet here. There is nothing to see.\n', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('This takes a WebSocket.\n', { status: 426 });
    if (!env.PAGES.split(' ').includes(request.headers.get('Origin'))) return new Response('Not from here.\n', { status: 403 });
    return env.PARTY.get(env.PARTY.idFromName(code)).fetch(request);
  },
};
