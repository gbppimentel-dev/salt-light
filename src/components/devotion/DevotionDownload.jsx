import { useRef, useState } from "react";
import { Download } from "lucide-react";
import { ActionButton } from "@/components/ui/Atelier";

export default function DevotionDownload({ entry, author = "", onError, onComplete }) {
  const [pending, setPending] = useState(false);
  const lock = useRef(false);
  async function download() {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    onError?.("");
    try {
      const { buildDevotionExport, downloadDevotionFile } = await import("@/lib/devotion-export");
      const file = await buildDevotionExport(entry, { author });
      downloadDevotionFile(file);
      onComplete?.({ filename: file.filename, pageCount: file.pageCount });
    } catch (error) {
      onError?.(error.message || "Your devotion could not be downloaded. Please try again.");
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  return (
    <ActionButton
      icon={Download}
      className="quiet"
      pending={pending}
      disabled={!entry?.notes}
      aria-label="Download saved devotion as an image"
      onClick={download}
    >
      Download PNG
    </ActionButton>
  );
}
