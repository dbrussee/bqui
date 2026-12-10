/* eslint-disable @typescript-eslint/no-explicit-any */
import { countersStore } from '../stores/CountersStore'
import { B } from '@/composables/BUtils'
import { useToast } from '../composables/useToast'
import { appStore } from '@/stores/AppStore'

export default class BQAPIFetcher {
  // private static readonly BASE_URL = 'http://localhost:8080/bqapi/v2.1'
  private static readonly BASE_URL =
    window.location.hostname == 'localhost' ? 'http://localhost:8080/bqapi/v2.1' : 'https://hkb16htf-8080.use2.devtunnels.ms/bqapi/v2.1'
  private static readonly HONO_URL = 'http://localhost:3000'
  private status: 'FETCHED' | 'FETCHING' | 'UNUSED' | 'ERROR' = 'UNUSED'
  public resp: any = {}
  public meta: any = {}
  public issue: any = {}
  private logAPICalls: boolean = false

  private static readonly no_user_ok_endpoints:string[] = [
    "/login",
    "/logout",
    "/relogin",
    "/app/init"
  ]

  public getStatus(): 'FETCHED' | 'FETCHING' | 'UNUSED' | 'ERROR' {
    return this.status
  }

  public async callAPI(
    endpoint: string,
    method: string = 'GET',
    body: any = {},
  ): Promise<BQAPIFetcher> {
    return this.callBaseAPI(
      endpoint, method, body, BQAPIFetcher.BASE_URL
    )
  }
  public async callHonoAPI(
    endpoint: string,
    method: string = 'GET',
    body: any = {},
  ): Promise<BQAPIFetcher> {
    return this.callBaseAPI(
      endpoint, method, body, BQAPIFetcher.BASE_URL // .HONO_URL
    )
  }

  /**
   * Fetches data from a specific endpoint, updates the internal state, and returns the data.
   * @param endpoint - The API path (e.g., "/users/admin")
   * @param method (optional = GET) - [ GET, POST, DELETE, PATCH, etc ]
   * @param body (optional = {}) - JSON object for body
   * @returns The status of the fetch operation ('FETCHED', 'FETCHING', 'UNUSED', or 'ERROR').
   */
  public async callBaseAPI(
    endpoint: string,
    method: string = 'GET',
    body: any = {},
    BASE_URL: string
  ): Promise<BQAPIFetcher> {
    const counters = countersStore()
    const historyEntry = {
      ts: B.format.ts(new Date()),
      endpoint: endpoint,
      method: method,
      body: body,
      result: "PENDING",
    }
    appStore().apiHistory.unshift(historyEntry)

    if (this.logAPICalls) console.log(method, endpoint)

    counters.apiCalls.total++
    counters.apiCalls.active++
    if (!endpoint.startsWith('/')) endpoint = `/${endpoint}` // Ensure the endpoint starts with a slash
    try {
      this.status = 'FETCHING'
      // Append the endpoint parameter to the static base URL
      const targetUrl = `${BASE_URL}${endpoint}`

      const response = await fetch(targetUrl, {
        method: method,
        credentials: 'include',
        body: method == 'GET' ? null : typeof body == 'object' ? JSON.stringify(body) : body,
      })
      if (!response.ok) {
        this.status = 'ERROR'
        historyEntry.result = "ERROR " + response.status
        useToast().addToast(`HTTP error! status: ${response.status} for ${method} ${endpoint}`, "error", 0)
        counters.apiCalls.active--
        counters.apiCalls.error++
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      // Wait for the JSON parsing to complete
      const temp = await response.json()
      this.meta = temp.meta
      this.resp = temp.resp
      this.issue = temp.issue

      if (this.meta.username == '') {
        if (!BQAPIFetcher.no_user_ok_endpoints.includes(endpoint)) {
          historyEntry.result = "ERROR User is not logged in"
          throw new Error("User is not logged in")
        }
      }

      if (this.issue) {
        // console.dir(this.issue)
        if (this.issue.severity == 'FATAL') {
          let codeLoc = this.issue.className.replace('com.bcnc.bq.', '...')
          codeLoc += "." + this.issue.methodName
          codeLoc += "(" + this.issue.line + ")"
          const stack = "..." + this.issue.stackTrace.join('\n...')
          const msg = `${codeLoc} : ${this.issue.message}\t${stack}`
          // useToast().addToast(`Fatal Error! ${codeLoc}`, "error")
          historyEntry.result = "ERROR " + msg
          throw new Error(msg)
        }
      }

      // Return the same value to the caller
      this.status = 'FETCHED'
      counters.apiCalls.active--
      counters.apiCalls.success++
      historyEntry.result = "SUCCESS"
      return this
    } catch (error) {
      const msg_list = String(error).replace("Error: ", "").split("\t")
      const msg = msg_list[0]
      const stack = msg_list.length > 1 ? msg_list[1] : ''
      counters.lastError.unshift({path: endpoint, method: method, msg: msg, stack: stack, ts: B.format.ts(new Date)})
      useToast().addToast(`System error! Message: ${msg}`, "error", 0)
      this.status = 'ERROR'
      historyEntry.result = "ERROR " + msg
      // try {
      //   const targetUrl = `${BQAPIFetcher.BASE_URL}/logerror`

      //   const response = await fetch(targetUrl, {
      //     method: 'POST',
      //     body: JSON.stringify(this),
      //   })
      //   if (!response.ok) {
      //     useToast().addToast(`HTTP error! status: ${response.status}`, "error")
      //     throw new Error(`HTTP error! status: ${response.status}`)
      //   }
      // } catch (innerError) {
      //   console.error(`Failed to log Error: `, innerError)
      // }
      counters.apiCalls.active--
      counters.apiCalls.error++
      console.error(`Failed to fetch from ${endpoint}:`, error)
      historyEntry.result = `Failed to fetch`
      // this._json.value = null
      // throw error // Re-throw so the calling code knows it failed
    }
    return this
  }

}
