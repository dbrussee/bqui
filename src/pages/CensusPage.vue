<!-- eslint-disable @typescript-eslint/no-explicit-any -->
<script setup lang="ts">
import { ref, useId } from 'vue';
import { appProspectStore } from '@/stores/ProspectStore';
const pStore = appProspectStore()
import BButton from '@/components/B/BButton.vue';
import BConfirm from '@/components/B/BConfirm.vue';
import BIcon from '@/components/B/BIcon.vue';
import type { ICensusMember } from '@/types';

const handler = {
  popId: useId(),
  open() { (document.getElementById(this.popId) as HTMLDialogElement).showModal() },
  close() { (document.getElementById(this.popId) as HTMLDialogElement).close() },
  import(e:Event) {
    pStore.importCensus(e)
    this.close()
  },
  export() {
    pStore.exportCensus()
  }
}

const deduceTHStyle = (col:any) => {
  const style = {} as Record<string, string>;
  deduceJustification(style, col);
  if (col.width) {
    style.width = col.width;
  }
  return style;
};
const deduceJustification = (style: Record<string, string>, col:any) => {
  if (col.flags) {
    if (col.flags.includes("R")) {
      style.textAlign = "right";
    } else if (col.flags.includes("C")) {
      style.textAlign = "center";
    } else {
      style.textAlign = "left";
    }
  }
};


const cfgCensus = ref({
  height: "calc(100vh - 9em)",
  columns: [
    { id: "relation", heading: "Rel", width: "3.5em" },
    { id: "lstnam", heading: " Last Name" },
    { id: "fstnam", heading: " First Name" },
    { id: "midnam", heading: "Mid", width: "2em", flags: "C" },
    { id: "sufnam", heading: "Suff", width: "3em" },
    { id: "dob", heading: "DOB", width: "6em", flags: "C" },
    { id: "sex", heading: "Sex", width: "2em", flags: "C" },
    { id: "plans", heading:"Med Den Vis", width: "6.5em", flags: "C" },
    { id: "cobra", heading: "COBRA", width: "4em", flags: "C" },
    { id: "dis", heading: "Dis", width: "2em", flags: "C" },
    { id: "acts", heading: "", width: "4.5em" }
  ],
})

// Enable up / down arrow handler
// const currentElement = ref({
//   rownum: -1,
//   cellnum: -1,
//   elnum: -1
// })
// const setCurrent = (e:Event) => {
//   const el = e.target as HTMLElement
//   if (el) {
//     const td = el.closest("td") as HTMLTableCellElement
//     if (td) {
//       currentElement.value.cellnum = td.cellIndex
//       const tr = td.closest("tr") as HTMLTableRowElement
//       currentElement.value.rownum = tr.rowIndex
//       currentElement.value.elnum = [...td.children].indexOf(el);
//     }
//   }
// }

const setFocus = (subnum:number, depnum:number):void => {
  // console.log("Sub:", subnum, "Dep:", depnum)
  window.setTimeout(() => {
    const tbl = document.querySelector("table.CENSUS_TABLE") as HTMLTableElement
    const row = tbl.rows[subnum + 1 + depnum + 1] as HTMLTableRowElement
    const cell = row.cells[1]
    const tbox = cell?.querySelector("input") as HTMLInputElement
    tbox.focus()
    tbox.select()
  })
}

const newSub = ():void => {
  if (!pStore.prospect || !pStore.prospect.census) return
  const sub: ICensusMember = {relation:'SUB', fstnam:'', lstnam:'', midnam:'', suffix:'',
    sex:'M', dob:'', med:false, den:false, vis:false, cobra: false, deps:[]
  }
  pStore.prospect.census.unshift(sub)
  pStore.setCensusDirty()
  setFocus(0, -1)
}
const delSub = (subnum:number):void => {
  if (!pStore.prospect || !pStore.prospect.census) return
  pStore.prospect.census.splice(subnum, 1)
  pStore.setCensusDirty()
}
const newDep = (subnum:number):void => {
  if (!pStore.prospect || !pStore.prospect.census) return
  const sub = pStore.prospect.census[subnum] as ICensusMember
  let relation: ICensusMember['relation'] = 'SPS'
  let sex: ICensusMember['sex'] = 'M'
  if (sub.deps?.length > 0) {
    relation = 'CHD'
  } else {
    sex = sub.sex == 'M' ? 'F' : 'M'
  }
  const dep: ICensusMember = {relation:relation, fstnam:'', lstnam:sub.lstnam, midnam:'', suffix:'',
    sex:sex, dob:'', med:sub.med, den:sub.den, vis:sub.vis, dis:false, cobra:false, deps:[]
  }
  sub.deps.push(dep)
  pStore.setCensusDirty()
  setFocus(subnum, sub.deps.length - 1)
}
const delDep = (subnum:number, depnum:number):void => {
  if (!pStore.prospect || !pStore.prospect.census) return
  if (!pStore.prospect.census[subnum]) return
  pStore.prospect.census[subnum].deps.splice(depnum, 1)
  pStore.setCensusDirty()
}

