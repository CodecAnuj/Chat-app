import { useEffect, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import SidebarSkeleton from "./skeletons/SidebarSkeleton";
import { RefreshCw, Search, Users, X } from "lucide-react";

const Sidebar = () => {
  const {
    getUsers,
    users,
    selectedUser,
    setSelectedUser,
    isUsersLoading,
    usersError,
    typingUsers,
    unreadCounts,
  } = useChatStore();

  const { authUser, onlineUsers } = useAuthStore();
  const [showOnlineOnly, setShowOnlineOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    void getUsers();
  }, [getUsers]);

  const onlineOtherUsersCount = onlineUsers.filter(
    (id) => id !== authUser?._id
  ).length;

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredUsers = users.filter((user) => {
    const matchesOnline = showOnlineOnly
      ? onlineUsers.includes(user._id)
      : true;
    const matchesSearch = normalizedQuery
      ? user.fullName.toLowerCase().includes(normalizedQuery)
      : true;
    return matchesOnline && matchesSearch;
  });

  if (isUsersLoading) return <SidebarSkeleton />;

  return (
    <aside
      className={`${
        selectedUser ? "hidden md:flex" : "flex"
      } flex-col w-full md:w-72 h-full transition-all duration-200 border-r border-base-300`}
    >
      <div className="w-full p-4 border-b border-base-300 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="size-6" />
            <span className="font-medium">Contacts</span>
          </div>
          <span className="text-xs text-base-content/60">
            {onlineOtherUsersCount} online
          </span>
        </div>

        {/* User Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-base-content/40 pointer-events-none" />
          <input
            type="text"
            placeholder="Search contacts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input input-bordered input-sm w-full pl-9 pr-8"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/50 hover:text-base-content"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label className="cursor-pointer flex items-center gap-2">
            <input
              type="checkbox"
              checked={showOnlineOnly}
              onChange={(e) => setShowOnlineOnly(e.target.checked)}
              className="checkbox checkbox-sm"
            />
            <span className="text-sm">Show online only</span>
          </label>
        </div>
      </div>

      <div className="w-full py-2 overflow-y-auto flex-1">
        {usersError && users.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm text-error">{usersError}</p>
            <button
              type="button"
              onClick={() => void getUsers()}
              className="btn btn-sm btn-outline gap-2"
            >
              <RefreshCw className="size-4" />
              Retry
            </button>
          </div>
        ) : (
          <>
            {filteredUsers.map((user) => {
              const isOnline = onlineUsers.includes(user._id);
              const isTyping = typingUsers.includes(user._id);
              const unreadCount = unreadCounts[user._id] || 0;

              return (
                <button
                  key={user._id}
                  onClick={() => setSelectedUser(user)}
                  className={`
                    w-full p-3 flex items-center gap-3
                    hover:bg-base-300 transition-colors
                    ${
                      selectedUser?._id === user._id
                        ? "bg-base-300 ring-1 ring-base-300"
                        : ""
                    }
                  `}
                >
                  <div className="relative shrink-0">
                    <img
                      src={user.profilePic || "/avatar.png"}
                      alt={user.fullName}
                      className="object-cover rounded-full size-12"
                    />
                    {isOnline && (
                      <span className="absolute bottom-0 right-0 bg-green-500 rounded-full size-3 ring-2 ring-zinc-900" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-medium truncate">{user.fullName}</div>
                      {unreadCount > 0 && (
                        <span className="badge badge-primary badge-sm shrink-0">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
                    </div>
                    <div
                      className={`text-sm ${
                        isTyping
                          ? "text-primary font-medium animate-pulse"
                          : "text-zinc-400"
                      }`}
                    >
                      {isTyping ? "Typing..." : isOnline ? "Online" : "Offline"}
                    </div>
                  </div>
                </button>
              );
            })}

            {filteredUsers.length === 0 && (
              <div className="text-center text-zinc-500 py-6 px-4 text-sm">
                {normalizedQuery
                  ? "No users match your search"
                  : showOnlineOnly
                  ? "No online users"
                  : "No contacts found"}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
export default Sidebar;
