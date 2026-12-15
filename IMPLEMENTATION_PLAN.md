# Magic Madness implementation plan

## Product scope

Build a polished, useful free life counter first. Later, offer a one-time premium
upgrade for shaders and potentially additional cosmetic options.

The first free release includes:

- Existing 2–6 player layouts, life adjustment, commander damage, and reset.
- Commander damage panels that retain the main board’s seating and face the player who opens them.
- Static player backgrounds that do not mount a shader canvas.
- Distinct seat colors. Manual color selection is deferred to a separate control.
- Starting-life presets and a custom starting total.
- Partner commander damage tracking.
- Press-and-hold commander-damage adjustments.
- Automatic saving and restoration of the current game and preferences.
- Dice, coin flips, and random starting-player selection.

Deferred: poison and other counters, commander tax, monarch/initiative, solo mode,
profiles, card art, timers, history/statistics, alternative seating, variant game
modes, localization, premium purchases, and skull-effect improvements.

## Review build

The free features are implemented for a combined review. Both mobile JavaScript
bundles exported successfully. State checks covered 2–6 seats, partner damage,
repeat updates and limits, lethal damage and correction, reset, and color retention.
An iPhone 17 Pro simulator on iOS 26.2 passed an Expo Go UI test covering six-seat
setup at 25 life, seat color and partner selection, all six dice, coin flips, and
starting-player selection. Holding the add button for commander B dealt 21 damage.
Terminating and reopening Expo Go restored the recipient at 4 life. Removing one
damage from commander B returned the recipient to 5 life. Corrupt-save fallback
was checked separately with simulated file storage.

### Phone playtest

1. Tap the center logo and use Seats to change the board. Set a custom total under
   Starting life. Saving it resets the game and closes the strip.
2. Switch between four, five, and six players. Check that the logo moves with the
   board, the menu closes, and all seats reset to the saved starting life.
3. Tap a life number to open commander damage. Tap an opponent’s damage number
   to enable partners for that opponent and select commander A or B.
   Hold plus, release, and check the number stops. Try 21 damage from a single
   commander, close the popup, and look for OUT. Correct the damage and check again.
4. Force-close and reopen. Check life, commander totals, colors, and partner setup.
5. Tap the center logo, then Dice. Try the dice and swipe horizontally to reach
   the coin and starting-seat picker.
6. Start a new game and relaunch. Check that the reset persisted and that the
   retained seats kept their colors and returned to one commander.

## Baseline — complete for planning

- Expo upgraded from SDK 54 to SDK 58.
- Expo Doctor passed 20/20 checks; iOS and Android JavaScript exports succeeded.
- User reports the upgraded app works. This is a startup confirmation, not a full
  gameplay or device-matrix test.
- Existing skull effect is acceptable for now.
- Commander-damage death detection corrected: the skull flag also triggers at 21
  damage from any single commander. State checks passed for the threshold, separate
  sources, corrections, and reset; on-device visual confirmation is pending.
- Local native iOS builds still require an Xcode upgrade; Expo Go is the current
  working route. Use `nvm use` before starting the project.

## 1. Match commander-damage layout to the main board

Status: implemented, awaiting on-device review.

Keep the same seat positions, order, colors, and proportions as the main board.
Orient every counter and its controls toward the player who opened the popup.
From that player’s viewpoint the minus is to the left of the number and the plus
is to the right. Keep the current-player slot recognizable.

Acceptance:

- Check 2, 3, 4, 5, and 6 players, opening the popup from every seat.
- Seat positions match the main board, and all numbers and controls face the viewer.
- Controls remain visible, readable, and tappable without overlap or clipping.
- Adding/removing damage still updates only the selected source and recipient,
  adjusts life correctly, and cannot reduce damage below zero.
- Closing and reopening the popup preserves the current values.

## 2. Establish the free visual design

Status: implemented, awaiting device review.

### 2a. Static presentation

Create a cohesive static design: deliberate colors, readable typography, clear
controls, consistent spacing, and clear touch feedback. Make static rendering the
default free presentation. Retain the shader implementation for later premium work;
do not mount its Canvas in static mode. Do not add a paywall yet.

Acceptance:

- Review the design on-device for every player count and in the commander popup.
- Life and damage values remain readable across all available colors.
- Menus and controls remain usable on the smallest available test phone.
- Verify that static mode mounts no shader canvas or shader animation loop.

### 2b. Player colors

Status: deferred to a separate menu item.

Allow each player to select a color without requiring a name or profile.

Acceptance:

- Changing a color updates that seat and its representation in commander damage.
- Life and commander-damage values are unchanged by color selection.
- Every selectable color maintains readable text and controls.

## 3. Starting-life selection

Status: implemented, awaiting device review.

Add 20, 25, 30, and 40 life presets plus a validated positive whole-number custom
value. Keep 40 as the default. Make changing the next game's starting total distinct
from silently overwriting an active game. Reset uses the selected starting total
and clears commander damage while preserving player colors.

