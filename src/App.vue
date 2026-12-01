<script setup lang="ts">
import ToastContainer from './components/ToastContainer.vue'
import MainPage from './pages/MainPage.vue'
import NewProspectPopup from './popups/NewProspect/NewProspectPopup.vue';
import SearchProspectPopup from './popups/SearchProspect/SearchProspectPopup.vue';
import { appStore } from './stores/AppStore.ts';
import { appUserStore } from './stores/AppUserStore.ts';
import { onMounted, onUnmounted } from 'vue';

const theme = localStorage.getItem("bq-ui-theme")
if (theme) {
  appUserStore().applyTheme(theme)
}
appStore().initialize()

const screenshotHandler = async (event:PointerEvent) => {
  if (!event.ctrlKey && !event.metaKey) return
  const target = event.target as HTMLElement
  const dlg = target.closest('dialog')
  const app = appStore()
  const pop = target.closest('[popover]')
  if (pop) {
    app.snapshotThing(pop)
    return
  }
  if (dlg) {
    app.snapshotThing(dlg)
    return
  }
  const btbl = target.closest('fieldset')
  if (btbl) {
    app.snapshotThing(btbl)
    return
  }
  const main = target.closest('main')
  if (main) {
    app.snapshotThing(main)
    return
  }
}
onMounted(() => document.addEventListener('click', screenshotHandler))
onUnmounted(() => document.removeEventListener('click', screenshotHandler))

</script>

<style scoped></style>

<template>
  <MainPage />
  <ToastContainer />
  <NewProspectPopup />
  <SearchProspectPopup />

</template>
