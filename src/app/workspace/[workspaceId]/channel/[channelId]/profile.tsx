"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, Mail, Trash, X } from "lucide-react";
import { toast } from "sonner";

import { memberDisplayName } from "@/features/auth/lib/profile";
import { useCurrentMember } from "@/features/members/api/use-current-member";
import { useGetMember } from "@/features/members/api/use-get-member";
import { useGetMembers } from "@/features/members/api/use-get-members";
import { useLeaveWorkspace } from "@/features/members/api/use-leave-workspace";
import { useRemoveMember } from "@/features/members/api/use-remove-member";
import { useUpdateMemberRole } from "@/features/members/api/use-update-member-role";
import { useConfirm } from "@/hooks/use-confirm";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { Id } from "../../../../../../convex/_generated/dataModel";

import { messageAvatarColor, messageInitials } from "./message";

interface ProfileProps {
  memberId: Id<"members">;
  onClose: () => void;
}

export const Profile = ({ memberId, onClose }: ProfileProps) => {
  const router = useRouter();
  const workspaceId = useWorkspaceId();
  const { data: member, isLoading } = useGetMember({ id: memberId });
  const { data: currentMember } = useCurrentMember({ workspaceId });
  const { data: members, isLoading: membersLoading } = useGetMembers({
    workspaceId,
  });
  const { mutate: updateRole, isPending: isUpdatingRole } =
    useUpdateMemberRole();
  const { mutate: removeMember, isPending: isRemoving } = useRemoveMember();
  const { mutate: leaveWorkspace, isPending: isLeaving } = useLeaveWorkspace();

  const name = memberDisplayName(member?.user.name);
  const email = member?.user.email;
  const isSelf = !!member && currentMember?._id === member._id;
  const isAdmin = currentMember?.role === "admin";
  const canManage = isAdmin && !isSelf;
  const hasOtherAdmin = !!members?.some(
    (workspaceMember) =>
      workspaceMember.role === "admin" && workspaceMember._id !== member?._id,
  );

  const [RemoveDialog, confirmRemove] = useConfirm({
    title: "Remove from workspace?",
    message: `${name} will lose access to this workspace immediately.`,
    variant: "destructive",
    confirmText: "Remove",
  });

  const [LeaveDialog, confirmLeave] = useConfirm({
    title: "Leave this workspace?",
    message: "You will lose access until someone invites you again.",
    variant: "destructive",
    confirmText: "Leave workspace",
  });

  useEffect(() => {
    if (!isLoading && member === null) onClose();
  }, [isLoading, member, onClose]);

  const handleRoleChange = (role: "admin" | "member") => {
    if (!member || role === member.role || isUpdatingRole) return;

    void updateRole(
      { id: member._id, role },
      {
        onSuccess() {
          toast.success(
            role === "admin" ? "Promoted to admin" : "Changed to member",
          );
        },
        onError(error) {
          toast.error(error.message);
        },
      },
    );
  };

  const handleRemove = async () => {
    if (!member) return;
    const ok = await confirmRemove();
    if (!ok) return;

    await removeMember(
      { id: member._id },
      {
        onSuccess() {
          toast.success(`${name} was removed`);
          onClose();
        },
        onError(error) {
          toast.error(error.message);
        },
      },
    );
  };

  const handleLeave = async () => {
    const ok = await confirmLeave();
    if (!ok) return;

    await leaveWorkspace(
      { workspaceId },
      {
        onSuccess() {
          toast.success("You left the workspace");
          router.replace("/");
        },
        onError(error) {
          toast.error(error.message);
        },
      },
    );
  };

  return (
    <>
      <RemoveDialog />
      <LeaveDialog />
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
              <h3 className="mt-4 text-[22px] leading-7 font-bold text-[#1d1c1d]">
                {name}
                {isSelf ? (
                  <span className="ml-2 text-sm font-normal text-[#616061]">
                    (you)
                  </span>
                ) : null}
              </h3>
              <div className="my-4 h-px bg-[#e8e8e8]" />
              <h4 className="text-[15px] font-bold text-[#1d1c1d]">
                Contact information
              </h4>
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

              <div className="my-4 h-px bg-[#e8e8e8]" />
              <div>
                <label
                  htmlFor={canManage ? "member-role" : undefined}
                  className="text-[15px] font-bold text-[#1d1c1d]"
                >
                  Role
                </label>
                {canManage ? (
                  <select
                    id="member-role"
                    value={member.role}
                    disabled={isUpdatingRole}
                    onChange={(event) =>
                      handleRoleChange(event.target.value as "admin" | "member")
                    }
                    className="mt-2 h-9 w-full rounded-md border border-[#dddddd] bg-white px-3 text-sm text-[#1d1c1d] outline-none focus:ring-2 focus:ring-[#1264a3] disabled:opacity-50"
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                ) : (
                  <p className="mt-1 text-[15px] text-[#1d1c1d] capitalize">
                    {member.role}
                  </p>
                )}
              </div>

              {canManage ? (
                <button
                  type="button"
                  disabled={isRemoving}
                  onClick={() => {
                    void handleRemove();
                  }}
                  className="mt-6 flex w-full cursor-pointer items-center gap-x-2 rounded-lg border border-[#e8e8e8] px-4 py-3 text-[#E01E5A] hover:bg-[#f8f8f8] disabled:opacity-50"
                >
                  {isRemoving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Trash className="size-4" />
                  )}
                  <span className="text-sm font-semibold">
                    Remove from workspace
                  </span>
                </button>
              ) : null}

              {isSelf && member.role !== "admin" ? (
                <button
                  type="button"
                  disabled={isLeaving}
                  onClick={() => {
                    void handleLeave();
                  }}
                  className="mt-6 flex w-full cursor-pointer items-center gap-x-2 rounded-lg border border-[#e8e8e8] px-4 py-3 text-[#E01E5A] hover:bg-[#f8f8f8] disabled:opacity-50"
                >
                  {isLeaving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <LogOut className="size-4" />
                  )}
                  <span className="text-sm font-semibold">Leave workspace</span>
                </button>
              ) : null}

              {isSelf && member.role === "admin" ? (
                <p className="mt-6 text-[13px] leading-5 text-[#616061]">
                  {membersLoading
                    ? "Admins can't leave this workspace."
                    : hasOtherAdmin
                      ? "Admins can't leave this workspace. Ask another admin to change your role to member first."
                      : "You're the only admin, so you can't leave this workspace."}
                </p>
              ) : null}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
