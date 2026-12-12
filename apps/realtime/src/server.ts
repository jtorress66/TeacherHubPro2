import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocket, WebSocketServer } from 'ws';
import type { Scheduler } from './live-hub.ts';
import type { Connection } from './session-rooms.ts';

/** Frames are small JSON commands (a lesson drawing is the largest); anything bigger is refused. */
const maxMessageBytes = 32 * 1024;
/** Keeps idle connections open through proxies. */
const pingEveryMs = 25_000;

export const timerScheduler: Scheduler = {
  schedule(ms, run) {
    const timer = setTimeout(run, ms);
    return () => {
      clearTimeout(timer);
    };
  },
};

/** What a WebSocket path is served by: live games on /live, live lessons on /lesson. */
export interface Hub {
  receive(connection: Connection, raw: string): Promise<void>;
  disconnect(connection: Connection): void;
}

function refuse(socket: Duplex, status: string): void {
  socket.write(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`);
  socket.destroy();
}

/** Each socket's messages are handled in order; the hub does the rest. */
function serve(socket: WebSocket, hub: Hub): void {
  const connection: Connection = {
    send(message) {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
    },
    close() {
      socket.close();
    },
  };
  let queue = Promise.resolve();
  socket.on('message', (data: Buffer) => {
    queue = queue.then(() => hub.receive(connection, data.toString())).catch(() => undefined);
  });
  const ping = setInterval(() => {
    socket.ping();
  }, pingEveryMs);
  socket.on('close', () => {
    clearInterval(ping);
    hub.disconnect(connection);
  });
}

/**
 * HTTP for the health check, and WebSockets for the web app's pages only, each path to its hub.
 */
export function createRealtimeServer(
  hubs: Readonly<Record<string, Hub>>,
  options: { readonly allowedOrigin: string },
): Server {
  const server = createServer((request, response) => {
    const healthy = request.method === 'GET' && request.url === '/health';
    response.writeHead(healthy ? 200 : 404, { 'content-type': 'text/plain' });
    response.end(healthy ? 'ok' : 'not found');
  });
  const sockets = new WebSocketServer({ noServer: true, maxPayload: maxMessageBytes });

  server.on('upgrade', (request: IncomingMessage, socket: Duplex, head: Buffer) => {
    const path = new URL(request.url ?? '/', 'http://realtime').pathname;
    const hub = Object.hasOwn(hubs, path) ? hubs[path] : undefined;
    if (hub === undefined) {
      refuse(socket, '404 Not Found');
      return;
    }
    if (request.headers.origin !== options.allowedOrigin) {
      refuse(socket, '403 Forbidden');
      return;
    }
    sockets.handleUpgrade(request, socket, head, (ws) => {
      serve(ws, hub);
    });
  });

  server.on('close', () => {
    sockets.close();
  });
  return server;
}
