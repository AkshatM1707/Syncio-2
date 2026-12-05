"use client";
 import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

 interface HintProps {
    children: React.ReactNode;
    description: string;
    side?: "top" | "right" | "bottom" | "left";
    align?: "start" | "center" | "end";
 }

 export const Hint = ({ children, description, side = "bottom", align = "center" }: HintProps) => {
    return (    
        <TooltipProvider>
            <Tooltip delayDuration={100}>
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