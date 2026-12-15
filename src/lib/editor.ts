
import type { JSONContent } from "@tiptap/core";
import { getSchema } from "@tiptap/core";
import { generateHTML } from "@tiptap/html/server";
import type { RichDoc } from "./logic";
import { editorExtensions } from "./editor-extensions";

const schema = getSchema(editorExtensions);

function validateDocument(doc: JSONContent): void {
  function inspect(node: JSONContent, path: string): void {
    const nodeType = schema.nodes[node.type ?? ""];

    if (!nodeType) {
      throw new Error(
        `Unsupported Tiptap node "${node.type}" at ${path}. ` +
        "Register its extension in editorExtensions.",
      );
    }

    // The document root is not serialized as an HTML element.
    if (node.type !== "doc" && node.type !== "text" && !nodeType.spec.toDOM) {
      throw new Error(
        `Node "${node.type}" has no HTML serializer at ${path}. ` +
        "Check its extension renderHTML implementation.",
      );
    }

    node.marks?.forEach((mark, index) => {
      const markType = schema.marks[mark.type];

      if (!markType) {
        throw new Error(
          `Unsupported Tiptap mark "${mark.type}" at ${path}.`,
        );
      }

      if (!markType.spec.toDOM) {
        throw new Error(
          `Mark "${mark.type}" has no HTML serializer.`,
        );
      }

      void index;
    });

    node.content?.forEach((child, index) => {
      inspect(child, `${path}.content[${index}]`);
    });
  }

  if (doc.type !== "doc") {
    throw new Error("Invalid Tiptap document: expected a doc root.");
  }

  inspect(doc, "document");
}

export function renderArticle(doc: RichDoc): string {
  if (!doc || typeof doc !== "object") {
    return "";
  }

  const content = doc as JSONContent;

  validateDocument(content);

  return generateHTML(content, editorExtensions);
}
