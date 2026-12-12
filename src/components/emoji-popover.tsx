"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import data from "@emoji-mart/data/sets/15/native.json";
import type { EmojiMartData } from "@emoji-mart/data";
import {
  Apple,
  Flag,
  Heart,
  Leaf,
  Lightbulb,
  MapPin,
  Smile,
  Trophy,
  type LucideIcon,
} from "lucide-react";

import { Hint } from "@/components/hint";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const emojiData = data as EmojiMartData;

const categories: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "people", label: "Smileys & people", icon: Smile },
  { id: "nature", label: "Animals & nature", icon: Leaf },
  { id: "foods", label: "Food & drink", icon: Apple },
  { id: "activity", label: "Activity", icon: Trophy },
  { id: "places", label: "Travel & places", icon: MapPin },
  { id: "objects", label: "Objects", icon: Lightbulb },
  { id: "symbols", label: "Symbols", icon: Heart },
  { id: "flags", label: "Flags", icon: Flag },
];

interface EmojiOption {
  id: string;
  name: string;
  native: string;
}

interface EmojiPopoverProps {
  children: React.ReactNode;
  hint?: string;
  onEmojiSelect: (emoji: string) => void;
  onOpenChange?: (open: boolean) => void;
}

const toOption = (id: string): EmojiOption | null => {
  const emoji = emojiData.emojis[id];
  const native = emoji?.skins[0]?.native;
  if (!emoji || !native) return null;
  return { id: emoji.id, name: emoji.name, native };
};

export const EmojiPopover = ({
  children,
  hint = "Add emoji",
  onEmojiSelect,
  onOpenChange,
}: EmojiPopoverProps) => {
  const [open, setOpen] = useState(false);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0].id);
  const listRef = useRef<HTMLDivElement>(null);
  const insertedRef = useRef(false);

  const emojis = useMemo(() => {
    const trimmed = query.trim().toLowerCase();

    if (!trimmed) {
      const category = emojiData.categories.find(
        (item) => item.id === categoryId,
      );
      return (category?.emojis ?? [])
        .map(toOption)
        .filter((emoji): emoji is EmojiOption => emoji !== null);
    }

    return Object.keys(emojiData.emojis)
      .map(toOption)
      .filter((emoji): emoji is EmojiOption => {
        if (!emoji) return false;
        if (emoji.name.toLowerCase().includes(trimmed)) return true;
        const source = emojiData.emojis[emoji.id];
        return source.keywords.some((keyword) =>
          keyword.toLowerCase().includes(trimmed),
        );
      });
  }, [categoryId, query]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [categoryId, query]);

  const handleSelect = (native: string) => {
    insertedRef.current = true;
    onEmojiSelect(native);
    setTooltipOpen(false);
    setQuery("");
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        onOpenChange?.(next);
        if (next) setTooltipOpen(false);
        if (!next) setQuery("");
      }}
    >
      <Hint
        description={hint}
        side="top"
        open={tooltipOpen}
        onOpenChange={(next) => {
          if (open) return;
          setTooltipOpen(next);
        }}
      >
        <PopoverTrigger asChild>{children}</PopoverTrigger>
      </Hint>
      <PopoverContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-[320px] gap-0 p-2"
        onCloseAutoFocus={(event) => {
          if (!insertedRef.current) return;
          event.preventDefault();
          insertedRef.current = false;
        }}
      >
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search emoji"
          aria-label="Search emoji"
          className="mb-2 h-8 w-full rounded-md border border-[#d6d6d6] bg-white px-2.5 text-sm text-[#1d1c1d] outline-none placeholder:text-[#8b8b8b] focus:border-[#1264a3]"
        />
        {query.trim() ? null : (
          <div className="mb-1 flex items-center justify-between">
            {categories.map((category) => {
              const Icon = category.icon;
              const selected = category.id === categoryId;
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-label={category.label}
                  aria-pressed={selected}
                  onClick={() => setCategoryId(category.id)}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-md text-[#616061] hover:bg-[#e8e8e8]",
                    selected && "bg-[#e8e8e8] text-[#1264a3]",
                  )}
                >
                  <Icon className="size-4" />
                </button>
              );
            })}
          </div>
        )}
        <div ref={listRef} className="max-h-56 overflow-y-auto">
          {emojis.length === 0 ? (
            <p className="px-1 py-6 text-center text-sm text-[#8b8b8b]">
              No emoji found
            </p>
          ) : (
            <div className="grid grid-cols-8">
              {emojis.map((emoji) => (
                <button
                  key={emoji.id}
                  type="button"
                  title={emoji.name}
                  aria-label={emoji.name}
                  onClick={() => handleSelect(emoji.native)}
                  className="flex size-8 items-center justify-center rounded-md text-lg hover:bg-[#e8e8e8]"
                >
                  {emoji.native}
                </button>
              ))}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
