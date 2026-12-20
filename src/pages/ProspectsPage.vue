<!-- eslint-disable @typescript-eslint/no-explicit-any -->
<script setup lang="ts">
import { useNewProspectPopup } from "@/popups/NewProspect/useNewProspectPopup.ts";
import { useSearchProspectPopup } from "@/popups/SearchProspect/useSearchProspectPopup.ts";
import { appProspectStore } from "../stores/ProspectStore.ts";
const pStore = appProspectStore();
import { proposalStore } from "@/stores/ProposalStore.ts";
const ppStore = proposalStore()
import { appUserStore } from "@/stores/AppUserStore.ts";
const uStore = appUserStore()
import { appPageStore } from "@/stores/PageStore.ts";
const pageStore = appPageStore()
import { B } from "@/composables/BUtils";
import { useId, toRaw, computed } from "vue";
import BIcon from "@/components/B/BIcon.vue";
import BButton from "@/components/B/BButton.vue";
import BConfirm from "@/components/B/BConfirm.vue";

const handler = {
  popId: useId(),
  save() {
    if (!pStore.isProspectDirty) return
    // pStore.prospect = {...this.pclone.value as Iprospect}
    pStore.updateProspect(pStore.prospect)
    // this.pclone.value = cloneProspect(pStore.prospect)
  },
  reset() {
    pStore.resetProspectDetails()
    // this.pclone.value = cloneProspect(pStore.prospect)
  },
  deleteProspect() {
    pStore.deleteProspect()
  }
}
const prospectCSZ = (prosp:any) => {
  let cnty = prosp.county
  if (!cnty) cnty = "<span style='color:silver;'>No County</span>"
  return `${prosp.city}, ${prosp.state_cd}&nbsp; ${prosp.zip_cd} <i style='font-size: .9em'>(${cnty})</i>`
}
function getCensusCount():string {
  let msg = "Unknown"
  if (!pStore.prospect?.id) {
    msg = "No Prospect"
  } else if (pStore.censusWorking) {
    msg = pStore.censusWorking
  } else if (pStore.prospect.census) {
    if (pStore.prospect.census.length == 0) {
      msg = "None"
    } else {
      let gtotal = 0
      pStore.prospect.census.forEach((sub:any) => {
        gtotal++
        gtotal += sub.deps.length
      })
      if (gtotal == pStore.prospect.census.length) {
        msg = `${gtotal} ${B.format.valueWithUnits(gtotal, 'Sub')}`
      } else {
        const subs = B.format.valueWithUnits(pStore.prospect.census.length, "Sub")
        const mems = B.format.valueWithUnits(gtotal, "Member")
        msg = `${subs}, ${mems}`
      }
    }

  }
  return msg
}
function getProspectQuotes():string {
  if (!pStore.prospect?.id) return "No Prospect"
  if (pStore.prospWorking != null) return pStore.prospWorking as string
  const distinctCount = new Set(pStore.quotes.map(item => item.effdat)).size;
  if (distinctCount == 1) {
    const eff = B.format.effdat(pStore.quotes[0].effdat)
    return `${B.format.valueWithUnits(pStore.quotes.length, "Quote")} for ${eff}`
  } else {
    return `${B.format.valueWithUnits(pStore.quotes.length, "Quote")}, ${B.format.valueWithUnits(distinctCount, 'Eff Date')}`
  }
}

const proposalsCount = computed(() => {
  if (!pStore.prospect?.id) return "No Prospect"
  if (!ppStore.proposaldata) return "No Proposals"
  const effs:string[] = []
  const pCount = ppStore.proposaldata.length
  ppStore.proposaldata.forEach((pp:any) => {
    const eff = B.format.effdat(pp.effdat) as string
    if (!effs.includes(eff)) effs.push(eff)
  })
  let txt = `${B.format.valueWithUnits(pCount, "Proposal")}`
  if (effs.length == 1) {
    txt += ` for ${B.format.effdat(effs[0])}`
  } else {
    txt += `,  ${effs.length} Eff Dates}`
  }
  return txt
})

function getBookmarkIcon():string {
  if (!uStore.user) return "#orange bookmark_"
  if (!pStore.prospect) return "#orange bookmark_"
  if (!pStore.prospect.id) return "#orange bookmark_"
  if (pStore.isCurrentlyFavorite()) return "#orange solid bookmark_"
  return "#gold bookmark_"
}
const fave = (pid: number, isFavorite: boolean) => {
  if (pid) {
    pStore.setFavorite(pid, isFavorite);
  }
};

