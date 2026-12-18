import { ref } from 'vue';
import { appProspectStore } from '@/stores/ProspectStore';
import { appPageStore } from '@/stores/PageStore';

// Reference to the actual native HTML element
const popRef = ref<HTMLDialogElement | null>(null);

export function useSearchProspectPopup() {
  function openSearch() {
    popRef.value?.showModal()
  }
  function closeSearch() {
    popRef.value?.close()
  }
  async function loadProspect(pid:number):Promise<void> {
    appProspectStore().getProspect(pid, true)
    // appPageStore().page = "PROSPECT"
    closeSearch()
  }

  return {
    popRef,
    openSearch, closeSearch,
    loadProspect
  }
}
