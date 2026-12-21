<!-- eslint-disable @typescript-eslint/no-explicit-any -->
<script setup lang="ts">
import { ref, watch, useId } from 'vue';
import { appProspectStore } from '@/stores/ProspectStore.ts';
const pStore = appProspectStore()
import { appUserStore } from '@/stores/AppUserStore.ts';
const uStore = appUserStore()
import { QuoteStore } from '@/stores/QuoteStore.ts';
const qStore = QuoteStore()
import BTable from '@/components/B/BTable.vue';
import { B } from '@/composables/BUtils.ts';
import BPopup from '@/components/B/BPopup.vue';
import BButton from '@/components/B/BButton.vue';
import BIcon from '@/components/B/BIcon.vue';
import type { Iquote } from '@/types';
import QuoteDialog from '@/dialogs/QuoteDialog.vue';
import { useToast } from '@/composables/useToast'

// Watch for changes to the prospect.
// Because the value is in a store, we need to use
// a 'getter' function rather than just the value itself
watch(() => pStore.prospect, () => {
    // console.log('Prospect quotes changed (Quotes List)')
    cfgQuotesList.value.pickedRow = null
  }
)

const quoteDialogRef = ref<InstanceType<typeof QuoteDialog> | null>(null)
const cfgQuotesList = ref({
  heading: "Quotes List",
  onPick: (row:any) => {
    cfgQuotesList.value.pickedRow = row
  },
  onDblpick: () => { quoteEventHandler.edit(cfgQuotesList.value.pickedRow) },
  height: "calc(100vh - 9.5em)",
  width: "calc(100vw - 200px - .9em)",
  pickedRow: null as any,
  no_rows_text: 'No quotes to display',
  columns: [
    { id: "id", heading: "Quote", width: "4em", flags: "R" },
    { id: "effdat", heading: "Effective", width: "5em", flags: "C" },
    { id: "nonstd", heading: "Design", width: "5em", flags: "C" },
    { id: "funding", heading: "Fund", width: "2.5em", flags: "C", cellclass: "mono" },
    { id: "product", heading: "Product", width: "4.5em", cellclass: "mono" },
    { id: "status", heading: "Status", width: "11.5em",
      help: `<p>Values in<sup>superscript</sup> indicate the number
      of proposals the quote is assigned to.</p>
      <p>'In Progress' quotes cannot be added to proposals.</p>
      <p>If the number shows as<sup style='color:red;'><b>0</b></sup>&nbsp;then it
      will not be able to be enrolled. ONLY quotes in proposals can be
      enrolled</p>`},
    { id: "descr", heading: "Name" },
  ]
})

