"use client";

import { useEffect } from "react";
import { Loader2, Mail, X } from "lucide-react";

import { memberDisplayName } from "@/features/auth/lib/profile";
import { useGetMember } from "@/features/members/api/use-get-member";
import { Id } from "../../../../../../convex/_generated/dataModel";

import { messageAvatarColor, messageInitials } from "./message";

interface ProfileProps {
  memberId: Id<"members">;
  onClose: () => void;
}

export const Profile = ({ memberId, onClose }: ProfileProps) => {
  const { data: member, isLoading } = useGetMember({ id: memberId });

  useEffect(() => {
    if (!isLoading && member === null) onClose();
  }, [isLoading, member, onClose]);

  const name = memberDisplayName(member?.user.name);
  const email = member?.user.email;

  return (
    <aside className="flex h-full w-[400px] shrink-0 flex-col border-l border-[#e2e2e2] bg-white">
      <header className="flex h-[49px] shrink-0 items-center justify-between border-b px-4">
        <h2 className="text-sm font-bold text-[#1d1c1d]">Profile</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close profile"
          className="flex size-7 items-center justify-center rounded-md text-[#616061] hover:bg-[#f2f2f2]"
        >
          <X className="size-4" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading || !member ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="px-4 py-4">
            <div
              className="flex size-64 items-center justify-center overflow-hidden rounded-lg text-7xl font-medium text-white"
              style={{ backgroundColor: messageAvatarColor(name) }}
            >
              {member.user.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={member.user.imageUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="size-full object-cover"
                />
              ) : (
                messageInitials(name) || "?"
              )}
            </div>
            <h3 className="mt-4 text-[22px] leading-7 font-bold text-[#1d1c1d]">{name}</h3>
            <div className="my-4 h-px bg-[#e8e8e8]" />
            <h4 className="text-[15px] font-bold text-[#1d1c1d]">Contact information</h4>
            <div className="mt-4 flex items-start gap-3">
              <Mail className="mt-0.5 size-4 shrink-0 text-[#616061]" />
              <div className="min-w-0">
                <p className="text-[13px] text-[#616061]">Email Address</p>
                {email ? (
                  <a
                    href={`mailto:${email}`}
                    className="text-[15px] break-all text-[#1264a3] hover:underline"
                  >
                    {email}
                  </a>
                ) : (
                  <p className="text-[15px] text-[#616061]">Not available</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
