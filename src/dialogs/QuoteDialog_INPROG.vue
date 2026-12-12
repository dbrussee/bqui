<!-- eslint-disable @typescript-eslint/no-explicit-any -->
<script setup lang="ts">
import { computed, inject, useId, type Ref } from 'vue'
import { B } from '@/composables/BUtils';
import BButton from '@/components/B/BButton.vue';
import BConfirm from '@/components/B/BConfirm.vue';
import BPrompt from '@/components/B/BPrompt.vue';
import PlanPicker from '@/dialogs/PlanPicker.vue';
import type { Iquote } from '@/types';
import { appUserStore } from '@/stores/AppUserStore';
const uStore = appUserStore()
import { QuoteStore } from '@/stores/QuoteStore';
const qStore = QuoteStore()
const localQuote = inject<Ref<Iquote> | null>('sharedLocalQuote', null)
const getPlansAndAttributes = inject('sharedGetPlansAndAttributes')
const quoteAttrs = inject('sharedQuoteAttrs') as any
const allPlans = inject('sharedAllPlans') as any

const props = defineProps({
  unique_key: { // Forces a refresh each time the screen opens
    type: Number,
    required: true
  },
})

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save', payload: Iquote): void
  (e: 'name', payload: Iquote): void
  (e: 'submit', payload: Iquote): void
  (e: 'delete'): void
}>()

const handler = {
  MEDpopId: useId(),
  DRUpopId: useId(),
  DENpopId: useId(),
  VISpopId: useId(),
  editPlan: (family:string) => {
    if (!localQuote) return
    handler.closePicker()
    if (family == 'MED') B.popup.showModal(handler.MEDpopId)
    if (family == 'DRU') B.popup.showModal(handler.DRUpopId)
    if (family == 'DEN') B.popup.showModal(handler.DENpopId)
    if (family == 'VIS') B.popup.showModal(handler.VISpopId)
  },
  closePicker: () => {
    B.popup.close(handler.MEDpopId)
    B.popup.close(handler.DRUpopId)
    B.popup.close(handler.DENpopId)
    B.popup.close(handler.VISpopId)
  },
  close: () => {
    emit('close')
  },
  save: () => {
    emit('save', localQuote!.value)
    handler.closePicker()
  },
  submit: () => {
    if (localQuote) emit('submit', localQuote.value)
  },
  name: (newName:string) => {
    if (!localQuote) return
    localQuote.value.descr = newName
    emit('name', localQuote.value)
  },
  setPlan: (family:string, plncod:string) => {
    if (!localQuote) return
    if (family == 'MED') {
      // let changed = false
      if (localQuote.value.med_plan != plncod) {
        localQuote.value.med_plan = plncod
        // changed = true
      }
      // if (changed) emit('save', localQuote.value)
    }
    if (family == 'DRU') {
      if (localQuote.value.dru_plan != plncod) {
        localQuote.value.dru_plan = plncod
        // emit('save', localQuote.value)
      }
    }
    if (family == 'DEN') {
      if (localQuote.value.den_plan != plncod) {
        localQuote.value.den_plan = plncod
        // emit('save', localQuote.value)
      }
    }
    if (family == 'VIS') {
      if (localQuote.value.vis_plan != plncod) {
        localQuote.value.vis_plan = plncod
        // emit('save', localQuote.value)
      }
    }
    // if (plncod != '') handler.closeEditor()
  },
  delete: () => {
    emit('delete')
  }
}



const getPlancodeDetails = (qtype:string, plncod:string):any => {
  if (!localQuote) return {}
  if (!allPlans.value) return {}
  const plans = allPlans.value[qtype]
  if (!plans) return {}
  const plan = plans.find((p:any) => {
    return p.plncod == plncod
  })
  if (!plan) return {}
  // console.dir(plan.attributes)
  return plan
}

const canSubmit = computed(() => {
  if (!localQuote) return false // no quote
  // console.log("canSubmit:", localQuote.value)
  if (qStore.working != null) return false // working
  if (localQuote.value.qtype == 'MED') {
    if (localQuote.value.med_plan == '') return false // no med
    if (localQuote.value.dru_plan == '') return false // no dru
  }
  if (localQuote.value.qtype == 'DEN') {
    if (localQuote.value.den_plan == '') return false // no den
  }
  if (localQuote.value.qtype == 'VIS') {
    if (localQuote.value.vis_plan == '') return false // no vis
  }
  return true
})
</script>

