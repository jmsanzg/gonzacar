<template>
  <div class="app-shell">
    <TopBar v-if="screen !== 'race'" @home="screen = 'menu'" />

    <MainMenu v-if="screen === 'menu'" @go="screen = $event" />

    <ShopView v-else-if="screen === 'shop'" @back="screen = 'menu'" />

    <ModifyView
      v-else-if="screen === 'modify'"
      @back="screen = 'menu'"
      @shop="screen = 'shop'"
    />

    <RaceHub
      v-else-if="screen === 'races'"
      @back="screen = 'menu'"
      @start="startRace"
    />

    <RaceView
      v-else-if="screen === 'race' && raceConfig"
      :key="raceKey"
      :config="raceConfig"
      @exit="screen = 'races'"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import TopBar from './components/TopBar.vue'
import MainMenu from './components/MainMenu.vue'
import ShopView from './components/ShopView.vue'
import ModifyView from './components/ModifyView.vue'
import RaceHub from './components/RaceHub.vue'
import RaceView from './components/RaceView.vue'

const screen = ref('menu')
const raceConfig = ref(null)
const raceKey = ref(0)

function startRace(config) {
  raceConfig.value = config
  raceKey.value++
  screen.value = 'race'
}
</script>
