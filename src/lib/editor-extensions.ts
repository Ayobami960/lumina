import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import Youtube from "@tiptap/extension-youtube";
import StarterKit from "@tiptap/starter-kit";

export const editorExtensions = [
  StarterKit.configure({
    heading: {
      levels: [2, 3],
    },
    link: {
      openOnClick: false,
      autolink: true,
      HTMLAttributes: {
        rel: "noopener noreferrer nofollow",
        target: "_blank",
      },
    },
  }),

  Image.configure({
    HTMLAttributes: {
      class: "rounded-2xl",
    },
  }),

  Youtube.configure({
    nocookie: true,
  }),

  TableKit.configure({
    table: {
      renderWrapper: true,
      resizable: false,
    },
  }),
];