const formatEffdatCell = (row:any, rn:number, setStyle:any) => {
  if (rn > 0) {
    const prior = pStore.quotes[rn-1] as Iquote
    if (prior.effdat != row.effdat) {
      setStyle((td:HTMLTableCellElement) => {
        const tr = td.closest("tr")
        if (tr) tr.style.borderTop = "2px solid sienna"
      })
    }
  }
  return B.format.effdat(row.effdat)
}
const formatStatusCell = (row:any, setStyle:any, setHtml:any) => {
  setStyle((td:HTMLTableCellElement) => {
    const classname = "status" + row.status
    td.classList.add(classname)
  })
  let txt = B.codeToText.quoteStatus(row.status)
  if ("INPROG,ENROLLED,EXPIRED".indexOf(row.status) < 0) {
    let cnt = 0
    if (!row.proposals) {
      cnt = 0
    } else {
      cnt = row.proposals.length
    }
    let sup = "<sup>"
    if (cnt == 0) sup = "<sup style='color: firebrick; font-weight: bold'>"
    txt += `${sup}${cnt}</sup>`
  }
  setHtml(txt)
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
const findAndPickQuote = ((qid:number) => {
  const found = pStore.quotes.find((q:Iquote) => {
    return q.id == qid
  })
  cfgQuotesList.value.pickedRow = found
})
const quoteEventHandler = {
  quote: ref<Iquote | undefined>(undefined),
  popid: useId(),

  unique: new Date().getTime(),
  close() {
    B.popup.close(this.popid)
  },
  start(qtype:string) {
    if (!pStore.prospect) return
    this.quote.value = qStore.makeBlankQuote(qtype, pStore.prospect, null)
    this.unique = new Date().getTime()
    B.popup.showModal(this.popid)
  },
  startFromQuote(quote:Iquote) {
    if (!uStore.user) return
    const q = {...quote} // Clone it first
    q.id = -1
    q.status = "INPROG" // Bypass initial screen of New quote
    q.crttms = new Date()
    q.crtusr = uStore.user.id
    q.updtms = quote.crttms
    q.updusr = quote.crtusr
    q.effdat = quote.effdat
    qStore.getRLOBList(q)
    this.quote.value = {...q}
    this.unique = new Date().getTime()
    B.popup.showModal(this.popid)
  },
  async edit(quote:Iquote) {
    // Reset quote to empty. This forces the dialog to use a fresh
    // look at the quote if it is re-opened after cancelling
    this.quote.value = qStore.makeBlankQuote(quote.qtype, pStore.prospect, null)
    const temp = await qStore.getQuote(quote.id)
    if (temp) {
      this.quote.value = JSON.parse(JSON.stringify(temp)) // Clone it
      this.unique = new Date().getTime()
      B.popup.showModal(this.popid)
    }
  },
  async save(quote:Iquote) {
    findAndPickQuote(quote.id)
    useToast().addToast(`Quote ${quote.id} saved`, "success")
    // this.close()
  },
  name(quote:Iquote) { // Quote has already been saved with new name... just get it into the list
    findAndPickQuote(quote.id)
  },
  delete() {
    cfgQuotesList.value.pickedRow = null
    this.close()
  },
  async submit(quote:Iquote) {
    let toastMessage = 'unchanged'
    switch(quote.nonstd) {
      case 'N':
        toastMessage = 'is ready to enroll'
        break
      case 'Y':
        toastMessage = 'rates have been requested'
        break
      case 'C':
        toastMessage = 'is pending approval'
        break
    }
    findAndPickQuote(quote.id)
    useToast().addToast(`Quote ${quote.id} ${toastMessage}`, "success")
  },
  async force(quote:Iquote) {
    findAndPickQuote(quote.id)
    useToast().addToast(`Quote ${quote.id} set back to In Progress`, "success")
  }
}
</script>

<template>
  <BTable :config="cfgQuotesList" :rows="pStore.quotes">
    <template #column_effdat="{row, rn, setStyle}">{{ formatEffdatCell(row, rn, setStyle) }}</template>
    <template #column_descr="{row, setStyle}">{{ formatNameCell(row, setStyle) }}</template>
    <template #column_product="{row}"><BIcon :icon="B.codeToText.qtypeIcon(row.qtype)"/>{{ row.rlob }}</template>
    <template #column_status="{row, setStyle, setHtml}"><BIcon :icon="B.statusIcon(row.status)">{{ formatStatusCell(row, setStyle, setHtml) }}</BIcon></template>
    <template #column_nonstd="{row}">
      <span :class="{
        'nonstdY': row.nonstd == 'Y',
        'nonstdC': row.nonstd == 'C'}"
      >{{ B.codeToText.nonstd(row.nonstd) }}</span>
    </template>
    <template #footer>
      <BPopup v-if="!uStore.isUserReadOnly()" class="action" icon="solid bars_" pos="T2R" heading="New Quote">New Quote&hellip;
        <template #body>
          <p><BButton @click="quoteEventHandler.start('MED')" class="anchor" :icon="B.codeToText.qtypeIcon('MED')">Medical &amp; Drug</BButton></p>
          <p><BButton @click="quoteEventHandler.start('DEN')" class="anchor" :icon="B.codeToText.qtypeIcon('DEN')">Dental</BButton></p>
          <p><BButton @click="quoteEventHandler.start('VIS')" class="anchor" :icon="B.codeToText.qtypeIcon('VIS')">Vision</BButton></p>
          <p><BButton disabled @click="quoteEventHandler.start('WEL')" class="anchor" :icon="B.codeToText.qtypeIcon('WEL')">Wellness</BButton></p>
          <hr style="margin-top: .2em; margin-bottom: .2em;"/>
          <p><BButton :disabled="!cfgQuotesList.pickedRow" @click="quoteEventHandler.startFromQuote(cfgQuotesList.pickedRow)" class="anchor" icon="clone_">Copy Selected</BButton></p>
        </template>
      </BPopup>
      <BButton class="anchor anchor-in-table-footer"
        gapleft gapright
        style="color: white"
        :disabled="!cfgQuotesList.pickedRow"
        :icon="uStore.isUserReadOnly() ? 'solid magnifying-glass-plus' : 'edit'"
        @click="quoteEventHandler.edit(cfgQuotesList.pickedRow)"
        @xclick="quoteEventHandler.edit(cfgQuotesList.pickedRow)"
      >{{ uStore.isUserReadOnly() ? 'View Quote...' : 'Edit Quote...' }}</BButton>
      |
      <BButton class="anchor anchor-in-table-footer"
        gapleft
        style="color: white"
        icon="solid rotate-left_"
        @click="pStore.reloadProspect()">Refresh</BButton>
    </template>
  </BTable>

  <QuoteDialog :popid="quoteEventHandler.popid"
    @save="(q) => quoteEventHandler.save(q)"
    @name="(q) => quoteEventHandler.name(q)"
    @close="quoteEventHandler.close()"
    @delete="quoteEventHandler.delete()"
    @submit="(q) => quoteEventHandler.submit(q)"
    @force="(q) => quoteEventHandler.force(q)"
    :unique="quoteEventHandler.unique"
    :quote="quoteEventHandler.quote.value"/>

</template>

<style lang="css" scoped>
.eff_quote_container {
    display: flex;
    height: fit-content;
    width: 100%;
  }

  .eff_list {
    flex: 0 0 7em; /* Fixed 6em width (won't grow or shrink) */
  }

  .quote_list {
    flex: 1; /* Takes all remaining horizontal space */
    min-width: 0; /* Prevents wide content (like tables/SVGs) from breaking the layout */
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

</style>
