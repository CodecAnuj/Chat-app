export interface User {
  _id: string;
  fullName: string;
  email: string;
  profilePic: string;
  createdAt?: string;
  updatedAt?: string;
  unreadCount?: number;
}

export interface Message {
  _id: string;
  senderId: string;
  receiverId: string;
  text?: string;
  image?: string;
  seen?: boolean;
  seenAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface SignupPayload {
  fullName: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  profilePic: string;
}

export interface SendMessagePayload {
  text?: string;
  image?: string | null;
}

export interface ImageValidationResult {
  valid: boolean;
  error: string | null;
}

export interface ServerToClientEvents {
  getOnlineUsers: (userIds: string[]) => void;
  newMessage: (message: Message) => void;
  messagesSeen: (payload: { seenByUserId: string; seenAt: string }) => void;
  userTyping: (payload: { senderId: string }) => void;
  userStoppedTyping: (payload: { senderId: string }) => void;
}

export interface ClientToServerEvents {
  typing: (payload: { receiverId: string }) => void;
  stopTyping: (payload: { receiverId: string }) => void;
}
