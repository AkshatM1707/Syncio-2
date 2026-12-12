import { LucideIcon } from "lucide-react";
import { IconType } from "react-icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SidebarButtonProps {
  icon: LucideIcon | IconType;
  label: string;
  isActive?: boolean;
}

export const SidebarButton = ({
  icon: Icon,
  label,
  isActive,
}: SidebarButtonProps) => {
  return (
    <div className="flex flex-col items-center justify-center gap-y-0.5 cursor-pointer group">
      <Button
        variant="ghost"
        size="icon"
        className={cn(
          "size-9 rounded-lg text-white/80 hover:bg-white/20 hover:text-white",
          isActive && "bg-white/20 text-white",
        )}
      >
        <Icon className="size-5" />
      </Button>
      <span className="text-[11px] text-white/80 group-hover:text-white font-medium">
        {label}
      </span>
    </div>
  );
};
