import { useParams } from "next/navigation";

import { Id } from "../../convex/_generated/dataModel";

export const useMemberId = () => {
  const params = useParams();
  const memberId = params.memberId;

  if (!memberId || Array.isArray(memberId)) {
    return undefined;
  }

  return memberId as Id<"members">;
};
