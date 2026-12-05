"""Content map for triage buckets.

Each entry is keyed by a stable, snake_case bucket ID and provides:
- base_title: canonical injury name (qualifier suffix added at runtime)
- why: one-line plain-language reason this bucket surfaced
- matches_if: 3-5 bullets the user can self-check against
- not_likely_if: 1-3 bullets that argue AGAINST this bucket
- quick_test: a single-sentence palpation or movement self-check

Every bucket carries full content: the finger region was authored in Phase 1
and the other regions in Phase 2.
"""
from __future__ import annotations

BUCKET_CONTENT: dict[str, dict] = {
    # ── Finger ─────────────────────────────────────────────────────────────
    "pulley_a2": {
        "base_title": "Pulley strain/rupture (A2)",
        "why": "Pain on palm-side at base of finger, worse with crimping. May have felt a pop.",
        "matches_if": [
            "Sharp pain at the palm-side base of the finger, where the finger meets the palm",
            "You felt or heard a pop at the moment of injury",
            "Worse with full-crimp grip, better with open-hand",
            "Tender to press directly on the base of the proximal phalanx (just above the palm)",
            "Pain is worse on small holds, edges, and hard crimps",
        ],
        "not_likely_if": [
            "Pain is on the side of the finger joint, not on the palm side",
            "Diffuse swelling along the whole finger rather than localized at the base",
            "Pain is mid-finger rather than at the base — consider an A4 pulley instead",
        ],
        "quick_test": "Press firmly at the base of the proximal phalanx on the palm side. Sharp, localized pain in that exact spot points to pulley involvement.",
        "reasoning_basis": (
            "A2 is the most commonly ruptured finger pulley in climbers. The "
            "classic presentation is sharp pain at the palm-side base of the "
            "ring or middle finger, often with an audible 'pop' at the moment "
            "of injury during a full-crimp loaded movement (dynamic catch, "
            "small edge, sudden foot cut). The Schöffl grading system "
            "(Grades 1–4, 2003) is the clinical standard for severity "
            "staging and drives the recovery timeline: a Grade I strain is "
            "usually back to easy climbing around week 4 and full climbing "
            "around week 6, while a Grade III complete rupture takes about "
            "3 months to full climbing. Bowstringing "
            "of the flexor tendon away from the bone (visible on ultrasound "
            "or, in severe cases, the naked eye) confirms structural failure."
        ),
        "sources": [
        ],
    },
    "lumbrical_tear": {
        "base_title": "Lumbrical tear",
        "why": "Deep palm pain that worsens when other fingers are extended — distinctive pattern.",
        "matches_if": [
            "Deep pain in the palm itself rather than along a specific finger",
            "Pain worsens when the OTHER fingers are extended while pulling on a pocket",
            "Often started while pulling on monos or pockets",
            "Pain may feel like a tendon 'catches' on certain hold shapes",
        ],
        "not_likely_if": [
            "Pain is localized to one specific finger rather than in the palm body",
            "Pain is the same on all hold types and not specifically worse on pockets",
        ],
        "quick_test": "Hold a one-finger pocket position and extend the adjacent fingers while pulling. Sharp palm pain that intensifies in that specific configuration is the lumbrical pattern.",
        "reasoning_basis": (
            "Lumbrical strains are a climbing-specific injury — the four "
            "lumbrical muscles in the palm originate on the flexor "
            "digitorum profundus tendons. When you load a pocket with one "
            "finger while the adjacent fingers are extended (the 'mono' "
            "or 'two-finger pocket' position), the lumbrical is stretched "
            "across an adjacent flexor it's still trying to flex — a "
            "classic eccentric overload pattern. Diagnosis is largely "
            "clinical: deep palm pain that intensifies specifically in "
            "that pocket-with-other-fingers-extended position. Imaging is "
            "rarely needed unless symptoms persist; rest from pocket "
            "loading for 2–4 weeks, then graded reintroduction is the "
            "standard conservative course."
        ),
        "sources": [
        ],
    },
    "flexor_tenosynovitis": {
        "base_title": "Flexor tendon tenosynovitis",
        "why": "Diffuse swelling along entire finger, worse after rest then with prolonged activity.",
        "matches_if": [
            "Diffuse swelling along the entire length of the finger",
            "Stiffness is worst in the morning or after rest, eases briefly with movement",
            "Pain returns after prolonged activity rather than during a single move",
            "Tenderness along the whole flexor tendon path, not a single point",
            "Gradual onset rather than a discrete pop or moment",
        ],
        "not_likely_if": [
            "Pain is sharply localized to one specific spot rather than diffuse",
            "You felt a clear pop or tear at a specific moment",
            "Pain is on the side of the joint rather than along the flexor (palm) side",
        ],
        "quick_test": "Run a fingertip along the palm-side length of the affected finger. Diffuse tenderness along the whole tendon path — rather than one sharp spot — suggests tenosynovitis.",
        "reasoning_basis": (
            "Flexor tendon tenosynovitis presents as diffuse swelling and stiffness "
            "along the entire length of the finger rather than a localized point — "
            "the synovial sheath surrounding the tendon is inflamed, often from "
            "repetitive overuse rather than a single overload event. In climbers it "
            "frequently surfaces after a sudden training volume spike (a hard week, "
            "a new project). Morning stiffness that eases briefly with movement and "
            "returns with prolonged loading is the textbook pattern. Distinguishing "
            "this from a pulley injury or trigger finger matters because management "
            "is different: tenosynovitis responds well to load reduction + anti-"
            "inflammatory measures, whereas pulley injuries need staged loading."
        ),
        "sources": [
        ],
    },
    "collateral_ligament_finger": {
        "base_title": "Collateral ligament or joint capsule irritation",
        "why": "Side-of-joint pain or persistent swelling at a finger joint.",
        "matches_if": [
            "Pain at the SIDE of a finger joint, not on the palm side",
            "Persistent swelling localized at one joint",
            "Joint may feel loose or unstable with sideways stress",
            "Often follows a finger getting caught, yanked, or jammed sideways",
            "Worse on sidepulls and gastons that load the side of the finger",
        ],
        "not_likely_if": [
            "Pain is on the palm side of the finger — consider a pulley injury instead",
            "Pain is at the base of the finger where it meets the palm rather than at a joint side",
        ],
        "quick_test": "Gently stress the affected joint sideways. Pain or laxity at the joint margin — distinct from palm-side pulley pain — points to collateral involvement.",
        "reasoning_basis": (
            "Collateral ligament injuries to the finger joints (usually the PIP) "
            "happen when a finger gets jammed, yanked, or pulled sideways — common "
            "on side-pulls, gastons, or when a hold rotates unexpectedly. The "
            "classic presentation is side-of-joint pain with localized swelling, "
            "often with mild laxity on lateral stress testing. Most are stable "
            "Grade I–II sprains and respond to 2–4 weeks of buddy-taping the "
            "injured finger to the next stable digit. Grade III ruptures (with "
            "frank instability) may need surgical evaluation. Distinguishing "
            "from a pulley injury matters: pulley pain is palm-side, collateral "
            "pain is on the joint's side margin."
        ),
        "sources": [
        ],
    },
    "boutonniere": {
        "base_title": "Boutonnière deformity / central slip rupture",
        "why": "Middle finger joint you can't straighten on your own after a jam or impact. Needs splinting early.",
        "matches_if": [
            "You can't fully straighten the middle joint of the finger yourself, even if someone else can push it straight",
            "The middle joint stays bent while the fingertip joint may hyperextend slightly",
            "Recent finger trauma — usually a jam, hyperflexion, or laceration",
            "Pain on the back (top) of the middle finger joint",
        ],
        "not_likely_if": [
            "You can still straighten the middle joint fully on your own",
            "Pain is on the palm side rather than the back of the joint",
            "Onset is gradual rather than after a discrete incident",
        ],
        "quick_test": "Bend the finger 90 degrees over a table edge and try to straighten the middle joint against gentle pressure. If it feels weak or the fingertip goes stiff and straight instead, see a hand specialist within a few days for splinting.",
        "reasoning_basis": (
            "Boutonnière deformity follows rupture of the central slip of the "
            "extensor tendon at the PIP joint, typically from forced flexion of "
            "an actively extended finger or from a dorsal laceration. The PIP "
            "buttonholes through the gap in the extensor mechanism, producing "
            "the characteristic inability to straighten the middle joint. "
            "Early on the joint can usually still be pushed straight, so the "
            "warning sign is losing the ability to straighten it yourself. "
            "Early, continuous extension splinting of the PIP for about 6 "
            "weeks gives the best chance of avoiding a lasting deformity. "
            "Missed boutonnières that scar in "
            "flexion often require surgical reconstruction with worse outcomes."
        ),
        "sources": [
        ],
    },
    "pulley_a3": {
        "base_title": "A3 pulley strain",
        "why": "Mid-finger palm-side pain, often on half-crimp or open-hand grips. Less common than A2.",
        "matches_if": [
            "Palm-side pain right over the middle knuckle (PIP joint)",
            "Worse on half-crimp or open-hand grips rather than full crimp",
            "Tender to press on the palm side of the middle knuckle",
            "Often gradual onset rather than a discrete pop",
        ],
        "not_likely_if": [
            "Pain is at the base of the finger (consider A2 instead)",
            "Pain is in the middle segment of the finger, past the middle knuckle (consider A4 instead)",
            "Pain is on the side of the joint rather than palm side",
        ],
        "quick_test": "Press on the palm side of the middle knuckle, then pull gently in a half crimp. Pain in that exact spot is the A3 pattern.",
        "reasoning_basis": (
            "A3 pulley strains are uncommon as isolated injuries — the A3 lies "
            "over the PIP joint and bears less load than A2 or A4 during a "
            "standard crimp. When A3 does symptomatic, it tends to be a "
            "gradual-onset overuse pattern from repetitive half-crimp or "
            "open-hand loading rather than the discrete pop of an A2/A4 "
            "rupture. Schöffl grading and rehab principles (graded loading, "
            "open-hand progression) apply, but recovery is usually faster "
            "than A2 — typically 2–4 weeks for a strain."
        ),
        "sources": [
        ],
    },
    "pulley_a4": {
        "base_title": "A4 pulley strain",
        "why": "Palm-side pain over the middle segment of the finger, almost always from full-crimp loading on small holds.",
        "matches_if": [
            "Sharp pain on the palm side of the middle segment of the finger, between the two finger joints",
            "Worse on full crimp on small, hard edges",
            "Tender to press on the middle of the middle segment, palm side",
            "May have heard a small pop on a hard crimp move",
        ],
        "not_likely_if": [
            "Pain is at the base of the finger (consider A2)",
            "Pain is right on the middle knuckle (consider A3)",
            "Pain is on the side of the joint or back of the finger",
        ],
        "quick_test": "Press on the palm side of the middle segment, halfway between the two finger joints. Sharp localized pain that also shows up on a small-edge full crimp is the A4 pattern.",
        "reasoning_basis": (
            "A4 is the second-most-injured pulley after A2 in climbers. It "
            "sits over the middle phalanx and is loaded heavily in full-crimp "
            "positions on small holds. Isolated A4 injuries present with sharp "
            "palm-side pain over the middle segment of the finger, often after "
            "a discrete pop on a small edge. The same Schöffl grading and "
            "staged-loading rehab applies as for A2: about 6 weeks to full "
            "climbing for a strain and about 3 months for a complete rupture. "
            "Combined A2+A4 ruptures bowstring more dramatically and "
            "may need surgical evaluation."
        ),
        "sources": [
        ],
    },
    "volar_plate": {
        "base_title": "Volar plate injury (PIP)",
        "why": "PIP (middle) joint hyperextension injury — pain on the palm side or back of the PIP joint after a jam or backward bend.",
        "matches_if": [
            "The finger was hyperextended or jammed backward at the moment of injury",
            "Pain and swelling at the PIP (middle) joint, often on the palm side or front",
            "Joint feels stiff and reluctant to fully straighten or fully bend",
            "Often follows catching a fall, jamming on a hold, or a hold breaking unexpectedly",
        ],
        "not_likely_if": [
            "There was no hyperextension or jamming mechanism",
            "Pain is at the base or tip of the finger (palm side) rather than the PIP joint",
        ],
        "quick_test": "Gently extend the PIP joint backward by a few degrees. Pain and apprehension at the front or palm side of the joint is the volar plate pattern.",
        "reasoning_basis": (
            "Volar plate injuries follow hyperextension of the PIP joint — the "
            "fibrocartilaginous plate on the palm side of the joint partially "
            "or fully avulses from its distal attachment on the middle phalanx. "
            "In climbers, this typically happens when a finger jams into a "
            "hold during a fall, or a pocket grip gets yanked backward "
            "unexpectedly. Most are stable and recover with buddy-taping plus "
            "early protected motion in 3–6 weeks. The trap is missing an "
            "associated dorsal avulsion fragment on imaging — large fragments "
            "(>30% of joint surface) or chronic instability may need surgical "
            "consultation."
        ),
        "sources": [
        ],
    },
    "trigger_finger": {
        "base_title": "Trigger finger (stenosing tenosynovitis)",
        "why": "Catching or locking sensation when the finger bends or straightens, usually with chronic onset.",
        "matches_if": [
            "Finger catches, locks, or pops when you bend or straighten it",
            "Worst in the morning or after the finger has been still for a while",
            "Tender lump at the base of the finger on the palm side (A1 pulley region)",
            "Gradual onset rather than from a single event",
        ],
        "not_likely_if": [
            "Pain is from a discrete acute event with no catching sensation",
            "Pain is at the joints rather than at the base of the finger",
        ],
        "quick_test": "Slowly close and open the affected finger. A click, catch, or sudden release as the finger moves through its range is the trigger finger pattern.",
        "reasoning_basis": (
            "Trigger finger (stenosing tenosynovitis of the A1 pulley) presents "
            "as a catching, clicking, or locking sensation as the flexor "
            "tendon snags passing through a thickened or inflamed A1 pulley "
            "at the base of the finger. In climbers it often follows volume "
            "spikes — repetitive forceful gripping irritates the tendon "
            "sheath. First-line management is load reduction, NSAIDs, and "
            "night splinting in extension for 6 weeks; recalcitrant cases "
            "respond well to a single corticosteroid injection. Surgical A1 "
            "release is reserved for cases that fail conservative care, and "
            "in climbers specifically should be approached cautiously given "
            "the role of the A1 in load distribution."
        ),
        "sources": [
            {
                "type":    "paper",
                "title":   "Trigger finger: etiology, evaluation, and treatment",
                "authors": "Makkouk AH, Oetgen ME, Swigart CR, Dodds SD",
                "year":    "2008",
                "venue":   "Current Reviews in Musculoskeletal Medicine",
                "url":     "https://pubmed.ncbi.nlm.nih.gov/19468879/",
            },
        ],
    },
    "mallet_finger": {
        "base_title": "Mallet finger (extensor tendon avulsion at DIP)",
        "why": "Cannot fully straighten the fingertip after a jam — the tip droops down. Time-sensitive.",
        "matches_if": [
            "The fingertip cannot be fully extended — it droops down at the DIP (fingertip) joint",
            "Often happened from a ball or hold hitting the end of the finger",
            "Pain and swelling at the back of the DIP joint",
            "The finger can still bend, but won't straighten the tip on its own",
        ],
        "not_likely_if": [
            "The fingertip extends fully when you try (just hurts)",
            "Pain is at the PIP (middle) joint rather than at the tip",
        ],
        "quick_test": "Rest the back of the hand flat on a table with all fingers extended. If the affected fingertip cannot be straightened to match the others, this is the mallet pattern — see a clinician within 1 week for splinting.",
        "reasoning_basis": (
            "Mallet finger is an extensor tendon injury at the DIP joint — "
            "the terminal extensor tendon avulses (with or without a small "
            "bone fragment) from the distal phalanx, leaving the fingertip "
            "unable to actively extend. The mechanism is forced flexion of "
            "an actively extended fingertip — for climbers, often a jam or "
            "a finger striking a hold during a dyno. Treatment is "
            "continuous DIP extension splinting (Stack splint or equivalent) "
            "for 6–8 weeks. The splint cannot be removed even briefly during "
            "this period — every reflexive bend resets the clock. Large "
            "bony avulsions (>30% joint surface) or volar subluxation may "
            "require surgical fixation."
        ),
        "sources": [
        ],
    },
    "jersey_finger": {
        "base_title": "Jersey finger (flexor digitorum profundus avulsion)",
        "why": "Cannot bend the fingertip after a forceful grip pull — most often the ring finger. Surgical urgency.",
        "matches_if": [
            "Cannot actively bend the fingertip at the DIP (fingertip) joint, especially after a hard grip pull",
            "Almost always the ring finger, occasionally middle",
            "Often happened catching a fall, a hold popping off, or grabbing as something jerked away",
            "Pain in the palm or finger, sometimes with bruising along the palm",
        ],
        "not_likely_if": [
            "You can fully bend the fingertip on its own (even if painful)",
            "Mechanism was a backward bend rather than a forceful pull",
        ],
        "quick_test": "Hold the middle phalanx still and try to bend only the fingertip. If the tip cannot move at all on its own, this is the jersey pattern — see a hand surgeon within 7-14 days; surgical repair after that window is much harder.",
        "reasoning_basis": (
            "Jersey finger is rupture or avulsion of the flexor digitorum "
            "profundus (FDP) tendon from its insertion on the distal phalanx "
            "— named for the football jersey-grab mechanism but seen in "
            "climbers when a finger is forcibly extended against a strong "
            "active grip (e.g. a hold breaking under load, or a finger "
            "caught when releasing a pocket). The classic sign is inability "
            "to actively flex the DIP joint while the PIP is held stable. "
            "This is surgical: the retracted FDP tendon should be repaired "
            "within 7–14 days before it scars in a shortened position. "
            "Leddy classification (I–III, by degree of tendon retraction) "
            "drives the urgency."
        ),
        "sources": [
        ],
    },
    "sagittal_band_rupture": {
        "base_title": "Sagittal band rupture (boxer's knuckle)",
        "why": "Extensor tendon slips off the knuckle when the finger is bent — felt as a pop on the back of the hand.",
        "matches_if": [
            "Pain on the back of the hand at the MCP (knuckle) joint",
            "Tendon visibly slips to one side when the finger is bent",
            "Felt a pop on the top of the hand at the moment of injury",
            "Most common on the middle or ring finger MCP",
        ],
        "not_likely_if": [
            "Pain is on the palm side of the finger",
            "Tendon stays straight throughout the bend",
        ],
        "quick_test": "Make a fist slowly while watching the back of the hand. Visible side-to-side movement of the extensor tendon over the knuckle, with a clunk, is the sagittal band pattern.",
        "reasoning_basis": (
            "Sagittal band rupture (\"boxer's knuckle\") is a tear of the "
            "fibrous band that holds the extensor tendon centered over the "
            "MCP knuckle. The classic finding is visible lateral subluxation "
            "of the extensor tendon when the user makes a fist, often with "
            "a palpable clunk. In climbers, the mechanism is typically "
            "forced flexion of an extended MCP — a snap-loaded knuckle on a "
            "hard catch or a finger striking a hold. Acute injuries (<3 "
            "weeks) often respond to extension splinting in slight "
            "hyperextension at the MCP for 4–6 weeks; chronic or unstable "
            "ruptures need surgical reconstruction."
        ),
        "sources": [
        ],
    },
    "hamate_hook_fracture": {
        "base_title": "Hook of hamate fracture",
        "why": "Ulnar-side palm pain near the pinky, usually from jamming or a forceful grip — often missed on standard X-rays.",
        "matches_if": [
            "Deep pain on the pinky side of the palm, just below the ring/pinky knuckles",
            "Often from a hand jam, crack climbing, or catching something heavy",
            "Tender to press at the hook of hamate (pinky-side palm, near the base of the heel of the hand)",
            "Pain worsens with strong grip pulling, especially on small holds with the pinky engaged",
        ],
        "not_likely_if": [
            "Pain is on the thumb side of the palm or wrist",
            "Pain is at a specific finger joint rather than deep in the palm",
        ],
        "quick_test": "Press firmly into the pinky-side palm just below the ring-finger knuckle. Sharp focal pain in this exact spot warrants imaging (often CT rather than plain X-ray) — hook of hamate fractures are easily missed.",
        "reasoning_basis": (
            "Hook of hamate fractures are commonly missed on standard wrist "
            "X-rays — the hook projects volarly and overlaps adjacent carpal "
            "bones on AP views. CT or a dedicated carpal tunnel view is "
            "required to confirm. Mechanism is forceful gripping with the "
            "ulnar side of the palm (crack climbing, hand jams, catching a "
            "fall on the pinky). Untreated, the fragment often progresses "
            "to nonunion and can cause flexor tendon attrition. Acute "
            "presentations with confirmed displacement are typically managed "
            "with hook excision; non-displaced fractures may heal with "
            "casting if caught early."
        ),
        "sources": [
        ],
    },
    "pip_synovitis": {
        "base_title": "PIP joint synovitis",
        "why": "Chronic capsular swelling at the PIP (middle) joint, common in long-time crimpers as a session-driven overuse.",
        "matches_if": [
            "Persistent puffy swelling at the PIP joint that doesn't fully resolve",
            "Gradual onset over weeks or months, often related to high session volume",
            "Worse after climbing sessions, easier after a day off",
            "Joint feels stiff first thing in the morning",
        ],
        "not_likely_if": [
            "Acute onset from a single event with a clear pop",
            "Pain is at the base or tip of the finger rather than the PIP joint",
        ],
        "quick_test": "Compare the size of the painful PIP joint to the same joint on the other hand. Persistent puffiness with no acute event points to capsular synovitis from chronic load.",
        "reasoning_basis": (
            "PIP synovitis is the chronic-load endpoint that most experienced "
            "climbers eventually run into — repetitive crimp loading produces "
            "thickening of the joint capsule and synovial inflammation, "
            "presenting as enlarged, slightly stiff PIPs that aren't acutely "
            "painful but never quite return to baseline. Unlike collateral "
            "or volar plate injuries there's no discrete trauma. Management "
            "is load management (volume reduction, more open-hand work, "
            "rest from small edges for periods), not aggressive intervention. "
            "Schöffl and colleagues have documented permanent PIP changes "
            "in long-term climbers — these are often asymptomatic but warrant "
            "attention when pain or function changes."
        ),
        "sources": [
        ],
    },

    # ── Wrist ──────────────────────────────────────────────────────────────
    "wrist_flexor_tendinopathy": {
        "base_title": "Wrist flexor tendinopathy",
        "why": "Overuse from high-volume gripping; tender along wrist crease.",
        "matches_if": [
            "An ache on the palm side of the wrist, along the crease and up into the forearm",
            "It built up over weeks of high-volume crimping, long project sessions or hangboard blocks",
            "It aches after sessions and feels stiff in the morning",
            "Bending the wrist against resistance brings on the same ache",
        ],
        "not_likely_if": [
            "You fell on the hand and the pain sits at the base of the thumb (check for a scaphoid fracture first)",
            "The pain is on the pinky side of the wrist and comes on with sidepulls, gastons or twisting (see TFCC irritation)",
            "Your fingers tingle or go numb",
        ],
        "quick_test": "Rest your forearm on a table, palm up, and curl the wrist up while your other hand presses down on the palm. An ache along the palm-side wrist crease that matches your climbing pain fits this pattern.",
        "reasoning_basis": (
            "Wrist flexor tendinopathy in climbers presents as palmar wrist pain "
            "that tracks along the FCR/FCU tendons at the wrist crease. It's an "
            "overuse pattern from sustained high-volume gripping — long projecting "
            "sessions, hangboard ramps, repetitive crimping. Standard tendinopathy "
            "management applies: load reduction in the irritable phase, then "
            "progressive isometric → isotonic loading once pain is below 3/10."
        ),
        "sources": [
        ],
    },
    "scaphoid_fracture": {
        "base_title": "Scaphoid fracture",
        "why": "Fall on outstretched hand + radial wrist pain = scaphoid screening required before climbing.",
        "matches_if": [
            "You fell onto an outstretched hand, often a bouldering landing",
            "The pain is on the thumb side of the wrist",
            "The hollow at the base of the thumb, on the back of the wrist, is tender to press",
            "Bending the wrist back or pushing through the thumb hurts",
        ],
        "not_likely_if": [
            "There was no fall or impact and the pain built up slowly with training",
            "The pain is on the pinky side of the wrist",
            "The ache is along the palm-side crease and only shows up after long sessions",
        ],
        "quick_test": "Stretch your thumb out sideways so a hollow appears between the two tendons at the base of the thumb on the back of the wrist, and press gently into it. If that spot is tender after a fall, treat it as a fracture: stop climbing and get seen within 24 to 48 hours, even if a first X-ray is clear.",
        "reasoning_basis": (
            "Scaphoid fracture is the most commonly missed wrist fracture — "
            "early X-rays are often negative because the fracture line is hard "
            "to see in the first 7–14 days. The classic exam finding is "
            "tenderness in the anatomic snuffbox after a fall on an outstretched "
            "hand. Missed scaphoids progress to nonunion or AVN. Immobilization "
            "and repeat imaging at 10–14 days (or immediate MRI) is the safe "
            "default — never let a climber return to loading the wrist on a "
            "suspected scaphoid without imaging clearance."
        ),
        "sources": [
        ],
    },
    "tfcc": {
        "base_title": "TFCC irritation / tear",
        "why": "Ulnar-side wrist pain from rotation, sidepulls, or gastons.",
        "matches_if": [
            "A deep ache on the pinky side of the wrist",
            "Sidepulls, gastons, underclings or any hold that twists the wrist under load bring it on",
            "Turning the palm up or down while gripping hurts",
            "You may feel a click, grinding or a weak, unstable feeling in the wrist",
        ],
        "not_likely_if": [
            "The pain is on the thumb side of the wrist",
            "The sore spot is on the surface, along a tendon on the back of the wrist, rather than deep in the joint (closer to a tendon problem)",
            "Twisting does not bother the wrist and only long gripping sessions do",
        ],
        "quick_test": "Make a firm fist, tilt the wrist toward the pinky side, then turn the forearm palm down and palm up a few times. A deep ache or click on the pinky side of the wrist fits a TFCC problem.",
        "reasoning_basis": (
            "The triangular fibrocartilage complex (TFCC) is a cartilage + "
            "ligament structure on the ulnar (pinky) side of the wrist that "
            "stabilizes the distal radioulnar joint. In climbers, TFCC "
            "irritation surfaces with rotational loading — sidepulls, gastons, "
            "and underclings — and presents as a deep ulnar wrist ache or "
            "click. Conservative care (4–6 weeks rest from rotational load, "
            "isometric forearm work, then graded reintroduction) handles "
            "most cases. Persistent symptoms or mechanical clicking warrant "
            "MRI and hand-surgery consult to rule out a peripheral tear."
        ),
        "sources": [
        ],
    },
    "de_quervain": {
        "base_title": "De Quervain's tenosynovitis",
        "why": "Base-of-thumb pain with pinch holds or sidepulls; positive Finkelstein test.",
        "matches_if": [
            "Pain at the base of the thumb, on the thumb side of the wrist",
            "Pinches, sidepulls with a thumb wrap and other thumb-heavy holds bring it on",
            "Pinching, gripping or lifting something like a full kettle hurts",
            "There may be swelling or a thickened feel over the bony bump on the thumb side of the wrist",
        ],
        "not_likely_if": [
            "You fell on the hand and the hollow at the base of the thumb is tender (rule out a scaphoid fracture first)",
            "The pain is on the pinky side of the wrist",
            "The ache is along the palm-side crease rather than at the base of the thumb",
        ],
        "quick_test": "Tuck your thumb into your palm, close your fingers over it, then gently tilt the wrist toward the pinky. Sharp pain at the base of the thumb on the wrist fits De Quervain's.",
        "reasoning_basis": (
            "De Quervain's tenosynovitis is inflammation of the first dorsal "
            "compartment tendons (APL and EPB) at the radial wrist. In climbers "
            "it's typically driven by repetitive thumb-loaded grips — pinches, "
            "sidepulls with thumb wrap, or wide cracks. The Finkelstein test "
            "(thumb-in-fist, ulnar deviation) reproduces the pain. First-line "
            "care: load reduction from thumb-driven holds, thumb spica splint "
            "for 2–4 weeks, then gradual reintroduction. Refractory cases "
            "respond well to a single corticosteroid injection."
        ),
        "sources": [
            {"type": "paper", "title": "De Quervain's tenosynovitis: a review of the rehabilitative options",
             "authors": "Goel R, Abzug JM", "year": "2015",
             "venue": "Hand (NY)", "url": "https://pubmed.ncbi.nlm.nih.gov/25762881/"},
        ],
    },

    # ── Elbow ──────────────────────────────────────────────────────────────
    "medial_epicondylitis": {
        "base_title": "Medial epicondylitis — Climber's Elbow",
        "why": "Overuse tendinopathy; inside elbow pain worse with gripping and wrist flexion.",
        "matches_if": [
            "Pain on the bony bump on the inside of the elbow",
            "It came on over weeks of hard crimping, board or hangboard sessions and steep pulling",
            "Gripping hard or bending the wrist against load makes it worse, and turning the palm down can too",
            "It is stiff in the morning and the inner bump is tender to press",
        ],
        "not_likely_if": [
            "Your ring and pinky fingers tingle or go numb (think nerve irritation at the elbow)",
            "The pain is on the outside of the elbow",
            "The pain is at the front of the elbow and started with a pop",
        ],
        "quick_test": "Press the bony bump on the inside of the elbow, then hold something heavy palm up and curl the wrist against the weight. Tenderness on that bump plus the same ache when you curl fits climber's elbow.",
        "reasoning_basis": (
            "Medial epicondylitis — \"climber's elbow\" — is degenerative "
            "tendinopathy of the common flexor origin at the medial elbow. "
            "Mechanism is repetitive forceful gripping under elbow flexion, "
            "which is essentially the entire sport of climbing. Modern "
            "tendinopathy management has moved away from rest and toward "
            "progressive loading: isometrics during the irritable phase, "
            "then heavy slow resistance (HSR) or eccentric loading once "
            "pain tolerates. Climbing-specific volume reduction (skip "
            "campus, hangboard, hard pulls) is necessary during the rebuild."
        ),
        "sources": [
        ],
    },
    "lateral_epicondylitis": {
        "base_title": "Lateral epicondylitis",
        "why": "Outside elbow pain; less common in climbers but occurs with extensor overuse.",
        "matches_if": [
            "Pain on the bony bump on the outside of the elbow",
            "Gripping, shaking hands or lifting a full cup brings it on",
            "Bending the wrist back against resistance hurts at the outer elbow",
            "It started with more slopers, open-hand work, underclings, stemming or compression",
        ],
        "not_likely_if": [
            "The pain is on the inside of the elbow",
            "There was a single pop and the pain is at the front of the elbow",
            "The pain sits at the back of the elbow",
        ],
        "quick_test": "Hold your arm straight out, palm down, and lift the back of the hand against your other hand. Pain on the outer elbow bump fits tennis elbow.",
        "reasoning_basis": (
            "Lateral epicondylitis — \"tennis elbow\" — is tendinopathy of the "
            "common extensor origin. Less common than medial epicondylitis in "
            "climbers, but surfaces with high-volume open-hand or sloper "
            "training where wrist extensors fire to stabilize. Same loading-"
            "based rehab principles apply (isometrics → HSR), with attention "
            "to grip/forearm balance and antagonist training. Sustained "
            "weighted carries and reverse wrist curls form the typical "
            "loading backbone."
        ),
        "sources": [
        ],
    },
    "cubital_tunnel": {
        "base_title": "Cubital tunnel syndrome / ulnar nerve irritation",
        "why": "Tingling in ring and pinky fingers with medial elbow pain.",
        "matches_if": [
            "Tingling or numbness in the ring and pinky fingers",
            "An ache at the inside of the elbow that can travel down the forearm",
            "It gets worse with the elbow bent for a long time: sustained lock-offs, steep sections or sleeping with the arms bent",
            "Tapping just behind the inner elbow bump sends tingling into the ring and pinky",
        ],
        "not_likely_if": [
            "There is no tingling or numbness, only pain on the inner elbow bump (closer to climber's elbow)",
            "The tingling is in the thumb and index finger rather than the ring and pinky",
            "The tingling started with neck pain and changes when you move your neck (possible nerve root in the neck)",
        ],
        "quick_test": "Bend the elbow fully and hold it for about a minute, then tap gently in the groove just behind the inner elbow bump. Tingling into the ring and pinky fingers points to the ulnar nerve. Weakness, or a hollow look between the bones on the back of the hand, needs a doctor urgently.",
        "reasoning_basis": (
            "Cubital tunnel syndrome is ulnar nerve compression as it passes "
            "behind the medial epicondyle. Symptoms are paresthesias in the "
            "ring and pinky fingers, often worse with elbow flexion (sleeping "
            "with arms bent, holding overhung climbing positions). First-line "
            "is activity modification + nighttime elbow extension splinting; "
            "persistent symptoms with weakness or atrophy warrant nerve "
            "conduction studies and surgical consult. In climbers, addressing "
            "sleeping position is often as important as climbing modifications."
        ),
        "sources": [
        ],
    },
    "distal_biceps": {
        "base_title": "Distal biceps injury",
        "why": "Anterior elbow pain with supination weakness — rule out complete rupture if pop occurred.",
        "matches_if": [
            "Pain at the front of the elbow, in the crease",
            "It hurt during a heavy lock-off, a hard dyno or campus catch, or a missed rung",
            "Turning the palm up against resistance is weak or painful",
            "If you felt a pop, the biceps may have bunched up toward the shoulder",
        ],
        "not_likely_if": [
            "The pain is on the inner elbow bump and built up slowly (closer to climber's elbow)",
            "The pain is on the outside of the elbow",
            "Turning the palm up is strong and pain free",
        ],
        "quick_test": "Bend both elbows to 90 degrees and compare them as you turn each palm up against your other hand. If there was a pop and that side is clearly weaker, or the biceps sits higher than on the other arm, treat it as an emergency and get seen today: a full tear repairs best within 2 to 3 weeks.",
        "reasoning_basis": (
            "Distal biceps tendinopathy or rupture in climbers usually follows "
            "a forceful eccentric load — a heavy lock-off, a dyno-catch with "
            "the elbow extending under high tension, or a campus rung miss. "
            "Partial tears present with anterior elbow pain and weakness in "
            "supination + flexion. Complete ruptures often have an audible "
            "pop and a proximally retracted muscle belly (\"Popeye sign\") — "
            "these are surgical and time-sensitive (best repair within 2–3 "
            "weeks of injury). Get imaging fast for any post-pop anterior "
            "elbow weakness."
        ),
        "sources": [
        ],
    },

    # ── Shoulder ───────────────────────────────────────────────────────────
    "rotator_cuff_impingement": {
        "base_title": "Rotator cuff tendinopathy / impingement",
        "why": "Painful arc, overhead discomfort — often related to muscle imbalance in climbers.",
        "matches_if": [
            "Pain at the front or outside of the shoulder",
            "Raising the arm out to the side hurts partway up, around shoulder height, and eases near the top",
            "Reaching overhead or behind your back, and steep or overhead moves, bring it on",
            "It aches at night when you lie on that shoulder",
        ],
        "not_likely_if": [
            "The shoulder feels like it slips or might pop out (closer to instability)",
            "You cannot lift the arm at all, or it went weak after a fall (needs prompt assessment)",
            "The pain is on top of the shoulder over the collarbone joint after a fall",
        ],
        "quick_test": "Face a mirror and slowly raise the arm out to the side, thumb up, all the way overhead, then lower it. Pain in the middle of the lift that eases near the top is the painful arc pattern.",
        "reasoning_basis": (
            "Rotator cuff tendinopathy / subacromial impingement is the most "
            "common climbing shoulder problem. The painful arc (~60–120° of "
            "abduction) is the classic exam finding. In climbers it's typically "
            "driven by the muscular imbalance the sport produces — over-developed "
            "pulling musculature (lats, biceps) with relative weakness in scapular "
            "stabilizers and external rotators — leading to anterior humeral "
            "glide and subacromial space narrowing. Rehab pairs ER + scapular "
            "strengthening with reduction of pulling volume during the irritable "
            "phase, then graded reintroduction."
        ),
        "sources": [
        ],
    },
    "slap_tear": {
        "base_title": "SLAP tear",
        "why": "Deep shoulder clicking with overhead pain after a dynamic load.",
        "matches_if": [
            "A deep pain inside the shoulder that is hard to point to",
            "It started with a dynamic load: a dyno catch, catching a fall on an outstretched arm or a hard overhead pull",
            "Clicking, popping or catching when you move the arm overhead",
            "Overhead moves, and lifting with the elbow bent and palm up, make it worse",
        ],
        "not_likely_if": [
            "The pain is at the front or outside of the shoulder only partway through a raise (closer to rotator cuff irritation)",
            "It came on slowly with no dynamic event and no clicking",
            "The shoulder actually slipped out or feels loose (closer to instability)",
        ],
        "quick_test": "Raise the straight arm forward to shoulder height, then reach slowly overhead and lower it a few times. A deep click or catch with pain inside the joint fits a labral problem. Confirming it needs a clinician's exam, so book one within a week.",
        "reasoning_basis": (
            "SLAP (Superior Labrum Anterior to Posterior) tears are labral "
            "injuries at the biceps anchor on the glenoid. Climbers most often "
            "get them from dynamic catches with the arm overhead and externally "
            "rotated: catching a dyno, catching a fall on an outstretched arm, "
            "or hard overhead pulling. Symptoms include deep shoulder pain, clicking "
            "or popping with overhead motion, and weakness with biceps-loaded "
            "tests (O'Brien's, Speed's). Conservative rehab focused on "
            "scapular stability + posterior cuff is first-line; persistent "
            "mechanical symptoms or significant weakness need MRI arthrogram "
            "and orthopedic consult."
        ),
        "sources": [
            {"type": "paper", "title": "SLAP lesions of the shoulder",
             "authors": "Snyder SJ, Karzel RP, Del Pizzo W, Ferkel RD, Friedman MJ",
             "year": "1990", "venue": "Arthroscopy",
             "url": "https://pubmed.ncbi.nlm.nih.gov/2264894/"},
        ],
    },
    "shoulder_instability_bankart": {
        "base_title": "Shoulder instability / Bankart lesion",
        "why": "Slipping sensation, especially with arm abducted and externally rotated.",
        "matches_if": [
            "The shoulder feels like it slips, shifts or is about to pop out",
            "It happens with the arm out to the side and rotated back, like a wide high reach or a swing off a high step",
            "You have dislocated or partly dislocated this shoulder before",
            "You hold back from moves that put the arm in that position",
        ],
        "not_likely_if": [
            "There is no slipping feeling, only pain partway through raising the arm (closer to rotator cuff)",
            "The pain is on top of the shoulder over the collarbone joint",
            "The pain came on slowly with volume and there was no event",
        ],
        "quick_test": "Do not test this by pushing the arm back into a throwing position. Ask yourself whether the shoulder has slipped out, or felt like it would, on a wide reach with the arm rotated back. If yes, stop climbing until a clinician assesses it, within 24 to 48 hours if it came out of joint. An arm that is cold, numb or pale after a dislocation is an emergency.",
        "reasoning_basis": (
            "Anterior shoulder instability / Bankart lesion is anterior labral "
            "detachment from the glenoid rim, typically after a traumatic "
            "anterior dislocation. In climbers, the mechanism is most often a "
            "forced abduction + external rotation event — a campus rung miss, "
            "a swing on a high-step, or catching a fall on an extended arm. "
            "Recurrent instability + apprehension in the ABER position is the "
            "hallmark. Younger climbers with frank instability typically need "
            "arthroscopic Bankart repair to prevent progressive bone loss; "
            "older first-time dislocators may trial structured rehab first."
        ),
        "sources": [
        ],
    },
    "ac_joint": {
        "base_title": "AC joint sprain / separation",
        "why": "Top-of-shoulder pain after a fall onto the shoulder or outstretched arm.",
        "matches_if": [
            "Pain on top of the shoulder where the collarbone meets the point of the shoulder",
            "It started with a fall onto the shoulder or onto an outstretched arm",
            "Reaching across your chest hurts at that spot",
            "There may be a bump or step at the end of the collarbone compared to the other side",
        ],
        "not_likely_if": [
            "There was no fall or impact",
            "The pain is deep in the joint with clicking on overhead moves",
            "The shoulder feels like it slips out",
        ],
        "quick_test": "Press gently along the collarbone out to where it meets the point of the shoulder, then reach the arm across your chest toward the other shoulder. Pain right at that joint fits an AC sprain. A visible step at the end of the collarbone needs an orthopedic check within 24 to 48 hours.",
        "reasoning_basis": (
            "AC joint injuries are graded I–VI by Rockwood. Grade I–II "
            "(sprain / partial AC ligament tear) are managed conservatively "
            "with sling immobilization 1–3 weeks, then progressive ROM and "
            "scapular work. Grade III is debatable — most heal with rehab, "
            "though some surgeons recommend operative fixation for high-"
            "demand overhead athletes. Grades IV–VI involve significant "
            "displacement and need surgical evaluation. In climbers, AC "
            "injuries usually follow a fall directly onto the shoulder or "
            "onto an outstretched arm from height."
        ),
        "sources": [
        ],
    },

    # ── Knee ───────────────────────────────────────────────────────────────
    "lcl_heel_hook": {
        "base_title": "LCL sprain — Heel hook injury",
        "why": "Outer knee pain from rotational load during heel hook. The most common acute knee injury in boulderers.",
        "matches_if": [
            "Pain on the outside of the knee during or right after a heel hook",
            "It started while pulling hard through the heel with the knee bent and the lower leg turned out",
            "The outer knee is tender to press, and there may be some swelling",
            "Turning the foot and shin outward against resistance hurts",
        ],
        "not_likely_if": [
            "The pain is on the inside of the knee",
            "The pain sits just below the kneecap and builds the day after sessions",
            "The knee locks, gives way, or swelled fast after a pop (that points past a simple sprain and needs imaging)",
        ],
        "quick_test": "Sit and press along the outside of the knee joint, then rest that ankle on the other knee in a figure-four and let the knee drop gently. Pain on the outer knee in both fits an LCL sprain.",
        "reasoning_basis": (
            "Heel-hook knee injuries are the signature acute knee injury in "
            "bouldering — the rotational load applied through a flexed knee in "
            "external rotation while pulling toward the wall stresses the LCL "
            "(and frequently the lateral meniscus + biceps femoris insertion). "
            "Most are Grade I LCL sprains that respond to 2–4 weeks of relative "
            "rest, but persistent locking, instability, or significant swelling "
            "warrants MRI to evaluate meniscus and posterolateral corner."
        ),
        "sources": [
        ],
    },
    "it_band": {
        "base_title": "IT band syndrome",
        "why": "Lateral knee pain at 30 degrees flexion; worsens with repeated drop knee.",
        "matches_if": [
            "Sharp or burning pain on the outside of the knee, just above the joint",
            "It builds as the session goes on, especially with drop knees, high steps or long approaches",
            "It is worst with the knee slightly bent and eases with rest",
            "The outer knee is tender to press, and it may click or snap",
        ],
        "not_likely_if": [
            "The pain started at one heel hook moment rather than building over a session",
            "The pain is right on the joint line, with swelling, locking or catching",
            "The pain is below the kneecap",
        ],
        "quick_test": "Stand on the sore leg and do slow small knee bends, or step down off a low step. Burning on the outer knee early in the bend that fades as you straighten fits IT band irritation.",
        "reasoning_basis": (
            "IT band syndrome presents as lateral knee pain at ~30° of "
            "flexion, where the band compresses the sensitive tissue over the "
            "lateral femoral epicondyle. In climbers, drop-knee positions and "
            "repetitive high-stepping load this exact range repeatedly. Hip "
            "abductor weakness + tight TFL are the proximal drivers. Rehab: "
            "reduce drop-knee volume, address glute med strength, and treat "
            "with progressive hip + lateral chain loading."
        ),
        "sources": [
        ],
    },
    "meniscus_tear": {
        "base_title": "Meniscus tear",
        "why": "Joint line pain with twisting under load — requires evaluation if significant swelling.",
        "matches_if": [
            "Pain on the inner or outer joint line of the knee",
            "It started with a twist under load: a drop knee, a heel hook with the shin rotated or turning on a planted foot",
            "The knee swelled over the following hours",
            "It clicks, catches or locks, and deep bending hurts",
        ],
        "not_likely_if": [
            "There was no swelling, catching or locking, and the pain is above the joint on the outer side",
            "The pain is below the kneecap and builds the day after sessions",
            "The outer knee is tender off the joint line after a heel hook, with no swelling (closer to an LCL sprain)",
        ],
        "quick_test": "Run a finger along the gap between the thigh bone and shin bone on both sides of the knee. A tender spot right in that gap, plus pain on a slow deep squat, fits a meniscus problem. If the knee locks and will not fully straighten, get seen within 24 to 48 hours.",
        "reasoning_basis": (
            "Meniscus tears in climbers usually follow rotational loading — "
            "heel hooks gone wrong, twisting falls, or a planted foot under a "
            "pivot. Classic findings include joint line tenderness, effusion "
            "(swelling within 24 hours), and mechanical symptoms (catching, "
            "locking). McMurray's and Thessaly tests support the diagnosis but "
            "are imperfect. MRI is the standard for confirmation; small "
            "degenerative tears often respond to rehab + load management, "
            "while symptomatic mechanical tears in young climbers may warrant "
            "arthroscopic evaluation."
        ),
        "sources": [
        ],
    },
    "patellar_tendinopathy": {
        "base_title": "Patellar tendinopathy",
        "why": "Below-kneecap pain; worse the day after climbing than during. High steps, rock-overs and hard landings load it most.",
        "matches_if": [
            "Pain just below the kneecap, at the top of the tendon",
            "It is worse the day after climbing than during the session",
            "Squats, stairs, rocking over a high foot or pressing up out of a deep knee bend bring it on",
            "It is stiff and tender below the kneecap in the morning",
        ],
        "not_likely_if": [
            "The pain is on the outside of the knee",
            "The ache is behind or around the kneecap and comes on with long sitting (closer to kneecap pain)",
            "It started with a twist, a pop and swelling",
        ],
        "quick_test": "Stand on the sore leg and slowly bend the knee to a half squat, ideally facing down a slight slope. Pain at the bottom tip of the kneecap that gets worse as you go deeper fits patellar tendinopathy.",
        "reasoning_basis": (
            "Patellar tendinopathy (\"jumper's knee\") in climbers most commonly "
            "follows volume spikes in high steps, rock-overs and boulder "
            "landings. The quads load the tendon whenever they straighten a "
            "deeply bent knee under body weight. Tendinopathy management has shifted away from rest "
            "toward progressive loading: isometric holds (Spanish squat, leg "
            "extension iso) in the irritable phase, then heavy slow resistance "
            "(HSR) or eccentric decline-squat protocols once pain is below 3/10. "
            "Cut back high steps, rock-overs and jumping down during the "
            "rebuild."
        ),
        "sources": [
        ],
    },
    "acute_knee_ligament_meniscus": {
        "base_title": "Acute ligament or meniscus injury",
        "why": "Sudden high-pain knee injury warrants evaluation to rule out structural damage.",
        "matches_if": [
            "You felt or heard a pop in the knee",
            "It started with a bad landing, a heel hook blowing off or a twist on impact",
            "The knee swelled within hours",
            "It gives way, locks, or you cannot put full weight on it",
        ],
        "not_likely_if": [
            "There was no single event and the pain built up over weeks",
            "It is a mild ache with no swelling and the knee feels stable",
            "It only hurts at the end of long sessions",
        ],
        "quick_test": "Try to take four normal steps and to straighten the knee fully. If you cannot, if it swelled fast, or if it gives way, stop climbing and get it assessed within 24 to 48 hours. Do not test it by twisting.",
        "reasoning_basis": (
            "Acute high-energy knee injuries with a pop, immediate effusion, "
            "or inability to bear weight warrant prompt evaluation to rule out "
            "ACL, PCL, or significant meniscal injury. The Ottawa Knee Rules "
            "guide acute imaging decisions. In bouldering, the typical "
            "mechanism is a landing fall onto a flexed knee, a heel-hook "
            "blowing off, or a rotational impact. Never let a climber load "
            "through a knee with significant instability or persistent "
            "effusion without imaging clearance."
        ),
        "sources": [
        ],
    },

    # ── Hip ────────────────────────────────────────────────────────────────
    "hip_flexor_strain": {
        "base_title": "Hip flexor strain",
        "why": "Deep groin ache from repeated high stepping and rockover moves.",
        "matches_if": [
            "A deep ache at the front of the hip or in the groin",
            "High steps, rockovers and compression moves that pull the knee up bring it on",
            "Lifting the knee against resistance hurts",
            "It came on gradually, often as hip fatigue before it turned into pain",
        ],
        "not_likely_if": [
            "The pain is deep in the joint with a pinch, click or catch at the end of a deep hip bend (closer to impingement or the labrum)",
            "The pain is along the inner thigh with wide stems (closer to an adductor strain)",
            "Numbness or tingling runs down the leg",
        ],
        "quick_test": "Sit on a chair, lift the knee off the seat and press down on it with your hand while you resist. Pain at the front of the hip or groin fits a hip flexor strain.",
        "reasoning_basis": (
            "Hip flexor strains (iliopsoas, rectus femoris) in climbers follow "
            "repetitive end-range hip flexion under load — high-stepping, "
            "rockovers, frog positions. Most are Grade I muscle strains that "
            "respond to 1–2 weeks of relative rest, then progressive loading "
            "(banded marches, weighted hip flexion, return to full ROM). "
            "Persistent groin pain or pain on resisted hip flexion in flexion "
            "may indicate iliopsoas tendinopathy or labral involvement — "
            "worth imaging if symptoms persist >4–6 weeks."
        ),
        "sources": [
        ],
    },
    "hip_impingement": {
        "base_title": "Hip impingement-type irritation",
        "why": "Deep groin pain at end-range hip flexion — common with FAI anatomy.",
        "matches_if": [
            "A deep pain in the groin or front of the hip",
            "It comes at the end of a deep hip bend: high steps, rockovers and drop knees",
            "Bringing the knee to the chest and turning it inward pinches",
            "It is stiff after sitting, and you may feel a deep click or catch",
        ],
        "not_likely_if": [
            "The pain is in the inner thigh muscle with wide stems",
            "The pain is on the outside of the hip, over the bony point",
            "Lifting the knee against resistance is what hurts, with no pinch at the end of the range",
        ],
        "quick_test": "Lie on your back, pull the knee toward the opposite shoulder, then let the foot swing outward so the thigh turns inward. A deep pinch in the groin fits impingement. This is a screen only; the bone shape can only be confirmed on imaging.",
        "reasoning_basis": (
            "Femoroacetabular impingement (FAI) is bony overgrowth (cam or "
            "pincer) at the femoral neck or acetabular rim that pinches at "
            "end-range flexion + internal rotation — exactly the position "
            "demanded by high steps, rock-overs and drop knees. Climbers "
            "with FAI anatomy often discover it via deep groin pain that "
            "doesn't resolve with standard hip-flexor rehab. FADIR test is "
            "the typical clinical screen; MRI arthrogram confirms labral "
            "involvement. Management ranges from rehab + activity modification "
            "to arthroscopic osteoplasty depending on severity and symptom "
            "burden."
        ),
        "sources": [
        ],
    },
    "adductor_strain": {
        "base_title": "Adductor strain",
        "why": "Inner thigh pain from wide bridging or stemming positions.",
        "matches_if": [
            "Pain along the inner thigh",
            "Wide stems, bridging, splits-type moves or frog positions bring it on",
            "Squeezing your knees together against resistance hurts or feels weak",
            "The inner thigh is tender to press along the muscle",
        ],
        "not_likely_if": [
            "The pain is deep in the groin with a pinch at the end of a deep hip bend",
            "The pain is at the front of the hip when you lift the knee",
            "The pain is low in the groin near the pubic bone and gets worse with coughing or sit-ups (needs assessment)",
        ],
        "quick_test": "Lie on your back with knees bent and squeeze a ball or rolled towel between your knees. Pain along the inner thigh fits an adductor strain.",
        "reasoning_basis": (
            "Adductor strains in climbers come from wide stems, frogs, and "
            "side-to-side bridging where the adductors are loaded at end-range "
            "length. Most are Grade I muscle strains responsive to 1–2 weeks "
            "of relative rest plus progressive loading (Copenhagen plank "
            "adductions are the standard rehab progression). Persistent pain "
            "or pain on resisted adduction needs rule-out of adductor longus "
            "tendinopathy or sports hernia."
        ),
        "sources": [
        ],
    },
    "hip_labral": {
        "base_title": "Hip labral irritation",
        "why": "Sudden groin pain with clicking or catching at end-range hip flexion.",
        "matches_if": [
            "Deep groin pain, sometimes felt toward the outer hip",
            "Clicking, catching or the hip giving way at the end of a deep hip bend",
            "It started on a specific drop knee, heel hook or twist under load",
            "Long walks or long sitting make it ache",
        ],
        "not_likely_if": [
            "The pain is in the inner thigh muscle",
            "The bony point on the outside of the hip is tender and lying on that side hurts",
            "There is never any click, catch or giving way",
        ],
        "quick_test": "Lie on your back, pull the knee toward the opposite shoulder and let the thigh turn gently inward. Sharp groin pain with a click or catch fits labral irritation. A hip that catches hard enough to block movement needs assessment.",
        "reasoning_basis": (
            "Hip labral tears often coexist with FAI anatomy and present "
            "as deep groin pain with clicking, catching, or giving-way at "
            "end-range hip flexion. In climbers the trigger is typically a "
            "specific drop-knee or heel-hook that pinches the labrum against "
            "the femoral neck. FADIR test is the clinical screen; MRI "
            "arthrogram is the standard diagnostic. Conservative rehab is "
            "first-line for most labral pathology; arthroscopic repair is "
            "considered for persistent mechanical symptoms or significant "
            "functional limitation."
        ),
        "sources": [
        ],
    },

    # ── Tricep ─────────────────────────────────────────────────────────────
    "triceps_tendinopathy_elbow": {
        "base_title": "Triceps tendinopathy at the elbow",
        "why": "Aching at the back of the elbow where the triceps insert, from overuse on mantles, pressing moves and campus board.",
        "matches_if": [
            "An ache at the back of the elbow, on the bony point where the triceps attaches",
            "It built up with mantles, press-outs on steep moves, straight-arm compression or campus board work",
            "Straightening the elbow against resistance hurts at that point",
            "The tendon just above the bony point is tender to press",
        ],
        "not_likely_if": [
            "The pain is a pinch only at the very end of straightening the arm, and the middle of the range is fine",
            "The soreness is spread across the back of the upper arm and fades in a few days",
            "There was a sudden pop and you cannot straighten the elbow against resistance (needs urgent review)",
        ],
        "quick_test": "Press on the tendon just above the bony point at the back of the elbow, then push down on a table with the elbow bent to 90 degrees and hold. Tenderness at that point plus the same ache in the hold fits triceps tendinopathy.",
        "reasoning_basis": (
            "Triceps insertional tendinopathy at the olecranon is an overuse "
            "pattern from repeated heavy elbow-straightening load: mantles, "
            "press-outs on steep moves, straight-arm compression and campus "
            "board work. The tendon takes the most load as you press out of a "
            "deep mantle from a bent elbow. A lock-off holds the elbow bent "
            "with the biceps and brachialis doing the work, so it loads the "
            "triceps far less. Standard tendinopathy progression applies: "
            "isometric press or extension holds in the irritable phase, then "
            "HSR-style loading. Cutting back on mantles and pressing moves is "
            "necessary while rebuilding."
        ),
        "sources": [
        ],
    },
    "long_head_triceps_strain": {
        "base_title": "Long head triceps strain",
        "why": "Sharp pain in the back of the upper arm during a hard lock-off or dynamic catch — felt as a pull, often in cross-body or overhead positions.",
        "matches_if": [
            "A sudden sharp pull in the back of the upper arm, closer to the shoulder",
            "It happened on a hard lock-off, a dynamic catch or a cross-body or overhead pull",
            "The back of the upper arm is tender to press",
            "Straightening the elbow while pushing the arm back behind you hurts",
        ],
        "not_likely_if": [
            "The pain is on the bony point of the elbow and built up slowly",
            "The soreness is in both arms and fades in a few days",
            "The pain is deep in the shoulder joint with clicking",
        ],
        "quick_test": "Stand with your back to a wall, arm straight by your side, and push the arm back into the wall. Pain in the back of the upper arm near the armpit fits a long head strain.",
        "reasoning_basis": (
            "Long head of triceps strains occur when the muscle is loaded "
            "across both shoulder and elbow at end-range — the classic "
            "mechanism is a hard cross-body or overhead lock-off where the "
            "long head fires eccentrically with the shoulder flexed and the "
            "elbow extending. Most are Grade I muscle strains responsive to "
            "2–3 weeks of relative rest, then isometrics → progressive "
            "loading. Persistent symptoms warrant rule-out of partial "
            "tendon tear at the scapular origin."
        ),
        "sources": [
        ],
    },
    "posterior_elbow_impingement": {
        "base_title": "Posterior elbow impingement",
        "why": "Pinching at the back of the elbow at full extension, common with mantles, dead hangs and locking out at the top of a press.",
        "matches_if": [
            "A pinch or sharp pain at the back of the elbow when the arm is fully straight",
            "The middle of the range is pain free",
            "Mantles, dead hangs, straight-arm compression and locking the arm out at the top of a press bring it on",
            "It may click, or there may be slight swelling at the back of the elbow",
        ],
        "not_likely_if": [
            "The ache is on the tendon at the back of the elbow through the whole movement",
            "The pain is on the inner or outer bump of the elbow",
            "The pain started with a fall onto the elbow",
        ],
        "quick_test": "Straighten the elbow fully and give it a gentle extra push at the end with your other hand. A pinch at the back of the elbow only at that end point fits posterior impingement.",
        "reasoning_basis": (
            "Posterior elbow impingement (\"boxer's elbow\") is pinching of "
            "soft tissue or osteophytes in the olecranon fossa during forced "
            "elbow extension. In climbers it surfaces with repeated mantles "
            "or locking the arm out at the top of a press — anyone who climbs into lots of "
            "deep press positions over time. Conservative care includes "
            "modifying terminal extension load and addressing scapular "
            "stability + triceps balance; persistent mechanical symptoms or "
            "loose bodies on imaging may warrant arthroscopic debridement."
        ),
        "sources": [
        ],
    },
    "triceps_overuse_doms": {
        "base_title": "Triceps overuse / DOMS",
        "why": "Diffuse triceps soreness from a sudden volume increase on overhanging or campus-heavy training.",
        "matches_if": [
            "General soreness across the back of the upper arms, often both arms",
            "It started 1 to 2 days after a big jump in steep or campus volume",
            "There is no single tender spot and no moment of injury",
            "It eases over 2 to 4 days with light movement",
        ],
        "not_likely_if": [
            "The pain is on one specific spot at the back of the elbow",
            "There was a sharp pull at a specific moment",
            "It is still there after 5 days, or getting sharper",
        ],
        "quick_test": "Press along the back of both upper arms and on the bony point of each elbow. Even soreness across the muscle, with no single sharp spot, fits normal post-session soreness. Check again in 5 days.",
        "reasoning_basis": (
            "Delayed-onset muscle soreness (DOMS) in the triceps after a "
            "campus / overhang volume spike is normal, not an injury — "
            "diffuse soreness 24–48h after a hard session that resolves over "
            "2–4 days. The distinction from tendinopathy is location "
            "(muscle belly diffuse vs insertional point) and time course "
            "(self-limiting vs persistent). Light active recovery + "
            "progressive reintroduction is appropriate; pain that persists "
            "past 5 days or localizes to the elbow warrants reassessment."
        ),
        "sources": [
            {"type": "paper", "title": "Delayed onset muscle soreness: treatment strategies and performance factors",
             "authors": "Cheung K, Hume P, Maxwell L", "year": "2003",
             "venue": "Sports Medicine",
             "url": "https://pubmed.ncbi.nlm.nih.gov/12617692/"},
        ],
    },

    # ── Upper back ─────────────────────────────────────────────────────────
    "rhomboid_midtrap_strain": {
        "base_title": "Rhomboid / mid-trap strain",
        "why": "Aching pain between the shoulder blades from steep pulling and lock-offs — climber's classic.",
        "matches_if": [
            "Aching between the shoulder blades, often worse on one side",
            "Steep pulling, hard lock-offs and long overhang sessions bring it on",
            "It feels like a knot that will not release and is tender to press",
            "Squeezing the shoulder blades together brings on the same ache",
        ],
        "not_likely_if": [
            "The pain is sharp along one rib and catches on a deep breath",
            "The pain is central over the spine and the mid back feels stiff rather than sore to press",
            "There is new numbness, tingling or weakness in either arm",
        ],
        "quick_test": "Squeeze your shoulder blades together hard and hold for 10 seconds, then lean a ball against a wall between the shoulder blade and the spine. The same ache in both fits a rhomboid or mid-trap strain.",
        "reasoning_basis": (
            "Rhomboid / mid-trap strains are the most common upper-back complaint "
            "in climbers, driven by steep-pulling volume and inadequate scapular "
            "retraction strength. Pain is between the shoulder blades, often "
            "diffuse and reproduced by retraction or compression in that region. "
            "Conservative care: load reduction in steep pulling, address scapular "
            "retraction strength + thoracic mobility, return to volume gradually."
        ),
        "sources": [
        ],
    },
    "upper_trap_overactivity": {
        "base_title": "Upper trapezius overactivity",
        "why": "Tension headaches and tight upper traps — overuse from hangboard, sustained overhead positions, and unconscious shrugging.",
        "matches_if": [
            "Tight, ropey muscles on top of the shoulders and at the base of the neck",
            "Tension headaches at the base of the skull",
            "It gets worse after hangboard sessions, board climbing or long days at a desk",
            "You catch yourself shrugging when you hang or pull",
        ],
        "not_likely_if": [
            "Pain or tingling runs down the arm",
            "The pain is a sharp point at the top inner corner of the shoulder blade and is worse turning your head (closer to levator scapulae)",
            "Headaches are sudden and severe or come with vision changes (see a doctor)",
        ],
        "quick_test": "Hang from a bar or jug in front of a mirror for 10 seconds. If your shoulders creep up toward your ears and the tops of the shoulders feel tight and tender to press, it fits upper trap overactivity.",
        "reasoning_basis": (
            "Upper trap overactivity is a postural and movement-pattern issue, "
            "not a discrete injury — climbers compensate for weak lower traps "
            "and serratus by recruiting upper traps for scapular elevation. "
            "Tension headaches and tight upper neck/trap region are typical "
            "downstream symptoms. Management: targeted lower-trap + serratus "
            "strengthening, mobility/breath work for the upper trap region, "
            "and conscious cueing during hangboarding (depress + retract, "
            "don't shrug)."
        ),
        "sources": [
        ],
    },
    "scapular_dyskinesis": {
        "base_title": "Scapular dyskinesis",
        "why": "Poor scap control — often a strength imbalance between overdeveloped lats/pecs and weak rhomboids/serratus. Drives shoulder problems downstream.",
        "matches_if": [
            "A shoulder blade that sticks out or moves unevenly when you pull or reach overhead",
            "The two sides look or feel different",
            "You struggle to set your back when you pull",
            "It comes with shoulder, biceps or elbow pain that keeps coming back",
        ],
        "not_likely_if": [
            "There is one specific tender spot rather than a movement problem",
            "It started with a fall onto the shoulder",
            "The shoulder blade started winging suddenly, with weakness and no change in training (see a doctor to check the nerve)",
        ],
        "quick_test": "Film yourself from behind, shirt off, doing 5 slow pull-ups or raising both arms overhead and lowering them. A shoulder blade that lifts off the ribs or moves differently from the other side fits dyskinesis.",
        "reasoning_basis": (
            "Scapular dyskinesis is altered scapular movement during arm motion "
            "— typically winging, early upper trap dominance, or loss of "
            "upward rotation. In climbers it stems from the sport's pulling bias: "
            "lats and pecs are massively over-developed relative to the "
            "scapular stabilizers. Kibler classifies dyskinesis I–III. "
            "Conservative care is the universal first-line: serratus + lower "
            "trap activation, posterior cuff strengthening, and addressing "
            "thoracic mobility. Persistent dyskinesis is a marker for "
            "downstream rotator cuff and labral problems."
        ),
        "sources": [
        ],
    },
    "levator_scapulae_strain": {
        "base_title": "Levator scapulae strain",
        "why": "Pain at the neck-shoulder junction — common from sustained head extension on roofs and overhanging belays.",
        "matches_if": [
            "Pain where the neck meets the shoulder, at the top inner corner of the shoulder blade",
            "It is sharp or burning and worse when you turn your head toward that side",
            "Belaying, looking up at roofs or long multi-pitch days with the head tipped back bring it on",
            "It often comes with tight upper traps",
        ],
        "not_likely_if": [
            "Pain or tingling runs into the arm",
            "The pain is lower down, between the shoulder blades",
            "It is a general ache across the tops of both shoulders with tension headaches",
        ],
        "quick_test": "Press into the top inner corner of the shoulder blade, then turn your head toward that side and tip your chin down. Sharp pain at that corner fits a levator scapulae strain.",
        "reasoning_basis": (
            "Levator scapulae strain produces pain at the neck-shoulder junction "
            "where the muscle attaches to the upper medial border of the scapula. "
            "In climbers it follows sustained head extension — looking up at "
            "routes from the ground (belayer's neck), reading lines on roofs, "
            "or sustained craning on multi-pitch. Self-limiting with rest from "
            "the offending posture; structured belay glasses + intentional "
            "neck breaks address the root."
        ),
        "sources": [
        ],
    },
    "thoracic_spine_hypomobility": {
        "base_title": "Thoracic spine hypomobility",
        "why": "Central mid-back stiffness and ache from poor T-spine mobility. Often improves with movement and worsens with sustained postures — the mechanical root behind many of the muscular complaints.",
        "matches_if": [
            "Central stiffness and ache in the mid back",
            "It eases when you move and gets worse with long sitting or holding one posture",
            "Arching back or twisting through the mid back feels blocked",
            "To reach fully overhead your lower back has to arch",
        ],
        "not_likely_if": [
            "The pain is sharp along one rib and catches on a deep breath",
            "There is one tender knot to the side of the spine between the shoulder blades",
            "There is night pain, unexplained weight loss, or numbness in the arms or legs (see a doctor)",
        ],
        "quick_test": "Sit on a chair with your arms crossed on your chest and turn your upper body to each side, then lie back over a foam roller placed across the mid back. If the turn feels blocked or uneven and the stiffness eases after a few reps, it fits a stiff mid back.",
        "reasoning_basis": (
            "Thoracic spine hypomobility is the mechanical root of many "
            "climber upper-back and shoulder complaints. The T-spine should "
            "rotate and extend freely; when it doesn't, downstream segments "
            "(neck, shoulders, lumbar) overwork to compensate. Rehab: "
            "thoracic mobility drills (open book, foam roller extensions, "
            "cat-cow with rotation) integrated daily, not as a one-off "
            "stretch. Often produces more shoulder relief than direct "
            "shoulder treatment."
        ),
        "sources": [
        ],
    },
    "costovertebral_rib_dysfunction": {
        "base_title": "Costovertebral / rib joint dysfunction",
        "why": "Sharp localized pain that follows a rib line, often worse with deep breaths or rotating the trunk. Common from gastons and twisting moves.",
        "matches_if": [
            "Sharp pain in one spot that follows a rib line, usually on one side of the back",
            "A deep breath catches",
            "Twisting the trunk or holding one posture makes it worse",
            "It started on a gaston, a deep drop knee or a twisting move under load",
        ],
        "not_likely_if": [
            "The pain is at the front of the chest where the ribs meet the breastbone",
            "You are short of breath, or the pain spreads to the jaw or arm (get emergency care)",
            "It is one very sore point on a rib that built up over a hard training block (possible stress fracture)",
        ],
        "quick_test": "Take a slow deep breath, then twist your upper body gently to each side. Sharp pain along one rib next to the spine that matches your symptom fits a rib joint problem.",
        "reasoning_basis": (
            "Costovertebral joint dysfunction is mobility loss or hypomobility "
            "at one of the rib-spine articulations. Sharp localized rib-line "
            "pain that worsens with deep breathing or trunk rotation is the "
            "classic presentation. In climbers it commonly follows gastons, "
            "twisting moves, or asymmetric loading. Conservative care: "
            "thoracic mobility work, postural drills, and addressing rotation "
            "asymmetries. Persistent or severe rib pain warrants rule-out of "
            "costochondritis vs rib stress fracture."
        ),
        "sources": [
        ],
    },
    "cervicothoracic_junction_strain": {
        "base_title": "Cervicothoracic junction strain",
        "why": "Combined neck and upper-back pain at the base of the neck — common from looking up at routes while pulling hard, especially on overhang.",
        "matches_if": [
            "Pain at the base of the neck where it meets the upper back",
            "The neck and upper back hurt together",
            "It started with looking up at the route while pulling hard, especially on overhangs",
            "Long belays or long spells with the head tipped back make it worse",
        ],
        "not_likely_if": [
            "Pain, tingling or numbness runs down the arm",
            "The pain is only between the shoulder blades, lower down",
            "It started after a fall or a blow to the head or neck (get it assessed)",
        ],
        "quick_test": "Sit tall and slowly tip your head back to look at the ceiling. Pain at the base of the neck, with nothing going into the arm, fits this pattern. If it sends tingling down the arm, stop and see the nerve root pattern instead.",
        "reasoning_basis": (
            "Cervicothoracic junction (CTJ) strain is the soft-tissue irritation "
            "where the cervical and thoracic spine meet — a frequent transition "
            "point that takes load when sustained head extension is combined "
            "with steep pulling. Climbers under-strengthen this region. Rehab: "
            "deep neck flexor activation, scapular retraction work, postural "
            "endurance drills, and reduction of sustained extension postures "
            "(belay glasses on long routes)."
        ),
        "sources": [
        ],
    },

    # ── Lat ────────────────────────────────────────────────────────────────
    "lat_strain": {
        "base_title": "Lat strain",
        "why": "Sharp pain at the side of the back or under the armpit after a dynamic catch or full hang. May feel a pull or pop.",
        "matches_if": [
            "Sharp pain at the side of the back or under the armpit",
            "It started on a dynamic catch, a dyno or a foot cut that left you in a full hang",
            "Pulling the arm down to your side against resistance hurts",
            "Reaching the arm overhead stretches it and brings the pain back",
        ],
        "not_likely_if": [
            "It is general soreness across the back after a big volume week",
            "The pain is at the front of the armpit and built up slowly",
            "The pain is deep in the shoulder joint with clicking",
        ],
        "quick_test": "Stand in a doorway, put your hand on the frame above your head and press down as if doing a pull-down. Pain at the side of the back or under the armpit, plus the same pain on a full overhead reach, fits a lat strain.",
        "reasoning_basis": (
            "Lat strains in climbers typically happen during dynamic catches "
            "or full-hang loads where the lat is eccentrically loaded at "
            "end-range overhead position. Most are Grade I muscle strains "
            "responsive to 2–3 weeks of relative rest plus isometric → "
            "progressive loading. Higher-grade tears (Grade III) at the "
            "humeral insertion are rare but surgical-evaluation territory."
        ),
        "sources": [
        ],
    },
    "teres_major_strain": {
        "base_title": "Teres major strain",
        "why": "Often grouped with the lats — pain along the posterior shoulder/armpit, common from overhead pulling.",
        "matches_if": [
            "Pain just below the back of the shoulder, at the upper armpit",
            "It started the same way a lat strain does, on overhead pulling or a catch",
            "Pressing into the back of the armpit is tender",
            "Pulling the arm back and turning it inward against resistance hurts",
        ],
        "not_likely_if": [
            "The pain is lower down the side of the back",
            "The pain is at the front of the shoulder when lifting the arm out to the side",
            "It is general soreness after a big volume week",
        ],
        "quick_test": "Press into the back fold of the armpit, just below the outer edge of the shoulder blade, then put the back of your hand on your lower back and push it backward against a wall. Pain at that spot fits a teres major strain.",
        "reasoning_basis": (
            "Teres major shares the humeral insertion region with the lat and "
            "presents with overlapping symptoms — posterior shoulder/armpit "
            "pain from overhead pulling. Often indistinguishable clinically "
            "from a lat strain and managed the same way: 2–3 weeks of "
            "relative rest from heavy pulling, then progressive loading "
            "and reintroduction of full-range overhead work."
        ),
        "sources": [
        ],
    },
    "lat_tendinopathy_humerus": {
        "base_title": "Lat tendinopathy at humerus insertion",
        "why": "Aching at the front of the armpit where the lat inserts — overuse from high-volume steep pulling.",
        "matches_if": [
            "An ache at the front of the armpit where the lat tendon attaches to the upper arm",
            "It came on slowly with high-volume steep pulling, board sessions or campus work",
            "It aches during and after climbing",
            "The front of the armpit is tender to press",
        ],
        "not_likely_if": [
            "There was one sharp moment of injury",
            "The pain is lower down the side of the back",
            "The pain is deep in the shoulder joint",
        ],
        "quick_test": "Press along the front edge of the armpit where it meets the upper arm, then do a slow hang or pull-down. Tenderness at that spot and the same ache during the pull fit lat tendinopathy.",
        "reasoning_basis": (
            "Lat insertional tendinopathy at the humerus is an overuse pattern "
            "from high-volume steep pulling — board climbing, campus work, "
            "and projecting on steep walls. Standard tendinopathy progression: "
            "isometric pulldown / hang holds in the irritable phase, then "
            "HSR-style heavy slow pulling as pain tolerates. Reduce campus "
            "and max-pull volume during the rebuild."
        ),
        "sources": [
        ],
    },
    "posterior_chain_overuse": {
        "base_title": "Posterior chain overuse",
        "why": "Diffuse lat soreness from sudden volume increases on steep terrain or board climbing.",
        "matches_if": [
            "General soreness across the lats, upper back and back of the shoulders",
            "It followed a jump in steep or board volume, a training camp or a multi-day trip",
            "There is no single tender spot and no moment of injury",
            "Climbing feels harder than usual and you are not recovering between sessions",
        ],
        "not_likely_if": [
            "There was a sharp pull at a specific moment",
            "There is one specific sore spot",
            "It is still there after 5 days, or getting sharper",
        ],
        "quick_test": "Press across both lats and the upper back. Even soreness with no single sharp spot fits overuse, and it should ease over 2 to 4 days. If it narrows to one spot or sharpens, look at the strain patterns instead.",
        "reasoning_basis": (
            "Diffuse posterior chain soreness after a session is DOMS, not "
            "injury — normal adaptive response to a training stimulus that "
            "resolves over 2–4 days. The distinction from tendinopathy or "
            "strain: diffuse muscle-belly soreness, predictable time course, "
            "self-resolving. Manage with active recovery and gradual "
            "reintroduction; reassess if pain persists past 5 days, localizes, "
            "or sharpens."
        ),
        "sources": [
            {"type": "paper", "title": "Delayed onset muscle soreness: treatment strategies and performance factors",
             "authors": "Cheung K, Hume P, Maxwell L", "year": "2003",
             "venue": "Sports Medicine",
             "url": "https://pubmed.ncbi.nlm.nih.gov/12617692/"},
        ],
    },

    # ── Glute ──────────────────────────────────────────────────────────────
    "piriformis_deep_gluteal": {
        "base_title": "Piriformis / deep gluteal syndrome",
        "why": "Deep buttock pain from repeated external hip rotation — heel hooks and wide drop knees. Can refer down the back of the leg.",
        "matches_if": [
            "Deep pain in the middle of the buttock, usually on one side",
            "Heel hooks, wide drop knees and stems that turn the hip out under load bring it on",
            "Long sitting makes it worse",
            "It may spread down the back of the thigh",
        ],
        "not_likely_if": [
            "The pain started in your lower back, or the leg symptoms go below the knee and change with back position (closer to a nerve root problem)",
            "The pain is on the outside of the hip over the bony point",
            "The pain is right on the sit-bone",
        ],
        "quick_test": "Lie on your good side with the sore hip and knee bent, and let the top knee drop down toward the floor in front of you. Deep buttock pain in that position fits deep gluteal syndrome.",
        "reasoning_basis": (
            "Deep gluteal syndrome (including piriformis) is sciatic-like pain "
            "from compression or irritation of the sciatic nerve as it passes "
            "under the piriformis. In climbers, repeated end-range external "
            "hip rotation on heel hooks and wide drop knees is the typical "
            "trigger. Often confused with lumbar radiculopathy — careful "
            "exam differentiates (negative SLR with positive FAIR test is "
            "the classic deep-gluteal pattern). Conservative care first; "
            "imaging if symptoms persist."
        ),
        "sources": [
            {"type": "paper", "title": "Deep gluteal syndrome",
             "authors": "Martin HD, Reddy M, Gómez-Hoyos J", "year": "2015",
             "venue": "Journal of Hip Preservation Surgery",
             "url": "https://pubmed.ncbi.nlm.nih.gov/27011826/"},
        ],
    },
    "glute_med_strain": {
        "base_title": "Gluteus medius strain or weakness",
        "why": "Pain on the side of the hip, often paired with poor single-leg stability. Climbers under-train this.",
        "matches_if": [
            "Pain on the side of the hip, just below the top of the pelvis",
            "Your hip drops or you wobble when you stand on that leg",
            "Slab, high steps and long single-leg holds bring it on",
            "It is often pain free at rest",
        ],
        "not_likely_if": [
            "The bony point on the outside of the hip is very tender and lying on that side hurts at night",
            "The pain is deep in the groin",
            "Numbness or tingling runs down the leg",
        ],
        "quick_test": "Stand on the sore leg in front of a mirror for 30 seconds. If the opposite hip drops or you have to lean over the standing leg, it fits glute med weakness.",
        "reasoning_basis": (
            "Gluteus medius weakness is endemic in climbers — the sport "
            "doesn't drive frontal-plane hip stability so the muscle "
            "atrophies relative to its job. Symptoms range from pure "
            "weakness (Trendelenburg gait, poor single-leg balance) to "
            "lateral hip pain with high stepping. Rehab: targeted glute "
            "med strengthening (banded marches, side planks, weighted "
            "step-ups), maintained as a permanent training fixture not "
            "a one-off rehab block."
        ),
        "sources": [
        ],
    },
    "gtps": {
        "base_title": "Greater trochanteric pain syndrome / GTPS",
        "why": "Outer hip ache, tender to press on the bony point. Worse with side sleeping or crossed-leg sitting.",
        "matches_if": [
            "An ache on the outside of the hip",
            "The bony point on the outer hip is tender to press",
            "Lying on that side, crossing your legs or sitting cross-legged makes it worse",
            "Climbing with repeated hip drop in sidepull positions brings it on",
        ],
        "not_likely_if": [
            "The pain is deep in the groin",
            "The pain is in the middle of the buttock and spreads down the leg",
            "The pain is on the outer knee rather than the hip",
        ],
        "quick_test": "Press firmly on the bony point on the outside of the hip, then stand on that leg for 30 seconds. Sharp tenderness on the bone and an ache during the stand fit GTPS.",
        "reasoning_basis": (
            "Greater trochanteric pain syndrome (GTPS) covers gluteal "
            "tendinopathy and trochanteric bursitis — historically called "
            "'trochanteric bursitis' but most cases are now understood to "
            "be glute med/min insertional tendinopathy. Lateral hip pain "
            "with tenderness over the greater trochanter, worse with side "
            "sleeping. Standard tendinopathy management: load reduction, "
            "isometric → progressive abductor loading; avoid prolonged "
            "side-lying compression of the trochanter."
        ),
        "sources": [
        ],
    },
    "si_joint_dysfunction": {
        "base_title": "SI joint dysfunction",
        "why": "Sharp or dull pain at the dimple above the buttock — driven by asymmetric loading like stems and drop knees.",
        "matches_if": [
            "Pain at the dimple just above one buttock",
            "It may spread into the buttock or the back of the thigh",
            "Standing on that leg, getting out of a car or twisting makes it worse",
            "Stems, drop knees and one-sided training bring it on",
        ],
        "not_likely_if": [
            "The pain is central across the lower back",
            "Numbness or tingling runs below the knee",
            "The pain is on the outside of the hip over the bony point",
        ],
        "quick_test": "Put a thumb on the dimple above the sore buttock, then stand on that leg and step up onto a low step. Pain right under your thumb fits SI joint irritation. Only a clinician's set of tests can firm it up.",
        "reasoning_basis": (
            "SI joint dysfunction presents as localized pain at the PSIS "
            "dimples, sometimes referring into the buttock or proximal "
            "posterior thigh. In climbers it's commonly driven by asymmetric "
            "loading patterns — habitual one-sided stems, drop knees, or "
            "uneven training. Cluster testing (compression, distraction, "
            "thigh thrust) supports diagnosis. Manage with asymmetry "
            "correction, glute med activation, and pelvic stability work; "
            "manual therapy can provide short-term relief while strength "
            "interventions take hold."
        ),
        "sources": [
        ],
    },

    # ── Hamstring ──────────────────────────────────────────────────────────
    "proximal_hamstring_tendinopathy": {
        "base_title": "Proximal hamstring tendinopathy",
        "why": "Pain at the sit-bone where the hamstrings attach — the classic climbing hamstring injury, almost always from heel hooking.",
        "matches_if": [
            "A deep ache right on the sit-bone",
            "Heel hooks, especially hard pulling ones, bring it on",
            "Long sitting (driving, desk work, sitting on a pad at the crag) makes it worse",
            "It came on gradually and may spread down the back of the thigh",
        ],
        "not_likely_if": [
            "There was a sudden sharp pain in the outer back of the thigh during one heel hook",
            "The pain is in the middle of the back of the thigh",
            "Burning or tingling travels below the knee or changes with back position (closer to a nerve problem)",
        ],
        "quick_test": "Put the sore foot up on a chair with the leg straight and lean forward from the hips, then sit on a hard surface for a few minutes. A deep ache on the sit-bone in both fits proximal hamstring tendinopathy.",
        "reasoning_basis": (
            "Proximal hamstring tendinopathy is the most common climbing-specific "
            "hamstring injury, driven by repetitive eccentric pulling on heel "
            "hooks. Pain localizes to the ischial tuberosity (sit-bone) and is "
            "exacerbated by prolonged sitting + heavy heel hook loading. "
            "Standard tendinopathy progression: isometric hamstring loading "
            "(45° leg curl iso, single-leg bridge holds) in the irritable "
            "phase → HSR (Romanian deadlifts, Nordic hamstring) once tolerated. "
            "Volume reduction from heel-hook positions is mandatory during "
            "the rebuild."
        ),
        "sources": [
            {"type": "paper", "title": "Proximal hamstring tendinopathy: clinical aspects of assessment and management",
             "authors": "Goom TS, Malliaras P, Reiman MP, Purdam CR", "year": "2016",
             "venue": "Journal of Orthopaedic & Sports Physical Therapy",
             "url": "https://pubmed.ncbi.nlm.nih.gov/27084841/"},
        ],
    },
    "biceps_femoris_strain": {
        "base_title": "Biceps femoris (outer hamstring) strain",
        "why": "Sudden sharp pain on the outer back of the thigh during a heavy heel hook — the muscle most loaded by heel hook pulling.",
        "matches_if": [
            "Sudden sharp pain on the outer back of the thigh",
            "It happened during one heavy heel hook, often when the foot slipped or you pulled all out",
            "The outer hamstring is tender to press",
            "Bending the knee against resistance or driving the hip back hurts",
        ],
        "not_likely_if": [
            "The pain is on the sit-bone and built up slowly",
            "The pain is on the outer side of the knee joint",
            "There was a pop with large bruising and you can barely walk (needs imaging)",
        ],
        "quick_test": "Lie face down and bend the sore knee while your other foot presses down on the heel. Pain on the outer back of the thigh fits a biceps femoris strain.",
        "reasoning_basis": (
            "Biceps femoris (lateral hamstring) is the most-loaded hamstring "
            "during heel hooking — sudden sharp pain on the outer posterior "
            "thigh during a heavy heel hook is the classic mechanism. Most "
            "are Grade I muscle strains; Grade III with significant retraction "
            "is rare but surgical-evaluation territory. Conservative care: "
            "2–3 weeks of relative rest from heel hooks, isometric and "
            "progressive eccentric hamstring loading, then gradual heel-hook "
            "reintroduction."
        ),
        "sources": [
        ],
    },
    "hamstring_midbelly": {
        "base_title": "Hamstring strain — mid-belly",
        "why": "Diffuse aching in the back of the thigh from overload or a sudden eccentric load.",
        "matches_if": [
            "Pain in the middle of the back of the thigh",
            "It started on a sudden stretch under load: a heel hook slip, a foot cut, an unexpected swing or a sprint",
            "Bending the knee against resistance hurts",
            "Stairs and walking are uncomfortable, and bruising may show up a few days later",
        ],
        "not_likely_if": [
            "The pain is right on the sit-bone",
            "The pain is on the outer back of the thigh after a heel hook",
            "Burning or tingling travels below the knee",
        ],
        "quick_test": "Lie face down and bend the knee while your other foot presses down on the heel, then press along the middle of the back of the thigh. Pain mid thigh in both fits a mid-belly strain.",
        "reasoning_basis": (
            "Mid-belly hamstring strains are common after a sudden eccentric "
            "load — a heel hook slip, a stretched leg taking unexpected weight. "
            "Pain is diffuse across the muscle belly rather than localized to "
            "the sit-bone (proximal) or knee (distal). Standard muscle strain "
            "recovery: relative rest 1–2 weeks, isometric → progressive "
            "eccentric loading (Nordic hamstring is the gold standard), return "
            "to climbing volume gradually."
        ),
        "sources": [
        ],
    },
    "high_hamstring_tendinopathy": {
        "base_title": "High hamstring tendinopathy / sit-bone irritation",
        "why": "Deep ache at the sit-bone, worse with prolonged sitting and heavy heel hook loading.",
        "matches_if": [
            "A deep ache just below the sit-bone",
            "Long sitting makes it worse, sometimes like sitting on a bruise",
            "Heavy heel hooks bring it on",
            "It came on gradually",
        ],
        "not_likely_if": [
            "The pain is in the middle of the back of the thigh after one sudden moment",
            "Burning or tingling travels below the knee",
            "The pain is in the middle of the buttock and spreads down the leg",
        ],
        "quick_test": "Sit on a hard chair for a few minutes, then press just below the sit-bone. A deep ache at that spot fits high hamstring tendinopathy, which is managed the same way as the sit-bone version.",
        "reasoning_basis": (
            "High hamstring tendinopathy overlaps clinically with proximal "
            "hamstring tendinopathy — the same insertional irritation at the "
            "ischial tuberosity. Pain worsens with prolonged sitting (driving, "
            "desk work) and heavy heel hook loading. Management mirrors the "
            "proximal hamstring tendinopathy protocol: isometric holds in the "
            "irritable phase → HSR-style loading once tolerated, plus reducing "
            "the prolonged compression of sitting."
        ),
        "sources": [
            {"type": "paper", "title": "Proximal hamstring tendinopathy: clinical aspects of assessment and management",
             "authors": "Goom TS, Malliaras P, Reiman MP, Purdam CR", "year": "2016",
             "venue": "Journal of Orthopaedic & Sports Physical Therapy",
             "url": "https://pubmed.ncbi.nlm.nih.gov/27084841/"},
        ],
    },

    # ── Calf ───────────────────────────────────────────────────────────────
    "calf_strain_gastroc": {
        "base_title": "Calf strain — gastrocnemius",
        "why": "Sudden sharp pain in the upper calf from a forceful push-off, often during approach hiking or aggressive smearing.",
        "matches_if": [
            "Sudden sharp pain in the upper calf, often on the inner side",
            "It happened on a hard push-off: a steep approach step, an aggressive smear or jumping off a boulder",
            "You may have felt a pop or a kick from behind",
            "Pushing off the toes or walking uphill hurts, and the upper calf is tender to press",
        ],
        "not_likely_if": [
            "The pain is low, just above the heel, and you cannot push up on tiptoe (possible Achilles rupture, get seen the same day)",
            "The calf is swollen, hot, red or tight after a long flight, a long drive or time immobilized (possible blood clot, get seen promptly)",
            "It is a general ache or cramp in both calves with no moment of injury",
        ],
        "quick_test": "Rise onto your toes on both feet, then try it on the sore leg alone. Pain in the upper calf with weaker push-off fits a gastrocnemius strain. If you cannot rise at all and the pain is near the heel, get the Achilles checked the same day.",
        "reasoning_basis": (
            "Gastrocnemius strain is a forceful push-off mechanism — a hard "
            "step on slab, an aggressive smear, a sudden uphill push on "
            "approach. Pain is in the upper/medial calf, often with a "
            "discrete moment of injury. Grade I strains recover in 1–3 "
            "weeks with relative rest + progressive loading; Grade III "
            "complete ruptures with a palpable defect are surgical-eval "
            "territory. Distinguish from Achilles rupture (lower, with "
            "positive Thompson test)."
        ),
        "sources": [
            {"type": "paper", "title": "Calf muscle strain injuries in sport: a systematic review of risk factors for injury",
             "authors": "Green B, Pizzari T", "year": "2017",
             "venue": "British Journal of Sports Medicine",
             "url": "https://pubmed.ncbi.nlm.nih.gov/28259848/"},
        ],
    },
    "plantaris_rupture": {
        "base_title": "Plantaris rupture",
        "why": "Sudden snap behind the knee or upper calf — feels like Achilles rupture but is benign and resolves on its own.",
        "matches_if": [
            "A sudden snap behind the knee or in the upper calf",
            "It happened on a forceful push-off",
            "Bruising spread down the calf over the next 1 to 2 days",
            "You can still push up onto your toes",
        ],
        "not_likely_if": [
            "You cannot push up on tiptoe, or you can feel a gap above the heel (possible Achilles rupture)",
            "The calf is swollen, hot and red, especially after a flight or a long drive (possible blood clot)",
            "There is a clear sore spot in the inner calf muscle (closer to a calf strain)",
        ],
        "quick_test": "Stand on the sore leg and rise onto your toes. If you can, push-off is working and an Achilles rupture is less likely. If you cannot, or you can feel a gap above the heel, get seen the same day. Only a scan can tell a plantaris tear from a calf muscle tear.",
        "reasoning_basis": (
            "Plantaris rupture is a small muscle injury that mimics calf "
            "strain or Achilles rupture but is essentially benign. The "
            "sudden snap behind the knee with bruising tracking down the "
            "calf can be alarming but resolves with conservative care in "
            "2–4 weeks. The clinical distinction matters: negative Thompson "
            "test, no Achilles gap, no significant functional loss. "
            "Reassurance + relative rest is the management."
        ),
        "sources": [
        ],
    },
    "soleus_strain": {
        "base_title": "Soleus strain",
        "why": "Deep, lower calf ache from chronic loading — often worse when standing or walking with the knee bent (smearing, slab, multi-pitch belays).",
        "matches_if": [
            "A deep ache low in the calf",
            "It came on gradually rather than at one moment",
            "Long approaches, long smearing on slab or multi-pitch days bring it on",
            "Long walking or standing, and pushing up with the knee bent, make it worse",
        ],
        "not_likely_if": [
            "There was a sudden sharp pain high in the calf on a push-off",
            "The pain is in the tendon just above the heel and is stiff with the first steps",
            "The calf is swollen, hot and red (get it checked for a blood clot)",
        ],
        "quick_test": "Do a calf raise on the sore leg with the knee straight, then again with the knee bent. Deep lower calf pain that is worse with the knee bent fits a soleus strain.",
        "reasoning_basis": (
            "Soleus strains differ from gastrocnemius strains in being more "
            "insidious and load-related rather than acute. The soleus crosses "
            "only the ankle (not the knee) and is loaded in knee-flexed "
            "positions — exactly what climbing in slab, smearing, or "
            "multi-pitch belaying produces. Pain is deeper and lower in the "
            "calf. Conservative care + bent-knee loading rehab (calf raises "
            "with knee bent, seated heel raises) addresses the muscle "
            "specifically."
        ),
        "sources": [
        ],
    },
    "calf_overuse_cramp": {
        "base_title": "Calf overuse / cramping",
        "why": "Diffuse soreness or transient cramping from new climbing trip volume — long approaches, multi-pitch, or hours on the wall. Distinct from a true strain — resolves with rest and electrolytes.",
        "matches_if": [
            "General soreness or cramping across the calves, often both legs",
            "It followed a jump in volume: a climbing trip, long approaches, multi-pitch days or coming back from a break",
            "There is no single tender spot and no moment of injury",
            "It eases with rest, fluids and electrolytes",
        ],
        "not_likely_if": [
            "One calf is swollen, hot, red or tender, especially after a flight or a long drive (possible blood clot, get seen promptly)",
            "There was a sudden sharp pain or snap at one moment",
            "It is still there after 5 days, or has narrowed to one spot",
        ],
        "quick_test": "Press along both calves and compare them. Even soreness with no single sharp spot, and no swelling or heat in one leg, fits overuse. Check again if it lasts past 5 days.",
        "reasoning_basis": (
            "Exercise-associated calf cramping and DOMS are common when "
            "climbers ramp volume on trips — long approaches, multi-pitch "
            "days, sustained slab. Mechanism: muscular fatigue + electrolyte "
            "loss + new movement patterns. Distinct from a strain — diffuse "
            "rather than localized, no discrete injury moment, transient. "
            "Manage with hydration, electrolyte replacement, and graded "
            "volume reintroduction; reassess if pain localizes or persists "
            "past 5 days."
        ),
        "sources": [
        ],
    },
    "tennis_leg": {
        "base_title": "Tennis leg — medial gastroc tear at the musculotendinous junction",
        "why": "Sudden sharp pain mid-calf during a push-off or heel hook — a tear where the gastroc joins the Achilles. Often felt as a snap or sting at the inner calf.",
        "matches_if": [
            "Sudden sharp pain in the middle of the inner calf",
            "You felt a snap or sting during a push-off, a hard heel hook or a dyno take-off",
            "Walking and pushing off the toes hurt",
            "The inner calf is tender at one spot, and bruising may show up over the next days",
        ],
        "not_likely_if": [
            "The pain is just above the heel and you cannot push up on tiptoe (possible Achilles rupture)",
            "The calf is swollen, hot and red with no clear moment of injury (possible blood clot)",
            "It is a general ache in both calves after a big volume week",
        ],
        "quick_test": "Press along the inner half of the calf, then try a calf raise on the sore leg. A sore spot in the middle of the inner calf, with push-off that hurts but works, fits tennis leg. No push-off at all needs an Achilles check the same day.",
        "reasoning_basis": (
            "\"Tennis leg\" is a medial gastrocnemius tear at the "
            "musculotendinous junction — sudden sharp inner-calf pain with "
            "a snap sensation during forceful push-off. Despite the name "
            "it occurs in any sport with sudden explosive calf loading "
            "(climbers: hard heel hook, slab smear, dyno push-off). "
            "Conservative care: relative rest 2–4 weeks, gradual loading, "
            "Achilles + calf chain reintroduction. Distinguish from "
            "Achilles rupture (Thompson test, location)."
        ),
        "sources": [
        ],
    },
    "posterior_tibial_tendinopathy": {
        "base_title": "Posterior tibial tendinopathy",
        "why": "Medial calf and inner-ankle ache from heavy approach hiking — pain along the inside of the ankle and lower calf, worse with loaded downhill carries.",
        "matches_if": [
            "An ache along the inside of the ankle and the lower inner calf",
            "It came on with long approaches, especially downhill with a heavy pack",
            "Loaded downhill hiking makes it worse",
            "Rising onto your toes on that leg hurts on the inside of the ankle",
        ],
        "not_likely_if": [
            "The pain is on the outside of the ankle",
            "The pain is under the heel and worst with the first steps in the morning",
            "The pain is at the back of the heel or in the tendon just above it",
        ],
        "quick_test": "Stand on the sore leg and do 10 slow calf raises. Pain on the inside of the ankle, or the heel not turning inward as you rise, fits posterior tibial tendinopathy. An arch that is flatter than on the other foot needs a clinician's look.",
        "reasoning_basis": (
            "Posterior tibial tendinopathy is overuse of the tendon that "
            "supports the medial arch. In climbers it's almost always "
            "approach-related — long pack-loaded hikes (especially downhill) "
            "stress the tendon as it controls pronation. Untreated can "
            "progress to PTTD (insufficiency) with arch collapse. Rehab: "
            "load reduction from approach volume, isometric → progressive "
            "eccentric tibialis posterior loading, supportive footwear / "
            "orthotics for the medial arch."
        ),
        "sources": [
        ],
    },

    # ── Lower back ─────────────────────────────────────────────────────────
    "nonspecific_lower_back": {
        "base_title": "Non-specific lower back pain",
        "why": "Load-related — driven by volume on steep terrain or sudden training spikes.",
        "matches_if": [
            "A dull ache across the lower back",
            "It followed a spike in steep climbing, board volume or heavy pack approaches",
            "It is stiff in the morning and eases as you move",
            "It may spread into the buttocks but not below the knee",
        ],
        "not_likely_if": [
            "Pain, numbness or tingling travels below the knee",
            "You have numbness in the groin or inner thighs, or new bladder or bowel changes (call 911)",
            "It began after a fall from height, or comes with night pain or unexplained weight loss",
        ],
        "quick_test": "Walk for 5 minutes, then bend gently forward and back. If the stiffness eases with movement and nothing travels down the leg, it fits non-specific back pain.",
        "reasoning_basis": (
            "Non-specific lower back pain accounts for the vast majority of "
            "LBP — no clear anatomical source on imaging or exam, often "
            "driven by load + posture + training spikes. Climbers get it "
            "from steep-terrain volume (sustained core engagement), "
            "asymmetric loading patterns, or insufficient core conditioning. "
            "Modern care emphasizes movement, not bedrest: graded "
            "reintroduction of activity, address load progression, "
            "strengthen what's weak (often glutes + deep core). Persistent "
            "or progressive symptoms warrant evaluation."
        ),
        "sources": [
            {"type": "paper", "title": "Non-specific low back pain",
             "authors": "Maher C, Underwood M, Buchbinder R", "year": "2017",
             "venue": "The Lancet",
             "url": "https://pubmed.ncbi.nlm.nih.gov/27745712/"},
        ],
    },
    "lumbar_strain_facet": {
        "base_title": "Lumbar muscle / facet strain",
        "why": "Awkward loaded positions strain paraspinal muscles and facet joints.",
        "matches_if": [
            "Pain in one area of the lower back, often on one side",
            "It started after an awkward loaded position: a twisting move, a wide stem or a hard catch with the trunk rotated",
            "Arching back and twisting make it worse",
            "The muscles may spasm, and at first it is hard to get comfortable",
        ],
        "not_likely_if": [
            "Pain, numbness or tingling travels below the knee",
            "Sitting and bending forward are worse, and coughing or sneezing hurts (closer to a disc)",
            "You are under 20 and pain on arching back has built up over months (needs imaging to check for a stress fracture in the spine)",
        ],
        "quick_test": "Stand and gently lean back, then lean back while turning toward the sore side. Local pain on that side of the lower back, with nothing going down the leg, fits a muscle or facet strain.",
        "reasoning_basis": (
            "Lumbar muscle / facet strain presents with localized low-back "
            "pain after an awkward loaded position — twisting moves on "
            "overhanging climbing, asymmetric stems, or a hard catch with "
            "the trunk rotated. Facet-pattern pain is typically extension- "
            "and rotation-provoked. Recovery is usually 1–3 weeks with "
            "relative rest, then graded reintroduction of climbing. Address "
            "core symmetry + hip mobility to reduce recurrence."
        ),
        "sources": [
        ],
    },
    "lumbar_disc": {
        "base_title": "Lumbar disc irritation",
        "why": "Sudden back pain from a loaded movement may involve disc irritation.",
        "matches_if": [
            "Back pain that started with a sudden loaded move, or after long roof and overhang sessions with the back rounded under load",
            "Sitting and bending forward make it worse",
            "Coughing, sneezing or straining hurts",
            "It may spread down one leg",
        ],
        "not_likely_if": [
            "The pain comes only with arching back and twisting, and nothing goes into the leg",
            "It eases a lot once you start moving, and sitting and coughing do not bother it",
            "The pain sits only at the dimple above one buttock (closer to the SI joint)",
        ],
        "quick_test": "Sit slumped for a minute, then cough. If either brings on your back pain or sends pain down one leg, it fits disc irritation. Any numbness in the groin, symptoms in both legs, or a bladder or bowel change means call 911.",
        "reasoning_basis": (
            "Lumbar disc irritation/herniation presents with back pain often "
            "with leg referral, worse with flexion + loading. The McKenzie "
            "directional preference (extension-preference vs flexion-preference) "
            "guides early rehab. Red flags requiring urgent evaluation: "
            "bilateral leg symptoms, saddle anesthesia, bowel/bladder "
            "changes (cauda equina screen). Conservative care manages most "
            "non-red-flag cases; surgical evaluation for progressive "
            "neurologic deficit or refractory radicular pain."
        ),
        "sources": [
        ],
    },
    "radiculopathy": {
        "base_title": "Nerve root irritation / radiculopathy",
        "why": "Numbness or tingling travelling down the leg warrants evaluation — especially if following a dermatomal pattern.",
        "matches_if": [
            "Numbness, tingling or shooting pain down one leg, below the knee",
            "It follows a strip, for example the outer calf and top of the foot, or the heel and outer edge of the foot",
            "It often follows a back flare-up from loaded moves on roofs and overhangs",
            "Sitting, bending forward or coughing can make the leg symptoms worse",
        ],
        "not_likely_if": [
            "The pain stays in the buttock or back of the thigh and does not go below the knee",
            "The symptoms start in the buttock, with no back pain, and get worse with hip rotation (deep gluteal syndrome can mimic this)",
            "Pressing one spot in the back of the thigh brings on the exact pain (closer to a hamstring problem)",
        ],
        "quick_test": "Lie on your back and slowly raise the straight leg with your hands behind the thigh. If it sends pain or tingling below the knee, that fits nerve root irritation. See a doctor or physio within a week, sooner if the leg is getting weaker. Numbness in the groin, symptoms in both legs, or a bladder or bowel change means call 911.",
        "reasoning_basis": (
            "Radicular pain — numbness, tingling, or sharp shooting pain "
            "following a dermatomal pattern down the leg — suggests nerve "
            "root irritation, typically from disc herniation, foraminal "
            "stenosis, or other neuroforaminal compromise. Positive straight "
            "leg raise and dermatomal sensory/motor findings support the "
            "diagnosis. Watch for red flags (bilateral symptoms, saddle "
            "anesthesia, bowel/bladder changes — cauda equina). Conservative "
            "care manages most cases; progressive weakness or refractory "
            "radicular pain warrants imaging + surgical eval."
        ),
        "sources": [
        ],
    },

    # ── Ankle / foot ───────────────────────────────────────────────────────
    "ankle_sprain_atfl": {
        "base_title": "Lateral ankle sprain — ATFL",
        "why": "Outer ankle pain after rolling the ankle. Ottawa Rules should be applied to rule out fracture.",
        "matches_if": [
            "Pain on the outside of the ankle after rolling it",
            "It happened landing off a boulder, slipping off a foothold or on the approach",
            "Swelling and bruising on the outer ankle",
            "The soft spot just in front of the outer ankle bone is tender",
        ],
        "not_likely_if": [
            "The pain is behind the outer ankle bone and comes with snapping (closer to the peroneal tendons)",
            "The pain is on the inside of the ankle (a less common sprain that should be imaged)",
            "You cannot take 4 steps, or the back edge or tip of either ankle bone is tender (get an X-ray)",
        ],
        "quick_test": "Press on the back edge and tip of each ankle bone, then try to take 4 steps. If the bone is tender or you cannot walk 4 steps, get an X-ray before climbing. Tenderness only in the soft spot in front of the outer ankle bone fits an ATFL sprain.",
        "reasoning_basis": (
            "Lateral ankle sprain (ATFL) is the most common ankle injury, "
            "typically from inversion (rolling the foot inward). Apply the "
            "Ottawa Ankle Rules to decide whether X-rays are needed (bony "
            "tenderness or inability to bear weight = image). Most Grade I–II "
            "sprains respond to early protected mobilization, NOT prolonged "
            "immobilization. Recurrent sprains are common — proprioceptive "
            "training (single-leg balance, BOSU work) is the standard "
            "preventive intervention. In climbers, falls from height onto "
            "uneven landings are the typical mechanism."
        ),
        "sources": [
            {"type": "paper", "title": "Accuracy of Ottawa ankle rules to exclude fractures of the ankle and mid-foot: systematic review",
             "authors": "Bachmann LM, Kolb E, Koller MT, Steurer J, ter Riet G",
             "year": "2003", "venue": "BMJ",
             "url": "https://pubmed.ncbi.nlm.nih.gov/12595378/"},
            {"type": "paper", "title": "Diagnosis and treatment of acute ankle injuries: development of an evidence-based algorithm",
             "authors": "Polzer H, Kanz KG, Prall WC, et al.", "year": "2012",
             "venue": "Orthopaedic Reviews",
             "url": "https://pubmed.ncbi.nlm.nih.gov/22577506/"},
        ],
    },
    "peroneal_strain": {
        "base_title": "Peroneal tendon strain",
        "why": "Pain behind the lateral ankle — worsens with foot eversion and smearing.",
        "matches_if": [
            "Pain behind and below the outer ankle bone",
            "Pushing the sole of the foot outward against resistance hurts",
            "Smearing and other outside-edge footwork bring it on",
            "It often follows an old ankle sprain, and something may snap behind the ankle bone",
        ],
        "not_likely_if": [
            "The tender spot is in front of the outer ankle bone after a recent roll",
            "The pain is on the inside of the ankle",
            "The bone itself is tender after a fall (get an X-ray)",
        ],
        "quick_test": "Sit, rest the sore ankle on the other knee and push the outside edge of the foot up and out against your hand. Pain behind the outer ankle bone fits peroneal irritation. A tendon that visibly snaps over the bone needs assessment.",
        "reasoning_basis": (
            "Peroneal tendon strain or tendinopathy presents with pain "
            "behind the lateral malleolus, worse with resisted eversion. "
            "In climbers, often follows after a lateral ankle sprain (the "
            "peroneals overwork to compensate for ATFL laxity) or aggressive "
            "smearing where lateral foot loading is sustained. Rehab: "
            "address proprioception + ankle stability first if there's "
            "an instability history, then progressive peroneal eccentric "
            "loading."
        ),
        "sources": [
        ],
    },
    "plantar_fasciitis": {
        "base_title": "Plantar fasciitis",
        "why": "Heel pain worst with first steps in the morning — common from aggressive shoe downsizing or high approach mileage.",
        "matches_if": [
            "Sharp heel pain, worst with the first steps in the morning or after sitting",
            "It eases once you warm up, then comes back after long spells on your feet",
            "The inside of the heel, on the bottom of the foot, is tender to press",
            "It followed long sessions in tight downturned shoes or a lot of approach mileage",
        ],
        "not_likely_if": [
            "The pain is at the back of the heel or in the tendon above it",
            "There is numbness, tingling or burning in the sole",
            "The pain started with a fall or a hard landing on the heel (rule out a bone injury)",
        ],
        "quick_test": "Pull your toes back toward your shin with one hand and press the inside of the heel, on the bottom of the foot, with the other thumb. Sharp pain at that spot fits plantar fasciitis.",
        "reasoning_basis": (
            "Plantar fasciitis is degenerative thickening + irritation of "
            "the plantar fascia at its calcaneal origin. Classic presentation: "
            "sharp heel pain with first steps in the morning that eases "
            "with movement but returns after prolonged loading. Climbers "
            "get it from aggressive shoe downsizing (tight performance "
            "shoes compress + irritate) plus high approach mileage. "
            "Conservative care: load reduction, calf + plantar fascia "
            "stretching, isometric → progressive plantar fascia loading "
            "(heel raise with towel under toes), supportive footwear "
            "for daily life."
        ),
        "sources": [
            {"type": "paper", "title": "High-load strength training improves outcome in patients with plantar fasciitis",
             "authors": "Rathleff MS, Mølgaard CM, Fredberg U, et al.", "year": "2015",
             "venue": "Scandinavian Journal of Medicine & Science in Sports",
             "url": "https://pubmed.ncbi.nlm.nih.gov/25145882/"},
        ],
    },
    "achilles_tendinopathy": {
        "base_title": "Achilles tendinopathy",
        "why": "Posterior heel/calf pain — associated with high-mileage hiking on climbing trips.",
        "matches_if": [
            "Pain at the back of the heel or in the tendon just above it",
            "It is stiff with the first steps in the morning and warms up",
            "It followed a jump in approach hiking, especially uphill, or trail running on a trip",
            "Calf raises bring it on, and the tendon may feel thicker than on the other leg",
        ],
        "not_likely_if": [
            "There was a sudden snap and you cannot push up on tiptoe (possible rupture, get seen the same day)",
            "The pain is under the heel on the bottom of the foot",
            "The pain is high in the calf muscle after a push-off",
        ],
        "quick_test": "Pinch the tendon gently between finger and thumb from the heel upward, then do 10 single-leg calf raises. Tenderness or thickening in the tendon plus pain on the raises fits Achilles tendinopathy.",
        "reasoning_basis": (
            "Achilles tendinopathy is overuse of the Achilles tendon, "
            "presenting as posterior calf/heel pain that's worst with "
            "loading after rest (morning stiffness, first steps). In "
            "climbers, the trigger is usually a hiking volume spike "
            "(approaches on climbing trips). Progressive loading is the "
            "well-validated rehab: either the Alfredson eccentric heel-drop "
            "protocol (3 sets of 15, knee straight and bent, twice daily for "
            "12 weeks) or heavy slow resistance calf raises. Volume reduction during the early irritable phase, "
            "then graded reintroduction."
        ),
        "sources": [
            {"type": "paper", "title": "Heavy-load eccentric calf muscle training for the treatment of chronic Achilles tendinosis",
             "authors": "Alfredson H, Pietilä T, Jonsson P, Lorentzon R",
             "year": "1998", "venue": "American Journal of Sports Medicine",
             "url": "https://pubmed.ncbi.nlm.nih.gov/9617396/"},
        ],
    },

    # ── Chest ──────────────────────────────────────────────────────────────
    "pec_minor_costochondral": {
        "base_title": "Pectoralis minor / costochondral strain",
        "why": "Overuse from high volume pulling, steep climbing, or a sudden dynamic catch.",
        "matches_if": [
            "A tight, tender spot just below the collarbone toward the front of the shoulder, or at the front of the chest",
            "It followed a block of high-volume pulling or steep climbing, or a hard catch",
            "Your shoulders roll forward and reaching overhead feels restricted",
            "Pressing on the spot brings on the same pain",
        ],
        "not_likely_if": [
            "You are short of breath or sweating, or the pain spreads to the jaw or left arm (call 911)",
            "There was a pop, with bruising and weakness squeezing the arm in (closer to a pec major tear)",
            "There is numbness, tingling or a change in pulse in the arm (get assessed)",
        ],
        "quick_test": "Press under the collarbone just inside the front of the shoulder, then stand in a doorway with your forearm on the frame and lean through gently. Pain you can bring on by pressing, matching the climbing pain, fits a muscle problem. Chest pain you cannot bring on by pressing needs a doctor.",
        "reasoning_basis": (
            "Pectoralis minor overuse and costochondral strain produce "
            "anterior chest wall pain from high-volume pulling on steep "
            "terrain. The pec minor pulls the scapula forward and inferior; "
            "chronic over-recruitment contributes to the rounded-shoulder "
            "posture climbers often develop. Rehab pairs pec minor "
            "release/mobility with antagonist strengthening (rhomboids, "
            "lower traps, posterior cuff) and addressing thoracic mobility. "
            "Persistent sharp chest pain warrants rule-out of true rib or "
            "cardiac etiology."
        ),
        "sources": [
        ],
    },
    "pec_major_tear": {
        "base_title": "Pectoralis major strain or tear",
        "why": "Sudden pop or sharp pain during a powerful cross-body or dynamic move warrants evaluation.",
        "matches_if": [
            "A sudden pop or sharp pain in the chest or at the front of the armpit",
            "It happened on a powerful cross-body move, a hard dynamic catch or a compression squeeze",
            "Bruising appeared over 1 to 3 days along the lower chest or the front of the upper arm",
            "Squeezing the arm in across the chest is weak or painful",
        ],
        "not_likely_if": [
            "It came on slowly with volume and there was no single moment",
            "The pain is at the joints where the ribs meet the breastbone and gets worse with deep breaths",
            "Squeezing the arm in is strong and the front of the armpit looks the same as on the other side",
        ],
        "quick_test": "Look in a mirror at the front fold of both armpits, then press your palms together hard in front of your chest. A missing or changed fold, bruising, or clear weakness on one side after a pop needs to be seen within 24 to 48 hours: a full tear repairs best within 2 to 3 weeks.",
        "reasoning_basis": (
            "Pec major tears occur with a sudden eccentric load with the "
            "arm abducted and externally rotated — for climbers, typically "
            "a hard cross-body dyno-catch or a campus rung miss. The "
            "humeral insertion is the most common rupture site; presentation "
            "includes a pop, sharp pain, visible bruising, and weakness in "
            "adduction/internal rotation. Complete ruptures (Grade III) "
            "in athletic populations typically need surgical repair within "
            "2–3 weeks — get imaging fast for any post-pop anterior chest "
            "pain with weakness."
        ),
        "sources": [
        ],
    },
    "rib_costochondritis": {
        "base_title": "Rib stress / costochondritis",
        "why": "Localised rib pain that worsens with breathing, coughing, or twisting. Can result from repeated rib cage loading on overhangs.",
        "matches_if": [
            "Sharp pain at one spot on a rib, often where the ribs meet the breastbone",
            "Deep breaths, coughing or twisting make it worse",
            "Pressing on the spot brings on the same pain",
            "It followed a block of steep climbing, hangboarding or a training spike",
        ],
        "not_likely_if": [
            "You are short of breath or sweating, or the pain spreads to the jaw, arm or back (call 911)",
            "Pressing on the chest does not bring on the pain (see a doctor)",
            "The pain followed a fall onto the chest",
        ],
        "quick_test": "Press along the joints where the ribs meet the breastbone, one at a time, and along any rib that hurts. Pain you can bring on at one spot fits costochondritis or a rib problem. One very sore point on the side of a rib after a hard training block may be a stress fracture and needs imaging.",
        "reasoning_basis": (
            "Costochondritis is inflammation at the costochondral junctions "
            "where the ribs meet the sternum — localized sharp pain reproduced "
            "by direct palpation and worse with deep breathing, coughing, or "
            "twisting. In climbers it follows repeated rib cage loading on "
            "overhangs or sustained core engagement. Self-limiting condition "
            "managed with relative rest + NSAIDs; if sharp pain persists "
            "or is not reproducible on palpation, rule out rib stress "
            "fracture, pleuritis, or referred visceral pain."
        ),
        "sources": [
        ],
    },
    "serratus_intercostal_overuse": {
        "base_title": "Serratus anterior / intercostal overuse",
        "why": "Dull ache along the ribcage from sustained isometric loading on steep terrain.",
        "matches_if": [
            "A dull ache along the side of the ribcage",
            "It came on gradually with long sessions on steep terrain",
            "It is tender along the ribs on the side of the chest, under the armpit",
            "Long overhead reaches and pressing moves make it worse",
        ],
        "not_likely_if": [
            "There is one very sore point on a single rib (possible stress fracture)",
            "You are short of breath, or the pain spreads to the jaw or arm (call 911)",
            "The pain is at the front, where the ribs meet the breastbone",
        ],
        "quick_test": "Press along the ribs on the side of your chest below the armpit, then reach the arm overhead and push into a wall. A spread-out ache across several ribs fits overuse; one sharp point on one rib needs imaging.",
        "reasoning_basis": (
            "Serratus anterior and intercostal overuse produces a diffuse "
            "lateral ribcage ache from sustained isometric trunk loading "
            "on steep terrain — those muscles do a lot of work stabilizing "
            "the scapula and rotating/holding the trunk during overhanging "
            "climbing. Self-limiting with relative rest; address core "
            "conditioning + thoracic mobility for prevention. Persistent "
            "sharp localized pain warrants rule-out of rib stress fracture "
            "or costochondritis."
        ),
        "sources": [
        ],
    },

    # ── Neck ───────────────────────────────────────────────────────────────
    "cervical_muscle_strain": {
        "base_title": "Cervical muscle strain",
        "why": "Neck stiffness and pain from sustained overhead positions or awkward body positions on the wall.",
        "matches_if": [
            "Neck stiffness and ache, often worse the day after a session",
            "Belaying, looking up at overhead lines or awkward head positions on the wall bring it on",
            "Turning or tipping the head back to the end of its range hurts",
            "The neck muscles are tender to press",
        ],
        "not_likely_if": [
            "Pain, tingling, numbness or weakness runs into the arm",
            "It started after a fall or a blow to the head or neck",
            "There is dizziness, clumsy hands or trouble walking (get seen urgently)",
        ],
        "quick_test": "Turn your head slowly to each side, then look up and down. Pain and stiffness at the end of the range, with nothing going into the arm, fits a neck muscle strain.",
        "reasoning_basis": (
            "Cervical muscle strain in climbers is typically driven by "
            "sustained head extension while belaying or projecting overhead "
            "lines — the deep neck flexors fatigue, the upper traps + "
            "levator overwork. Self-limiting with activity modification "
            "(belay glasses, intentional neck breaks), deep neck flexor "
            "activation work, and addressing thoracic mobility upstream."
        ),
        "sources": [
        ],
    },
    "cervical_radiculopathy": {
        "base_title": "Cervical radiculopathy",
        "why": "Numbness or tingling radiating into the arm from a compressed nerve root in the neck — warrants evaluation.",
        "matches_if": [
            "Sharp, shooting or electric pain from the neck into one arm",
            "Numbness or tingling in a strip of the arm or hand",
            "Weakness in the arm or grip",
            "Looking up at roofs, or turning toward the sore side, can bring on the arm symptoms",
        ],
        "not_likely_if": [
            "The tingling is only in the ring and pinky fingers and changes with how long the elbow stays bent (closer to the ulnar nerve at the elbow)",
            "Both arms or both legs are affected, or your hands feel clumsy (get seen urgently)",
            "There are no arm symptoms at all",
        ],
        "quick_test": "Do not test this by moving your neck into the position that brings on the arm symptoms. Instead, squeeze a rolled towel hard with each hand and compare, and note where the numbness sits. Arm symptoms from the neck need a professional assessment; weakness that is getting worse, symptoms in both arms, or clumsy hands mean get seen urgently.",
        "reasoning_basis": (
            "Cervical radiculopathy is nerve root compression in the neck, "
            "producing dermatomal arm symptoms (numbness, tingling, weakness) "
            "that follow a specific nerve distribution. Spurling's test "
            "(extension + rotation + compression) reproducing arm symptoms "
            "supports diagnosis. Most cases improve with conservative care "
            "(activity modification, McKenzie cervical retractions, "
            "addressing posture) over 6–12 weeks; progressive weakness, "
            "bowel/bladder changes, or refractory radicular pain warrant "
            "imaging + surgical eval."
        ),
        "sources": [
        ],
    },
    "acute_cervical_disc": {
        "base_title": "Acute cervical disc injury",
        "why": "Sudden high-intensity neck pain may involve disc irritation — imaging recommended.",
        "matches_if": [
            "Sudden severe neck pain",
            "It started with a fall, a whiplash-type jolt or a hard catch with the head thrown back",
            "Pain spreads between the shoulder blades or into an arm",
            "Bending or tipping the neck makes it much worse",
        ],
        "not_likely_if": [
            "It came on gradually over weeks",
            "It is a mild ache that loosens with gentle movement",
            "The pain is on one side and only at the end of looking up or turning (closer to facet irritation)",
        ],
        "quick_test": "Do not test this by moving your neck. Check your arms and legs instead: if either arm is numb, tingling or weak, if both sides are affected, or if your balance or walking feels off, get emergency care. Otherwise, get the neck assessed before you climb again.",
        "reasoning_basis": (
            "Acute cervical disc injury presents as sudden severe neck pain "
            "often with arm or interscapular referral. Mechanism in climbers "
            "can be a fall (whip + extension), a hard catch with the head "
            "thrown back, or a sustained loaded position gone wrong. Red "
            "flags warranting urgent evaluation: bilateral arm symptoms, "
            "leg weakness or sensory changes, bowel/bladder issues, or "
            "myelopathic signs (Hoffmann, Babinski). Conservative care for "
            "non-red-flag cases; MRI + surgical consult for progressive "
            "neurologic findings."
        ),
        "sources": [
        ],
    },
    "cervical_facet": {
        "base_title": "Cervical facet irritation",
        "why": "Gradually worsening neck stiffness from repeated sustained positions — common in roof climbers.",
        "matches_if": [
            "A deep ache on one side of the neck that built up over weeks of roofs and overhangs with the head tipped back",
            "It is stiffest in the morning",
            "Looking up and turning toward the sore side hurt the most",
            "It may spread to the shoulder or upper back",
        ],
        "not_likely_if": [
            "Pain, tingling or numbness runs into the arm",
            "It started suddenly after a fall or an impact",
            "It is general soreness across the neck the day after one long belay",
        ],
        "quick_test": "Look up toward the ceiling and turn your head toward the sore side. One-sided neck pain in that position, with nothing going into the arm, fits facet irritation.",
        "reasoning_basis": (
            "Cervical facet irritation produces gradually worsening neck "
            "pain, often unilateral, with reduced ROM in extension + "
            "rotation toward the painful side (closing the affected facet). "
            "In roof climbers it's driven by sustained extension under "
            "load. Conservative care: address postural drivers, deep "
            "neck flexor work, mobility for extension and rotation, "
            "manual therapy for short-term symptom relief. Persistent "
            "or progressive symptoms warrant imaging."
        ),
        "sources": [
        ],
    },

    # ── Special / generic ──────────────────────────────────────────────────
    "acute_tissue_injury": {
        "base_title": "Acute tissue injury",
        "why": "High pain with sudden onset can indicate significant tissue damage.",
        "matches_if": [
            "Sudden onset of high pain (roughly 7/10 or higher)",
            "A specific incident triggered the pain — fall, dynamic move, pop, or snap",
            "Pain present at rest, not only during activity",
            "Swelling, bruising, or visible deformity may be present",
            "Functional loss — cannot grip, weight-bear, or move the area normally",
        ],
        "not_likely_if": [
            "Pain came on gradually over days or weeks rather than at one moment",
            "Pain is mild and only present during activity",
            "No specific incident or moment when pain started",
        ],
        "quick_test": "Assess pain honestly at rest. If you have sharp pain greater than 7/10 sitting still — especially without a recent specific incident to explain it — something significant may be going on. Get evaluated rather than wait it out.",
        "reasoning_basis": (
            "The acute-tissue-injury bucket flags presentations where the "
            "combination of high pain at rest, specific incident, and "
            "functional loss suggests structural damage that warrants "
            "professional evaluation rather than self-management. The "
            "principle is conservative: when symptoms exceed what a "
            "load-management approach should handle, route to a clinician "
            "before progressing rehab. This bucket isn't a diagnosis — "
            "it's a safety screen."
        ),
        "sources": [
        ],
    },
    "overuse_load_spike": {
        "base_title": "Overuse / load spike pattern",
        "why": "Often driven by sudden increases in intensity, volume, or frequency.",
        "matches_if": [
            "Pain came on gradually over days or weeks rather than at one moment",
            "Recent training spike — more intensity, more volume, or more sessions per week",
            "New hold type, board, or climbing style introduced in the last few weeks",
            "Pain warms up and may ease early in a session, then returns afterwards",
            "No specific traumatic incident",
        ],
        "not_likely_if": [
            "A specific moment or incident triggered the pain",
            "Sudden severe pain with no preceding buildup",
            "Constant pain unrelated to climbing or activity load",
        ],
        "quick_test": "Look at your training log over the last 4 weeks. If volume, intensity, or sessions-per-week jumped by more than about 20% recently, the pattern fits load management rather than a structural injury.",
        "reasoning_basis": (
            "Acute:chronic workload ratio (ACWR) is the most-cited construct "
            "in sports-injury risk research — spikes above ~1.5 (acute / "
            "chronic load) materially raise injury rates. The practical rule "
            "for climbers is the ~10–20% weekly progression limit: ramp "
            "harder than that and tissue can't keep up. Most pain that "
            "doesn't follow a discrete incident is load-management, not "
            "structural injury. Address with deload, then ramp gradually "
            "(~10%/week) with attention to the variable that spiked "
            "(volume, intensity, or grade)."
        ),
        "sources": [
            {"type": "paper", "title": "The acute:chronic workload ratio in relation to injury risk in professional rugby league",
             "authors": "Hulin BT, Gabbett TJ, Lawson DW, Caputi P, Sampson JA",
             "year": "2016", "venue": "British Journal of Sports Medicine",
             "url": "https://pubmed.ncbi.nlm.nih.gov/26511006/"},
        ],
    },
    "abdominal_wall_strain": {
        "base_title": "Abdominal or oblique strain",
        "why": "Sharp pain in the abs or side of the waist after a hard core move, like a heel hook, toe hook, or cutting feet on a roof.",
        "matches_if": [
            "Pain started on a specific move that loaded your core hard",
            "It hurts to sit up from lying down, or to twist toward the sore side",
            "Coughing, sneezing, or laughing makes it sharper",
            "Tender to press on one spot of the abs or the side of the waist",
        ],
        "not_likely_if": [
            "There is a lump that pushes out when you strain or cough (see the hernia note)",
            "You have fever, vomiting, or pain that came on without any effort",
            "The pain sits deep in the belly rather than in the muscle wall",
        ],
        "quick_test": "Lie on your back and lift your head and shoulders a few inches. Pain in the same spot points to the muscle wall. Pain deep inside instead needs a doctor to look at it.",
        "reasoning_basis": (
            "Steep climbing loads the abdominal wall hard: keeping feet on in a "
            "roof, pulling through a toe hook, or catching a cut foot. A strain "
            "of the rectus abdominis or obliques hurts on the move, on sit-ups "
            "and twisting, and when coughing. Most settle in 2 to 6 weeks with "
            "reduced core load and gradual return. A bulge with straining "
            "suggests a hernia, and pain with fever or vomiting points away "
            "from the muscle entirely."
        ),
        "sources": [],
    },
}
