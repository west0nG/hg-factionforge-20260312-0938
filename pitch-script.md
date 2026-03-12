# Pitch Script: FactionForge

## Hook

Seventy percent of indie RPG and strategy developers cite scope creep as the primary reason their projects fail or miss deadlines — and faction systems are the biggest offender. Every studio that has tried to build a living political world has hit the same wall: hand-authoring hundreds of faction events is a full-time job that never ends.

> Speaker note: [Open with the 70% stat on screen or say it slowly. Pause two full seconds after "never ends." Let the weight land before moving on.]

Source: Wayline, "Scope Creep in Indie Games: How to Avoid Development Hell" — https://www.wayline.io/blog/scope-creep-indie-games-avoiding-development-hell

---

## Problem

Meet Alex — a solo developer building an indie RPG with three rival factions. Alex knows what the game needs: factions that go to war over resources, forge unexpected alliances, and have real histories that NPCs can reference in dialogue. What Alex doesn't have is two extra years to build it. Paradox Interactive — a full studio — shipped Stellaris and still ran into content bankruptcy because their event system couldn't scale. Dwarf Fortress took over a decade to build its simulation layer from scratch. For a solo developer, this isn't a technical challenge. It's a death sentence for the project. The current options are: hand-author every event and watch your scope collapse, or ship a dead world where factions are just sliders.

> Speaker note: [Use "Alex" as a concrete anchor — not a hypothetical, a real archetype. When you say "death sentence," drop your voice. Pause before the final sentence.]

---

## Solution

We built FactionForge. Define your factions in minutes. Run the simulation. Walk away with a causally consistent, queryable political history your NPCs can actually explain. FactionForge runs a tick-based simulation where deterministic rules decide *what* happens — tension thresholds, resource crises, power imbalances — and Claude narrates *how* it happened, generating prose history that accumulates coherently across every tick. The chronicle is stored in SQLite, queryable by natural language, and exportable as structured JSON ready to wire into any game engine. You don't describe the history. You configure the world, and the history writes itself.

> Speaker note: [The phrase "the history writes itself" is your punchy close. Say it and stop. Don't add qualifiers. Let the silence do the work before you pivot to the demo.]

---

## Our Demo

Open FactionForge at localhost:5173 and you see the split-screen: Faction Editor on the left, live world graph on the right. Click "Load Example World" — three factions appear: the Iron Guild, the Merchant Syndicate, and the Border Wardens. Their relationships are pre-wired: hostile tension at 85 between Iron Guild and Merchant Syndicate, an alliance holding tenuously at 15 between Iron Guild and Border Wardens. Hit "Run Simulation" and watch the D3 force graph come alive. As ticks advance via Server-Sent Events, edge colors shift — green to yellow to red — as tensions escalate. Event cards stream into the feed: *"Iron Guild raiding parties seized the Merchant Syndicate's northern supply depot, cutting off grain shipments."* Thirty ticks later, war is declared and the edge pulses red. When the simulation completes, type into the NPC Query box: *"Why are the Iron Guild and the Merchant Syndicate at war?"* Three seconds later, you get a historically grounded answer citing specific ticks, with the source events highlighted gold in the feed. Below the answer, a `curl` snippet shows exactly how a game engine would call this endpoint from a dialogue trigger.

> Speaker note: [This section is your live demo moment. Perform each step as you describe it — don't narrate over a static screen. The curl snippet is the "oh, this is real" moment for technical judges. Point at it.]

---

## Closing

Alex doesn't need two years anymore. Alex needs an API key and a lunch break. FactionForge turns what used to be a scope-killing systems project into a configuration file — and every new game world only takes minutes to generate. Seventy percent of indie RPGs die from scope. We just eliminated the most expensive line item.

> Speaker note: [Echo the opening stat deliberately — judges will feel the full-circle structure. The final sentence is your mic-drop. Say it cleanly, then stop talking.]
