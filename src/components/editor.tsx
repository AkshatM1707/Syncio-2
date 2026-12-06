"use client";

import { useEffect, useRef, useState } from "react";
import { ImageIcon, Smile } from "lucide-react";
import { MdSend } from "react-icons/md";
import { PiTextAa } from "react-icons/pi";
import Quill from "quill";

import { cn } from "@/lib/utils";

import "quill/dist/quill.snow.css";
import "./editor.css";

interface EditorProps {
  placeholder: string;
  disabled?: boolean;
  onSubmit: ({ body }: { body: string }) => void | Promise<void>;
}

const Editor = ({ placeholder, disabled = false, onSubmit }: EditorProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const quillRef = useRef<Quill | null>(null);
  const onSubmitRef = useRef(onSubmit);
  const submittingRef = useRef(false);
  const placeholderRef = useRef(placeholder);
  const [toolbarVisible, setToolbarVisible] = useState(true);
  const [isEmpty, setIsEmpty] = useState(true);

  placeholderRef.current = placeholder;
  onSubmitRef.current = onSubmit;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const editorElement = document.createElement("div");
    container.append(editorElement);

    const quill = new Quill(editorElement, {
      theme: "snow",
      placeholder: placeholderRef.current,
      modules: {
        toolbar: [
          [{ header: [false, 1, 2, 3] }],
          [
            "bold",
            "italic",
            "underline",
            "link",
            { list: "ordered" },
            { list: "bullet" },
            "clean",
          ],
        ],
      },
    });

    quillRef.current = quill;

    const submit = async () => {
      const text = quill.getText().replace(/\n$/, "").trim();
      if (!text || submittingRef.current) return;

      const body = quill.root.innerHTML;
      submittingRef.current = true;
      try {
        await onSubmitRef.current({ body });
        quill.setText("");
        setIsEmpty(true);
      } finally {
        submittingRef.current = false;
      }
    };

    const keyboard = quill.getModule("keyboard") as {
      bindings: Record<string, unknown[]>;
      addBinding: (
        binding: { key: string; shiftKey?: boolean },
        handler: () => void
      ) => void;
    };
    keyboard.addBinding({ key: "Enter", shiftKey: false }, submit);
    const enterBindings = keyboard.bindings.Enter;
    const added = enterBindings.pop();
    if (added) enterBindings.unshift(added);

    quill.on("text-change", () => {
      setIsEmpty(quill.getText().replace(/\n$/, "").trim().length === 0);
    });

    return () => {
      quillRef.current = null;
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
    if (!text) return;

    const body = quill.root.innerHTML;
    submittingRef.current = true;
    try {
      await onSubmit({ body });
      quill.setText("");
      setIsEmpty(true);
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <div className={cn("chat-editor", !toolbarVisible && "chat-editor--toolbar-hidden")}>
      <div ref={containerRef} />
      <div className="flex w-full items-center gap-0.5 px-1.5 pb-1.5">
        <button
          type="button"
          className="flex size-8 items-center justify-center rounded-md text-[#1d1c1d] hover:bg-[#e8e8e8]"
          aria-label={toolbarVisible ? "Hide formatting" : "Show formatting"}
          onClick={() => setToolbarVisible((visible) => !visible)}
        >
          <PiTextAa className="size-4" />
        </button>
        <button
          type="button"
          className="flex size-8 items-center justify-center rounded-md text-[#1d1c1d] hover:bg-[#e8e8e8]"
          aria-label="Add emoji"
        >
          <Smile className="size-4" />
        </button>
        <button
          type="button"
          className="flex size-8 items-center justify-center rounded-md text-[#1d1c1d] hover:bg-[#e8e8e8]"
          aria-label="Add image"
        >
          <ImageIcon className="size-4" />
        </button>
        <button
          type="button"
          disabled={disabled || isEmpty}
          onClick={handleSubmit}
          aria-label="Send message"
          className="ml-auto flex size-8 items-center justify-center rounded-md text-[#1264a3] hover:bg-[#e8e8e8] disabled:cursor-not-allowed disabled:text-[#1d1c1d] disabled:opacity-40"
        >
          <MdSend className="size-4" />
        </button>
      </div>
    </div>
  );
};

export default Editor;
