"use client";
 import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

 interface HintProps {
    children: React.ReactNode;
    description: string;
    side?: "top" | "right" | "bottom" | "left";
    align?: "start" | "center" | "end";
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
 }

 export const Hint = ({
    children,
    description,
    side = "bottom",
    align = "center",
    open,
    onOpenChange,
 }: HintProps) => {
    return (    
        <TooltipProvider>
            <Tooltip
                delayDuration={100}
                {...(open === undefined ? {} : { open })}
                {...(onOpenChange ? { onOpenChange } : {})}
            >
                <TooltipTrigger asChild>
                    {children}
                </TooltipTrigger>
                <TooltipContent side={side} align={align}>
                    <p className="font-semibold capitalize">{description}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    )
}