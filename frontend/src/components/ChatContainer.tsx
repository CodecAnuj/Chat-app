import { useEffect, useRef } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import { formatMessageTime } from "../lib/utils";
import ChatHeader from "./ChatHeader";
import MessageInput from "./MessageInput";
import MessageSkeleton from "./skeletons/MessageSkeleton";
import { Check, CheckCheck, MessageSquare, RefreshCw } from "lucide-react";

const ChatContainer = () => {
  const {
    messages,
    getMessages,
    isMessagesLoading,
    messagesError,
    selectedUser,
    typingUsers,
  } = useChatStore();
  const { authUser } = useAuthStore();
  const messageEndRef = useRef<HTMLDivElement | null>(null);

  const selectedUserId = selectedUser?._id;
  const isSelectedUserTyping = selectedUserId
    ? typingUsers.includes(selectedUserId)
    : false;

  useEffect(() => {
    if (selectedUserId) {
      void getMessages(selectedUserId);
    }
  }, [selectedUserId, getMessages]);

  useEffect(() => {
    if (messageEndRef.current) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isSelectedUserTyping]);

  if (!selectedUser) return null;

  if (isMessagesLoading) {
    return (
      <div className="flex flex-col flex-1 overflow-auto">
        <ChatHeader />
        <MessageSkeleton />
        <MessageInput />
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <ChatHeader />

      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        {messagesError && messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
            <p className="text-sm text-error">{messagesError}</p>
            <button
              type="button"
              onClick={() => void getMessages(selectedUser._id)}
              className="btn btn-sm btn-outline gap-2"
            >
              <RefreshCw className="size-4" />
              Retry
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-center text-base-content/60">
            <MessageSquare className="size-10 opacity-40" />
            <p className="font-medium">No messages yet</p>
            <p className="text-sm">
              Say hello to start chatting with {selectedUser.fullName}
            </p>
          </div>
        ) : (
          messages.map((message) => {
            const isOwnMessage = message.senderId === authUser?._id;
            return (
              <div
                key={message._id}
                className={`chat ${isOwnMessage ? "chat-end" : "chat-start"}`}
              >
                <div className="chat-image avatar">
                  <div className="border rounded-full size-10">
                    <img
                      src={
                        isOwnMessage
                          ? authUser?.profilePic || "/avatar.png"
                          : selectedUser.profilePic || "/avatar.png"
                      }
                      alt={
                        isOwnMessage
                          ? authUser?.fullName || "Your avatar"
                          : selectedUser.fullName
                      }
                    />
                  </div>
                </div>
                <div className="mb-1 chat-header">
                  <time className="ml-1 text-xs opacity-50">
                    {formatMessageTime(message.createdAt)}
                  </time>
                </div>
                <div className="flex flex-col chat-bubble">
                  {message.image && (
                    <img
                      src={message.image}
                      alt="Attachment"
                      className="sm:max-w-[200px] rounded-md mb-2"
                    />
                  )}
                  {message.text && <p className="break-words">{message.text}</p>}
                </div>
                {isOwnMessage && (
                  <div className="chat-footer opacity-60 flex items-center gap-1 mt-0.5 text-[11px]">
                    {message.seen ? (
                      <>
                        <CheckCheck className="size-3.5 text-info" />
                        <span>Seen</span>
                      </>
                    ) : (
                      <>
                        <Check className="size-3.5" />
                        <span>Sent</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}

        {isSelectedUserTyping && (
          <div className="chat chat-start">
            <div className="chat-image avatar">
              <div className="border rounded-full size-10">
                <img
                  src={selectedUser.profilePic || "/avatar.png"}
                  alt={selectedUser.fullName}
                />
              </div>
            </div>
            <div className="chat-bubble text-sm opacity-75">
              <span className="loading loading-dots loading-sm" />
            </div>
          </div>
        )}

        <div ref={messageEndRef} />
      </div>

      <MessageInput />
    </div>
  );
};

export default ChatContainer;