Acceptance:

- Presets and valid custom totals initialize/reset every player correctly.
- Blank, negative, zero, fractional, and nonnumeric input are handled clearly.
- Reset clears game counters and retains the chosen settings.
- Check behavior when changing the number of players.

## 4. Commander-damage controls and partner support

Status: implemented, awaiting device review.

### 4a. Press-and-hold controls

Add long-press adjustment to commander-damage controls, consistent with the main
life controls. A hold adjusts by 10 immediately and repeats every 500 ms.

Acceptance:

- A short tap still changes damage by one.
- Holding plus or minus repeats adjustments and updates life by the actual damage
  change, including near the damage limits.
- Release, touch cancellation, and closing the popup stop repetition immediately;
  releasing a long press does not add an extra single-tap adjustment.
- Damage cannot go below zero; reaching or correcting lethal commander damage
  updates the skull flag correctly.

### 4b. Partner commanders

Support one or two commander sources per player. Track incoming damage separately
for each commander; partner totals must not be merged. Keep the layout established
in checkpoint 1 and make the two sources visually distinguishable without names.
Define what happens when partner mode changes during an active game before coding
that interaction, so existing damage cannot disappear silently.

Acceptance:

- One source remains the default; partner sources can be tracked independently.
- Each adjustment changes the recipient's life by the matching amount.
- Correcting one commander's damage leaves the other source untouched.
- Verify mixed single/partner tables at 2 and 6 players.
- Reset clears damage from both sources and returns all seats to one commander.

## 5. Save and resume

Status: implemented, awaiting device review.

Persist the current game and preferences locally, including player count, life,
commander sources/damage, colors, and starting-life settings. Restore automatically
on launch. Use a versioned saved format and handle missing or invalid saved data.
Restore before writing defaults so launch cannot overwrite a saved game.

Acceptance:

- Close/reopen and force-close/relaunch after making changes; verify saved values.
- Test rapid consecutive adjustments and background/foreground transitions.
- A reset remains reset after relaunch; an old game does not reappear.
- First launch and invalid saved data recover to a usable state.
- The complete save/resume flow works offline.

## 6. Randomizers

Status: implemented, awaiting device review.

Add a simple dice roller, coin flip, and random starting-player selection. Proposed
dice set: d4, d6, d8, d10, d12, and d20. Keep results legible and avoid elaborate
animations in this checkpoint.

Acceptance:

- Each die returns whole numbers in its correct range.
- Coin results clearly show heads or tails.
- Starting-player selection uses only current seats and identifies the result by
  position as well as color, including when colors are duplicated.
- Randomizing does not change life, damage, or seat order.

## 7. Free-release acceptance

Status: planned.

Play complete games using the agreed features. Verify layouts, reset, persistence,
partner damage, randomizers, offline behavior, and basic accessibility. Check on
both iOS and Android before claiming support for both; track any untested devices.
Review responsiveness and battery use during a real session.

Acceptance:

- All earlier acceptance checks pass, and remaining issues are recorded.
- No blocking issues occur during complete game sessions.
- User accepts the free app's appearance and behavior.

## Premium and tips

The app uses the existing animated board and spectral skull as the first Premium
look. The 30-day preview starts on request. The iOS preview uses the original
StoreKit transaction date, and Android records the start on the device. If a
preview expires while the board is open, it keeps its current look until the next
game or app relaunch. Purchases and promo redemptions grant the same permanent
unlock. Tips are repeatable and do not grant any features.

Create these products before testing checkout with the native store builds.
The app uses prices returned by the store.

| Product ID | App Store Connect | Google Play Console | Suggested US price |
|---|---|---|---|
| `magic_madness_premium` | Non-consumable, Premium | One-time product with a buy option | $4.99 |
| `magic_madness_trial_30` | Non-consumable, 30-day Trial | Preview managed by the app | Free, Price Tier 0 |
| `magic_madness_tip` | Consumable, Tip Magic Madness | One-time product with a buy option, consumed after purchase | $1.99 |

Use the iOS bundle ID `com.augustransnas.magic-madness` and Android package
`com.augustransnas.magicmadness` from the Expo config. Confirm that the Android
package matches any existing Play Console listing before uploading.

For friends, attach a Free Offer to the permanent unlock in App Store Connect
once the app and purchase are approved. Include all purchase-history eligibility
options so friends can redeem after starting the trial too. Create a capped
custom code and share its redemption link. In Play Console, create single-use
promo codes for the same product.

Test purchase, cancellation, pending approval, restore, code redemption, and two
consecutive tips using an App Store sandbox build and a Google Play internal
testing build. Use Xcode 26.4 or newer for a local iOS build with Expo SDK 58.
Both mobile JavaScript exports pass. Simulated store tests cover expiry, code
redemption, restoration, and repeat tips. An iPhone 17 Pro simulator test in Expo
Go exercised the preview and the static and animated board controls.
