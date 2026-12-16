<script setup lang="ts">
import DefaultTheme from "vitepress/theme";
import logoDark from "../../../assets/logo.svg";
import logoLight from "../../../assets/logo-light.svg";

const { Layout } = DefaultTheme;
</script>

<template>
  <Layout>
    <!-- The logo is a wide banner, so it sits above the title at full width
         instead of in the square image slot beside it. -->
    <template #home-hero-before>
      <div class="hero-banner">
        <img class="light-only" :src="logoLight" alt="headless-upload" />
        <img class="dark-only" :src="logoDark" alt="headless-upload" />
      </div>
    </template>
  </Layout>
</template>
