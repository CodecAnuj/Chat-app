import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";
import { getErrorMessage } from "../lib/utils";
import type {
  Message,
  SendMessagePayload,
  ServerToClientEvents,
  User,
} from "../types";

interface ActiveListeners {
  newMessage: ServerToClientEvents["newMessage"];
  messagesSeen: ServerToClientEvents["messagesSeen"];
  userTyping: ServerToClientEvents["userTyping"];
  userStoppedTyping: ServerToClientEvents["userStoppedTyping"];
}

let activeListeners: ActiveListeners | null = null;

interface ChatState {
  messages: Message[];
  users: User[];
  selectedUser: User | null;
  isUsersLoading: boolean;
  isMessagesLoading: boolean;
  isSendingMessage: boolean;
  usersError: string | null;
  messagesError: string | null;
  typingUsers: string[];
  unreadCounts: Record<string, number>;
  getUsers: () => Promise<void>;
  getMessages: (userId: string) => Promise<void>;
  sendMessage: (messageData: SendMessagePayload) => Promise<boolean>;
  markMessagesAsSeen: (userId: string) => Promise<void>;
  emitTyping: (receiverId: string) => void;
  emitStopTyping: (receiverId: string) => void;
  subscribeToMessages: () => void;
  unsubscribeFromMessages: () => void;
  setSelectedUser: (selectedUser: User | null) => void;
  resetChatState: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  users: [],
  selectedUser: null,
  isUsersLoading: false,
  isMessagesLoading: false,
  isSendingMessage: false,
  usersError: null,
  messagesError: null,
  typingUsers: [],
  unreadCounts: {},

  getUsers: async () => {
    set({ isUsersLoading: true, usersError: null });
    try {
      const res = await axiosInstance.get<User[]>("/messages/users");
      const currentSelectedId = get().selectedUser?._id;
      const unreadCounts: Record<string, number> = {};
      for (const user of res.data) {
        unreadCounts[user._id] =
          user._id === currentSelectedId ? 0 : user.unreadCount || 0;
      }
      set({ users: res.data, unreadCounts });
    } catch (error) {
      const message = getErrorMessage(error, "Failed to load users");
      set({ usersError: message });
      toast.error(message);
    } finally {
      set({ isUsersLoading: false });
    }
  },

  getMessages: async (userId) => {
    set({ isMessagesLoading: true, messagesError: null });
    try {
      const res = await axiosInstance.get<Message[]>(`/messages/${userId}`);
      set((state) => ({
        messages: res.data,
        unreadCounts: { ...state.unreadCounts, [userId]: 0 },
      }));
    } catch (error) {
      const message = getErrorMessage(error, "Failed to load messages");
      set({ messagesError: message });
      toast.error(message);
    } finally {
      set({ isMessagesLoading: false });
    }
  },

  sendMessage: async (messageData) => {
    const { selectedUser } = get();
    if (!selectedUser) return false;

    set({ isSendingMessage: true });
    try {
      const res = await axiosInstance.post<Message>(
        `/messages/send/${selectedUser._id}`,
        messageData
      );
      set((state) => ({ messages: [...state.messages, res.data] }));
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to send message"));
      return false;
    } finally {
      set({ isSendingMessage: false });
    }
  },

