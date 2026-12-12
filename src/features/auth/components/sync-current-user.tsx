"use client";

import { useUser } from "@clerk/nextjs";
import { useConvexAuth, useMutation } from "convex/react";
import { useEffect, useRef } from "react";

import { api } from "../../../../convex/_generated/api";
import { displayNameFromClerkUser } from "../lib/profile";

export function SyncCurrentUser() {
  const { isAuthenticated } = useConvexAuth();
  const { user, isLoaded } = useUser();
  const syncCurrent = useMutation(api.users.syncCurrent);
  const lastSynced = useRef("");

  const name = user ? displayNameFromClerkUser(user) : "";
  const imageUrl = user?.imageUrl;
  const email = user?.primaryEmailAddress?.emailAddress;
  const userId = user?.id;

  useEffect(() => {
    if (!isAuthenticated || !isLoaded || !userId) return;

    const key = `${userId}|${name}|${imageUrl ?? ""}|${email ?? ""}`;
    if (lastSynced.current === key) return;
    lastSynced.current = key;

    void syncCurrent({ name, imageUrl, email }).catch(() => {
      lastSynced.current = "";
    });
  }, [email, imageUrl, isAuthenticated, isLoaded, name, syncCurrent, userId]);

  return null;
}
