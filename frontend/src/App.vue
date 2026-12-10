<script setup>
import Keyboard from "./components/Keyboard.vue";
</script>

<template>
  <div class="app-shell">
    <div class="keyboard-wrapper">
      <Keyboard />
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  width: 100%;
  height: 100vh;
  overflow-y: auto;
  background: var(--bg-gradient);
}

.keyboard-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 100%;
  padding: 12px 0 20px;
  box-sizing: border-box;
}
</style>
