<!-- eslint-disable @typescript-eslint/no-explicit-any -->
<script setup lang="ts">
import { B } from '@/composables/BUtils';
import BButton from '@/components/B/BButton.vue';
import BConfirm from '@/components/B/BConfirm.vue';
import { appUserStore } from '@/stores/AppUserStore';
const uStore = appUserStore()
import { appProspectStore } from '@/stores/ProspectStore';
const pStore = appProspectStore()
import { proposalStore } from '@/stores/ProposalStore';
const ppStore = proposalStore()
import { computed, onMounted, onUpdated, ref, useId, watch } from 'vue';
import BTable from '@/components/B/BTable.vue';
import BIcon from '@/components/B/BIcon.vue';
import BPrompt from '@/components/B/BPrompt.vue';
import type { Iquote } from '@/types';
import BCheckbox from '@/components/B/BCheckbox.vue';

const cfgProposalsList = ref({
  pickedRow: null as any, // Starts off this way but changes when picked
  onPick: (row:any, ri:number, col:any, ci:number) => {
    cfgAddQuoteList.value.pickedRow = null
    ppStore.currentProposal = row
    cfgProposalsList.value.pickedRow = row
  },
  onDblpick: (row:any) => {

  },
  heading: 'Active Proposals',
  height: "8em",
  width: "calc(100vw - 200px - 1em)",
  no_rows_text: "No proposals",
  help: null,
  columns: [
    { id: "id", heading: "ID", width: "4em", flags: "R" },
    { id: "effdat", heading: "Effective", width: "5em" },
    { id: "selected", heading: "Selected", width: "6em" },
    { id: "status", heading: "Proposal Status", width: "9em" },
    { id: "descr", heading: "Name" },
  ]
})

const cfgAddQuoteList = ref({
  pickedRow: null,
  onPick: (row:any, ri:number, col:any, ci:number) => {
    if (row != cfgAddQuoteList.value.pickedRow) {
      cfgAddQuoteList.value.pickedRow = row
    }
    if (col?.id == 'extra') proposalHandler.toggleQuote(row)
  },
  onDblpick: (row:any) => {
    proposalHandler.toggleQuote(row)
  },
  heading: 'Available Quotes',
  height: "calc(100vh - 20em)",
  width: "calc(100vw - 200px - 1em)",
  no_rows_text: "No available quotes in selected proposal",
  help: `Available quotes:<ul><li>Match the proposal effective date</li><li>Are not In Progress</li><li>Are not Expired</li></ul>`,
  columns: [
    { id: "id", heading: "Quote", width: "4em", flags: "R" },
    { id: "extra", heading: "", width: "1.8em", flags: "C" },
    { id: "nonstd", heading: "Design", width: "5em", flags: "C" },
    { id: "funding", heading: "Fund", width: "3em", flags: "C", cellclass: "mono" },
    { id: "product", heading: "Product", width: "5.5em", cellclass: "mono" },
    { id: "status", heading: "Quote Status", width: "10em" },
    { id: "descr", heading: "Name" },
  ]
})

const quoteOptions = ref({
  cover: false,
  grpapp: true,
  details: false,
  rates: false,
  legal: false,
  tax: false,
  comp_benes: false,
  comp_rates: false
})

const quotesSummary = computed(() => {
  const rslt = {
    counts: {
      total: 0,
      ready: 0,
      not_ready: 0
    },
    total: "No Selected Proposal",
    ready: "",
    icon:""
  }
  const picked = ppStore.currentProposal
  if (!picked) return rslt
  const total = picked.quotes.length
  if (total == 0) {
    rslt.total = "No Quotes"
    return rslt
  }
  const totalText = B.format.valueWithUnits(total, "quote")
  const notReadyCount = picked.quotes.filter((q:Iquote) => {
    return q.status != 'READY'
  }).length
  let readyText = ""
  if (notReadyCount == 0) {
    switch(total) {
      case 1: readyText = "Ready"; break;
      case 2: readyText = "Both Are Ready"; break;
      default: readyText = "All Are Ready"; break;
    }
  } else {
    if (notReadyCount == total) {
      switch(total) {
        case 1: readyText = "Not Ready"; break;
        case 2: readyText = "Neither Are Ready"; break;
        default: readyText = "None Are Ready"; break;
      }
    } else {
      readyText = notReadyCount + B.format.plural(notReadyCount, " Is ", " Are ") + "Not Ready"
    }
  }
  rslt.counts.total = total
  rslt.counts.not_ready = notReadyCount
  rslt.counts.ready = total - notReadyCount
  rslt.total = totalText
  rslt.ready = readyText
  if (notReadyCount == 0) {
    rslt.icon = B.statusIcon("READY")
  } else {
    rslt.icon = B.statusIcon("RATEREQ")
  }
  return rslt
})

