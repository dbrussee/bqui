<!-- eslint-disable @typescript-eslint/no-explicit-any -->
<script setup lang="ts">
import SidebarItem from "@/components/SidebarItem.vue";
import { appMessageStore } from "@/stores/MessagesStore";
import { ps } from "zod/locales";
import { computed } from "vue";
const msgStore = appMessageStore()
import { appUserStore } from "../stores/AppUserStore";
const uStore = appUserStore();
import { appPageStore } from "@/stores/PageStore";
const pageStore = appPageStore();
import { appProspectStore } from "@/stores/ProspectStore";
const pStore = appProspectStore();
import { proposalStore } from "@/stores/ProposalStore";
const ppStore = proposalStore()
import { QuoteStore } from "@/stores/QuoteStore";
const qStore = QuoteStore()
import { B } from "@/composables/BUtils";

function getProspectID():string {
  if (!pStore.prospect?.id) return ""
  if (pStore.prospect.id) return " #" + pStore.prospect.id
  return ' unknown'
}
function getProspectName():string {
  if (!pStore.prospect?.id) return "No Prospect"
  if (pStore.prospect.name == '') return "&lt; No Name &gt;"
  return pStore.prospect.name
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
function getUnreadMessageCounts():string {
  if (msgStore.working) return msgStore.working
  if (msgStore.messages.length == 0) return "None"
  const unread = msgStore.unreadCount()
  if (unread > 0) {
    const unread_msg = "<span style='color: white; background-color: red; border-radius: 50%; padding: 0 .4em;'>" + unread + "</span>"
    // if (unread == messageStore.messages.length) return unread_msg
    return `Count: ${msgStore.messages.length}, Unread: ${unread_msg}`
  }
  return `Count: ${msgStore.messages.length.toString()}`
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
  // if (prospectStore.censusDirty) msg += " <i class='fa-solid fa-floppy-disk' style='color: red; font-size: 1.2em;' />"
  return msg
}

</script>

<template>
  <div v-if="uStore.user?.id">
    <SidebarItem @click="pageStore.page = 'DASHBOARD'; uStore.getDashboard()" :current="pageStore.page == 'DASHBOARD'"
        icon="solid chart-simple_"
        :working="uStore.dashworking"
        :shortname="'Dashboard'" />
    <SidebarItem @click="pageStore.page = 'PROSPECT'" :current="pageStore.page == 'PROSPECT'"
        :icon="pStore.isProspectDirty ? '#red solid shop_' : 'solid shop_'"
        :working="pStore.prospWorking"
        :shortname="`Prospect<span style='font-size: .8em;'>${ getProspectID() }</span>`"
        :longname="getProspectName()" />
    <SidebarItem @click="pageStore.page = 'CENSUS'" :current="pageStore.page == 'CENSUS'"
        :icon="pStore.censusDirty ? '#red solid people-group_' : 'solid people-group_'"
        :working="pStore.censusWorking"
        shortname="Census"
        :longname="getCensusCount()" />
    <SidebarItem @click="pageStore.page = 'QUOTES'" :current="pageStore.page == 'QUOTES'"
        icon="solid quote-right_"
        :working="qStore.working"
        :shortname="`Quotes`"
        :longname="getProspectQuotes()" />
    <SidebarItem @click="pageStore.page = 'PROPOSALS'" :current="pageStore.page == 'PROPOSALS'"
        icon="file-pdf_"
        :working="ppStore.working"
        shortname="Proposals"
        :longname="proposalsCount" />
    <SidebarItem @click="pageStore.page = 'MSGS'" :current="pageStore.page == 'MSGS'"
        :badge="msgStore.unreadCount()"
        icon="envelope_"
        :working="msgStore.working"
        shortname="Messages"
        :longname="getUnreadMessageCounts()" />
    <SidebarItem @click="pageStore.page = 'SETTINGS'" :current="pageStore.page == 'SETTINGS'"
        icon="circle-user_"
        :working="uStore.working"
        :shortname="uStore.user.id"
        :longname="(uStore.user.fstnam + ' ' + uStore.user.lstnam).trim()" />
  </div>
  <data v-else>
    <!-- <SidebarItem>Login</SidebarItem> -->
  </data>
</template>

<style lang="css" scoped>

</style>