// const setButtonFocus = (e:Event):void => {
//   const el:HTMLElement = e.target as HTMLElement
//   const btn = el.closest("button")
//   btn?.focus()
// }
const setSubBoolean = (subnum:number, opt:string):void => {
  if (!pStore.prospect || !pStore.prospect.census) return
  const sub = pStore.prospect?.census[subnum] as any
  if (sub) {
    sub[opt] = !sub[opt]
    if (opt != 'cobra') {
      sub.deps.forEach((dep:any)=> {
        dep[opt] = sub[opt]
      })
    }
  }
  pStore.setCensusDirty()
}
const setDepBoolean = (subnum:number, depnum:number, opt:string):void => {
  if (!pStore.prospect || !pStore.prospect.census) return
  const sub = pStore.prospect.census[subnum] as any
  if (sub) {
    const dep = sub.deps[depnum] as any
    if (dep) dep[opt] = !dep[opt]
  }
  pStore.setCensusDirty()
}
const setRelation = (subnum:number, depnum:number, e:Event) => {
  if (!pStore.prospect || !pStore.prospect.census) return
  const sel = e.target as HTMLSelectElement
  const relation = sel.value
  const sub = pStore.prospect.census[subnum] as ICensusMember
  if (sub) {
    if (depnum < 0) {
      // Trying to set relation on Sub... should never really get here
      sub.relation = relation as ICensusMember['relation']
    } else {
      const dep = sub.deps[depnum] as ICensusMember
      if (relation == "CHD") {
        // Changing from DOM or SPS to Child
        dep.relation = relation as ICensusMember['relation']
        dep.dis = false
      } else if (relation == 'SUB') {
        const oldSub = JSON.stringify(sub)
        const oldDeps = JSON.stringify(sub.deps)
        const newSub: ICensusMember = JSON.parse(JSON.stringify(sub.deps[depnum]))
        newSub.deps = JSON.parse(oldDeps)
        newSub.relation = 'SUB'
        newSub.dis = false // Subscriber cannot be disabled
        newSub.cobra = false // Default just in case

        newSub.deps[depnum] = JSON.parse(oldSub)
        if (newSub.deps[depnum]) {
          const newDep:ICensusMember = newSub.deps[depnum]
          newDep.deps = []
          newDep.relation = dep.relation
        }

        pStore.prospect.census.splice(subnum, 1, newSub)
        // deps cannot have what some does not take
        if (pStore.prospect.census[subnum]) {
          pStore.prospect.census[subnum].deps.forEach((dep:ICensusMember) => {
            dep.cobra = false // Fixes the one that was SUB before
            if (!sub.med) dep.med = false
            if (!sub.den) dep.den = false
            if (!sub.vis) dep.vis = false
          });
        }
      } else { // SPS or DOM ... set all others to CHD and then set new value
        sub.deps.forEach((curdep:ICensusMember)=> {
          if (curdep.relation != 'CHD') {
            curdep.cobra = false
            curdep.dis = false
            curdep.relation = 'CHD'
          }
        })
        dep.relation = relation as ICensusMember['relation'] // SPS or DOM
        dep.dis = false
        dep.cobra = false
      }
    }
  }
  pStore.setCensusDirty()
}
const setSex = (subnum:number, depnum:number):void => {
  if (!pStore.prospect || !pStore.prospect.census) return
  const sub = pStore.prospect.census[subnum] as any
  if (sub) {
    if (depnum < 0) {
      sub.sex = sub.sex == 'M' ? 'F' : 'M'
    } else {
      const dep = sub.deps[depnum] as any
      dep.sex = dep.sex == 'M' ? 'F' : 'M'
    }
  }
  pStore.setCensusDirty()
}

const updateCensusDirty = () => {
  pStore.setCensusDirty()
}


const hardSpace = (txt:string):string => {
  return txt.split(' ').join('&nbsp;')
}
</script>