const monthsRange = computed(() => {
  const dates = <any[]>[];
  if (!uStore) return dates
  const today = new Date();

  // 1. Start on the 1st of the month, 3 months prior
  const startDate = new Date(today.getFullYear(), today.getMonth() - 2, 1);

  // 2. End 18 months past today (adjusting to cover that full month)
  const endDate = new Date(today.getFullYear(), today.getMonth() + 12, 1);

  // 3. Loop and push each month into the array
  const currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    dates.push(B.format.dateMMDDYYYY(currentDate))
    currentDate.setMonth(currentDate.getMonth() + 1);
  }

  return dates;
})
const formatStatusCell = (row:any, setStyle:any) => {
  setStyle((td:HTMLTableCellElement) => {
    const classname = "status" + row.status
    td.classList.add(classname)
  })
  return B.codeToText.quoteStatus(row.status)
}

const isInProposalIcon = (row:Iquote) => {
  const picked = ppStore.currentProposal
  if (!picked) return ""
  if (row.extra == "Y") {
    if (picked.status != 'INPROG') {
      return "#silver solid square-check"
    } else {
      return "#green solid square-check"
    }
  } else {
    if (picked.status != 'INPROG') {
      return "#silver solid ban"
    } else {
      return "square"
    }
  }
}

const proposalHandler = {
  id: useId(),
  quote_options_id: useId(),
  previewId: useId(),
  model: ref<any>({ effdat:"", descr:"", prospect_id:pStore.prospect?.id }),
  availableQuotes: computed(() => {
    const picked = ppStore.currentProposal
    if (!picked) return []
    return pStore.quotes.filter((q:Iquote) => {
      const qeff = B.format.effdat(q.effdat)
      const peff = B.format.effdat(picked.effdat)
      const alreadyInList = picked.quotes.find((pq:any) => {
        return q.id == pq.id
      })
      q.extra = alreadyInList ? "Y" : "N"
      return qeff == peff
        && 'INPROG,EXPIRED,ENROLLED'.indexOf(q.status) < 0
    }) || []
  }),
  async rename(newname:string) {
    if (newname == '') return
    await ppStore.renameProposal(ppStore.currentProposal.id, newname)
    btableProposals.value?.pickRowItem(ppStore.currentProposal)
  },
  async create() {
    if (this.model.value.effdat == '') return
    if (this.model.value.descr == '') {
      let descr = 'Quote Proposal'
      if (ppStore.proposaldata) {
        const effnode = ppStore.proposaldata[this.model.value.effdat]
        if (effnode) descr += ' #' + (effnode.length + 1)
      }
      this.model.value.descr = descr
    }
    ppStore.currentProposal = await ppStore.createProposal(this.model.value)
    btableProposals.value?.pickRowItem(ppStore.currentProposal)

    this.model.value.effdat = ''
    this.model.value.descr = ''
    B.popup.close(this.id)
  },
  async delete() {
    await ppStore.deleteProposal(ppStore.currentProposal.id)
    if (ppStore.proposaldata.length > 0) {
      btableProposals.value?.pickRowNumber(0)
    } else {
      // proposalHandler.availableQuotes.value = []
    }
  },
  async toggleQuote(quote_row:any) {
    const picked = ppStore.currentProposal
    if (picked.status != 'INPROG') return
    if (!quote_row.id || quote_row.id == '') return
    if (quote_row.extra == 'Y') { // It's on the list
      quote_row.extra = "N"
      await ppStore.removeQuote(picked.id, quote_row.id)
      btableProposals.value?.pickRowItem(ppStore.currentProposal)
    } else {
      quote_row.extra = "Y"
      await ppStore.addQuote(picked.id, quote_row.id)
      btableProposals.value?.pickRowItem(ppStore.currentProposal)
    }
  },
  showOptions() {
    B.popup.showModal(this.quote_options_id)
  }
}

