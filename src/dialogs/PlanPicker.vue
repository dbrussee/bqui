<script setup lang="ts">
import { computed, inject, ref, watch, type PropType, type Ref } from 'vue';
import type { Iquote } from '@/types';
import { B } from '@/composables/BUtils';

import { appUserStore } from '@/stores/AppUserStore';
const uStore = appUserStore()
import BDropdownMenu from '@/components/B/BDropdownMenu.vue';
import BButton from '@/components/B/BButton.vue';
import PlanPickerAttribute from './PlanPickerAttribute.vue';

const getPlansAndAttributes = inject('sharedGetPlansAndAttributes')
const quotePlans = inject('sharedQuotePlans') as any
const quoteAttrs = inject('sharedQuoteAttrs') as any
const allPlans = inject('sharedAllPlans') as any

const emit = defineEmits(["change", "switch"])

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
      emit('change', newPlncod.plncod)
    }
  } else {
    if (prePlan != '') emit('change', '')
  }
}
const filteredPlanList = computed(() => {
  const list = props.planlist.filter((p:any) => {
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
</script>

<template>
<div class="titlebar">{{ B.codeToText.qtype(props.family) }} Plan Selector
  <template v-if="props.family == 'MED'">
    | Switch to <BButton v-if="props.family == 'MED'" :class="props.quote.dru_plan == '' ? 'bad' : 'modern'" :icon="B.codeToText.qtypeIcon('DRU')" @click="emit('switch', 'DRU')">Drug Plan {{ quote.dru_plan }}</BButton>
  </template>
  <template v-if="props.family == 'DRU'">
    | Switch to <BButton v-if="props.family == 'DRU'" :class="props.quote.med_plan == '' ? 'bad' : 'modern'" :icon="B.codeToText.qtypeIcon('MED')" @click="emit('switch', 'MED')">Medical Plan {{ quote.med_plan }}</BButton>
  </template>
</div>
<fieldset>
  <legend>
  <BDropdownMenu heading="Selected Plan"
    :options="[
      {value:'', text:'Filter By Attributes...'},
      '--',
      // {value:getNoPlanCode(), text:'None - Opt Out'},
      ...(filteredPlanList || []).map((pln:any) => ({
        value: pln.plncod,
        text: pln.plncod + (pln.name == '' ? '' : ` (${pln.name})`)
      }))
    ]"
    :value="props.plncod"
    @change="(val) => emit('change', val)" />
  </legend>
  <div class="container">
    <table style="width:100%" v-if="props.attrs && props.details">
      <tbody>
        <tr v-for="(attr, rn) of props.attrs" :key="rn" class="row">
          <td class="val" style="width:60%">{{ attr?.descr }}</td>
          <td class="val">
            <PlanPickerAttribute @change="updateFilter(attr, $event)"
              :plncod="props.plncod"
              :attr="attr"
              :planlist="props.planlist"
              :details="props.details"></PlanPickerAttribute>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</fieldset>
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
