/* eslint-disable @typescript-eslint/no-explicit-any */
import BQAPIFetcher from "@/components/BQAPI";
import { B } from "@/composables/BUtils";
import { useToast } from "@/composables/useToast";
import { defineStore } from "pinia";
import { ref } from "vue";
import { appProspectStore } from "./ProspectStore";
import { appUserStore } from "./AppUserStore";
import type { Iquote } from "@/types";

export const proposalStore = defineStore("proposalStore", () => {
  const proposaldata = ref<any>([])
  const currentProposal = ref<any>(null)
  const meta = ref<any>(null);
  const issue = ref<any>(null)
  const working = ref<any>(null)

  function findProposal(id:number):any {
    if (proposaldata.value == null) return null
    const match = proposaldata.value.find((proposal:any) => {
      return proposal.id == id
    })
    if (match) return match
    return null
  }
  async function getProposals() {
    const savedProposal = currentProposal.value
    currentProposal.value = null
    proposaldata.value = []
    const pStore = appProspectStore()
    const uStore = appUserStore()
    if (!pStore.prospect) return
    if (!uStore.user) return
    B.working.set(working, "Loading...")
    const fetcher = new BQAPIFetcher()
    await fetcher.callHonoAPI(`/proposalslist/${pStore.prospect.id}`, "GET")
    B.working.clear(working)
    proposaldata.value = fetcher.resp
    // console.log(JSON.stringify(proposaldata.value, null, 2))
    if (savedProposal && proposaldata.value) {
      for (const p of proposaldata.value) {
        if (p.id == savedProposal.id) currentProposal.value = {...p}
      }
    } else if (proposaldata.value) {
      currentProposal.value = {...proposaldata.value[0]}
    }
    // console.dir(proposaldata.value)
  }
  async function createProposal(formData:any) {
    const fetcher = new BQAPIFetcher()
    await fetcher.callHonoAPI(`/proposals`, 'POST', formData)
    proposaldata.value = fetcher.resp.data
    let newid = fetcher.resp.newId
    if (typeof newid == 'string') newid = parseInt(newid, 10)
    const found = findProposal(newid)
    useToast().addToast(`Proposal successfully created`)
    return found
  }
  async function deleteProposal(id:number) {
    const fetcher = new BQAPIFetcher()
    await fetcher.callHonoAPI(`/proposals/${id}`, 'DELETE')
    currentProposal.value = null
    proposaldata.value = fetcher.resp || []
    useToast().addToast(`Proposal successfully deleted`)
    // await getProposals()
    // const pStore = appProspectStore()
    // if (pStore.prospect) pStore.getProspect(pStore.prospect.id, false);
  }
  async function renameProposal(proposal_id:number, newName:string) {
    const body = {
      proposal_id: proposal_id,
      descr: newName
    }
    const fetcher = new BQAPIFetcher()
    await fetcher.callHonoAPI(`/proposals`, 'PUT', body)
    proposaldata.value = fetcher.resp
    const found = findProposal(proposal_id)
    currentProposal.value = found
    useToast().addToast("Proposal successfully renamed")
  }

  async function addQuote(pid:number, qid:string|number) {
    if (typeof qid == 'string') qid = parseInt(qid)
    const fetcher = new BQAPIFetcher()
    await fetcher.callHonoAPI(`/proposal/quote/${pid}/${qid}`, 'PUT')
    if (fetcher.issue) {
      useToast().addToast(fetcher.issue.message, "warning")
    } else {
      proposaldata.value = fetcher.resp
      currentProposal.value = findProposal(pid)
      const pStore = appProspectStore()
      if (pStore.prospect) {
        const quote = pStore.quotes.find((q:Iquote) => q.id == qid)
        if (!quote.proposals) quote.proposals = []
        quote.proposals.push({id:pid})
      }
    }
    return qid
  }
  async function removeQuote(pid:number, qid:string|number) {
    if (typeof qid == 'string') qid = parseInt(qid)
    const fetcher = new BQAPIFetcher()
    await fetcher.callHonoAPI(`/proposal/quote/${pid}/${qid}`, 'DELETE')
    if (fetcher.issue) {
      useToast().addToast(fetcher.issue.message, "warning")
    } else {
      proposaldata.value = fetcher.resp
      currentProposal.value = findProposal(pid)
      const pStore = appProspectStore()
      if (pStore.prospect) {
        const quote = pStore.quotes.find((q:Iquote) => q.id == qid)
        if (quote.proposals) {
          quote.proposals = quote.proposals.filter((p:any) => p.id != pid)
        }
        // const qeff = B.format.dateMMDDYYYY(quote.effdat)
        // const proposal = proposaldata.value[qeff].find((p:any) => p.id=pid)
        // console.dir(proposal)
        // proposaldata.value[qeff].quotes = proposal.quotes.filter((q:Iquote) => q.id != qid)
      }
    }
  }

  return { working,
    getProposals, proposaldata, currentProposal, findProposal,
    renameProposal, createProposal, deleteProposal,
    addQuote, removeQuote,
    meta, issue
  };

})