const btableProposals = ref<InstanceType<typeof BTable> | null>(null)
onMounted(() => {
  if (ppStore.currentProposal) {
    if (cfgProposalsList.value.pickedRow == null || (cfgProposalsList.value.pickedRow.id != ppStore.currentProposal.id)) {
      btableProposals.value?.pickRowItem(ppStore.currentProposal)
    }
  }
})
onUpdated(() => {
  if (ppStore.currentProposal) {
    if (cfgProposalsList.value.pickedRow == null || (cfgProposalsList.value.pickedRow.id != ppStore.currentProposal.id)) {
      btableProposals.value?.pickRowItem(ppStore.currentProposal)
    }
  }
})
const getQuoteCount = (row:any, rn:number, setStyle:any) => {
  setStyle((td:HTMLTableCellElement) => {

    if (rn > 0) {
      const prior = ppStore.proposaldata[rn-1] as Iquote
      const tr = td.closest("tr")
      tr!.style.borderTop = (prior.effdat != row.effdat) ? '2px solid sienna' : ''
    }
    td.style.color = row.quotes.length == 0 ? 'red' : ''
  })
  return B.format.valueWithUnits(row.quotes.length, 'quote')
}
const formatNameCell = (row:any, setStyle:any) => {
  setStyle((td:HTMLTableCellElement) => {
    td.style.color = row.descr == '' ? 'oklch(from currentColor l c h / 0.25)' : ''
    td.style.fontStyle = row.descr == '' ? 'italic' : ''
  })
  if (row.descr == '') {
    return "Un-Named"
  } else {
    return row.descr
  }
}
</script>