  markMessagesAsSeen: async (userId) => {
    if (!userId) return;
    try {
      await axiosInstance.put(`/messages/seen/${userId}`);
      set((state) => ({
        unreadCounts: { ...state.unreadCounts, [userId]: 0 },
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      console.error("Failed to mark messages as seen:", message);
    }
  },

  emitTyping: (receiverId) => {
    const socket = useAuthStore.getState().socket;
    if (!socket?.connected || !receiverId) return;
    socket.emit("typing", { receiverId });
  },

  emitStopTyping: (receiverId) => {
    const socket = useAuthStore.getState().socket;
    if (!socket?.connected || !receiverId) return;
    socket.emit("stopTyping", { receiverId });
  },

  subscribeToMessages: () => {
    const socket = useAuthStore.getState().socket;
    if (!socket) return;

    if (activeListeners) {
      socket.off("newMessage", activeListeners.newMessage);
      socket.off("messagesSeen", activeListeners.messagesSeen);
      socket.off("userTyping", activeListeners.userTyping);
      socket.off("userStoppedTyping", activeListeners.userStoppedTyping);
    }

    const onNewMessage: ServerToClientEvents["newMessage"] = (newMessage) => {
      const currentSelectedUser = get().selectedUser;
      const isFromSelectedUser =
        currentSelectedUser && newMessage.senderId === currentSelectedUser._id;

      set((state) => ({
        typingUsers: state.typingUsers.filter(
          (id) => id !== newMessage.senderId
        ),
      }));

      if (isFromSelectedUser) {
        set((state) => {
          const alreadyExists = state.messages.some(
            (msg) => msg._id === newMessage._id
          );
          if (alreadyExists) return state;
          return { messages: [...state.messages, newMessage] };
        });
        void get().markMessagesAsSeen(currentSelectedUser._id);
      } else {
        set((state) => ({
          unreadCounts: {
            ...state.unreadCounts,
            [newMessage.senderId]:
              (state.unreadCounts[newMessage.senderId] || 0) + 1,
          },
        }));
      }
    };

    const onMessagesSeen: ServerToClientEvents["messagesSeen"] = ({
      seenByUserId,
      seenAt,
    }) => {
      const authUserId = useAuthStore.getState().authUser?._id;
      set((state) => ({
        messages: state.messages.map((msg) =>
          msg.senderId === authUserId &&
          msg.receiverId === seenByUserId &&
          !msg.seen
            ? { ...msg, seen: true, seenAt: seenAt || new Date().toISOString() }
            : msg
        ),
      }));
    };

    const onUserTyping: ServerToClientEvents["userTyping"] = ({ senderId }) => {
      if (!senderId) return;
      set((state) => {
        if (state.typingUsers.includes(senderId)) return state;
        return { typingUsers: [...state.typingUsers, senderId] };
      });
    };

    const onUserStoppedTyping: ServerToClientEvents["userStoppedTyping"] = ({
      senderId,
    }) => {
      if (!senderId) return;
      set((state) => ({
        typingUsers: state.typingUsers.filter((id) => id !== senderId),
      }));
    };

    activeListeners = {
      newMessage: onNewMessage,
      messagesSeen: onMessagesSeen,
      userTyping: onUserTyping,
      userStoppedTyping: onUserStoppedTyping,
    };

    socket.on("newMessage", onNewMessage);
    socket.on("messagesSeen", onMessagesSeen);
    socket.on("userTyping", onUserTyping);
    socket.on("userStoppedTyping", onUserStoppedTyping);
  },

  unsubscribeFromMessages: () => {
    const listeners = activeListeners;
    activeListeners = null;
    set({ typingUsers: [] });
    const socket = useAuthStore.getState().socket;
    if (!socket || !listeners) return;
    socket.off("newMessage", listeners.newMessage);
    socket.off("messagesSeen", listeners.messagesSeen);
    socket.off("userTyping", listeners.userTyping);
    socket.off("userStoppedTyping", listeners.userStoppedTyping);
  },

  setSelectedUser: (selectedUser) =>
    set((state) => ({
      selectedUser,
      unreadCounts: selectedUser
        ? { ...state.unreadCounts, [selectedUser._id]: 0 }
        : state.unreadCounts,
    })),

  resetChatState: () =>
    set({
      messages: [],
      users: [],
      selectedUser: null,
      isUsersLoading: false,
      isMessagesLoading: false,
      isSendingMessage: false,
      usersError: null,
      messagesError: null,
      typingUsers: [],
      unreadCounts: {},
    }),
}));
