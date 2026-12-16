import React from "react";
import { createUploader } from "../create-uploader.js";
import { getOverallUploadState } from "../overall.js";
import type { OverallUploadState, UploadOptions } from "../types.js";
import { useLatest } from "./use-latest.js";

/**
 * Generic file-upload hook: tracks files, uploads them via XHR (for progress
 * events), and exposes lifecycle callbacks so consumers can layer their own
 * validation/side effects on top without forking the hook.
 *
 * #34: a thin React adapter over createUploader (create-uploader.ts), which
 * holds all of the upload logic. This file only connects it to React:
 * re-rendering when files change, supplying the latest props, and
 * cancelling uploads on unmount.
 */
export function useUpload<TUploadResponse>(
  props: UploadOptions<TUploadResponse>,
) {
  /**
   * #29: the uploader reads every option and callback through this, never
   * from a render's props, because an upload outlives the render it came
   * from.
   */
  const optionsRef = useLatest(props);

  // One uploader per component instance, kept for its lifetime. createUploader
  // only stores the getter; it reads optionsRef later, during uploads, never
  // during render — which this rule can't see from here.
  // eslint-disable-next-line react-hooks/refs
  const [uploader] = React.useState(() =>
    createUploader<TUploadResponse>(() => optionsRef.current),
  );

  const files = React.useSyncExternalStore(
    uploader.subscribe,
    uploader.getFiles,
    uploader.getFiles,
  );

  // Cancel any uploads still in progress when the consumer unmounts.
  React.useEffect(() => uploader.abortAll, [uploader]);

  const overall: OverallUploadState = React.useMemo(
    () => getOverallUploadState(files),
    [files],
  );

  return {
    files,
    addFile: uploader.addFile,
    retryUpload: uploader.retryUpload,
    removeFile: uploader.removeFile,
    overall,
  };
}
