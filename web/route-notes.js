'use strict'
const ROUTE_NOTES={
 mainland:{
  goal:'Reveal new terrain and reach the next useful tower quickly',
  prep:'Trace a short line to the next tower before opening a map. Set Doryani to Hidden Patterns. Leave tablet slots empty on ordinary connections.',
  targets:'Run a white T15 straight to the boss. Use the same tier for towers, or a safe T16 if it adds no time. For The Grand Project, roll one safe modifier on an uncorrupted T15 and check for a tablet slot.',
  priority:'Keep The Grand Project for a tower that can skip several maps. If the next tower is already one short map away, save the tablet.',
  fallback:'If you lack the reveal passive, keep using a white T15 on towers. Take Scattered Relics and Seasonal Blessing for shrines if available. Only take shrines along your route.',
  check:'Time ten maps from the first portal to the final Atlas check, including load screens. Record maps completed and towers activated. Compare time per tower across routes, since a faster clear can still uncover less ground.',
  atlas:'Use Hidden Patterns for access and Stitch the Flesh for an extra revival. Allocate Spires of the Precursors for 33% increased reveal radius on level 75+ towers after the Burning Monolith.'
 },
 rares:{
  goal:'Benchmark ordinary maps with two pack encounters and a quick boss.',
  prep:'Pick five open maps with room to follow an Abyss trail. Check that all three tablets have at least five uses left.',
  targets:'Also look for 20%+ monster effectiveness. These are shopping targets for mixed packs. Drop the effectiveness filter first if rares take too long.',
  priority:'Target 30–35% increased rare monster count on each tablet. Then look for 10%+ Breach pack size, +2–3 Abyss rares and 15%+ boss item quantity on their respective tablets.',
  fallback:'With one slot start with Breach. At three to five modifiers add Abyss in the second slot and leave the Overseer for faster boss kills.',
  check:'Time the boss separately for five maps. If it takes most of the run, compare the next batch without the Overseer using net earnings per hour.',
  atlas:'Take Breeding Season first, then Ancient Inscriptions for three different types. With Soul Eaters, kill packs before the boss and delay Lethal Adaptation if the finish feels risky.'
 },
 boxes:{
  goal:'Hunt Cryptic Keys when both Expedition sites fit your pace.',
  prep:'Choose a mainland map with three usable slots so the third Expedition Tablet adds a second site. Carry box upgrades and leave Logbooks in storage.',
  targets:'Keep three Expedition slots. Add monster rarity to find more potential key carriers. Pay for 45%+ only if the detonation route stays fast.',
  priority:'Buy +2 buried Strongboxes on all three first. Aim for 30–35% increased rare monster count on two and 8–10% explosive area on the third.',
  fallback:'Start with the +2 box roll alone. Spend upgrades on reachable Researcher’s and Cartographer’s boxes after checking every remnant in the chain.',
  check:'Count boxes and keys across both sites, then subtract upgrade costs from loot value. If distant boxes keep falling outside the chain, improve explosive area before paying for more rares.',
  atlas:'Take Mysterious Gifts first for a 5% key chance per rare Strongbox monster and 1% per unique. Add Trove Seekers for unique Strongboxes and rare chests.'
 },
 abyss:{
  goal:'Farm omens on connected maps with steady rare packs.',
  prep:'Choose a layout with clear paths between pits. For ten runs, pack ten T15s and three full ten-use Abyss Tablets.',
  targets:'Target 25%+ item rarity as well. For a faster pit clear on a budget, start with pack size and item rarity and take less effectiveness.',
  priority:'Buy three full 10/10 tablets with 10–20% increased Depths chance each. Favour 16%+ and 30%+ rare monsters if the upgrade pays for itself.',
  fallback:'The 100-map sample used ordinary six-mod T15s. The 25% targets are an optional loot upgrade. Drop them if they slow your clear or inflate cost.',
  check:'Check for Depths after the last pit and include time underground. Track Omens of Light and Abyssal Echoes separately because the reference run used three Depths tablets.',
  atlas:'Choose Ulaman for non-Fissure Abysses and Omens under Vile Treasures. Use Doryani. Start with Evolutionary Pressure and verify the final map level before adding irradiation.'
 },
 breach:{
  goal:'Clear dense waves on open maps with room to move.',
  prep:'Pick an ordinary map outside a Hive and check three slots. Save Breachstones for a separate Stronghold reveal.',
  targets:'Aim for 25–30% pack size if you can reach every wave. For currency from rares, compare a 30%+ effectiveness stone at the same clear time.',
  priority:'Aim for 12%+ Breach pack size and 6%+ map pack size on each of the first two tablets. Buy +2 rares on stabilisation before chasing 30%+ rare monster count on the third.',
  fallback:'Use a third pack-size tablet if you rarely stabilise Unstable Breaches. If waves still outrun you, try one Breach on the mixed route.',
  check:'Count successful stabilisations and check the hand for rares before moving on. Turn off Hive boss drops in the forecast when running waves alone.',
  atlas:'Moment of Risk adds two rares when you stabilise an Unstable Breach. If that passive is locked, prioritise Breeding Season for rare monsters across the map.'
 },
 lineage:{
  goal:'Target a specific Lineage Support on an unlocked Anomaly.',
  prep:'Complete the local access objective and switch to Jado before opening. Verify area level 75+ and the Forest tag on the device before spending a single-use tablet.',
  targets:'Use two tablet slots. On a natural Forest take both Overseers. If Forest Mastery needs Mastered Domain, replace one Overseer or switch to six safe mods for all three slots.',
  priority:'Buy identified Forest Mastered Domain only with Lineage Gems active on a non-Forest map. Target 18–20% boss item quantity on one Overseer and 50–60% boss item rarity on the other for general loot.',
  fallback:'On a natural Forest or without the mastery, leave the third slot empty. Use fewer modifiers if extra boss life or resistance penalties threaten the attempt.',
  check:'Record each support by name and count unlock maps and missed drops. Use your own results to value gems because the boss sample gives no support drop rate.',
  atlas:'Use Unforeseen Threats while finding all four Anomalies, then take Untold Histories for 35% increased Lineage chance. At area level 75+, Divine Power gives a 15% chance of an extra support from another Anomaly.'
 },
 hideouts:{
  goal:'Reach a marked beacon reward with minimal travel spend.',
  prep:'Search for “hideout” after each tower reveal. Read the reward before choosing a group and save a screenshot of its marks, typically three to five maps.',
  targets:'Use one white T15 per marked map and tower. A safe T16 works too. Check the beacon before opening any special node.',
  priority:'Match any required beacon content first. Only buy the optional 30–40% increased waystones roll for eligible travel maps if you can handle Irradiation.',
  fallback:'Travel without tablets while waystones last. If you need the sustain tablet, one safe modifier opens a slot on a normal map.',
  check:'Check the last boss for a reward chest. If it is missing, compare the saved marks with nearby towers and look for the same reward line before opening more maps.',
  atlas:'Take Spires of the Precursors for 33% increased tower reveal radius. Hidden Patterns can open nearby access on completion without changing hideout spawn odds.'
 },
 castle:{
  goal:'Turn stocked War Supplies into Warlord attempts and treasury loot.',
  prep:'Check army power, replacement gold and the displayed costs for both the field battle and castle. Allow roughly 3,529 Supplies per T15 encounter as a planning estimate.',
  targets:'Use an easy T15 for Beckon Warlord. T16 costs more Supplies, and chasing Waystone Drop Chance adds no stated Signet benefit.',
  priority:'Keep battle slots empty in this setup. If resupply maps drain your stones, target 30–40% increased waystones on an optional Irradiated Tablet for travel only.',
  fallback:'Restock on easy T15 travel maps before another battle. Burning crossed swords lock tablets, so use a safe eligible stone without spending currency to open slots.',
  check:'After a win, select Beckon Warlord if offered and check the castle. Place the siege weapon opposite the gate, take the Warlord’s key to the treasury and include resupply time in the next comparison.',
  atlas:'Use Hidden Patterns to shorten supply routes and Stitch the Flesh for an extra revival where allowed. Doryani has no stated bonus to Beckon chance.'
 },
 'city-expedition':{
  goal:'Chain Verisium Remnants through Runic packs in a fully fogged City.',
  prep:'After the Burning Monolith, select the extra tablet in History of the Precursors. Verify a level 75+ City, 200% Delirium and four usable slots before spending the set.',
  targets:'Aim for 40%+ monster effectiveness and at least six explicit modifiers on a corrupted T15. Allow for Jado’s extra random modifier before adding item rarity.',
  priority:'Target 30–40% chance for an additional Verisium Remnant and 10–15% monster effectiveness on all four tablets. Compare cost per use at the low end of both ranges before upgrading.',
  fallback:'If four slots are missing, check the City tag, History choice and final modifier count. Save the set and practise chaining safe remnants on an ordinary Expedition.',
  check:'After the first detonation, check how many large skull markers the chain reached. If the last wave stalls, shorten the next chain and compare currency and Logbooks per minute.',
  atlas:'Choose Double or Nothing for a 25% chance at another Runic Modifier. Pair it with the 1% item quantity per Runic Modifier option on Calculated Investment.'
 },
 'city-abyss':{
  goal:'Scale repeated pit closures into a full City and Depths clear.',
  prep:'Test a normal 200% map first. Confirm four slots on a level 75+ City at 200% and check the resulting area level with Disengaged Safeties.',
  targets:'Aim for 30%+ monster rarity alongside Doryani’s eight modifiers. If eight is too punishing, try six with 55%+ monster rarity and compare completed pits per minute.',
  priority:'Reserve one fresh Unforeseen Consequences per City. Buy +1 random map modifier on each of three rare Abyss Tablets before adding +2–3 Abyss rares per tablet.',
  fallback:'Keep tablets with just the random modifier roll if late pits take too long. If you struggle before the first closure, save the next unique and practise on ordinary Abyss maps.',
  check:'Compare the first and last pit clear times, then check for Depths. Include the underground clear in your result because the forecast counts omens from that detour.',
  atlas:'Lord of the Pit grants 10% increased Abyssal monster effectiveness per closure and reaches its 100% cap after ten pits. Choose Ulaman on Balance of Power for non-Fissure Abysses.'
 },
 'city-mixed':{
  goal:'Combine three encounters when you can keep their pulls separate.',
  prep:'Check for a level 75+ City at 200% with four slots. Confirm four different tablet types and allow for the extra area level from Irradiation.',
  targets:'Look for 14%+ pack size as well. Try this only after a safe four-tablet clear. An eight-mod T15 with 30%+ monster rarity is an alternative for more rare encounters.',
  priority:'Set aside a fresh Unforeseen Consequences, then target +1 random map modifier on each Irradiated, Expedition and Breach Tablet. Preserve all four types when upgrading.',
  fallback:'If encounters overlap, finish the active pit and leave the nearest Breach unopened until the exit is clear. Try a simpler ordinary mixed map before spending another unique.',
  check:'Time detonation planning and the Breach separately. Compare net earnings per hour with pure City Abyss at the same fog level before restocking four types.',
  atlas:'Ancient Inscriptions gives 32% increased explicit effect across four types, while the City slot carries a 25% reduction. Use Soul Eaters if neither Overlord’s Influence nor Overlord’s Domain is active.'
 },
 'grand-mirror':{
  goal:'Build fog to 200% while preserving the best City maps.',
  prep:'Kill a travel boss in Delirium for a chance to reveal the Mirror. Defeat the reflected boss and place fog across the target City and at least two expendable outer maps.',
  targets:'Pack two stones with 45%+ monster rarity for the outer maps. Keep three slots for buried boxes. Check fog after the first clear before using the second.',
  priority:'Target +2 buried Strongboxes on each of three Expedition Tablets, then 30–35% increased rare monster count. Keep the same set for the next covered map.',
  fallback:'Buy the +2 box roll alone if secondary rolls are expensive. Save Delirium Tablet charges for scouting because these outer maps already have fog.',
  check:'Check the City after each boss and watch for a Simulacrum at 100%. Stop timing at 200% or repeat on another covered outer map if two clears fall short.',
  atlas:'Start with Breeding Season for 15% increased rare monster count. Take Patient Battue at tier 4 if bosses die quickly. It can replace rares with map bosses. For explicit tablet modifiers, Matriarch’s Power on the Atlas gives 15% for three tablets and Ancient Inscriptions adds 8% for one type.'
 },
 'nuke-breach':{
  goal:'Test a blast-zone map with a lower-cost stabilisation setup.',
  prep:'Pick an open three-slot node inside the red zone and check the 100% monster effectiveness bonus. Try a wave without fog before committing a limited map at 200%.',
  targets:'Start with six safe mods and 40%+ monster effectiveness. Move to eight for Doryani only if you still stabilise waves. Compare deaths and time per completed Breach.',
  priority:'Aim for +2 rares on stabilisation per tablet, then 15–20% increased rare Breach monster effectiveness. The extra spawns require an Unstable Breach.',
  fallback:'Start with +1 rare on stabilisation and skip the second roll. If you miss the wave, remove slows and extra life before spending on stronger tablets.',
  check:'Count Unstable Breaches reached, successful stabilisations and time spent killing the last pack. Log unfogged trials separately because the default estimate includes 200% fog setup.',
  atlas:'Start with Moment of Risk for two more rares on stabilisation. Add the 30% rare Breach monster effectiveness choice on Shape the Chains once closing packs die reliably.'
 },
 'nuke-expedition':{
  goal:'Stack Runic Modifiers when you can plan each detonation.',
  prep:'Mark a three-slot blast-zone map and check its fog percentage. For a 200% run, build fog on outer nodes before opening the limited map.',
  targets:'Take six modifiers with Jado. A corrupted stone activates Unexpected Missions. Take an uncorrupted stone instead if a changed layout or another penalty would spoil the chain.',
  priority:'Target 30–40% chance for an extra Verisium Remnant on each of two tablets and 25–35% chance for another Runic Modifier on the third. Add 10–15% monster effectiveness per tablet next.',
  fallback:'Use an uncorrupted T15 to avoid Unexpected Missions. If a remnant blocks your damage or recovery, route around it even if that costs a large skull marker.',
  check:'Check the final modifier list before detonation and record how long planning takes. Compare Verisium and currency after tablet costs at the same fog level before buying higher rolls.',
  atlas:'Pair Double or Nothing with the quantity option on Calculated Investment. If those are locked, put safe Verisium Remnants early so later remnants can gain Runic Modifiers.'
 },
 'nuke-abyss':{
  goal:'Farm late pit packs and omens on proven blast-zone clears.',
  prep:'Verify the red-zone bonus and three slots before spending a single-use tablet. Clear any reachable Corrupted Nexus first and test your sustain in the zone before adding fog.',
  targets:'On a corrupted T15, start with eight runnable modifiers and 40%+ monster effectiveness. For extra rare packs, look for 30%+ monster rarity as well. Check the premium and clear time before paying for both.',
  priority:'Use one fresh Unforeseen Consequences and target +2–3 Abyss rares with 10–15% monster effectiveness on each of two rare tablets. Add 20–30% increased monsters spawned by Abysses only after reliable clears.',
  fallback:'Skip the third roll and close one pit at a time. If late packs still overlap, test without fog and keep that result separate from the 200% sample.',
  check:'Time any wait for Ulaman rares to duplicate and include the Depths clear. Compare omen and currency returns per minute with a faster run before repeating the wait.',
  atlas:'Choose Ulaman for non-Fissure Abysses and Lord of the Pit for scaling closures. Add the extra rare option on Nemesis Rising when you can manage overlapping packs.'
 }
}
