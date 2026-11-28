import { io, type Socket } from 'socket.io-client';

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io({
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      transports: ['websocket', 'polling'],
    });
  }
  return socketInstance;
}

export type SocketAck = {
  ok: boolean;
  error?: string;
  awaitingChoice?: boolean;
};

export function emitWithAck<T = unknown>(
  event: string,
  payload?: T,
): Promise<SocketAck> {
  return new Promise((resolve) => {
    const sock = getSocket();
    sock.emit(event, payload ?? {}, (res: SocketAck) => {
      resolve(res ?? { ok: true });
    });
  });
}