<template>
  <BTable ref="btableProposals" :config="cfgProposalsList" :rows="ppStore.proposaldata || []">
    <template #column_effdat="{row}">{{ B.format.effdat(row.effdat) }}</template>
    <template #column_selected="{row, rn, setStyle}">{{ getQuoteCount(row, rn, setStyle) }}</template>
    <template #column_status="{row}"><BIcon :icon="B.statusIcon(row.status)" />{{ B.codeToText.quoteStatus(row.status) }}</template>

    <template #footer>
      <BButton gapright class="action" style="width: 150px;" icon="square-plus_" @click="B.popup.showModal(proposalHandler.id)">New Proposal&hellip;</BButton>
      <BPrompt required :disabled="!ppStore.currentProposal" pos="B2R" @change="proposalHandler.rename" :text="ppStore.currentProposal?.descr" :prompt="`Rename Proposal #${ppStore.currentProposal?.id}`">Rename...</BPrompt>
      &nbsp;&nbsp;
      <BButton @click="proposalHandler.showOptions()" :disabled="quotesSummary.counts.total == 0" icon="file-pdf_" class="modern" gapleft gapright>Generate PDF...</BButton>
      <BConfirm class="modern" :disabled="quotesSummary.counts.total == 0 || quotesSummary.counts.not_ready > 0" icon="thumbs-up_" pos="T">Enroll Proposal?</BConfirm>
      <BConfirm style="float: right;" gapleft
          :disabled="!ppStore.currentProposal || ppStore.currentProposal.quotes.length > 0"
          pos="B2L"
          icon="#red trash-can_"
          @confirm="proposalHandler.delete"
        >Delete?
        <template #message>
          Delete this proposal?
          <p style='color:red'>This cannot be undone</p>
        </template>
      </BConfirm>

    </template>
  </BTable>

  <BTable :config="cfgAddQuoteList" :rows="proposalHandler.availableQuotes.value" style="margin-top: 1em;">
    <template #column_extra="{row}"><BIcon :icon="isInProposalIcon(row)"></BIcon></template>
    <template #column_descr="{row, setStyle}">{{ formatNameCell(row, setStyle) }}</template>
    <template #column_product="{row}">{{ row.qtype }} {{ row.rlob }}</template>
    <template #column_status="{row, setStyle}"><BIcon :icon="B.statusIcon(row.status)">{{ formatStatusCell(row, setStyle) }}</BIcon></template>
    <template #column_nonstd="{row}">
      <span :class="{
        'nonstdY': row.nonstd == 'Y',
        'nonstdC': row.nonstd == 'C'}"
      >{{ B.codeToText.nonstd(row.nonstd) }}</span>
    </template>
    <!-- <template #footer>
      <BButton @click="proposalHandler.toggleQuote(cfgAddQuoteList.pickedRow)"
        gapright
        class="anchor"
        :disabled="!cfgAddQuoteList.pickedRow"
        icon="solid up-down"
      >Toggle</BButton>
    </template> -->
  </BTable>

  <dialog :id="proposalHandler.id">
    <div class="titlebar">New Proposal</div>
    <table class="form-table">
      <tbody>
        <tr><th>Effective:</th>
            <td>
              <select v-model="proposalHandler.model.value.effdat">
                <option value="">Select</option>
                <option v-for="m of monthsRange" :key="m" :value="m">{{ B.format.effdat(m) }}</option>
              </select>
            </td>
        </tr>
        <tr><th>Name:</th><td><input :placeholder="'Quote Proposal'" style="width: 30em;" v-model="proposalHandler.model.value.descr"></td></tr>
        <tr><td colspan="2">
          <div class="buttonbar">
            <BButton class="anchor" @click="B.popup.close(proposalHandler.id)" icon="#red solid x">Cancel</BButton>&nbsp;
            <BButton class="modern" @click="proposalHandler.create()" icon="solid share_">Create</BButton>
          </div>
        </td></tr>
      </tbody>
    </table>
  </dialog>
  <dialog :id="proposalHandler.quote_options_id" style="width: 35em">
    <div class="titlebar">Generate Proposal</div>
    <div class="infobar">
      The proposal PDF will consist of the following pages. They will be included
      in the order presented in the list below. You may elect to print any of the options
      but you must select at least one option.
    </div>
    <table class="form-table">
      <tbody>
        <tr><th>Include: </th><td colspan="2"><BCheckbox v-model="quoteOptions.cover">Cover Page</BCheckbox></td></tr>
        <tr><th></th><td colspan="2"><BCheckbox v-model="quoteOptions.grpapp">Group Application</BCheckbox></td></tr>
        <tr><th></th><td style="width: 11em;"><BCheckbox v-model="quoteOptions.details">Benefit Details</BCheckbox></td>
                    <td><BCheckbox v-model="quoteOptions.comp_benes">Benefit Comparisons</BCheckbox></td></tr>
        <tr><th></th><td><BCheckbox disabled v-model="quoteOptions.rates">Rate Sheets</BCheckbox></td>
                    <td><BCheckbox v-model="quoteOptions.comp_rates">Rate Sheet Comparisons</BCheckbox></td></tr>
        <tr><th></th><td colspan="2"><BCheckbox v-model="quoteOptions.legal">Legal Agreement Form</BCheckbox></td></tr>
        <tr><th></th><td colspan="2"><BCheckbox v-model="quoteOptions.tax">Tax Preparation Documents</BCheckbox></td></tr>
      </tbody>
    </table>
    <div class="buttonbar" v-if="ppStore.currentProposal">
      <BButton class="anchor" gapright @click="B.popup.closeMe($event)" icon="#red solid x">Cancel</BButton>
      <BConfirm :disabled="quotesSummary.counts.total == 0" icon="file-pdf_" class="modern">Generate PDF?</BConfirm>
    </div>
  </dialog>


</template>

<style lang="css" scoped>
div.proposal_list {
  display: inline-block;
  /* margin-top: .3em; */
  width: 10em;
  height: calc(100vh - 7em);
  overflow-y: auto;
  /* border-right: 3px solid gainsboro; */
  padding-right: 3px;
}
div.proposal {
  display: inline-block;
  padding-left: .3em;
  /* margin-top: .3em; */
  width: calc(100% - 10.5em);
  height: calc(100vh - 7em);
  overflow-y: auto;
}
.nonstdC {
  color: goldenrod;
  font-style: italic;
  font-weight: bold;
}
.nonstdY {
  color: goldenrod;
  font-style: italic;
}
.picked {
  color: var(--table-row-picked-text);
  background-color: var(--table-row-picked-bg);
}
.proposal-item {
  cursor: pointer;
  padding: .2em;
  border-bottom: var(--table-row-border-color);
  margin-bottom: .2em;
  &:hover {
    color: var(--table-row-picked-text);
    background-color: var(--table-row-picked-bg);
  }
}
.effdat-title {
  padding: .3em;
  font-size: 1.1em;
  text-align: center;
}

.breakline {
  padding-top: .4em;
  padding-bottom: .4em;
}
</style>
