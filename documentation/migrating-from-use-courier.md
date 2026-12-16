# Migrating from use-courier

`headless-upload` is the new name of `use-courier`. Version 2.0.0 is the first release under the new name. It behaves exactly like `use-courier` 1.0.0, so migrating only means installing the new package and renaming what you import. Your backend doesn't need any changes.

## 1. Swap the package

::: code-group

```bash [npm]
npm uninstall use-courier
npm install headless-upload
```

```bash [yarn]
yarn remove use-courier
yarn add headless-upload
```

```bash [pnpm]
pnpm remove use-courier
pnpm add headless-upload
```

```bash [bun]
bun remove use-courier
bun add headless-upload
```

:::

## 2. Rename the imports

| `use-courier`                       | `headless-upload`            |
| ----------------------------------- | ---------------------------- |
| `"use-courier"`                     | `"headless-upload"`          |
| `"use-courier/react"`               | `"headless-upload/react"`    |
| `"use-courier/vue"`                 | `"headless-upload/vue"`      |
| `useCourier`                        | `useUpload`                  |
| `CourierOptions`, `UseCourierProps` | `UploadOptions`              |
| `UseCourierReturn` (Vue only)       | `UseUploadReturn` (Vue only) |

`UseCourierProps` was a deprecated name for `CourierOptions`, and it has no separate replacement.

::: code-group

```ts [React]
import { useCourier } from "use-courier"; // [!code --]
import { useUpload } from "headless-upload"; // [!code ++]

const { files, addFile } = useCourier({ url: "/api/uploads" }); // [!code --]
const { files, addFile } = useUpload({ url: "/api/uploads" }); // [!code ++]
```

```ts [Vue]
import { useCourier } from "use-courier/vue"; // [!code --]
import { useUpload } from "headless-upload/vue"; // [!code ++]

const { files, addFile } = useCourier({ url: "/api/uploads" }); // [!code --]
const { files, addFile } = useUpload({ url: "/api/uploads" }); // [!code ++]
```

:::

Everything else keeps its name: every option and callback, the returned `files`, `overall`, `addFile`, `retryUpload` and `removeFile`, the error classes, and the other exported types.

## If you stay on use-courier

Versions of `use-courier` that are already published stay on npm and keep working. New features and fixes are released only as `headless-upload`.
