/* eslint-disable @typescript-eslint/no-explicit-any */
import BQAPIFetcher from '@/components/BQAPI'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { toBlob } from 'html-to-image'
import { useToast } from '../composables/useToast'

export const appStore = defineStore('qppStore', () => {
  const apiHistory = ref<any[]>([])
  const config = ref<any>({})
  const vers = ref({
    major: 2,
    minor: 0,
    sub: null,
    special: "a",
    release: new Date(2027, 0, 1)
  })
  const version = () => {
    const v = vers.value
    let vtext = v.major.toString()
    if (v.minor != null) vtext += "." + v.minor
    if (v.sub != null) vtext += "." + v.sub
    if (v.special != "") vtext += v.special
    return vtext
  }
  const versionDescription = () => {
    const v = vers.value
    let vtext = 'Major: ' + v.major.toString()
    if (v.minor != null) vtext += ", Minor: " + v.minor
    if (v.sub != null) vtext += ", Sub: " + v.sub
    if (v.special != "") vtext += v.special
    return vtext
  }

  const initialize = () => {
    const fetcher = new BQAPIFetcher()
    fetcher.callHonoAPI("/app/init").then(() => {
      // console.log("AppStore.initialize() resp: " + JSON.stringify(fetcher.resp, null, 2))
      config.value = fetcher.resp
    })
  }

  const snapshot = () => {
    window.setTimeout( async () => {
      const blob = await toBlob(document.documentElement, {
        width: window.innerWidth,
        height: window.innerHeight,
        pixelRatio: window.devicePixelRatio || 1
      });
      if (!blob) return false
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);
      useToast().addToast("Snapshot is now on clipboard", "info")
    }, 3000)
  }
  const snapshotThing = async (el:Element) => {
    const w = el.scrollWidth
    const h = el.scrollHeight
    const blob = await toBlob(el as HTMLElement, {
      width: w,
      height: h,
      pixelRatio: window.devicePixelRatio || 1,
      style: {
        margin: '0',
        inset: '0',
        position: 'static',
        transform: 'none',
        width: `${w}px`,
        height: `${h}px`,
        maxWidth: 'none',
        maxHeight: 'none',
        overflow: 'visible'
      },
    });
    if (!blob) return false
    await navigator.clipboard.write([
      new ClipboardItem({ 'image/png': blob })
    ]);
    useToast().addToast("Snapshot is now on clipboard", "info")
  }

  return { initialize, vers, version, versionDescription, config, apiHistory,
    snapshot, snapshotThing }
})
