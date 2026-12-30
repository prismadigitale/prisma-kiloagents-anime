// Shared rig animation clips and activity → clip/expression/prop mapping.
// Keyframes are normalized time 0..1 with easing between keys. Parts can be concrete
// part names (arm_l, torso, ...) or the headGroup from the character manifest.

export const ACTIVITY_LIST = [
  "idle",
  "wandering",
  "coffee",
  "reading",
  "phone",
  "coding",
  "terminal",
  "designing",
  "searching",
  "browsing",
  "thinking",
  "writing",
  "meeting",
  "talking",
  "listening",
  "asking",
  "waiting",
  "celebrating",
  "error",
  "retrying",
  "syncing",
  "sleeping",
]

export const EXPRESSIONS = ["neutral", "focused", "happy", "tired", "confused", "panic", "sleepy"]

const track = (part, prop, keys, ease = "easeInOut") => ({ part, prop, keys, ease })

const rig = (duration, tracks, opts = {}) => ({
  type: "rig",
  loop: opts.loop !== false,
  duration,
  ...(opts.expression ? { expression: opts.expression } : {}),
  tracks,
})

const armRest = (l = 4, r = -4) => [track("arm_l", "rotation", [[0, l], [1, l]]), track("arm_r", "rotation", [[0, r], [1, r]])]

