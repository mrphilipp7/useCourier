import DefaultTheme from "vitepress/theme";
import type { Theme } from "vitepress";
import { defineComponent, h } from "vue";
import type { ComponentType } from "react";
import Layout from "./Layout.vue";
import ReactDemoMount from "./ReactDemoMount.vue";
import VueUploadDemo from "./VueUploadDemo.vue";
import VueLifecycleDemo from "./VueLifecycleDemo.vue";
import FrameworkTabs from "./FrameworkTabs.vue";
import { UploadDemo } from "./UploadDemo.js";
import { LifecycleDemo } from "./LifecycleDemo.js";
import "./custom.css";
import "./shadcn.css";

/** Registers a React demo as a Vue component usable directly in markdown. */
function reactDemo(component: ComponentType) {
  return defineComponent({
    setup: () => () => h(ReactDemoMount, { component }),
  });
}

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component("UploadDemo", reactDemo(UploadDemo));
    app.component("LifecycleDemo", reactDemo(LifecycleDemo));
    // Native Vue: the docs site is a Vue app, so no React mount needed.
    app.component("VueUploadDemo", VueUploadDemo);
    app.component("VueLifecycleDemo", VueLifecycleDemo);
    app.component("FrameworkTabs", FrameworkTabs);
  },
} satisfies Theme;
