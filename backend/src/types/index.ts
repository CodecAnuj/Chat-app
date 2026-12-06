import type { Types } from "mongoose";

export interface PublicUser {
  _id: Types.ObjectId;
  email: string;
  fullName: string;
  profilePic: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface JwtPayload {
  userId: string;
}

export interface HttpError extends Error {
  statusCode?: number;
}

export interface ServerToClientEvents {
  getOnlineUsers: (userIds: string[]) => void;
  newMessage: (message: unknown) => void;
  messagesSeen: (payload: { seenByUserId: string; seenAt: Date }) => void;
  userTyping: (payload: { senderId: string }) => void;
  userStoppedTyping: (payload: { senderId: string }) => void;
}

export interface ClientToServerEvents {
  typing: (payload?: { receiverId?: string }) => void;
  stopTyping: (payload?: { receiverId?: string }) => void;
}

export interface SocketData {
  userId: string;
}

declare module "express-serve-static-core" {
  interface Request {
    user?: PublicUser;
  }
}