<template>
  <div class="drop_menu">
    <span v-if="!pStore.prospect">No Prospect Selected</span>
    <BConfirm v-if="pStore.prospect" :bypass="!pStore.censusDirty || !pStore.isProspectDirty" class="anchor" width="20em" @confirm="pStore.getCensus()" icon="solid rotate-left_">Reload
      <template #message>
        <span style="color: red;">You will lose unsaved changes!</span><p>Are you sure?</p>
      </template>
    </BConfirm>&nbsp;
    <BButton v-if="pStore.prospect" class="modern" icon="solid user-plus_" @click="newSub()">Add Subscriber</BButton>&nbsp;
    <BButton v-if="pStore.prospect" @click="handler.open()" icon="file-excel">Import...</BButton>&nbsp;
    <BButton v-if="pStore.prospect" @click="handler.export()" icon="file-excel">Export...</BButton>&nbsp;
    <span style='float: right;'>
      <BButton class="anchor"
        :disabled="!pStore.censusDirty"
        :icon="pStore.censusDirty ? '#red solid floppy-disk' : 'floppy-disk'"
        @click="pStore.updateCensus(pStore.prospect?.census)">Save Changes
      </BButton>&nbsp;
    </span>
  </div>
  <div style="display: flex; justify-content: center;">
  <div class="b-table-container"
    :style="{
      width: 'fit-contents',
      margin: 'auto 0',
      position: 'relative',
      height: cfgCensus.height,
      'overflow-y': 'auto',
    }"
  >
    <form @submit.prevent="" @keyup="updateCensusDirty()">
    <table style="margin: auto;" class="CENSUS_TABLE">
      <thead>
        <tr>
          <th v-for="col in cfgCensus.columns" :key="col.id" :style="deduceTHStyle(col)" :innerHTML="hardSpace(col.heading)" />
        </tr>
      </thead>
      <tbody v-if="pStore.prospect">
        <template v-for="(sub, rn) in pStore.prospect.census" :key="rn">
          <tr :class="{seperator: Number(rn) > 0}">
            <td>&nbsp;</td>
            <td><input v-model="sub.lstnam" class="lstnam" placeholder="Last name"/></td>
            <td><input v-model="sub.fstnam" class="fstnam" placeholder="First name"/></td>
            <td><input maxlength="1" v-model="sub.midnam" class="midnam"/></td>
            <td><input maxlength="3" v-model="sub.suffix" class="sufnam"/></td>
            <td><input v-model="sub.dob" class="dob" placeholder="m/d/yyyy"/></td>
            <td style="text-align: center;"><button @click="(e:Event) => setSex(Number(rn), -1)" class="clear sex mono">{{ sub.sex }}</button></td>
            <td style="text-align: center;">
              <BButton class="clear" @click="(sub) => setSubBoolean(Number(rn), 'med')" :icon="sub.med ? 'square-check' : 'square'" />
              <BButton class="clear" gapleft gapright @click="(sub) => setSubBoolean(Number(rn), 'den')" :icon="sub.den ? 'square-check' : 'square'" />
              <BButton class="clear" @click="(sub) => setSubBoolean(Number(rn), 'vis')" :icon="sub.vis ? 'square-check' : 'square'" />
            </td>
            <td class="cobra"><BButton class="clear" @click="(sub) => setSubBoolean(Number(rn), 'cobra')" :icon="sub.cobra ? 'square-check' : 'square'" /></td>
            <td class="dis">&nbsp;</td>
            <td>
              <BButton class="clear" @click="delSub(Number(rn))" icon="#firebrick rectangle-xmark" />
              <BButton class="clear" @click="newDep(Number(rn))" icon="solid user-plus" />
            </td>
          </tr>
          <tr v-for="(dep, dn) in sub.deps" :key="dn">
            <td><select class="mono" style="background-color: transparent; width: 3.3em;" @change="setRelation(rn as number, dn as number, $event)">
                <option class="mono" :selected="dep.relation == 'SUB'" value="SUB">SUB - Subscriber</option>
                <option class="mono" :selected="dep.relation == 'SPS'" value="SPS">SPS - Spouse</option>
                <option class="mono" :selected="dep.relation == 'DOM'" value="DOM">DOM - Domestic Partner</option>
                <option class="mono" :selected="dep.relation == 'CHD'" value="CHD">CHD - Child</option>
            </select></td>
            <td><input v-model="dep.lstnam" class="lstnam dep" placeholder="Last name"/></td>
            <td><input v-model="dep.fstnam" class="fstnam dep" placeholder="First name"/></td>
            <td><input maxlength="1" v-model="dep.midnam" class="midnam"/></td>
            <td><input maxlength="3" v-model="dep.suffix" class="sufnam"/></td>
            <td><input v-model="dep.dob" class="dob" placeholder="m/d/yyyy"/></td>
            <td style="text-align: center;"><BButton class="clear sex" @click="(e:Event) => setSex(Number(rn), Number(dn))">{{ dep.sex }}</BButton></td>
            <td style="text-align: center;">
              <BButton class="clear" v-if="sub.med" @click="(sub) => setDepBoolean(Number(rn), Number(dn), 'med')" :icon="dep.med ? 'square-check' : 'square'"/>
              <BButton disabled class="clear" v-else icon="solid ban"/>
              <BButton gapleft gapright class="clear" v-if="sub.den" @click="(sub) => setDepBoolean(Number(rn), Number(dn), 'den')" :icon="dep.den ? 'square-check' : 'square'"/>
              <BButton disabled gapleft gapright class="clear" v-else icon="solid ban"/>
              <BButton class="clear" v-if="sub.vis" @click="(sub) => setDepBoolean(Number(rn), Number(dn), 'vis')" :icon="dep.vis ? 'square-check' : 'square'"/>
              <BButton disabled class="clear" v-else icon="solid ban"/>
            </td>
            <td class="cobra">&nbsp;</td>
            <td class="dis"><BButton class="clear" v-if="dep.relation == 'CHD'" @click="(sub) => setDepBoolean(Number(rn), Number(dn), 'dis')" :icon="dep.dis ? 'square-check' : 'square'"/></td>
            <td><BButton class="clear" @click="delDep(Number(rn), Number(dn))" icon="#firebrick rectangle-xmark"/></td>
          </tr>
      </template>
      </tbody>
    </table>
    </form>
  </div>
  <dialog style="width: 38em;" :id="handler.popId">
    <div class="titlebar">Import Census From Spreadsheet</div>
    Use the input below to select a file. As soon as you do that, the
    census will change to reflect the contents of that file.
    <p><b>Note: </b>This does NOT save the census. You must click the
    [<BIcon icon='floppy-disk'/>&nbsp;Save&nbsp;Changes&nbsp;] link at the top right to save the census just imported.</p>
    <br/>
    <input @change="handler.import($event)" type="file" accept=".xlsx, .xls, .csv, .numbers" />
    <div class="buttonbar">
      <BButton @click="handler.close()" class="modern" icon="#red x">Cancel</BButton>
    </div>
  </dialog>
