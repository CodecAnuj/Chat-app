import { Users } from "lucide-react";

const SidebarSkeleton = () => {
  // Create 8 skeleton items
  const skeletonContacts = Array(8).fill(null);

  return (
    <aside
      className="flex flex-col w-full md:w-72 h-full transition-all duration-200 border-r border-base-300"
    >
      {/* Header */}
      <div className="w-full p-5 border-b border-base-300">
        <div className="flex items-center gap-2">
          <Users className="w-6 h-6" />
          <span className="font-medium">Contacts</span>
        </div>
      </div>

      {/* Skeleton Contacts */}
      <div className="w-full py-3 overflow-y-auto">
        {skeletonContacts.map((_, idx) => (
          <div key={idx} className="flex items-center w-full gap-3 p-3">
            {/* Avatar skeleton */}
            <div className="relative shrink-0">
              <div className="rounded-full skeleton size-12" />
            </div>

            {/* User info skeleton */}
            <div className="flex-1 min-w-0 text-left">
              <div className="w-32 h-4 mb-2 skeleton" />
              <div className="w-16 h-3 skeleton" />
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
};

export default SidebarSkeleton;