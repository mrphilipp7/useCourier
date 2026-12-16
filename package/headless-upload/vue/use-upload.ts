import {
  computed,
  getCurrentScope,
  onScopeDispose,
  shallowRef,
  toValue,
  type ComputedRef,
  type MaybeRefOrGetter,
  type ShallowRef,
} from "vue";
import { createUploader } from "../create-uploader.js";
import { getOverallUploadState } from "../overall.js";
import type {
  UploadOptions,
  OverallUploadState,
  UploadItem,
  UploadResult,
} from "../types.js";

export type UseUploadReturn<TUploadResponse> = {
  /** Every tracked file. Replaced (not mutated) on each change. */
  files: Readonly<ShallowRef<UploadItem[]>>;
  /** Aggregate status/progress across every tracked file. */
  overall: ComputedRef<OverallUploadState>;
  addFile: (file: File) => Promise<UploadResult<TUploadResponse>>;
  retryUpload: (id: string) => Promise<UploadResult<TUploadResponse>>;
  removeFile: (id: string) => void;
};

/**
 * #35: the Vue 3 composable — a thin adapter over the same createUploader
 * core the React hook uses, so behavior is identical.
 *
 * options can be a plain object, a ref, or a getter. It's resolved with
 * toValue() every time the core reads an option, so an upload always sees
 * the latest url, headers, and callbacks. It's the whole object that can be
 * reactive, not each field: several options are themselves functions
 * (headers, formFields, every callback), and toValue() on a field would
 * call them as if they were getters.
 *
 * Called inside a component's setup (or any effect scope), uploads still in
 * progress are cancelled when that scope is disposed — e.g. the component
 * unmounts. Outside a scope, nothing is cancelled automatically.
 */
export function useUpload<TUploadResponse = unknown>(
  options: MaybeRefOrGetter<UploadOptions<TUploadResponse>>,
): UseUploadReturn<TUploadResponse> {
  const uploader = createUploader<TUploadResponse>(() => toValue(options));

  // shallowRef: the core replaces the array (and each changed item) rather
  // than mutating it, so a reference change is all Vue needs to see — and a
  // deep ref would wrap every File in a proxy.
  const files = shallowRef(uploader.getFiles());
  const unsubscribe = uploader.subscribe(() => {
    files.value = uploader.getFiles();
  });

  const overall = computed(() => getOverallUploadState(files.value));

  if (getCurrentScope()) {
    onScopeDispose(() => {
      unsubscribe();
      uploader.abortAll();
    });
  }

  return {
    files,
    overall,
    addFile: uploader.addFile,
    retryUpload: uploader.retryUpload,
    removeFile: uploader.removeFile,
  };
}
