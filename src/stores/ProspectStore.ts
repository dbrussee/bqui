/* eslint-disable @typescript-eslint/no-explicit-any */
import { defineStore } from "pinia";
import BQAPIFetcher from "@/components/BQAPI";
import { computed, ref } from "vue";
import { B } from "@/composables/BUtils";
import { appUserStore } from "./AppUserStore";
import { proposalStore } from "./ProposalStore";
import { useToast } from '../composables/useToast'
// import * as XLSX from "xlsx";
import ExcelJS from "exceljs";
import type { Iprospect } from "@/types";
import type { Iquote } from "@/types";

export const appProspectStore = defineStore("appProspectStore", () => {
  const prospect = ref<Iprospect | null>(null);
  const clearSearchParameters = () => {
    const sp = searchParameters.value
    sp.query = ""
    sp.min = ""
    sp.max = ""
    sp.eff = ''
    sp.status = 'ANY'
    sp.agent = ''
  }
  const searchParameters = ref({
    query: '',
    min: '',
    max: '',
    eff: '',
    status: 'ANY',
    agent: ''
  })
  // const searchQuery = ref<string>("")
  const searchResults = ref<any[]>([])
  const quotes = ref<any[]>([])
  const meta = ref<any>({
    ip: "UNKNOWN",
    name: "UNKNOWN",
    os: "UNKNOWN",
    arch: "UNKNOWN",
    tz: "UNKNOWN",
    times: {
      start: new Date(),
      end: new Date(),
      ms: 0,
    },
  });
  const issue = ref<any>({});
  const prospWorking = ref<string|null>(null)
  const censusWorking = ref<string|null>(null)

  const refreshQuote = (quote:Iquote):void => {
    quotes.value.forEach((q, rn) => {
      if (q.id == quote.id) {
        // Update quote list quote
        quotes.value[rn] = {...quote}
        // console.log("Updated quote row", rn, quotes.value[rn])
      }
    })
  }

  async function removeMeFromRecents() {
    const fetcher = new BQAPIFetcher()
    if (!prospect.value) return
    const pid = prospect.value.id
    fetcher.callHonoAPI(`/recents/${pid}`, "DELETE").then(() => {
      if (fetcher.issue) {
        useToast().addToast(`Error removing prospect ${pid} from Recents`, "error")
      } else {
        const userStore = appUserStore()
        if (!userStore.user) return
        if (fetcher.resp == null) { // This was the last item in recents
          userStore.user.recents.length = 0
          prospect.value = null
          censusHash.value = ''
          censusDirty.value = false
        } else {
          userStore.user.recents = [...fetcher.resp]
          getProspect(userStore.user.recents[0]?.pid, true)
        }

        useToast().addToast(`Removed prospect ${pid} from Recents`, "info")
      }
      meta.value = fetcher.meta
      issue.value = fetcher.issue
    })
  }

  async function deleteProspect() {
    const fetcher = new BQAPIFetcher()
    if (!prospect.value) return
    proposalStore().proposaldata = []
    const pid = prospect.value.id
    B.working.set(prospWorking, "Deleting...");
    fetcher.callAPI(`/prospects/${pid}`, "DELETE").then(() => {
      B.working.clear(prospWorking);
      if (fetcher.issue) {
        useToast().addToast(`Error deleting prospect ${pid}:<p>${fetcher.issue.message}</p?`, "error", 0)
        fetcher.issue = null
      } else {
        const userStore = appUserStore()
        userStore.user = fetcher.resp;
        if (!userStore.user) return
        useToast().addToast(`Deleted prospect ${pid}`, "success")
        if (userStore.user.recents && userStore.user.recents.length > 0) {
          getProspect(userStore.user.recents[0]?.pid, true)
        } else {
          prospect.value = null
        }
      }
      meta.value = fetcher.meta
      issue.value = fetcher.issue
    })
  }


  const censusHash = ref("Unused")
  const censusDirty = ref(false)
  async function setCensusDirty() {
    if (!prospect.value) return
    const hash = await B.getHash(JSON.stringify(prospect.value.census))
    censusDirty.value = censusHash.value != hash
  }

  async function searchProspects() {
    B.working.set(prospWorking, "Searching...")
    searchResults.value.length = 0
    const fetcher = await new BQAPIFetcher().callAPI(`/search/prospects`, 'POST', searchParameters.value)
    B.working.clear(prospWorking)
    if (fetcher.resp != null) {
      searchResults.value = [...fetcher.resp]
    }
    meta.value = fetcher.meta
    issue.value = fetcher.issue
  }

  async function reloadProspect() {
    if (prospect.value == null) return
    return getProspect(prospect.value.id, false)
  }
  async function resetProspectDetails() {
    if (prospect.value == null) return
    const t = originalProspect.value
    const p = prospect.value
    p.dba = t.dba; p.name = t.name, p.grpnum = t.grpnum
    p.city = t.city; p.state_cd = t.state_cd, p.zip_cd = t.zip_cd
    p.addr1 = t.addr1; p.addr2 = t.addr2, p.county = t.county
    p.email = t.email; p.contact = t.contact
    p.size_cd = t.size_cd; p.subs_estimate = t.subs_estimate
    p.group_type = t.group_type
    prospect.value = p
    return p
    // return getProspect(prospect.value.id, false)
  }

  const originalProspect:any = ref("No Prospect Yet")
  async function getProspect(pid: number, registerRecent: boolean = false) {
    proposalStore().currentProposal = null
    proposalStore().proposaldata = []
    prospect.value = null;
    quotes.value.length = 0;
    issue.value = {}
    const fetcher = new BQAPIFetcher()
    B.working.set(prospWorking, "Loading...")
    B.working.set(censusWorking, "Loading Prospect...")
    await fetcher.callAPI(`/prospects/${pid}`, "GET")
    // Dont wait for recents to be updated
    // Release the Prospect screen to show data
    B.working.clear(prospWorking)
    B.working.clear(censusWorking)
    meta.value = fetcher.meta
    issue.value = fetcher.issue
    // resp is null if not found
    if (fetcher.resp == null) {
      return
    }
    prospect.value = fetcher.resp.prosp
    if (prospect.value == null) return
    // Save Base prospect info to see if it is dirty later
    originalProspect.value = justProspectData(prospect.value)

    appUserStore().getDashboard()
    proposalStore().getProposals()

    // console.log(JSON.stringify(prospect.value, null, 2))
    prospect.value.census = sortCensus(fetcher.resp.prosp.census)
    B.getHash(JSON.stringify(prospect.value.census)).then(hash => {
      censusHash.value = hash
      censusDirty.value = false
    })
    quotes.value = sortQuotes(fetcher.resp.quotes)
    // console.log(JSON.stringify(prospect.value, null, 2))
    if (registerRecent) {
      fetcher.callHonoAPI('/recents', "GET").then(() => {
        if (fetcher.resp) {
          const userStore = appUserStore()
          if (!userStore.user) return
          userStore.user.recents = fetcher.resp
        }
      })
    }
  }
  const isProspectDirty = computed(() => {
    const curr = justProspectData(prospect.value)
    const orig = originalProspect.value
    return JSON.stringify(curr) !== JSON.stringify(orig)
  })
  const justProspectData = (prosp:any):any => {
    const temp = {...prospect.value}
    delete temp.last_quote
    delete temp.last_quote_id
    delete temp.enroll_date
    delete temp.agent_id
    delete temp.size_cd
    delete temp.updusr
    delete temp.updtms
    delete temp.crtusr
    delete temp.crttms
    delete temp.census
    return temp
  }
  const sortCensus = (original:any[]):any[] => {
    for (const sub of original) {
      sub.deps = sub.deps.sort((depa:any, depb:any) => {
        if (depa.relation == 'SPS') return -1
        const doba = new Date(depa.dob)
        const dobb = new Date(depb.dob)
        if (doba < dobb) return -1
        if (doba > dobb) return 1
        return 0
      })
    }
    const sorted = original.sort((suba, subb) => {
      if (suba.lstnam < subb.lstnam) return -1
      if (suba.lstnam > subb.lstnam) return 1
      if (suba.fstnam < subb.fstnam) return -1
      if (suba.fstnam > subb.fstnam) return 1
      return 0
    })
    return sorted
  }

  function sortQuotes(original:any[]):any[] {
    const sorted = original.sort((a, b) => {
      const aDate = new Date(a.effdat)
      const bDate = new Date(b.effdat)
      if (aDate < bDate) return 1
      if (aDate > bDate) return -1
      if (a.id < b.id) return -1
      if (a.id > b.id) return 1
      return 0
    })
    return sorted
  }

  async function setFavorite(pid: number, isFavorite: boolean = true) {
    B.working.set(prospWorking, isFavorite ? "Set Bookmark..." : "Remove Bookmark...")
    const fetcher = await new BQAPIFetcher().callHonoAPI(
      `/favorite/${pid}`,
      isFavorite ? "POST" : "DELETE",
    );
    B.working.clear(prospWorking)
    if (fetcher.resp != null) {
      const updatedUser = fetcher.resp as any;
      const userStore = appUserStore()
      if (!userStore.user) return
      userStore.user.faves = updatedUser.faves as any[];
      useToast().addToast(isFavorite ? "Added to Bookmarks" : "Removed from Bookmarks", isFavorite ? "success" : "info")
    }
  }
  const isCurrentlyFavorite = () => {
    if (!prospect.value) return false;
    const userStore = appUserStore()
    if (!userStore.user || !userStore.user.faves || !prospect.value.id) return false;
    let rslt = false;
    for (let i = 0; i < userStore.user.faves.length; i++) {
      if (userStore.user.faves[i].pid == prospect.value.id) {
        rslt = true;
        break;
      }
    }
    return rslt;
  }

  async function createProspect(data:any) {
    B.working.set(prospWorking, "Creating...")
    const fetcher = await new BQAPIFetcher().callAPI(`/prospects`, 'POST', data)
    B.working.clear(prospWorking)
    if (fetcher.resp != null) {
      prospect.value = fetcher.resp.prosp
      if (!prospect.value) return
      quotes.value.length = 0
      B.getHash(JSON.stringify(prospect.value.census)).then(hash => {
        censusHash.value = hash
        censusDirty.value = false
      })

      const userStore = appUserStore()
      if (!userStore.user) return
      if (!userStore.user.recents) userStore.user.recents = []
      userStore.user.recents.unshift({pid: prospect.value.id, name: prospect.value.name})
      originalProspect.value = justProspectData(prospect.value)
      useToast().addToast(`Prospect ID ${prospect.value.id} created`, "success")
    }
    meta.value = fetcher.meta
    issue.value = fetcher.issue
  }
  async function updateProspect(data:any) {
    if (!prospect.value) return
    B.working.set(prospWorking, "Saving...")
    const curCensus = JSON.parse(JSON.stringify(B.ifNull(prospect.value.census, []))) // Clone the current census
    delete data.census
    const fetcher = await new BQAPIFetcher().callAPI(`/prospects?census=N`, 'PUT', data)
    B.working.clear(prospWorking)
    if (fetcher.resp != null) {
      prospect.value = fetcher.resp.prosp
      if (!prospect.value) return
      if (!prospect.value.id) return
      prospect.value.census = [...curCensus]
      originalProspect.value = justProspectData(prospect.value)
      const userStore = appUserStore()
      if (!userStore.user) return
      userStore.user.recents[0].name = prospect.value.name
      // console.dir(userStore.user.faves)
      userStore.user.faves.forEach((fave:any) => {
        if (fave.pid == prospect.value?.id) {
          fave.name = prospect.value?.name
        }
      })
      useToast().addToast("Prospect Changes Saved", "success")
    }
    meta.value = fetcher.meta
    issue.value = fetcher.issue
  }

  async function getCensus() {
    if (!prospect.value) return
    B.working.set(censusWorking, "Loading...")
    const fetcher = await new BQAPIFetcher().callHonoAPI(`/census/${prospect.value.id}`, 'GET')
    B.working.clear(censusWorking)
    if (fetcher.resp != null) {
      if (!prospect.value.census) prospect.value.census = []
      prospect.value.census.length = 0
      prospect.value.census = sortCensus([...fetcher.resp[0].census])
      B.getHash(JSON.stringify(prospect.value.census)).then(hash => {
        censusHash.value = hash
        censusDirty.value = false
      })
    }
    meta.value = fetcher.meta
    issue.value = fetcher.issue
  }
  async function updateCensus(data:any) {
    if (!prospect.value) return
    B.working.set(censusWorking, "Saving...")
    cleanCensus()
    const fetcher = await new BQAPIFetcher().callHonoAPI(`/census/${prospect.value.id}`, 'PUT', data)
    B.working.clear(censusWorking)
    if (fetcher.resp != null) {
      if (!prospect.value.census) prospect.value.census = []
      prospect.value.census.length = 0
      prospect.value.census = [...fetcher.resp[0].census]
      B.getHash(JSON.stringify(prospect.value.census)).then(hash => {
        censusHash.value = hash
        censusDirty.value = false
      })
      useToast().addToast("Census Changes Saved", "success")
    }
    meta.value = fetcher.meta
    issue.value = fetcher.issue
  }

  const exportCensus = async () => {
    if (!prospect.value) return
    const census = flattenCensus()
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Census");
    worksheet.columns = [
      { header: 'Sub',       key: 'Sub',       width: 4 },
      { header: 'Relation',  key: 'Relation',  width: 7 },
      { header: 'Last Name', key: 'Last Name',  width: 19 },
      { header: 'First Name',key: 'First Name', width: 19 },
      { header: 'MI',        key: 'MI',        width: 4 },
      { header: 'Suffix',    key: 'Suffix',    width: 5 },
      { header: 'DOB',       key: 'DOB',       width: 11 },
      { header: 'Sex',       key: 'Sex',       width: 4 },
      { header: 'MED',       key: 'MED',       width: 4 },
      { header: 'DEN',       key: 'DEN',       width: 4 },
      { header: 'VIS',       key: 'VIS',       width: 4 },
      { header: 'COBRA',     key: 'COBRA',     width: 7 },
      { header: 'Disabled',  key: 'Disabled',  width: 9 }
    ]
    console.dir(census)
    worksheet.addRows(census)

    worksheet.eachRow({includeEmpty: true}, (row, rowNumber) => {
      if (rowNumber == 1) {
        row.eachCell((cell) => {
          // Set Font Family, Size, and Weight
          cell.font = {
            name: 'Arial',
            color: { argb: 'FFFFFFFF' } // White text
          }
          // Set Background Fill (Professional Corporate Slate Blue)
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF2F5597' }
          }
        })
      } else {
        row.eachCell((cell) => {
          // Set Font Family, Size, and Weight
          cell.font = {
            name: 'Arial',
          };
        })
      }
    })


    try {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: `BQ Census for Prospect ${prospect.value.id}.xlsx`,
        types: [{
          description: 'Excel Workbook',
          accept: {
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
          }
        }]
      });
      const rawData = await workbook.xlsx.writeBuffer();
      const writable = await handle.createWritable();
      await writable.write(rawData);
      await writable.close();
      // 4. Runs strictly AFTER the file is successfully saved
      useToast().addToast("Census exported successfully", "success");

    } catch (err: any) {
      // Suppress notifications if the user intentionally closes/cancels the native window
      if (err.name !== 'AbortError') {
        useToast().addToast(`Error while exporting: ${err.message || err}`, "error");
      }
    }
  }
  const cleanCensus = ():void => {
    if (!prospect.value) return
    if (!prospect.value.census) prospect.value.census = []
    prospect.value.census.forEach((sub: any) => {
      sub.dob = cleanDOB(sub.dob)
      if (sub.deps && Array.isArray(sub.deps)) {
        sub.deps.forEach((dep: any) => {
          dep.dob = cleanDOB(dep.dob)
        })
      }
    });

  }
  const cleanDOB = (dob:string):string => {
    if (dob == '') return dob
    const dob_asDate = new Date(dob)
    if (!dob_asDate) return ""
    if (!(dob_asDate instanceof Date)) return ""
    if (isNaN(dob_asDate.getTime())) return ""
    return B.format.dateMDYYYY(dob_asDate) as string
  }
  const flattenCensus = ():any => {
    if (!prospect.value) return []
    // console.dir(prospect.value.census)
    cleanCensus()
    const flat = [] as any[]
    if (!prospect.value.census) prospect.value.census = []
    prospect.value.census.forEach((sub: any, rn:number) => {
      flat.push({
        'Sub':rn+1, 'Relation':'',
        'Last Name':sub.lstnam, 'First Name':sub.fstnam, 'MI':sub.midnam, 'Suffix':sub.suffnam,
        'DOB':sub.dob, 'Sex':sub.sex,
        'MED':sub.med ? 'Y' : '', 'DEN':sub.den ? 'Y' : '', 'VIS':sub.vis ? 'Y' : '',
        'COBRA':sub.cobra ? 'Y' : '', 'Disabled':''
      })
      if (sub.deps && Array.isArray(sub.deps)) {
        sub.deps.forEach((dep: any) => {
          flat.push({
            'Sub':'', 'Relation':dep.relation,
            'Last Name':dep.lstnam, 'First Name':dep.fstnam, 'MI':dep.midnam, 'Suffix':dep.suffnam,
            'DOB':dep.dob, 'Sex':dep.sex,
            'MED':dep.med ? 'Y' : '', 'DEN':dep.den ? 'Y' : '', 'VIS':dep.vis ? 'Y' : '',
            'COBRA': '', 'Disabled':dep.dis ? 'Y' : '',
          })
        })
      }
      // console.log(JSON.stringify(flat, null, 2))
    });
    return flat
  }

  const importCensus = (event:Event) => {
    const target = event.currentTarget as HTMLInputElement
    if (target.files && target.files.length > 0) {
      const file = target.files[0] as File

      const reader = new FileReader();

      // Define what happens once the file is completely read into memory
      reader.onload = async function(e) {
        if (!e.target) {
          useToast().addToast("No data in census reader", "error")
          return
        }
        const data = e.target.result as ArrayBuffer // This is the ArrayBuffer containing file data

        const workbook = new ExcelJS.Workbook()
        await workbook.xlsx.load(data)
        const worksheet = workbook.worksheets[0];
        if (!worksheet) {
          useToast().addToast("No worksheets found in file", "error")
          return
        }

        const jsonData: any[] = []
        const headers: string[] = []

        worksheet.eachRow({includeEmpty: false}, (row, rowNumber) => {
          if (rowNumber == 1) {
            // This is the header row, extract headers
            row.eachCell({includeEmpty: false}, (cell) => {
              headers.push(cell.text.trim())
            })
          } else {
            // Subsequent rows are data rows
            const rowObject: any = {};
            row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
              const headerKey = headers[colNumber - 1];
              if (headerKey) {
                // cell.value handles text, numbers, dates, or formula outcomes cleanly
                rowObject[headerKey] = cell.value;
              }
            });
            jsonData.push(rowObject);
          }
        })

        // Display the formatted JSON on the page
        mapImportJSONToCensus(jsonData)
        cleanCensus()
        setCensusDirty()
        target.value = ''
        target.blur()

        // console.log("After Import")
        // console.log(prospect.value.census)
      }
      reader.readAsArrayBuffer(file);
    }
  }
  const addNodeIfNotNull = (parent:any, nodeName:string, value:any) => {
    if (value) parent[nodeName] = value
  }
  const mapImportJSONToCensus = (json:any) => {
    if (!prospect.value) return
    if (!prospect.value.census) prospect.value.census = []
    prospect.value.census.length = 0
    let sub:any = null
    for(let rn = 0; rn < json.length; rn++) {
      const mem = json[rn]
      const relation = mem["Relation"] || ''
      if (relation == '') {
        sub = {
          relation: mem["Relation"] || '',
          lstnam: mem["Last Name"] || '', fstnam: mem["First Name"] || '', midnam: mem["MI"] || '',
          dob: mem["DOB"] || '', sex: mem["Sex"] || 'M',
          med: mem["MED"] != "", den: mem["DEN"] != "", vis: mem["VIS"] != "",
          cobra: mem["COBRA"] || '' != "", dis: false,
          deps: []
        }
        addNodeIfNotNull(sub, "suffnam", mem["Suffix"])
        prospect.value.census.push(sub)
      } else {
        if (sub != null) {
          const dep = {
            relation: mem["Relation"] || 'CHD',
            lstnam: mem["Last Name"] || '', fstnam: mem["First Name"] || '', midnam: mem["MI"] || '',
            dob: mem["DOB"] || '', sex: mem["Sex"] || 'M',
            med: mem["MED"] != "", den: mem["DEN"] != "", vis: mem["VIS"] != "",
            cobra: false, dis: relation == 'SPS' ? false : mem["Disabled"] || '' != ""
          }
          addNodeIfNotNull(dep, "suffnam", mem["Suffix"])
          sub.deps.push(dep)
        }
      }
    }
    useToast().addToast("Census imported", "success")
  }

  return {
    prospWorking, censusWorking, meta, issue,
    censusDirty, getCensus, updateCensus, importCensus, exportCensus,
    quotes,
    prospect, isProspectDirty, createProspect, updateProspect, getProspect, reloadProspect, resetProspectDetails,
    searchProspects, searchResults, searchParameters, clearSearchParameters,
    deleteProspect,
    refreshQuote,
    removeMeFromRecents, setFavorite, isCurrentlyFavorite, setCensusDirty };
  }
);