export function buildClips() {
  return {
    // ---------- base / locomotion ----------
    idle_breath: rig(2600, [
      track("root", "y", [[0, 0], [0.5, -1.8], [1, 0]]),
      track("torso", "scaleY", [[0, 1], [0.5, 1.012], [1, 1]]),
      track("headGroup", "y", [[0, 0], [0.5, -0.7], [1, 0]]),
      track("arm_l", "rotation", [[0, 4], [0.5, 6.5], [1, 4]]),
      track("arm_r", "rotation", [[0, -4], [0.5, -6.5], [1, -4]]),
    ]),
    stand: rig(2200, [
      track("root", "x", [[0, -1.2], [0.5, 1.2], [1, -1.2]]),
      track("headGroup", "rotation", [[0, -1.5], [0.5, 1.5], [1, -1.5]]),
      track("arm_l", "rotation", [[0, 5], [0.5, 3], [1, 5]]),
      track("arm_r", "rotation", [[0, -5], [0.5, -3], [1, -5]]),
      track("torso", "scaleY", [[0, 1], [0.5, 1.008], [1, 1]]),
    ]),
    walk: rig(640, [
      track("leg_l", "rotation", [[0, 15], [0.25, 0], [0.5, -15], [0.75, 0], [1, 15]]),
      track("leg_r", "rotation", [[0, -15], [0.25, 0], [0.5, 15], [0.75, 0], [1, -15]]),
      track("root", "y", [[0, -1], [0.25, -3], [0.5, -1], [0.75, -3], [1, -1]]),
      track("torso", "rotation", [[0, -2], [0.5, 2], [1, -2]]),
      track("headGroup", "rotation", [[0, 1.5], [0.5, -1.5], [1, 1.5]]),
      track("arm_l", "rotation", [[0, 13], [0.5, -7], [1, 13]]),
      track("arm_r", "rotation", [[0, -13], [0.5, 7], [1, -13]]),
    ]),
    run: rig(440, [
      track("leg_l", "rotation", [[0, 27], [0.25, 0], [0.5, -27], [0.75, 0], [1, 27]]),
      track("leg_r", "rotation", [[0, -27], [0.25, 0], [0.5, 27], [0.75, 0], [1, -27]]),
      track("root", "y", [[0, -2], [0.25, -6], [0.5, -2], [0.75, -6], [1, -2]]),
      track("torso", "rotation", [[0, -4], [0.5, 4], [1, -4]]),
      track("headGroup", "rotation", [[0, 2], [0.5, -2], [1, 2]]),
      track("arm_l", "rotation", [[0, 28], [0.5, -26], [1, 28]]),
      track("arm_r", "rotation", [[0, -28], [0.5, 26], [1, -28]]),
    ]),
    sit: rig(2400, [
      track("root", "y", [[0, 38], [0.5, 38.8], [1, 38]]),
      track("leg_l", "rotation", [[0, 72], [1, 72]]),
      track("leg_r", "rotation", [[0, -72], [1, -72]]),
      track("arm_l", "rotation", [[0, -22], [0.5, -25], [1, -22]]),
      track("arm_r", "rotation", [[0, 22], [0.5, 25], [1, 22]]),
      track("headGroup", "rotation", [[0, -2], [0.5, 2], [1, -2]]),
      track("torso", "scaleY", [[0, 1], [0.5, 1.012], [1, 1]]),
    ]),
    sleep_z: rig(3600, [
      track("root", "y", [[0, 45], [0.5, 46.2], [1, 45]]),
      track("leg_l", "rotation", [[0, 64], [1, 64]]),
      track("leg_r", "rotation", [[0, -64], [1, -64]]),
      track("torso", "rotation", [[0, 5], [0.5, 6], [1, 5]]),
      track("torso", "scaleY", [[0, 1], [0.5, 1.02], [1, 1]]),
      track("headGroup", "rotation", [[0, 11], [0.5, 13], [1, 11]]),
      track("arm_l", "rotation", [[0, -12], [0.5, -14], [1, -12]]),
      track("arm_r", "rotation", [[0, 12], [0.5, 14], [1, 12]]),
    ]),
    look_around: rig(3600, [
      track("headGroup", "rotation", [[0, 0], [0.25, -7], [0.5, 0], [0.75, 7], [1, 0]]),
      track("headGroup", "x", [[0, 0], [0.25, -1.5], [0.5, 0], [0.75, 1.5], [1, 0]]),
      ...armRest(5, -5),
      track("root", "y", [[0, 0], [0.5, -1], [1, 0]]),
    ]),
    stretch: rig(3200, [
      track("arm_l", "rotation", [[0, 4], [0.3, 150], [0.55, 150], [0.85, 4], [1, 4]]),
      track("arm_r", "rotation", [[0, -4], [0.3, -150], [0.55, -150], [0.85, -4], [1, -4]]),
      track("torso", "scaleY", [[0, 1], [0.35, 1.03], [0.6, 1.01], [1, 1]]),
      track("headGroup", "y", [[0, 0], [0.35, -2], [0.6, 0], [1, 0]]),
      track("root", "y", [[0, 0], [0.35, -2], [0.6, 0], [1, 0]]),
    ], { expression: "happy" }),
    yawn: rig(1800, [
      track("arm_r", "rotation", [[0, -4], [0.35, 150], [0.55, 150], [0.9, -4], [1, -4]]),
      track("arm_l", "rotation", [[0, 4], [1, 4]]),
      track("headGroup", "rotation", [[0, 0], [0.4, -6], [0.7, -4], [1, 0]]),
      track("headGroup", "y", [[0, 0], [0.4, -1.5], [1, 0]]),
      track("root", "y", [[0, 0], [0.4, -1], [1, 0]]),
    ], { loop: false, expression: "sleepy" }),
    blink: rig(260, [track("root", "y", [[0, 0], [1, 0]])], { loop: false }),

    // ---------- work ----------
    type: rig(680, [
      track("root", "y", [[0, 0], [0.5, -1], [1, 0]]),
      track("arm_l", "rotation", [[0, -52], [0.25, -58], [0.5, -49], [0.75, -57], [1, -52]]),
      track("arm_r", "rotation", [[0, 52], [0.25, 49], [0.5, 58], [0.75, 51], [1, 52]]),
      track("headGroup", "y", [[0, 0], [0.5, 1.5], [1, 0]]),
      track("headGroup", "rotation", [[0, -2], [0.5, 1], [1, -2]]),
      track("torso", "scaleY", [[0, 1], [0.5, 1.01], [1, 1]]),
    ]),
    type_terminal: rig(600, [
      track("root", "y", [[0, 0], [0.5, -1.2], [1, 0]]),
      track("arm_l", "rotation", [[0, -58], [0.25, -50], [0.5, -60], [0.75, -52], [1, -58]]),
      track("arm_r", "rotation", [[0, 60], [0.25, 52], [0.5, 56], [0.75, 63], [1, 60]]),
      track("headGroup", "rotation", [[0, 3], [0.5, 2], [1, 3]]),
      track("headGroup", "y", [[0, 2], [0.5, 2.6], [1, 2]]),
    ]),
    read_book: rig(2200, [
      track("arm_l", "rotation", [[0, -62], [0.5, -65], [1, -62]]),
      track("arm_r", "rotation", [[0, 62], [0.5, 65], [1, 62]]),
      track("headGroup", "y", [[0, 2], [0.5, 2.8], [1, 2]]),
      track("headGroup", "rotation", [[0, -2], [0.5, 1], [1, -2]]),
      track("root", "y", [[0, 0], [0.5, -0.8], [1, 0]]),
    ]),
    read_tablet: rig(1900, [
      track("arm_l", "rotation", [[0, -55], [0.5, -58], [1, -55]]),
      track("arm_r", "rotation", [[0, 55], [0.5, 52], [1, 55]]),
      track("headGroup", "rotation", [[0, 2], [0.5, 0], [1, 2]]),
      track("headGroup", "y", [[0, 1.5], [0.5, 2.2], [1, 1.5]]),
      track("torso", "scaleY", [[0, 1], [0.5, 1.01], [1, 1]]),
    ]),
    search: rig(1400, [
      track("arm_r", "rotation", [[0, -68], [0.5, -60], [1, -68]]),
      track("arm_l", "rotation", [[0, 8], [0.5, 12], [1, 8]]),
      track("headGroup", "rotation", [[0, -4], [0.5, 4], [1, -4]]),
      track("root", "x", [[0, -1.5], [0.5, 1.5], [1, -1.5]]),
      track("torso", "rotation", [[0, -1], [0.5, 1], [1, -1]]),
    ]),
    design: rig(1800, [
      track("arm_l", "rotation", [[0, -50], [0.5, -53], [1, -50]]),
      track("arm_r", "rotation", [[0, 58], [0.25, 62], [0.5, 56], [0.75, 63], [1, 58]]),
      track("headGroup", "rotation", [[0, -3], [0.5, 3], [1, -3]]),
      track("headGroup", "y", [[0, 1], [0.5, 1.8], [1, 1]]),
    ]),
    call: rig(2400, [
      track("arm_r", "rotation", [[0, -170], [0.5, -166], [1, -170]]),
      track("arm_l", "rotation", [[0, 6], [0.5, 9], [1, 6]]),
      track("headGroup", "rotation", [[0, 6], [0.5, 3], [1, 6]]),
      track("root", "x", [[0, -1], [0.5, 1], [1, -1]]),
    ]),
    whiteboard: rig(1500, [
      track("arm_r", "rotation", [[0, -135], [0.25, -148], [0.5, -130], [0.75, -146], [1, -135]]),
      track("arm_l", "rotation", [[0, 10], [0.5, 6], [1, 10]]),
      track("headGroup", "rotation", [[0, -4], [0.5, 2], [1, -4]]),
      track("root", "y", [[0, 0], [0.5, -1], [1, 0]]),
    ]),
    write: rig(850, [
      track("arm_l", "rotation", [[0, -58], [0.5, -54], [1, -58]]),
      track("arm_r", "rotation", [[0, 62], [0.25, 57], [0.5, 63], [0.75, 58], [1, 62]]),
      track("headGroup", "y", [[0, 2], [0.5, 2.5], [1, 2]]),
      track("headGroup", "rotation", [[0, -1], [0.5, 1], [1, -1]]),
    ]),
    think: rig(2400, [
      track("arm_r", "rotation", [[0, 142], [0.5, 145], [1, 142]]),
      track("arm_l", "rotation", [[0, 10], [0.5, 7], [1, 10]]),
      track("headGroup", "rotation", [[0, -4], [0.5, 0], [1, -4]]),
      track("headGroup", "y", [[0, 1], [0.5, 0.4], [1, 1]]),
      track("root", "y", [[0, 0], [0.5, -1], [1, 0]]),
    ]),
    coffee: rig(2800, [
      track("arm_l", "rotation", [[0, -48], [1, -48]]),
      track("arm_r", "rotation", [[0, 62], [0.25, 74], [0.5, 62], [0.75, 68], [1, 62]]),
      track("headGroup", "rotation", [[0, -2], [0.25, -5], [0.5, -2], [1, -2]]),
      track("root", "y", [[0, 0], [0.5, -1], [1, 0]]),
      track("torso", "scaleY", [[0, 1], [0.5, 1.01], [1, 1]]),
    ], { expression: "happy" }),
    phone_scroll: rig(1500, [
      track("arm_l", "rotation", [[0, -48], [1, -48]]),
      track("arm_r", "rotation", [[0, 52], [0.25, 56], [0.5, 52], [0.75, 56], [1, 52]]),
      track("headGroup", "y", [[0, 2], [0.5, 2.4], [1, 2]]),
      track("headGroup", "rotation", [[0, 2], [0.5, 4], [1, 2]]),
    ]),

    // ---------- social ----------
    talk: rig(1600, [
      track("arm_r", "rotation", [[0, -55], [0.35, -41], [0.7, -60], [1, -55]]),
      track("arm_l", "rotation", [[0, 5], [0.5, 9], [1, 5]]),
      track("headGroup", "rotation", [[0, -3], [0.5, 3], [1, -3]]),
      track("headGroup", "y", [[0, 0], [0.25, -1.2], [0.5, 0], [1, 0]]),
      track("root", "y", [[0, 0], [0.5, -1], [1, 0]]),
    ]),
    listen: rig(2200, [
      track("arm_l", "rotation", [[0, 6], [1, 6]]),
      track("arm_r", "rotation", [[0, -6], [1, -6]]),
      track("headGroup", "rotation", [[0, 4], [0.5, 6], [1, 4]]),
      track("headGroup", "y", [[0, 0], [0.5, 1.5], [1, 0]]),
    ]),
    wave: rig(1200, [
      track("arm_r", "rotation", [[0, -150], [0.25, -136], [0.5, -150], [0.75, -164], [1, -150]]),
      track("arm_l", "rotation", [[0, 4], [1, 4]]),
      track("headGroup", "rotation", [[0, -3], [0.5, -1], [1, -3]]),
      track("root", "y", [[0, 0], [0.5, -1.2], [1, 0]]),
    ], { expression: "happy" }),
    ask: rig(1500, [
      track("arm_r", "rotation", [[0, -150], [0.25, -142], [0.5, -150], [0.75, -158], [1, -150]]),
      track("arm_l", "rotation", [[0, 4], [1, 4]]),
      track("headGroup", "rotation", [[0, 4], [0.5, 2], [1, 4]]),
      track("root", "x", [[0, -1], [0.5, 1], [1, -1]]),
    ], { expression: "confused" }),
    wait: rig(1600, [
      track("arm_r", "rotation", [[0, -150], [0.5, -140], [1, -150]]),
      track("arm_l", "rotation", [[0, 4], [1, 4]]),
      track("leg_l", "rotation", [[0, 0], [0.5, 8], [1, 0]]),
      track("root", "x", [[0, -1.5], [0.5, 1.5], [1, -1.5]]),
      track("headGroup", "rotation", [[0, -3], [0.5, 3], [1, -3]]),
    ], { expression: "confused" }),
    meeting: rig(1800, [
      track("arm_l", "rotation", [[0, -44], [0.35, -55], [0.7, -40], [1, -44]]),
      track("arm_r", "rotation", [[0, 44], [0.35, 55], [0.7, 40], [1, 44]]),
      track("torso", "rotation", [[0, 1], [0.5, -1], [1, 1]]),
      track("headGroup", "y", [[0, 0], [0.25, -1], [0.5, 0], [1, 0]]),
      track("root", "y", [[0, 0], [0.5, -1], [1, 0]]),
    ]),
    cheer: rig(900, [
      track("arm_l", "rotation", [[0, 150], [0.5, 158], [1, 150]]),
      track("arm_r", "rotation", [[0, -150], [0.5, -158], [1, -150]]),
      track("root", "y", [[0, 0], [0.5, -8], [1, 0]]),
      track("headGroup", "y", [[0, 0], [0.5, -1], [1, 0]]),
      track("leg_l", "rotation", [[0, 0], [0.5, 6], [1, 0]]),
      track("leg_r", "rotation", [[0, 0], [0.5, -6], [1, 0]]),
      track("torso", "scaleY", [[0, 1], [0.5, 1.02], [1, 1]]),
    ], { expression: "happy" }),
    high_five: rig(950, [
      track("arm_r", "rotation", [[0, -4], [0.3, -155], [0.6, -142], [1, -4]]),
      track("arm_l", "rotation", [[0, 4], [1, 4]]),
      track("root", "y", [[0, 0], [0.35, -6], [0.7, 0], [1, 0]]),
      track("headGroup", "rotation", [[0, 0], [0.35, -3], [1, 0]]),
    ], { loop: false, expression: "happy" }),

    // ---------- negative / retry / sync ----------
    confused: rig(2200, [
      track("arm_l", "rotation", [[0, 5], [1, 5]]),
      track("arm_r", "rotation", [[0, -5], [1, -5]]),
      track("headGroup", "rotation", [[0, 0], [0.5, 8], [1, 0]]),
      track("root", "x", [[0, -1], [0.5, 1], [1, -1]]),
      track("root", "y", [[0, 0], [0.5, -1], [1, 0]]),
    ], { expression: "confused" }),
    panic: rig(700, [
      track("arm_l", "rotation", [[0, 140], [0.5, 160], [1, 140]]),
      track("arm_r", "rotation", [[0, -160], [0.5, -140], [1, -160]]),
      track("root", "x", [[0, -2], [0.25, 2], [0.5, -2], [0.75, 2], [1, -2]]),
      track("root", "y", [[0, 0], [0.5, -3], [1, 0]]),
      track("headGroup", "rotation", [[0, -5], [0.5, 5], [1, -5]]),
      track("torso", "rotation", [[0, -2], [0.5, 2], [1, -2]]),
    ], { expression: "panic" }),
    glitch: rig(320, [
      track("root", "x", [[0, 0], [0.2, 2], [0.4, -2], [0.6, 1.5], [0.8, -1.5], [1, 0]]),
      track("headGroup", "x", [[0, 0], [0.25, -1.5], [0.5, 1.5], [0.75, -1], [1, 0]]),
      track("arm_l", "rotation", [[0, 110], [0.5, 130], [1, 110]]),
      track("arm_r", "rotation", [[0, -130], [0.5, -110], [1, -130]]),
      track("torso", "rotation", [[0, -2], [0.5, 2], [1, -2]]),
    ], { expression: "confused" }),
    meditate_retry: rig(2600, [
      track("arm_l", "rotation", [[0, -50], [0.5, -52], [1, -50]]),
      track("arm_r", "rotation", [[0, 50], [0.5, 52], [1, 50]]),
      track("root", "y", [[0, 6], [0.5, 5], [1, 6]]),
      track("torso", "scaleY", [[0, 1], [0.5, 1.02], [1, 1]]),
      track("headGroup", "y", [[0, 1.5], [0.5, 1], [1, 1.5]]),
    ], { expression: "tired" }),
    sync: rig(1400, [
      track("arm_l", "rotation", [[0, -24], [0.5, -34], [1, -24]]),
      track("arm_r", "rotation", [[0, 24], [0.5, 34], [1, 24]]),
      track("root", "y", [[0, 0], [0.25, -2], [0.5, 0], [0.75, -2], [1, 0]]),
      track("torso", "rotation", [[0, -2], [0.5, 2], [1, -2]]),
      track("headGroup", "y", [[0, 1.5], [0.5, 2.2], [1, 1.5]]),
      track("headGroup", "rotation", [[0, -2], [0.5, 2], [1, -2]]),
    ], { expression: "tired" }),

    // ---------- cut-in one-shots (rig) ----------
    task_complete: rig(1300, [
      track("arm_l", "rotation", [[0, 4], [0.25, 152], [0.65, 158], [1, 4]]),
      track("arm_r", "rotation", [[0, -4], [0.25, -152], [0.65, -158], [1, -4]]),
      track("root", "y", [[0, 0], [0.25, -10], [0.5, -3], [0.7, -7], [1, 0]]),
      track("headGroup", "y", [[0, 0], [0.25, -2], [1, 0]]),
      track("torso", "scaleY", [[0, 1], [0.3, 1.03], [1, 1]]),
    ], { loop: false, expression: "happy" }),
    error_cutin: rig(1200, [
      track("arm_l", "rotation", [[0, 4], [0.2, 144], [0.8, 144], [1, 4]]),
      track("arm_r", "rotation", [[0, -4], [0.2, -144], [0.8, -144], [1, -4]]),
      track("root", "y", [[0, 0], [0.2, -6], [0.45, 0], [0.65, -3], [1, 0]]),
      track("headGroup", "rotation", [[0, 0], [0.3, -6], [0.6, 5], [1, 0]]),
    ], { loop: false, expression: "panic" }),
    meeting_cutin: rig(1200, [
      track("arm_r", "rotation", [[0, -4], [0.25, -152], [0.5, -138], [0.75, -152], [1, -4]]),
      track("arm_l", "rotation", [[0, 4], [1, 4]]),
      track("headGroup", "rotation", [[0, 0], [0.4, -4], [0.7, 3], [1, 0]]),
      track("root", "y", [[0, 0], [0.35, -4], [1, 0]]),
    ], { loop: false, expression: "happy" }),
    release_cutin: rig(1600, [
      track("arm_l", "rotation", [[0, 4], [0.2, 152], [0.5, 140], [0.8, 152], [1, 4]]),
      track("arm_r", "rotation", [[0, -4], [0.2, -152], [0.5, -140], [0.8, -152], [1, -4]]),
      track("root", "y", [[0, 0], [0.2, -9], [0.45, -2], [0.65, -8], [0.85, -1], [1, 0]]),
      track("torso", "scaleY", [[0, 1], [0.3, 1.03], [1, 1]]),
    ], { loop: false, expression: "happy" }),
  }
}

