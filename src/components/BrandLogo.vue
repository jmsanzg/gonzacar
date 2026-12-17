<template>
  <span class="brand-logo" :class="{ 'brand-logo--hero': hero }" role="img" aria-label="GONZACAR">
    <span class="brand-letters">G</span>
    <span class="brand-wheel" aria-hidden="true">
      <svg viewBox="0 0 64 64" focusable="false">
        <circle class="wheel-tire" cx="32" cy="32" r="28" />
        <g class="wheel-rotor">
          <circle class="wheel-tread" cx="32" cy="32" r="28" />
          <circle class="wheel-rim" cx="32" cy="32" r="21" />
          <g class="wheel-spokes">
            <line x1="32" y1="32" x2="32" y2="13" />
            <line x1="32" y1="32" x2="32" y2="13" transform="rotate(72 32 32)" />
            <line x1="32" y1="32" x2="32" y2="13" transform="rotate(144 32 32)" />
            <line x1="32" y1="32" x2="32" y2="13" transform="rotate(216 32 32)" />
            <line x1="32" y1="32" x2="32" y2="13" transform="rotate(288 32 32)" />
          </g>
          <circle class="wheel-hub" cx="32" cy="32" r="4.8" />
        </g>
        <circle class="wheel-arc" cx="32" cy="32" r="30" />
      </svg>
    </span>
    <span class="brand-letters">NZA</span>
    <span class="brand-car">CAR</span>
  </span>
</template>

<script setup>
defineProps({
  hero: { type: Boolean, default: false },
})
</script>