</div>

</template>

<style scoped>
select {
  border: none;
}
input {
  padding-left: 2px;
  padding-right: 2px;
  border: none;
  /* border-bottom: 1px solid gray; */
  /* outline: transparent; */
  font-size: 1em;

  &::placeholder {
    color: var(--form-input-placeholder);
  }
}
input.fstnam,
input.lstnam {
  width: 8em;
}
input.midnam {
  width: 2em;
  text-align: center;
}
input.sufnam {
  width: 2em;
}
input.dep {
  width: 7.5em;
  margin-left: .5em;
}
button.sex {
  width: 1.8em;
}
td.med,
td.den,
td.vis,
td.cobra,
td.dis {
  /* width: 2em; */
  text-align: center;
  button {
    text-align: center;
    width: 1.5em;
    padding: 0;
    font-size: 1em;
  }
}
input.dob {
  width: 5.5em;
  text-align: center;
}
div.b-table-container {
  width: fit-content;
  overscroll-behavior: none;
}
div.b-table-heading {
  padding: 0.2rem 0.5rem;
  font-style: italic;
  color: var(--table-heading-color);
}
table {
  border-collapse: collapse;
  position: relative;
}
thead tr {
  top: 0;
  position: sticky;
  z-index: 1;
}
thead tr th {
  border-top: 1px solid var(--table-heading-color);
  border-bottom: 1px solid var(--table-heading-color);
  text-align: left;
  font-weight: normal;
  padding: 0.1rem 0.2rem;
  background-color: var(--body-bg);
  color: var(--form-prompt-color) !important;
  padding-bottom: .6rem;
  text-decoration: double underline;
  text-underline-offset: 4px;

  vertical-align: top;
}
tbody tr td {
  line-height: 1.1em;
  /* border-left: 1px solid transparent; */
  /* border-bottom: 1px solid transparent; */
  padding: 0.1rem 0.2rem;
  vertical-align: top;
  /* cursor: pointer; */
}
/* tbody tr:hover {
  background-color: lightcyan;
} */
tr.seperator {
  border-top: 2px solid sienna;
  td {
    padding-top: .3em;
  }
}

</style>
