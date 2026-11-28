import { atom, useAtom } from "jotai";

const modalState = atom(false);

export const useWorkspaceInfoModal = () => {
  return useAtom(modalState);
};