</script>

<style scoped>
.prospect_info {
  position: relative;
  min-height: 3.7em;
}
</style>
<template>
  <div v-if="!pStore.issue?.severity && !pStore.prospWorking && !pStore.prospect" class="prospect_info BBB">
    No prospect is currently selected.
    <ul style="margin-top: .5em">
      <li>
        Use the <BButton class="modern" icon="solid magnifying-glass_" @click="useSearchProspectPopup().openSearch()">Search&hellip;</BButton>
        button to find prospects by ID, Name, etc
      </li>
      <li>
        Use the <BButton class="action" icon="square-plus_" @click="useNewProspectPopup().openNewProspect()">New Prospect&hellip;</BButton>
        button to create a new Prospect
      </li>
      <li v-if="uStore.user?.recents && uStore.user?.recents.length > 0">Use the [ <BIcon icon="solid list-ul_">Recent</BIcon> ] link to show a history of your recent Prospects</li>
      <li v-if="uStore.user?.faves && uStore.user?.faves.length > 0">Use the [ <BIcon icon="bookmark_">Bookmarks</BIcon> ] link to pick from your bookmarked Prospects</li>
    </ul>
  </div>
  <div class="fieldset-container">
    <div v-if="pStore.prospect && pStore.prospect">
      <div class="titlebar">
        <BIcon v-if="pStore.prospect" :icon="getBookmarkIcon()"
                @click="fave(pStore.prospect.id, !pStore.isCurrentlyFavorite())">
        </BIcon>Prospect Details #{{ pStore.prospect.id }}</div>
      <form @submit.prevent.stop="handler.save()" style="width:100%">
        <button type="submit" hidden></button>
        <table class="form-table" style="width: 100%">
          <tbody>
            <tr><th style="width:5em;">Name:</th><td><input autocomplete="off" :readonly="uStore.isUserReadOnly()" name="grpname" style="width: 100%;" v-model="pStore.prospect.name"></td></tr>
            <tr><th>DBA:</th><td><input autocomplete="off" :readonly="uStore.isUserReadOnly()" name="dba" style="width: 100%;" v-model="pStore.prospect.dba"></td></tr>
            <tr><th>Contact:</th><td><input autocomplete="off" :readonly="uStore.isUserReadOnly()" name="grpcontact" style="width: 100%;" v-model="pStore.prospect.contact"></td></tr>
            <tr><th>Email:</th><td><input autocomplete="off" :readonly="uStore.isUserReadOnly()" name="grpemail" style="width: 100%;" v-model="pStore.prospect.email"></td></tr>
            <tr><th>Phone:</th><td><input autocomplete="off" :readonly="uStore.isUserReadOnly()" name="grpphone" style="width: 100%;" v-model="pStore.prospect.phone"></td></tr>
            <tr><th>Eligible:</th><td><input autocomplete="off" :readonly="uStore.isUserReadOnly()" name="estimate" style="width: 5em;" v-model.number="pStore.prospect.subs_estimate">
              <span class="info">(estimate)</span>
            </td></tr>
            <tr><th>Address:</th><td><input autocomplete="off" :readonly="uStore.isUserReadOnly()" name="grpaddr1" style="width: 100%;" v-model="pStore.prospect.addr1"></td></tr>
            <tr><th></th><td><input autocomplete="off" :readonly="uStore.isUserReadOnly()" name="grpaddr2" style="width: 100%;" v-model="pStore.prospect.addr2"></td></tr>
            <tr><th></th><td>
              <input autocomplete="off" :readonly="uStore.isUserReadOnly()" name="grpcity" style="width: 10em; margin-right: .3em;" v-model="pStore.prospect.city">
              <input autocomplete="off" :readonly="uStore.isUserReadOnly()" name="grpstate" style="width: 2.5em; margin-right: .3em;" v-model="pStore.prospect.state_cd">
              <input autocomplete="off" :readonly="uStore.isUserReadOnly()" name="grpzip" style="width: 5em;" v-model="pStore.prospect.zip_cd">
            </td></tr>

            <tr><th>Agent:</th><td class="info">{{ pStore.prospect.agent_id }}</td></tr>
            <tr><td colspan="2"><hr style="margin-top:.3em; margin-bottom:.3em;"/></td></tr>
            <tr><th>Created:</th><td class="info">{{ B.format.ts(pStore.prospect.crttms) }} by {{ pStore.prospect.crtusr }}</td></tr>
            <tr><th>Updated:</th><td class="info">{{ B.format.ts(pStore.prospect.updtms) }} by {{ pStore.prospect.updusr }}</td></tr>

          </tbody>
        </table>
      </form>
      <div class="buttonbar" style="margin-top: .5em;">
        <BConfirm v-if="uStore.getUserRightValue('GROUP_DELETE') == 'Y'" @confirm="handler.deleteProspect()" :disabled="pStore.quotes.length > 0" class="anchor" icon="#red trash-can" style="float:left" pos="T2R">
          <template #message>
            <ul>
              <li>You are granted the right to delete prospects</li>
              <li>There are no quotes related to this prospect</li>
            </ul>
            <p>This prospect will be <b style="color:red"><u>permanently</u></b> deleted!.</p>
            <p style="color:sienna"><BIcon icon="#red solid warning">This cannot be undone!</BIcon></p>
          </template>
        </BConfirm>
        <BConfirm v-if="!uStore.isUserReadOnly()" :disabled="!pStore.isProspectDirty" pos="T" class="anchor" style="margin-right: .6em;" @confirm="handler.reset()" icon="solid angles-left" gapright>Reset</BConfirm>
        <BButton v-if="!uStore.isUserReadOnly()" :disabled="!pStore.isProspectDirty" @click="handler.save()" class="modern" icon="floppy-disk_">Save Changes</BButton>
      </div>
    </div>
    <div v-if="pStore.prospect && pStore.prospect" style="margin-top: 0;">
      <div class="titlebar">General Information</div>
      <!-- <legend>General Information</legend> -->
      <table class="form-table">
        <tbody>
          <tr><th>Size:</th><td>{{ B.codeToText.grptyp(pStore.prospect.group_type) }} {{ B.codeToText.segment(pStore.prospect.size_cd) }}</td></tr>
          <tr v-if="pStore.prospect.group_type == 'SG'"><th>REVA:</th><td>Not Enrolled</td></tr>
          <tr v-if="pStore.prospect.enroll_date"><th>Enrolled:</th><td>For {{ B.format.effdat(pStore.prospect.enroll_date) }}<br/>On {{ B.format.ts(pStore.prospect.enrolled_ts) }}</td></tr>
          <tr><td colspan="2">&nbsp;</td></tr>
          <tr><th>Census:</th><td>[ <BIcon :icon="pStore.censusDirty ? '#red solid people-group' : 'solid people-group'" @click="pageStore.setPage('CENSUS')"> ] {{ getCensusCount() }}</BIcon></td></tr>
          <tr><th>Quotes:</th><td>[ <BIcon icon='solid quote-right' @click="pageStore.setPage('QUOTES')"> ] {{ getProspectQuotes() }}</BIcon></td></tr>
          <tr><th>Proposals:</th><td>[ <BIcon icon='file-pdf' @click="pageStore.setPage('PROPOSALS')"> ] {{ proposalsCount }}</BIcon></td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
<style lang="css" scoped>
fieldset {
  padding: .4em;
  border-radius: .4em;
  /* width: 100%; */
  backface-visibility: hidden;
  transform: translateZ(0);
  background-clip: padding-box;
  overflow: hidden;
  legend {
    margin-left: .7em;
    padding-left: .3em;
    padding-right: .3em;
    padding-bottom: .3rem;
    font-style: italic;
    font-size: 1.2em;
    color: var(--form-prompt-color) !important;
    /* border: 1px solid; */
    border-radius: .3em;
  }
}

.fieldset-container {
  display: flex;           /* Required to put child fieldsets side by side */
  align-items: flex-start; /* Aligns fieldsets cleanly at the top */
  gap: 1rem;
  width: 100%;
  box-sizing: border-box;
}

/* 2. Side-by-Side Fieldsets */
.fieldset-container > div {
  flex: 1 1 0%;            /* Grow and shrink equally from a 0px basis */
  min-inline-size: 0;      /* Overrides browser's min-content lock on <fieldset> */
  min-width: 0;
  margin: 0;
  box-sizing: border-box;
}

/* 3. Form Bridge */
.fieldset-container > fieldset > form {
  width: 100%;
}


</style>
