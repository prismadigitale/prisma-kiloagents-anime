import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { activityFor, toolActivity } from "../src/activity"
import { OfficeModel } from "../src/office"
import type { BridgeEvent, ConnectionInfo } from "../src/protocol"

const CONN: ConnectionInfo = { pluginInstalled: true, kiloDetected: true, live: true, canPrompt: false, demo: false }
const T0 = 2_000_000

describe("toolActivity", () => {
  it("maps the Kilo built-in tools to activities", () => {
    assert.equal(toolActivity("edit"), "coding")
    assert.equal(toolActivity("write"), "coding")
    assert.equal(toolActivity("apply_patch"), "coding")
    assert.equal(toolActivity("bash"), "terminal")
    assert.equal(toolActivity("shell"), "terminal")
    assert.equal(toolActivity("read"), "reading")
    assert.equal(toolActivity("view"), "reading")
    assert.equal(toolActivity("grep"), "searching")
    assert.equal(toolActivity("glob"), "searching")
    assert.equal(toolActivity("lsp"), "searching")
    assert.equal(toolActivity("webfetch"), "browsing")
    assert.equal(toolActivity("websearch"), "browsing")
    assert.equal(toolActivity("task"), "meeting")
    assert.equal(toolActivity("agent"), "meeting")
    assert.equal(toolActivity("ask_teammate"), "talking")
  })

  it("guesses MCP tools from their name", () => {
    assert.equal(toolActivity("github_search_issues"), "searching")
    assert.equal(toolActivity("linear_create_issue"), "coding")
    assert.equal(toolActivity("figma_design_screen"), "designing")
    assert.equal(toolActivity("remote_read_file"), "reading")
    assert.equal(toolActivity("web_fetch_page"), "browsing")
    assert.equal(toolActivity("playwright_click"), "coding")
  })
})

describe("activityFor", () => {
  it("keeps the priority order error > waiting > meeting > tool > thinking > idle", () => {
    const base = { state: "writing" as const, detail: { kind: "tool" as const, tool: "edit" }, inMeeting: true }
    assert.equal(activityFor({ ...base, state: "error", detail: { kind: "error", message: "boom" } }), "error")
    assert.equal(activityFor({ ...base, waiting: { kind: "permission" } }), "waiting")
    assert.equal(activityFor({ ...base, waiting: { kind: "question" } }), "asking")
    assert.equal(activityFor(base), "meeting")
    assert.equal(activityFor({ ...base, inMeeting: false }), "coding")
    assert.equal(activityFor({ state: "writing", detail: { kind: "thinking" } }), "thinking")
    assert.equal(activityFor({ state: "idle", detail: { kind: "idle" } }), "idle")
  })

  it("distinguishes retry from compaction and offline", () => {
    assert.equal(activityFor({ state: "syncing", detail: { kind: "retry", message: "429" } }), "retrying")
    assert.equal(activityFor({ state: "syncing", detail: { kind: "compaction" } }), "syncing")
    assert.equal(activityFor({ state: "syncing", detail: { kind: "offline" } }), "syncing")
    assert.equal(activityFor({ state: "syncing", detail: { kind: "idle" } }), "syncing")
  })

  it("falls back to states without a tool detail", () => {
    assert.equal(activityFor({ state: "writing", detail: { kind: "idle" } }), "writing")
    assert.equal(activityFor({ state: "researching", detail: { kind: "idle" } }), "searching")
    assert.equal(activityFor({ state: "executing", detail: { kind: "idle" } }), "terminal")
  })
})

function model(events: BridgeEvent[], opts = {}) {
  const m = new OfficeModel(opts)
  events.forEach((ev, i) => m.apply(ev, T0 + i))
  return m
}

describe("snapshot activity", () => {
  it("exposes activity alongside the legacy state", () => {
    const m = model([
      { t: "session", sid: "s1", agent: "code" },
      { t: "status", sid: "s1", status: "busy" },
      { t: "tool", sid: "s1", callID: "c1", tool: "edit", status: "running", hint: "auth.ts" },
    ])
    const main = m.snapshot(CONN, T0 + 10).main!
    assert.equal(main.state, "writing")
    assert.equal(main.activity, "coding")
  })

  it("shows waiting agents as asking or waiting", () => {
    const ask = (kind: "question" | "permission") =>
      model([
        { t: "session", sid: "s1", agent: "code" },
        { t: "status", sid: "s1", status: "busy" },
        { t: "ask", sid: "s1", rid: "r1", kind, label: "bash" },
      ]).snapshot(CONN, T0 + 10).main!
    assert.equal(ask("question").activity, "asking")
    assert.equal(ask("permission").activity, "waiting")
  })

  it("derives retrying, syncing and error from the session", () => {
    const m = model([
      { t: "session", sid: "s1", agent: "code" },
      { t: "status", sid: "s1", status: "retry", message: "429" },
    ])
    assert.equal(m.snapshot(CONN, T0 + 5).main?.activity, "retrying")
    m.apply({ t: "status", sid: "s1", status: "busy" }, T0 + 6)
    m.apply({ t: "compaction", sid: "s1", phase: "start" }, T0 + 7)
    assert.equal(m.snapshot(CONN, T0 + 8).main?.activity, "syncing")
    m.apply({ t: "compaction", sid: "s1", phase: "end" }, T0 + 9)
    m.apply({ t: "error", sid: "s1", name: "APIError", message: "Rate limited" }, T0 + 10)
    assert.equal(m.snapshot(CONN, T0 + 11).main?.activity, "error")
  })

  it("makes meeting members show the meeting activity, even while they use a tool", () => {
    const m = model([
      { t: "session", sid: "root", agent: "manager", title: "Ship it" },
      { t: "status", sid: "root", status: "busy" },
      { t: "tool", sid: "root", callID: "r1", tool: "task", status: "running" },
      { t: "session", sid: "a", parentID: "root", agent: "architect" },
      { t: "status", sid: "a", status: "busy" },
      { t: "tool", sid: "a", callID: "a1", tool: "edit", status: "running", hint: "plan.md" },
      { t: "session", sid: "other", agent: "code" },
      { t: "status", sid: "other", status: "busy" },
      { t: "tool", sid: "other", callID: "o1", tool: "edit", status: "running", hint: "main.ts" },
    ])
    const chars = [m.snapshot(CONN, T0 + 20).main!, ...m.snapshot(CONN, T0 + 20).guests]
    const byName = Object.fromEntries(chars.map((c) => [c.name, c]))
    assert.equal(byName.manager.activity, "meeting")
    assert.equal(byName.architect.activity, "meeting")
    assert.equal(byName.architect.state, "writing")
    assert.equal(byName.code.activity, "coding")
  })

  it("keeps idle roster members idle and lingering agents writing", () => {
    const roster = model([{ t: "roster", agents: [{ name: "code", mode: "primary" }, { name: "reviewer", mode: "all" }] }])
    const snap = roster.snapshot(CONN, T0 + 5)
    assert.equal(snap.guests[0].activity, "idle")

    const lingering = model(
      [
        { t: "session", sid: "s1", agent: "code" },
        { t: "status", sid: "s1", status: "busy" },
        { t: "status", sid: "s1", status: "idle" },
      ],
      { lingerMs: 10_000 },
    )
    assert.equal(lingering.snapshot(CONN, T0 + 5_000).main?.activity, "writing")
    assert.equal(lingering.snapshot(CONN, T0 + 20_000).main?.activity, "idle")
  })
})
