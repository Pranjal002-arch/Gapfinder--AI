import { useEffect, useRef, useState } from "react";
import { Download, ExternalLink, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const OPEN_MATERIAL_EVENT = "gapfinder:open-material";

export type OpenMaterialDetail = {
  materialId: string;
  page?: number | undefined;
};

type ViewerState = {
  open: boolean;
  loading: boolean;
  name: string;
  page?: number | undefined;
  isPdf: boolean;
  blobUrl: string | null;
  signedUrl: string | null;
  text: string | null;
  error: string | null;
};

const INITIAL: ViewerState = {
  open: false,
  loading: false,
  name: "",
  page: undefined,
  isPdf: true,
  blobUrl: null,
  signedUrl: null,
  text: null,
  error: null,
};

export function MaterialViewer() {
  const [state, setState] = useState<ViewerState>(INITIAL);
  const blobRef = useRef<string | null>(null);

  function revokeBlob() {
    if (blobRef.current) {
      URL.revokeObjectURL(blobRef.current);
      blobRef.current = null;
    }
  }

  useEffect(() => {
    function onOpen(e: Event) {
      const detail = (e as CustomEvent<OpenMaterialDetail>).detail;
      if (!detail?.materialId) return;
      void loadMaterial(detail.materialId, detail.page);
    }

    window.addEventListener(OPEN_MATERIAL_EVENT, onOpen);
    return () => {
      window.removeEventListener(OPEN_MATERIAL_EVENT, onOpen);
      revokeBlob();
    };
  }, []);

  async function loadMaterial(materialId: string, page?: number) {
    revokeBlob();
    setState({ ...INITIAL, open: true, loading: true, page });

    const { data: m, error: mErr } = await supabase
      .from("materials")
      .select("storage_path,name")
      .eq("id", materialId)
      .single();

    if (mErr || !m) {
      const msg = mErr?.message ?? "Could not find this file";
      toast.error(msg);
      setState((s) => ({ ...s, loading: false, error: msg }));
      return;
    }

    const isPdf = m.name.toLowerCase().endsWith(".pdf");
    const { data: signed, error: sErr } = await supabase.storage
      .from("materials")
      .createSignedUrl(m.storage_path, 600);

    if (sErr || !signed?.signedUrl) {
      const msg = sErr?.message ?? "Could not generate download link";
      toast.error(msg);
      setState((s) => ({ ...s, loading: false, name: m.name, isPdf, error: msg }));
      return;
    }

    try {
      const res = await fetch(signed.signedUrl);
      if (!res.ok) throw new Error(`Storage returned ${res.status}`);
      const buf = await res.arrayBuffer();
      const blob = new Blob([buf], { type: isPdf ? "application/pdf" : "text/plain;charset=utf-8" });
      const blobUrl = URL.createObjectURL(blob);
      blobRef.current = blobUrl;
      const text = isPdf ? null : await blob.text();

      setState({
        open: true,
        loading: false,
        name: m.name,
        page,
        isPdf,
        blobUrl,
        signedUrl: signed.signedUrl,
        text,
        error: null,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not load file preview";
      setState({
        open: true,
        loading: false,
        name: m.name,
        page,
        isPdf,
        blobUrl: null,
        signedUrl: signed.signedUrl,
        text: null,
        error: msg,
      });
    }
  }

  function handleOpenChange(open: boolean) {
    if (!open) {
      revokeBlob();
      setState(INITIAL);
    }
  }

  const iframeSrc = state.blobUrl
    ? state.isPdf && state.page
      ? `${state.blobUrl}#page=${state.page}`
      : state.blobUrl
    : undefined;

  return (
    <Dialog open={state.open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex h-[88vh] w-[95vw] max-w-5xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="flex flex-row items-center justify-between gap-3 border-b bg-card px-5 py-3.5 pr-12">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText className="size-4.5 shrink-0 text-amber-600" />
            <DialogTitle className="truncate text-base font-semibold">
              {state.name || "Loading material…"}
            </DialogTitle>
            {state.page && (
              <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                p.{state.page}
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {state.blobUrl && (
              <Button asChild size="sm" variant="outline">
                <a href={state.blobUrl} download={state.name || "material"}>
                  <Download className="size-3.5" /> Download
                </a>
              </Button>
            )}
            {(state.blobUrl || state.signedUrl) && (
              <Button asChild size="sm" variant="outline">
                <a
                  href={
                    state.isPdf && state.page && state.signedUrl
                      ? `${state.signedUrl}#page=${state.page}`
                      : (state.signedUrl ?? state.blobUrl ?? "#")
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="size-3.5" /> Open in tab
                </a>
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="relative flex min-h-0 flex-1 flex-col bg-neutral-100">
          {state.loading ? (
            <div className="grid flex-1 place-items-center text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Loader2 className="size-5 animate-spin text-amber-600" />
                Loading preview…
              </div>
            </div>
          ) : state.error ? (
            <div className="grid flex-1 place-items-center p-6 text-center">
              <div className="max-w-sm space-y-3">
                <p className="text-sm text-weak">{state.error}</p>
                {state.signedUrl && (
                  <Button asChild size="sm">
                    <a href={state.signedUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="size-3.5" /> Open file directly
                    </a>
                  </Button>
                )}
              </div>
            </div>
          ) : state.isPdf && iframeSrc ? (
            <iframe
              key={iframeSrc}
              src={iframeSrc}
              title={state.name}
              className="h-full w-full flex-1 border-0"
            />
          ) : (
            <pre className="h-full w-full flex-1 overflow-auto whitespace-pre-wrap bg-white p-6 font-sans text-sm leading-relaxed text-neutral-800">
              {state.text ?? ""}
            </pre>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
