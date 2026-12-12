import { useMutation } from "convex/react";
import { useCallback } from "react";

import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

type RequestType = {
  workspaceId: Id<"workspaces">;
  memberId: Id<"members">;
};

export const useCreateOrGetConversation = () => {
  const mutation = useMutation(api.conversations.getOrCreate);

  const mutate = useCallback(
    async (values: RequestType) => {
      return await mutation(values);
    },
    [mutation],
  );

  return { mutate };
};
