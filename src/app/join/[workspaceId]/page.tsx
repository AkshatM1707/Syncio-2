"use client";

import { useConvexAuth } from "convex/react";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import VerificationInput from "react-verification-input";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useGetWorkspaceInfo } from "@/features/workspaces/api/use-get-workspace-info";
import { useJoin } from "@/features/workspaces/api/use-join";
import { useWorkspaceId } from "@/hooks/use-workspace-id";

const JOIN_CODE_LENGTH = 6;

const JoinPage = () => {
  const router = useRouter();
  const workspaceId = useWorkspaceId();
  const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth();
  const { data: workspace, isLoading } = useGetWorkspaceInfo({ workspaceId });
  const { mutate: join, isPending } = useJoin();
  const [joinCode, setJoinCode] = useState("");
  const joiningRef = useRef(false);

  const handleOpen = () => {
    router.replace(`/workspace/${workspaceId}`);
  };

  const handleComplete = async (code: string) => {
    const normalized = code.trim().toLowerCase();
    if (normalized.length !== JOIN_CODE_LENGTH || joiningRef.current) return;

    joiningRef.current = true;
    await join(
      { workspaceId, joinCode: normalized },
      {
        onSuccess(id) {
          if (!id) return;
          toast.success("Joined workspace");
          router.replace(`/workspace/${id}`);
        },
        onError(error) {
          setJoinCode("");
          if (error.message.includes("Workspace not found")) {
            toast.error("This workspace no longer exists");
            return;
          }
          if (error.message.includes("Invalid join code")) {
            toast.error("Invalid join code");
            return;
          }
          toast.error(error.message);
        },
        onSettled() {
          joiningRef.current = false;
        },
      }
    );
  };

  if (isAuthLoading || !isAuthenticated || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-6">
        <div className="flex w-full max-w-md flex-col items-center text-center">
          <JoinMark />
          <h1 className="mt-6 text-[28px] font-bold tracking-tight text-[#1a1a1a]">
            Workspace not found
          </h1>
          <p className="mt-2 text-base text-[#8b8f98]">
            This invite link is invalid, or the workspace no longer exists.
          </p>
          <Button
            type="button"
            className="mt-8"
            onClick={() => router.replace("/")}
          >
            Back to home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-6">
      <div className="flex w-full max-w-lg flex-col items-center text-center">
        <JoinMark />
        <h1 className="mt-6 text-[28px] font-bold tracking-tight text-[#1a1a1a]">
          Join workspace
        </h1>
        <p className="mt-2 text-base text-[#8b8f98]">
          {workspace.isMember
            ? `You are already a member of ${workspace.name}.`
            : "Enter the workspace code to join"}
        </p>

        {workspace.isMember ? (
          <Button
            type="button"
            size="lg"
            className="mt-8"
            onClick={handleOpen}
          >
            Open workspace
          </Button>
        ) : (
          <div className="mt-8">
            <VerificationInput
              value={joinCode}
              length={JOIN_CODE_LENGTH}
              validChars="0-9a-zA-Z"
              placeholder=""
              autoFocus
              onChange={(value) => setJoinCode(value.toLowerCase())}
              onComplete={handleComplete}
              inputProps={{
                "aria-label": "Workspace join code",
                autoComplete: "off",
                autoCapitalize: "none",
                autoCorrect: "off",
                spellCheck: false,
                disabled: isPending,
              }}
              classNames={{
                container: "h-14 w-auto gap-3",
                character:
                  "h-14 w-12 flex-none grow-0 rounded-lg border border-[#e6e8ec] bg-white text-[18px] font-medium leading-[56px] text-[#3f3f46]",
                characterInactive: "bg-white text-[#3f3f46]",
                characterSelected:
                  "border-[#8eacee] text-[#3f3f46] outline-2 outline-solid outline-[#8eacee]",
                characterFilled: "border-[#e6e8ec] text-[#3f3f46]",
              }}
            />
            {isPending ? (
              <p className="mt-4 text-sm text-[#8b8f98]">Joining workspace…</p>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};

function JoinMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 52"
      className="h-11 w-14"
      fill="#e21870"
    >
      <rect x="5" y="15" width="54" height="8.5" rx="4.25" />
      <rect x="5" y="29.5" width="54" height="8.5" rx="4.25" />
      <rect x="17.5" y="3" width="8.5" height="46" rx="4.25" />
      <rect x="36" y="3" width="8.5" height="46" rx="4.25" />
    </svg>
  );
}

export default JoinPage;
