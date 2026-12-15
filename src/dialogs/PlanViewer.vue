<script setup lang="ts">
import { computed, inject, type PropType } from 'vue';
import type { Iquote } from '@/types';
import { B } from '@/composables/BUtils';
import BButton from '@/components/B/BButton.vue';
const quoteAttrs = inject('sharedQuoteAttrs') as any
const allPlans = inject('sharedAllPlans') as any

const emit = defineEmits(["change", "switch", "cancel", "save"])

const props = defineProps({
  family: {
    type: String,
    required: true
  },
  plncod: {
    type: String,
    required: true
  },
  details: {
    type: Object || null,
    required: true
  },
  quote: {
    type: Object as PropType<Iquote>,
    required: true
  },
})


const planDetails = computed(() => {
  if (!props.quote) return {}
  if (!allPlans.value) return {}
  const plans = allPlans.value[props.family]
  if (!plans) return {}
  const plan = plans.find((p:any) => {
    return p.plncod == props.plncod
  })
  if (!plan) return {}
  return plan
})
const getPlanAttrValue = (attrid:string):string => {
  console.log(planDetails.value)
  if (!planDetails.value) return ""
  const planAttribute = planDetails.value.attrs[attrid]
  if (!planAttribute) return ""
  const value = planAttribute.value || ''
  const struct = B.codeToText.attrStructure(planAttribute.struct)
  return `${value}${struct}`
}

</script>

<template>
<div class="titlebar">{{ B.codeToText.qtype(props.family) }} Plan Code Viewer
</div>
<fieldset>
  <legend>Plan Code {{ props.plncod }} {{ planDetails.name }}</legend>
  <div class="container">
    <table style="width:100%" v-if="quoteAttrs && props.details">
      <tbody>
        <tr v-for="(attr, rn) of quoteAttrs[props.family]" :key="rn" class="row">
          <td class="val" style="width:60%">{{ attr?.descr }}</td>
          <td class="val">{{ getPlanAttrValue(attr.id) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</fieldset>
<div class="buttonbar">
  <template v-if="props.family == 'MED'">
    Switch to <BButton :icon="B.codeToText.qtypeIcon('DRU')" @click="emit('switch', 'DRU')">Drug Plan</BButton>
     {{ quote.dru_plan }}
  </template>
  <template v-if="props.family == 'DRU'">
    Switch to <BButton :icon="B.codeToText.qtypeIcon('MED')" @click="emit('switch', 'MED')">Medical Plan</BButton>
     {{ quote.med_plan }}
  </template>
  <BButton gapleft @click="emit('cancel')" class="anchor" icon="#red solid x">Close</BButton>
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
