"use client";

import { useConvexAuth, useQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

interface UseGetMemberProps {
  id: Id<"members"> | undefined;
}

export const useGetMember = ({ id }: UseGetMemberProps) => {
  const { isAuthenticated } = useConvexAuth();
  const data = useQuery(
    api.members.getById,
    isAuthenticated && id ? { id } : "skip",
  );
  const isLoading = id !== undefined && data === undefined;

  return { data, isLoading };
};
