import { Server } from "socket.io";
import { verifyAccessToken } from "../utils/tokens.js";

let ioInstance = null;

export function getIo() {
  return ioInstance;
}

export function attachSocket(httpServer, clientOrigins) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: clientOrigins,
      credentials: true,
    },
  });

  ioInstance.use((socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, "");
      if (!token) {
        return next(new Error("Unauthorized"));
      }
      const payload = verifyAccessToken(token);
      socket.data.userId = payload.sub;
      socket.data.role = payload.role;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  ioInstance.on("connection", (socket) => {
    const { userId, role } = socket.data;
    socket.join(`user:${userId}`);
    if (role === "admin") {
      socket.join("admin");
    }
    socket.join("tasks");
  });

  return ioInstance;
}

export function broadcastTaskEvent(eventName, payload) {
  if (!ioInstance) return;
  ioInstance.to("tasks").emit(eventName, payload);
}
