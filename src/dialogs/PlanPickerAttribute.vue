<script setup lang="ts">
import BIcon from '@/components/B/BIcon.vue';
import { B } from '@/composables/BUtils';
import { computed, inject, ref, type PropType } from 'vue';

const emit = defineEmits(["change"])

const props = defineProps({
  details: {
    type: Object || null,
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
  attr: {
    type: Object,
    required: true
  },
})

const pickedValue = ref<string|null>(null)

const valuesList = computed(() => {
  const list:any = {}
  props.planlist.forEach((pln:any) => {
    // Get this plan's attribute value for the attribute in question
    const attr = pln.attrs[props.attr.id]
    if (attr) { // Oh my... plan may not have attribute :(
      let val = attr.value
      if (!list[val]) {
        list[val] = {plans:[], struct:attr.struct,  picked:false, active:true}
      }
      list[val].plans.push(pln.plncod)
    }
  })
  return list
})

const showRow = (data:any, testValue:string):boolean => {
  if (testValue == 'null') return false
  // If a plancode has been selected
  if (props.plncod != '') {
    // Is it the opt out plan?
    const plans:any[] = props.planlist.filter((p:any) => p.plncod == props.plncod)
    if (plans.length == 0) return false // Opt Out plan
    // No, it is a bonafide plan... only show if this value matches the plan
    const thisPlan:any = plans[0]
    const show = (thisPlan.attrs[props.attr.id].value == testValue)
    return show
  } else {
    // No plan has been selected
    let show = false
    if (pickedValue.value == null) {
      show = true
    } else {
      show = pickedValue.value == testValue
    }
    return show
  }
}

const cbIcon = (data:any, testValue:string):string => {
  let checked = false
  let color = ''
  // console.log(data)
  checked = (pickedValue.value == testValue)
  if (checked) color = '#green '

  if (Object.keys(valuesList.value).length < 2) {
    if (!checked) color = '#silver '
  } else if (props.plncod != '') {
    if (checked) {
      color = '#green '
    } else {
      color = '#silver '
    }
  // } else {
  //   color = checked ? '#green ' : ''
  }


  const icn = checked ? "solid square-check" : "square"
  return `${color}${icn}`
}

const pickValue = (val:string, data:any) => {
  // if (Object.keys(valuesList.value).length == 1) return
  // console.log("Val:",val, "Data:",data)
  if (pickedValue.value == val) {
    pickedValue.value = null
  } else {
    pickedValue.value = val
  }
  emit('change', pickedValue.value)
}
const resetState = () => {
  pickedValue.value = null
}
defineExpose({ resetState });
</script>

<template>
  <template v-for="(data, val, index) of valuesList" :key="index" >
  <div v-if="showRow(data, val as string)"
      class="val"
      @click="pickValue(val as string, data)">
    <BIcon :icon="cbIcon(data, val as string)">
        {{ val }}{{ B.codeToText.attrStructure(data.struct) }}
    </BIcon>
  </div>
  </template>
</template>

<style lang="css" scoped>
div.val {
  cursor: pointer;
  vertical-align: top;
}
</style>