const prop = (frame, socket, dx = 0, dy = 0, scale = 1, rotation = 0) => ({ frame, socket, dx, dy, scale, rotation })
const act = (clip, expression, propDef) => ({ clip, expression, ...(propDef ? { prop: propDef } : {}) })

export function buildActivities() {
  return {
    idle: act("idle_breath", "neutral"),
    wandering: act("walk", "neutral"),
    coffee: act("coffee", "happy", prop("prop_mug", "front", 8, 0)),
    reading: act("read_book", "focused", prop("prop_book", "front", 0, 2)),
    phone: act("phone_scroll", "neutral", prop("prop_phone", "front", 10, 2)),
    coding: act("type", "focused", prop("prop_laptop", "front", 0, 4)),
    terminal: act("type_terminal", "focused", prop("prop_terminal", "front", 0, 2)),
    designing: act("design", "focused", prop("prop_tablet", "front", 0, 2)),
    searching: act("search", "focused", prop("prop_magnifier", "sideR", 0, 0)),
    browsing: act("read_tablet", "neutral", prop("prop_tablet", "front", 0, 2)),
    thinking: act("think", "focused", prop("prop_thought", "head", 36, -26)),
    writing: act("write", "focused", prop("prop_tablet", "front", 0, 4)),
    meeting: act("meeting", "neutral"),
    talking: act("talk", "happy"),
    listening: act("listen", "happy"),
    asking: act("ask", "confused", prop("prop_question", "head", 34, -6)),
    waiting: act("wait", "confused", prop("prop_drop", "head", -32, -10)),
    celebrating: act("cheer", "happy", prop("prop_spark", "head", 36, -18)),
    error: act("panic", "panic", prop("prop_drop", "head", -32, -10)),
    retrying: act("meditate_retry", "tired", prop("prop_gear", "head", 34, -4)),
    syncing: act("sync", "tired", prop("prop_gear", "head", 34, -2)),
    sleeping: act("sleep_z", "sleepy", prop("prop_zzz", "head", 36, -20)),
  }
}
