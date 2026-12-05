import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

interface UseConfirmProps {
    title: string;
    message: string;
    variant: "destructive" | "default";
    confirmText?: string;
    cancelText?: string;
}

export const useConfirm = ({
    title,
    message,
    variant,
    confirmText = "Confirm",
    cancelText = "Cancel",
}: UseConfirmProps): [() => React.JSX.Element, () => Promise<boolean>] => {
    const [promise, setPromise] = useState<{
        resolve: (value: boolean) => void;
    } | null>(null);

    const confirm = () =>
        new Promise<boolean>((resolve) => {
            setPromise({ resolve });
        });

    const handleClose = () => {
        setPromise(null);
    };

    const handleConfirm = () => {
        promise?.resolve(true);
        handleClose();
    };

    const handleCancel = () => {
        promise?.resolve(false);
        handleClose();
    };

    const ConfirmDialog = () => (
        <Dialog
            open={promise !== null}
            onOpenChange={(nextOpen) => {
                if (!nextOpen) handleCancel();
            }}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{message}</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={handleCancel}>
                        {cancelText}
                    </Button>
                    <Button type="button" variant={variant} onClick={handleConfirm}>
                        {confirmText}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );

    return [ConfirmDialog, confirm];
};
