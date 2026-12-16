<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo.png" />
    <img src="assets/logo-light.png" alt="headless-upload logo" width="100%" />
  </picture>
</p>

# headless-upload

[![npm version](https://img.shields.io/npm/v/headless-upload.svg)](https://www.npmjs.com/package/headless-upload)
[![license](https://img.shields.io/npm/l/headless-upload.svg)](https://github.com/mrphilipp7/headless-upload/blob/main/LICENSE)

A headless React hook and Vue 3 composable for file uploads with real progress tracking, retries, cancellation, and chunked uploads for large files.

> Previously published as `use-courier`. See [Migrating from use-courier](https://mrphilipp7.github.io/headless-upload/migrating-from-use-courier).

## Why headless-upload?

`fetch` can't report upload progress — there's no way to know how many bytes of a file have actually been sent, only when the whole request finishes. `useUpload` uses `XMLHttpRequest` under the hood specifically to expose real 0-100% upload progress, wrapped in a small, typed, headless hook you build your own upload UI on top of.

- **Real upload progress** — accurate 0-100% progress per file as bytes are actually sent, not a spinner
- **Retries** — re-run a failed upload without asking the user to re-select the file
- **Cancellation** — abort an in-flight upload, or every upload in flight on unmount
- **Chunked uploads** — automatically splits large files into sequential requests, retrying failed chunks independently
- **Authenticated APIs** — send auth headers (including async tokens), cookies, and extra form fields with every request
- **Lifecycle callbacks** — `beforeUpload`, `onUploadSuccess`, `onUploadError`, `onUploadFinish`, `onUploadRetry`, `onRemoveFile`
- **React and Vue** — the same API as a React hook (`headless-upload`) and a Vue 3 composable (`headless-upload/vue`)
- **Headless** — no UI, no styling opinions; works with any component library
- **Typed** — full TypeScript support, generic over your API's response shape

## Installation

```bash
npm install headless-upload
```

`headless-upload` supports React 18 and 19, and Vue 3.3 and later. Install only the framework you use.

## Basic usage

### React

```tsx
import type { ChangeEvent } from "react";
import { useUpload } from "headless-upload";

export function FileUpload() {
  const { files, addFile } = useUpload({
    url: "/api/uploads",
  });

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    Array.from(event.target.files ?? []).forEach((file) => {
      void addFile(file);
    });
  }

  return (
    <>
      <input type="file" multiple onChange={handleFileChange} />
      {files.map((item) => (
        <p key={item.id}>
          {item.file.name}: {item.status} ({item.uploadProgress}%)
        </p>
      ))}
    </>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { useUpload } from "headless-upload/vue";

const { files, addFile } = useUpload({ url: "/api/uploads" });

function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  Array.from(input.files ?? []).forEach((file) => addFile(file));
}
</script>

<template>
  <input type="file" multiple @change="handleFileChange" />
  <p v-for="item in files" :key="item.id">
    {{ item.file.name }}: {{ item.status }} ({{ item.uploadProgress }}%)
  </p>
</template>
```

## Documentation

Full API reference, backend integration guides for Express, Next.js, TanStack Start, and Hono, large-file chunking details, and a Shadcn attachments integration:

[headless-upload documentation](https://mrphilipp7.github.io/headless-upload/)

The docs also publish an [`llms.txt`](https://mrphilipp7.github.io/headless-upload/llms.txt) and [`llms-full.txt`](https://mrphilipp7.github.io/headless-upload/llms-full.txt) for LLM tooling.

## License

MIT © [Zach Philipp](https://github.com/mrphilipp7)
