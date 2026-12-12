"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import { ImageIcon, Smile, X } from "lucide-react";
import { MdSend } from "react-icons/md";
import { PiTextAa } from "react-icons/pi";
import Quill, { type Delta, type Op, type QuillOptions } from "quill";

import { EmojiPopover } from "@/components/emoji-popover";
import { Hint } from "@/components/hint";
import { cn } from "@/lib/utils";

import "quill/dist/quill.snow.css";
import "./editor.css";

export type EditorValue = {
  image: File | null;
  body: string;
};

export interface EditorProps {
  onSubmit: ({ image, body }: EditorValue) => void;
  onCancel?: () => void;
  placeholder?: string;
  defaultValue?: Delta | Op[];
  defaultHtml?: string;
  disabled?: boolean;
  innerRef?: MutableRefObject<Quill | null>;
  variant?: "create" | "update";
  allowEmpty?: boolean;
  onChange?: (value: { body: string; isEmpty: boolean }) => void;
}

const Editor = ({
  onSubmit,
  onCancel,
  placeholder = "Write a message...",
  defaultValue,
  defaultHtml,
  disabled = false,
  innerRef,
  variant = "create",
  allowEmpty = false,
  onChange,
}: EditorProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const quillRef = useRef<Quill | null>(null);
  const imageElementRef = useRef<HTMLInputElement>(null);
  const onSubmitRef = useRef(onSubmit);
  const onChangeRef = useRef(onChange);
  const innerRefProp = useRef(innerRef);
  const submittingRef = useRef(false);
  const placeholderRef = useRef(placeholder);
  const defaultValueRef = useRef(defaultValue);
  const defaultHtmlRef = useRef(defaultHtml);
  const allowEmptyRef = useRef(allowEmpty);
  const variantRef = useRef(variant);
  const imageRef = useRef<File | null>(null);
  const selectionRef = useRef<{ index: number; length: number } | null>(null);
  const [toolbarVisible, setToolbarVisible] = useState(true);
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isEmpty, setIsEmpty] = useState(true);

  placeholderRef.current = placeholder;
  defaultValueRef.current = defaultValue;
  defaultHtmlRef.current = defaultHtml;
  allowEmptyRef.current = allowEmpty;
  variantRef.current = variant;
  onSubmitRef.current = onSubmit;
  onChangeRef.current = onChange;
  innerRefProp.current = innerRef;
  imageRef.current = image;

  useEffect(() => {
    if (!image) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(image);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const editorElement = document.createElement("div");
    container.append(editorElement);

    const options: QuillOptions = {
      theme: "snow",
      placeholder: placeholderRef.current,
      modules: {
        toolbar: [
          ["bold", "italic", "strike"],
          ["link"],
          [{ list: "ordered" }, { list: "bullet" }],
        ],
      },
    };

    const quill = new Quill(editorElement, options);

    quillRef.current = quill;
    if (innerRefProp.current) {
      innerRefProp.current.current = quill;
    }

    const html = defaultHtmlRef.current;
    const initialValue = defaultValueRef.current;
    if (html) {
      quill.setContents(quill.clipboard.convert({ html }), "silent");
      quill.setSelection(Math.max(quill.getLength() - 1, 0), 0, "silent");
    } else if (
      initialValue &&
      (!Array.isArray(initialValue) || initialValue.length > 0)
    ) {
      quill.setContents(initialValue, "silent");
      quill.setSelection(Math.max(quill.getLength() - 1, 0), 0, "silent");
    }
    setIsEmpty(quill.getText().replace(/\n$/, "").trim().length === 0);

    const submit = async () => {
      const text = quill.getText().replace(/\n$/, "").trim();
      const currentImage = imageRef.current;
      if (
        (!text && !currentImage && !allowEmptyRef.current) ||
        submittingRef.current
      )
        return;

      const body = quill.root.innerHTML;
      submittingRef.current = true;
      try {
        await onSubmitRef.current({ body, image: currentImage });
        if (variantRef.current === "create") {
          quill.setText("");
          setIsEmpty(true);
          setImage(null);
          if (imageElementRef.current) imageElementRef.current.value = "";
          quill.focus();
        }
      } catch {
        // The parent reports the error and the draft stays in the editor.
      } finally {
        submittingRef.current = false;
      }
    };

    const keyboard = quill.getModule("keyboard") as {
      bindings: Record<string, unknown[]>;
      addBinding: (
        binding: { key: string; shiftKey?: boolean },
        handler: () => void,
      ) => void;
    };
    const insertLineBreak = () => {
      const range = quill.getSelection();
      if (!range) return;

      quill.deleteText(range.index, range.length, "user");
      quill.insertText(range.index, "\n", "user");
      quill.setSelection(range.index + 1, 0, "silent");
    };

    keyboard.addBinding({ key: "Enter", shiftKey: true }, insertLineBreak);
    keyboard.addBinding({ key: "Enter", shiftKey: false }, submit);
    const enterBindings = keyboard.bindings.Enter;
    const submitBinding = enterBindings.pop();
    const lineBreakBinding = enterBindings.pop();
    if (lineBreakBinding) enterBindings.unshift(lineBreakBinding);
    if (submitBinding) enterBindings.unshift(submitBinding);

    quill.on("text-change", () => {
      const empty = quill.getText().replace(/\n$/, "").trim().length === 0;
      setIsEmpty(empty);
      onChangeRef.current?.({ body: quill.root.innerHTML, isEmpty: empty });
    });

    const frame = requestAnimationFrame(() => {
      quill.focus();
    });

    return () => {
      cancelAnimationFrame(frame);
      quillRef.current = null;
      if (innerRefProp.current) {
        innerRefProp.current.current = null;
      }
      container.innerHTML = "";
    };
  }, []);

  useEffect(() => {
    quillRef.current?.enable(!disabled);
  }, [disabled]);

  const handleSubmit = async () => {
    const quill = quillRef.current;
    if (!quill || disabled || submittingRef.current) return;

    const text = quill.getText().replace(/\n$/, "").trim();
    if (!text && !image && !allowEmpty) return;

    const body = quill.root.innerHTML;
    submittingRef.current = true;
    try {
      await onSubmit({ body, image });
      if (variant === "create") {
        quill.setText("");
        setIsEmpty(true);
        setImage(null);
        if (imageElementRef.current) imageElementRef.current.value = "";
        quill.focus();
      }
    } catch {
      // The parent reports the error and the draft stays in the editor.
    } finally {
      submittingRef.current = false;
    }
  };

  const clearImage = () => {
    setImage(null);
    if (imageElementRef.current) imageElementRef.current.value = "";
    quillRef.current?.focus();
  };

  const canSend = !disabled && (!isEmpty || image !== null || allowEmpty);

  const handleEmojiSelect = (emoji: string) => {
    const quill = quillRef.current;
    if (!quill || disabled) return;

    const range = selectionRef.current ?? quill.getSelection();
    const index = range ? range.index : Math.max(quill.getLength() - 1, 0);
    if (range && range.length > 0) {
      quill.deleteText(index, range.length, "user");
    }
    quill.insertText(index, emoji, "user");
    quill.setSelection(index + emoji.length, 0, "user");
    quill.focus();
  };

  return (
    <div
      className={cn(
        "chat-editor",
        !toolbarVisible && "chat-editor--toolbar-hidden",
      )}
    >
      <input
        ref={imageElementRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => setImage(event.target.files?.[0] ?? null)}
      />
      <div ref={containerRef} />
      {previewUrl ? (
        <div className="px-2.5 pb-1">
          <div className="relative size-16">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Attached"
              className="size-16 rounded-md border border-[#e2e2e2] object-cover"
            />
            <Hint description="Remove image" side="top">
              <button
                type="button"
                onClick={clearImage}
                aria-label="Remove image"
                className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full border border-[#d6d6d6] bg-white text-[#1d1c1d] shadow-sm hover:bg-[#f8f8f8]"
              >
                <X className="size-3" />
              </button>
            </Hint>
          </div>
        </div>
      ) : null}
      <div className="flex w-full items-center gap-0.5 px-1.5 pb-1.5">
        <Hint
          description={toolbarVisible ? "Hide formatting" : "Show formatting"}
          side="top"
        >
          <button
            type="button"
            className="flex size-8 items-center justify-center rounded-md text-[#1d1c1d] hover:bg-[#e8e8e8]"
            aria-label={toolbarVisible ? "Hide formatting" : "Show formatting"}
            onClick={() => setToolbarVisible((visible) => !visible)}
          >
            <PiTextAa className="size-4" />
          </button>
        </Hint>
        <EmojiPopover onEmojiSelect={handleEmojiSelect}>
          <button
            type="button"
            disabled={disabled}
            className="flex size-8 items-center justify-center rounded-md text-[#1d1c1d] hover:bg-[#e8e8e8] disabled:pointer-events-none disabled:opacity-40"
            aria-label="Add emoji"
            onMouseDown={() => {
              selectionRef.current = quillRef.current?.getSelection() ?? null;
            }}
          >
            <Smile className="size-4" />
          </button>
        </EmojiPopover>
        {variant === "create" ? (
          <>
            <Hint description="Add image" side="top">
              <button
                type="button"
                disabled={disabled}
                className="flex size-8 items-center justify-center rounded-md text-[#1d1c1d] hover:bg-[#e8e8e8] disabled:pointer-events-none disabled:opacity-40"
                aria-label="Add image"
                onClick={() => imageElementRef.current?.click()}
              >
                <ImageIcon className="size-4" />
              </button>
            </Hint>
            <Hint description="Send message" side="top">
              <span
                className={cn(
                  "ml-auto inline-flex",
                  !canSend && "cursor-not-allowed",
                )}
              >
                <button
                  type="button"
                  disabled={!canSend}
                  onClick={handleSubmit}
                  aria-label="Send message"
                  className="flex size-8 items-center justify-center rounded-md text-[#1264a3] hover:bg-[#e8e8e8] disabled:pointer-events-none disabled:text-[#1d1c1d] disabled:opacity-40"
                >
                  <MdSend className="size-4" />
                </button>
              </span>
            </Hint>
          </>
        ) : (
          <div className="ml-auto flex items-center gap-1.5 pr-0.5">
            <button
              type="button"
              disabled={disabled}
              onClick={onCancel}
              className="rounded-md px-3 py-1 text-sm font-semibold text-[#1d1c1d] hover:bg-[#e8e8e8] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={disabled || (isEmpty && !allowEmpty)}
              onClick={handleSubmit}
              className="rounded-md bg-[#1264a3] px-3 py-1 text-sm font-semibold text-white hover:bg-[#0b4c8c] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Save
            </button>
          </div>
        )}
      </div>
      {!isEmpty ? (
        <p className="px-2.5 pb-2 text-right text-[11px] leading-4 text-[#8b8b8b]">
          <kbd className="font-sans font-medium text-[#616061]">
            Shift + Enter
          </kbd>{" "}
          to add a new line
        </p>
      ) : null}
    </div>
  );
};

export default Editor;
