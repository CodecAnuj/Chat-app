import { Server } from "socket.io";
import http from "http";
import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import {
  extractBearerToken,
  getAllowedOrigins,
  parseCookies,
} from "./utils.js";
import type {
  ClientToServerEvents,
  JwtPayload,
  ServerToClientEvents,
  SocketData,
} from "../types/index.js";

const app = express();
const server = http.createServer(app);

const io = new Server<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>(server, {
  cors: {
    origin: getAllowedOrigins(),
    credentials: true,
  },
});

// Map<userId, Set<socketId>> to support multiple active tabs/devices per user
const userSocketMap = new Map<string, Set<string>>();

export function getReceiverSocketIds(userId: string): string[] {
  const sockets = userSocketMap.get(String(userId));
  return sockets ? Array.from(sockets) : [];
}

export function getReceiverSocketId(userId: string): string | undefined {
  const sockets = getReceiverSocketIds(userId);
  return sockets[0];
}

io.use(async (socket, next) => {
  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return next(new Error("Server configuration error"));
    }

    const cookies = parseCookies(socket.handshake.headers?.cookie);
    const bearerToken = extractBearerToken(
      socket.handshake.headers?.authorization
    );
    const authToken =
      typeof socket.handshake.auth?.token === "string"
        ? socket.handshake.auth.token
        : null;
    const token = cookies.jwt || authToken || bearerToken;

    if (!token) {
      return next(new Error("Unauthorized - No Token Provided"));
    }

    const decoded = jwt.verify(token, secret) as JwtPayload;
    if (!decoded?.userId) {
      return next(new Error("Unauthorized - Invalid Token"));
    }

    const user = await User.findById(decoded.userId).select("_id");
    if (!user) {
      return next(new Error("Unauthorized - User Not Found"));
    }

    socket.data.userId = user._id.toString();
    next();
  } catch {
    next(new Error("Unauthorized - Invalid or Expired Token"));
  }
});

io.on("connection", (socket) => {
  const userId = socket.data.userId;
  console.log("A user connected", socket.id, "userId:", userId);

  socket.join(userId);

  if (!userSocketMap.has(userId)) {
    userSocketMap.set(userId, new Set());
  }
  userSocketMap.get(userId)?.add(socket.id);

  io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));

  socket.on("typing", ({ receiverId } = {}) => {
    if (!receiverId || typeof receiverId !== "string") return;
    io.to(receiverId).emit("userTyping", { senderId: userId });
  });

  socket.on("stopTyping", ({ receiverId } = {}) => {
    if (!receiverId || typeof receiverId !== "string") return;
    io.to(receiverId).emit("userStoppedTyping", { senderId: userId });
  });

  socket.on("disconnect", () => {
    console.log("A user disconnected", socket.id, "userId:", userId);
    const userSockets = userSocketMap.get(userId);
    if (userSockets) {
      userSockets.delete(socket.id);
      if (userSockets.size === 0) {
        userSocketMap.delete(userId);
        io.emit("userStoppedTyping", { senderId: userId });
      }
    }
    io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));
  });
});

export { io, app, server };