<template v-else-if="localQuote.status == 'INPROG'">
  <table class="form-table" style="width: 100%" v-if="localQuote">
    <tbody>
      <tr>
        <th style="width:6.5em;">Started:</th>
        <td class="info">{{ B.format.ts(localQuote.crttms) }} by {{ localQuote.crtusr }}</td>
      </tr>
      <tr v-if="localQuote.crttms != localQuote.updtms">
        <th>Updated:</th>
        <td class="info">{{ B.format.ts(localQuote.updtms) }} by {{ localQuote.updusr }}</td>
      </tr>
      <tr><td colspan="2"><hr style="margin-top:.3em; margin-bottom:.3em;"/></td></tr>
      <tr><th>Prospect:</th><td class="info">{{ localQuote.prospect_name }} ({{ localQuote.prospect_id }})</td></tr>
      <tr><th>Agent:</th><td class="info">{{ localQuote.agent_fstnam + ' ' + localQuote.agent_lstnam }} ({{ localQuote.agent_id }})</td></tr>
      <tr><th>Product:</th><td class="info">{{ B.codeToText.rlob(localQuote.rlob) }} ({{ localQuote.rlob }})</td></tr>

      <tr><th>Funding:</th><td class="info">{{ B.codeToText.funding(localQuote.funding) }}</td></tr>
      <tr>
        <th :style="{color:localQuote.descr == '' ? 'red' : ''}">Name:</th>
        <td>{{ localQuote.descr }}
          <BPrompt required @change="handler.name" :text="localQuote.descr" prompt="Quote Name"/>
        </td>
      </tr>
      <tr><td colspan="2"><hr style="margin-top:.3em; margin-bottom:.3em;"/></td></tr>
      <tr>
        <th>Design:</th>
        <td>
          <label><input @click="getPlansAndAttributes()" :disabled="uStore.isUserReadOnly()" type='radio' name="nonstd_value" v-model="localQuote.nonstd" value='N'> Standard</label>&nbsp;
          <label><input @click="getPlansAndAttributes()" :disabled="uStore.isUserReadOnly()" type='radio' name="nonstd_value" v-model="localQuote.nonstd" value='Y'> Non-Std</label>&nbsp;
          <label><input @click="getPlansAndAttributes()" :disabled="uStore.isUserReadOnly()" type='radio' name="nonstd_value" v-model="localQuote.nonstd" value='C'> Custom</label>
        </td>
      </tr>
      <tr><td colspan="2"><hr style="margin-top:.3em; margin-bottom:.3em;"/></td></tr>
      <template v-if="localQuote.qtype == 'MED'">
        <tr>
          <td colspan="2">
            <table class="centerme">
              <tbody>
                <tr>
                  <th :style="{color:!localQuote.med_plan ? 'red' : ''}">Medical Plan:</th>
                  <td style="padding-right: 3em;">
                    <span class="anchor" @click="handler.editPlan('MED')">{{ localQuote.med_plan ? localQuote.med_plan : 'Pick Plan' }}...</span>
                  </td>
                  <th :style="{color:!localQuote.dru_plan ? 'red' : ''}">Drug Plan:</th>
                  <td>
                    <span class="anchor" @click="handler.editPlan('DRU')">{{ localQuote.dru_plan ? localQuote.dru_plan : 'Pick Plan' }}...</span>
                    <!-- <span v-if="localQuote.dru_plan == ''" style="color: red;"> ** Required to submit</span> -->
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </template>
      <tr v-if="localQuote.qtype == 'DEN'">
        <th :style="{color:!localQuote.den_plan ? 'red' : ''}">Dental Plan:</th>
        <td colspan="3">
            <span class="anchor" @click="handler.editPlan('DEN')">{{ localQuote.den_plan ? localQuote.den_plan : 'Pick Plan' }}...</span>
            <span v-if="localQuote.den_plan == ''" style="color: red;"> ** Required to submit</span>
        </td>
      </tr>
      <tr v-if="localQuote.qtype == 'VIS'">
        <th :style="{color:!localQuote.vis_plan ? 'red' : ''}">Vision Plan:</th>
        <td colspan="3">
            <span class="anchor" @click="handler.editPlan('VIS')">{{ localQuote.vis_plan ? localQuote.vis_plan : 'Pick Plan' }}...</span>
            <span v-if="localQuote.vis_plan == ''" style="color: red;"> ** Required to submit</span>
       </td>
      </tr>

    </tbody>
  </table>

  <div class="buttonbar">
    <BConfirm v-if="localQuote && uStore.getUserRightValue('QUOTE_DELETE') == 'Y'" style="float: left;" class="anchor" gapright @confirm="handler.delete"
      pos="T2R"
      :disabled="uStore.isUserReadOnly() || localQuote.id < 0"
      tabindex="-1"
      heading="Permanently Delete Quote"
      icon="trash-can_">
      <template #message>
        Since this quote has a status of 'In Progress',
        you are allowed to permanently delete it. However:
        <span style="color: red">NOTE: This action cannot be undone!</span>
        <p>Are you sure you want to delete this quote?</p>
      </template>
    </BConfirm>

    <BButton class="anchor" icon="#red solid x_" @click="handler.close">Close</BButton>&nbsp;
    <!-- <BButton v-if="localQuote && !uStore.isUserReadOnly()"
      :class="localQuote.status == 'INPROG' ? 'anchor' : 'modern'"
      icon="floppy-disk_"
      @click="handler.save"
      :disabled="qStore.working != null || localQuote.descr == ''">Save Changes</BButton>&nbsp; -->
    <BConfirm v-if="localQuote && localQuote.nonstd == 'N' && !uStore.isUserReadOnly()"
      class="good"
      icon="solid share_"
      heading="Submit Standard Quote"
      pos="T"
      :disabled="!canSubmit"
      @confirm="handler.submit">Submit?
      <template #message>
        After submitting this quote, you will be asked to select Proposals to link the quote to.
      </template>
    </BConfirm>
    <BConfirm v-if="localQuote && localQuote.nonstd == 'Y' && !uStore.isUserReadOnly()"
      class="good"
      icon="solid coins_"
      heading="Non-Standard Quote Submission"
      pos="T"
      :disabled="!canSubmit"
      @confirm="handler.submit">Request Rates?
      <template #message>
        <p>After requesting rates for this quote, you will be asked to select Proposals to link the quote to.</p>
        <p>Once rates are available, the quote will move to Ready status.</p>
      </template>
    </BConfirm>
    <BConfirm v-if="localQuote && localQuote.nonstd == 'C' && !uStore.isUserReadOnly()"
      class="good"
      icon="solid user-check_"
      heading="Custom Quote Submission"
      pos="T"
      :disabled="!canSubmit"
      @confirm="handler.submit">Request Approval?
      <template #message>
        <p>After submitting this quote for approval, you will be asked to select Proposals to link the quote to.</p>
        <p>When the quote is approved and rates are available, the quote will move to Ready status.</p>
      </template>
    </BConfirm>
  </div>

  <dialog style="width: 45em;" :id="handler.MEDpopId">
    <PlanPicker v-if="localQuote"
      @cancel="handler.closePicker()"
      @change="handler.setPlan('MED',$event)"
      @switch="handler.editPlan($event)"
      @save="handler.save()"
      family="MED"
      :quote="localQuote"
      :attrs="quoteAttrs.MED || []"
      :plncod="localQuote.med_plan"
      :planlist="qStore.planList"
      :details="getPlancodeDetails('MED', localQuote.med_plan) || {}">
    </PlanPicker>
  </dialog>
  <dialog style="width: 45em;" :id="handler.DRUpopId">
    <PlanPicker v-if="localQuote"
      @cancel="handler.closePicker()"
      @change="handler.setPlan('DRU',$event)"
      @switch="handler.editPlan($event)"
      @save="handler.save()"
      family="DRU"
      :quote="localQuote"
      :attrs="quoteAttrs.DRU || []"
      :plncod="localQuote.dru_plan"
      :planlist="qStore.drugPlanList"
      :details="getPlancodeDetails('DRU', localQuote.dru_plan) || {}">
    </PlanPicker>
  </dialog>
  <dialog style="width: 45em;" :id="handler.DENpopId">
    <PlanPicker v-if="localQuote"
      @cancel="handler.closePicker()"
      @change="handler.setPlan('DEN',$event)"
      @save="handler.save()"
      family="DEN"
      :quote="localQuote"
      :attrs="quoteAttrs.DEN || []"
      :plncod="localQuote.den_plan"
      :planlist="qStore.planList"
      :details="getPlancodeDetails('DEN', localQuote.den_plan) || {}">
    </PlanPicker>
  </dialog>
  <dialog style="width: 45em;" :id="handler.VISpopId">
    <PlanPicker v-if="localQuote"
      @cancel="handler.closePicker()"
      @change="handler.setPlan('VIS',$event)"
      @save="handler.save()"
      family="VIS"
      :quote="localQuote"
      :attrs="quoteAttrs.VIS || []"
      :plncod="localQuote.vis_plan"
      :planlist="qStore.planList"
      :details="getPlancodeDetails('VIS', localQuote.vis_plan) || {}">
    </PlanPicker>
    <div class="buttonbar">
      <BButton @click="handler.closePicker()" class="anchor" icon="#red solid x">Close</BButton>
    </div>
  </dialog>

</template>

<style lang="css" scoped>
.planlist {
  height: calc(100vh - 24em);
  width: 100%;
  overflow-y: scroll;
}
</style>
