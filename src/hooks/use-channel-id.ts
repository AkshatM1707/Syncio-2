import { useParams } from "next/navigation";

import { Id } from "../../convex/_generated/dataModel";

export const useChannelId = () => {
  const params = useParams();
  const channelId = params.channelId;

  if (!channelId || Array.isArray(channelId)) {
    return undefined;
  }

  return channelId as Id<"channels">;
};
