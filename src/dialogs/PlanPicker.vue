<script setup lang="ts">
import { computed, ref, type PropType, onBeforeUpdate } from 'vue';
import type { Iquote } from '@/types';
import { B } from '@/composables/BUtils';

import BButton from '@/components/B/BButton.vue';
import BIcon from '@/components/B/BIcon.vue';
import PlanPickerAttribute from './PlanPickerAttribute.vue';
import BPopup from '@/components/B/BPopup.vue';
import BPopupMenuItem from '@/components/B/BPopupMenuItem.vue';
import BConfirm from '@/components/B/BConfirm.vue';

const emit = defineEmits(["change", "switch", "cancel", "save"])
const plncod_dropdown = ref<InstanceType<typeof BPopup> | null>(null)

const props = defineProps({
  family: {
    type: String,
    required: true
  },
  plncod: {
    type: String,
    required: true
  },
  planlist: {
    type: Array,
    required: true
  },
  quote: {
    type: Object as PropType<Iquote>,
    required: true
  },
  details: {
    type: Object || null,
    required: true
  },
  attrs: {
    type: Array as PropType<Array<Record<string, any>>> | null,
    required: true
  },
})

const getNoPlanCode = () => {
  if (props.family == 'MED') return 'M_NOPLN'
  if (props.family == 'DRU') return 'R_NOPLN'
  if (props.family == 'DEN') return 'D_NOPLN'
  if (props.family == 'VIS') return 'V_NOPLN'
  return "X_NOPLN"
}

const childRefs = ref<InstanceType<typeof PlanPickerAttribute>[]>([]);

// Collects every mounted instance automatically
function collectChildRef(el: unknown) {
  if (el) {
    childRefs.value.push(el as InstanceType<typeof PlanPickerAttribute>);
  }
}

// Clear the list before re-renders so unmounted instances aren't kept
onBeforeUpdate(() => {
  childRefs.value = [];
});

function resetAttributes() {
  childRefs.value.forEach((child) => child.resetState());
}
const saveState = () => {
  if (filteredPlanList.value.length == 1) {
    const plan:any = filteredPlanList.value[0]
    emit('change', plan.plncod)
    emit('save')
  }
}

const appliedFilters = ref<any>({})
const updateFilter = (attr:any, value:string) => {
  const prePlan = props.plncod
  if (value == null) {
    delete appliedFilters.value[attr.id]
  } else {
    appliedFilters.value[attr.id] = value
  }
  if (filteredPlanList.value.length == 1) {
    if (prePlan == '') {
      const newPlncod:any = filteredPlanList.value[0]
      // emit('change', newPlncod.plncod)
    }
  } else {
    // if (prePlan != '') emit('change', '')
  }
}
const filteredPlanList = computed<any[]>(() => {
  const list = props.planlist.filter((p:any) => {
    if (props.plncod != '') return (p.plncod == props.plncod)
    let ok = true
    Object.keys(appliedFilters.value).forEach(key => {
      const pattr = p.attrs[key]
      if (!pattr) {
        ok = false
      } else {
        if (pattr.value != appliedFilters.value[key]) ok = false
      }
    })
    return ok
  })
  return list
})
const reset = () => {
  emit('change','')
  appliedFilters.value = {}
  resetAttributes()
}
const setPlan = () => {
  if (filteredPlanList.value.length == 1) {
    const plan:any = filteredPlanList.value[0]
    emit('change', plan.plncod)
  }
}
const filteredPlan = () => {
  if (props.plncod != '') {
    return props.plncod
  }
  if (filteredPlanList.value.length == 1) {
    const plan:any = filteredPlanList.value[0]
    return plan.plncod
  } else {
    return "Plan"
  }
}

const menuDisplay = computed(() => {
  if (filteredPlanList.value.length == 1) {
    const plan:any = filteredPlanList.value[0]
    return plan.plncod
  } else {
    return `${filteredPlanList.value.length} plans`
  }
})
const menuItemIcon = (p:any) => {
  if (p.plncod == props.plncod) return '#green solid circle-dot'
  if (filteredPlanList.value.length == 1) return '#green solid circle-dot'
  return '#gray circle'
}
const clickPlncod = (plncod:string) => {
  emit('change', plncod)
  plncod_dropdown.value?.close()
}
</script>

<template>
<div class="titlebar"><BIcon icon="solid filter_"/>{{ B.codeToText.qtype(props.family) }} Plan Selector
  <template v-if="props.family == 'MED'">
    | Switch to <BButton v-if="props.family == 'MED'" :class="props.quote.dru_plan == '' ? 'bad' : 'modern'" :icon="B.codeToText.qtypeIcon('DRU')" @click="emit('switch', 'DRU')">Drug Plan</BButton>
     {{ quote.dru_plan }}
  </template>
  <template v-if="props.family == 'DRU'">
    | Switch to <BButton v-if="props.family == 'DRU'" :class="props.quote.med_plan == '' ? 'bad' : 'modern'" :icon="B.codeToText.qtypeIcon('MED')" @click="emit('switch', 'MED')">Medical Plan</BButton>
     {{ quote.med_plan }}
  </template>
</div>
<fieldset>
  <legend>
  <BPopup ref="plncod_dropdown" pos="R2B">{{ menuDisplay }}...
    <template #body>
      <div class="titlebar">Pick Plan Code</div>
      <BPopupMenuItem v-for="p in filteredPlanList || []" :key="p.plncod"
        :icon="menuItemIcon(p)"
        @click="clickPlncod(p.plncod)">{{ p.plncod + (p.name == '' ? '' :  ` (${p.name})`) }}</BPopupMenuItem>
    </template>
  </BPopup>
  <BConfirm class="anchor" icon="solid filter-circle-xmark_" gapleft @confirm="reset()">Reset Filters</BConfirm>
  </legend>
  <div class="container">
    <table style="width:100%" v-if="props.attrs && props.details">
      <tbody>
        <tr v-for="(attr, rn) of props.attrs" :key="rn" class="row">
          <td class="val" style="width:60%">{{ attr?.descr }}</td>
          <td class="val">
            <PlanPickerAttribute :ref="collectChildRef"
              @change="updateFilter(attr, $event)"
              :plncod="props.plncod"
              :attr="attr"
              :planlist="filteredPlanList"
              :details="props.details"></PlanPickerAttribute>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</fieldset>
<div class="buttonbar">
  <BButton @click="emit('cancel')" class="anchor" icon="#red solid x">Cancel</BButton>
  <BButton gapleft
    @click="saveState()"
    :disabled="filteredPlanList.length != 1"
    icon="floppy-disk_"
    class="modern">Save {{ filteredPlan() }}</BButton>
</div>
</template>

<style lang="css" scoped>
table {
  border-collapse: collapse;
}
tr.row {
  border-bottom: 1px solid sienna;
  &:hover {
    background-color: papayawhip;
  }
  td {
    vertical-align: top;
    padding-top: .2em;
    padding-bottom: .2em;
  }
}
div.container {
  position: relative;
  width: 100%;
  overflow-y: scroll;
  height: calc(100vh - 14em);
}
fieldset {
  border-radius: .4em;
  border-color: var(--form-prompt-color) !important;
  padding: .3em;
  padding-top: 0;
  width: 100%;
  backface-visibility: hidden;
  transform: translateZ(0);
  background-clip: padding-box;
  overflow: hidden;
  legend {
    color: var(--form-prompt-color) !important;
    margin-left: .7em;
    padding-left: .3em;
    padding-right: .3em;
    padding-bottom: 0;
  }
}
</style>
