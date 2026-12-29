import type * as demos from "./demos"
import type * as api from "../src"

export type Demo = keyof typeof demos
export type Name = keyof typeof api
type Basic = [demo: Demo, definition: string, hint: string]

export const groups = [
  ["Reactivity", ["signal","computed","effect","batch"]],
  ["Rendering", ["html","render","each"]],
  ["Lifecycle", ["onCleanup","onMount","onUpdate"]],
  ["Forms & presentation", ["bind","css","svg"]],
  ["Styling helpers", ["classes","inline"]],
  ["Navigation & recovery", ["queryParam","boundary"]],
] as const

export const basics = {
  signal: ["countCups", "A signal stores a value. Read it with count() and change it with setCount(value).", "Click to add a cup. Passing count to the template keeps the number live."],
  computed: ["bill", "A computed value caches a calculation and updates when its inputs change.", "Add a latte. The total follows the quantity."],
  effect: ["meter", "An effect runs immediately and repeats when a value it reads changes.", "Pour to change the level. The effect updates the browser’s progress bar."],
  batch: ["groupChanges", "A batch lets an effect see two changes together, after both writes finish.", "Move the cup from shelf to tray. Without batch, the inventory check runs after the shelf empties but before the tray fills. It raises a false alarm. Both runs finish with one cup on the tray."],
  html: ["hello", "An HTML template creates a view. Use ${…} to insert a value or a live getter.", "The name goes into the text of the strong element."],
  render: ["mounting", "Render mounts a view in a DOM element and returns a function that removes it.", "Unmount the order. Reset brings it back."],
  each: ["addRow", "Each renders a list and uses a unique key to keep each row with its item.", "Add a ticket. Existing rows keep their DOM nodes."],
  onCleanup: ["cleanup", "Register work to run when a view closes or an effect ends its current run.", "Start the timer, then pause. Removing Timer stops its interval."],
  onMount: ["width", "Run once after rendering, unless the view closes first. Attach the container before measuring layout.", "Resize the window and reset to measure the paragraph again."],
  onUpdate: ["previous", "Run after a getter changes, skipping the initial value. Only the getter is tracked. The callback receives the new and previous values.", "Add a cup to see both quantities."],
  bind: ["nameField", "Bind keeps a form field and a signal in sync in both directions.", "Edit the name to change the greeting."],
  css: ["greenText", "A CSS template creates a rule you can attach to an element.", "Only the paragraph gets the rule."],
  svg: ["circle", "An SVG template creates vector graphics, including standalone shapes.", "The circle sits at the center of a 64-pixel square."],
  classes: ["flags", "Combine a base class with extra classes controlled by flags.", "Mark the order paid. The paid class turns the label green."],
  inline: ["typeSize", "An inline style object sets individual CSS properties on an element.", "The paragraph uses the font size from the object."],
  queryParam: ["shops", "Keep a selection in the URL across reloads and browser navigation. Share one instance per key.", "Choose Park, then go back. Market is the default."],
  boundary: ["retryButton", "A boundary replaces a failing view with a fallback and lets you retry.", "Jam the printer. Retry creates a fresh button."],
} satisfies Record<Name, Basic>

type Recipe = [slug: string, demo: Demo, title: string, hint: string]
export const cookbook: [string, Recipe[]][] = [
  ["State & calculations", [
    ["cups", "cups", "Reset a counter", "Add two cups, then clear the order. The buttons only change the number. The text follows it."],
    ["toggle", "toggle", "Toggle a value", "Switch the drink twice. set.update receives the latest value, so the button needs no separate copy of the temperature."],
    ["undo", "editHistory", "Undo and redo", "Choose Latte, then Chai. Undo twice and redo once. Choosing a new drink after undo discards the old future. Keeping the cursor and history in one signal prevents inconsistent reads."],
    ["tea-stock", "teaStock", "Track separate values", "Restock milk. The tea effect stays quiet because it reads only the tea signal. Use separate signals when values change independently."],
    ["local-state", "menu", "Independent counters", "Vote for each drink. Each call to Drink creates a separate signal, so the two buttons count independently."],
    ["shared-tills", "counters", "Shared counters", "Bar and Window receive the same getter and add action. Open Patio, sell a cup and reopen it. Its independent till survives because the parent created it before showing the counter."],
    ["cart-signals", "cartSignals", "Shopping cart", "Add cups of tea, add cake, then remove it. The array signal holds membership. Each product owns its quantity, so adding tea leaves the array alone. Removing cake and adding it again starts a fresh quantity."],
    ["stock-signals", "stockSignals", "Inventory by product", "Restock one product, then all 100. Replacing a Map makes every reader check its value. A computed lookup skips unchanged effects. A signal per product skips unrelated lookups too. Counts exclude setup and measure observer work per click."],
    ["equality", "equality", "Skip equal totals", "Count to five. The effect runs at setup and when the third cup fills the tray. Cups four and five leave the answer unchanged."],
    ["together", "together", "Count effect runs", "Both buttons add two cups. Compare the run counter. Two direct writes cause two runs, while a batch causes one."],
    ["compare-batch", "compareBatch", "Consistent totals", "Move a cup in either direction. The total should always be six. Two writes briefly tell an effect that a cup vanished or appeared. A batch defers effects until both writes finish. Replacing one object also works when the values belong together."],
  ]],
  ["Components & layout", [
    ["composition", "functionCard", "Compose a card", "Call Card inside an HTML slot. Quantity and Total both receive the count getter, so adding a cup updates both views. PascalCase makes components easy to spot among getters and actions."],
    ["jsx", "jsxCard", "Named JSX", "Try Gift and Add cup. Choose Show JS to see the component calls Bun generates, or Full code to see the helper."],
    ["slots", "slots", "Named slots", "Ticket is a plain function. It decides where the button appears. Its caller supplies a function that creates the button and owns the ticket number."],
    ["share-state", "shareState", "Pass state down", "Show the tickets and move pickup. Both layouts update the first ticket. Passing a function through a slot lets the intermediate layout stay independent of the station."],
    ["prop-trap", "setupTrap", "Keep local state", "Type oat in both fields and change the drink. Reading drink() in the outer getter runs Editor again and resets its local signal. Passing drink lets the label update without repeating setup. Even the first input can keep its DOM node and lose its draft."],
    ["lazy-child", "lazyChild", "Lazy children", "Customize, add a shot, close and reopen. Passing Details as a function delays setup until the drawer opens. Closing disposes its work and reopening starts a new count. Move the signal above Details to keep the count."],
    ["notification-shelf", "notificationShelf", "Notification shelf", "Add both drinks, then clear just the tea. Each alert owns a small container. Disposing one leaves the Orders heading and the other drink intact."],
  ]],
  ["Conditional views", [
    ["live", "live", "Live text and snapshots", "Advance the ticket. Calling n() captured one number during setup. Passing n lets the template read it again."],
    ["conditional", "note", "Show a field", "Return a template to show the field and null to remove it. Type a note, discard it and reopen. Keep the draft in an outer signal if it should survive."],
    ["stable-condition", "stableCondition", "Preserve a draft", "Type a note and add a cup. The editor depends only on whether the order has any cups, so it stays mounted. Reading cups() directly in the condition would reset the local draft on every change. Empty the order and add a cup to get a fresh editor."],
    ["match", "orderMatch", "Match a union", "This guide helper uses computed to select a case. Add a minute to keep your note, then choose Ready and Brew to start fresh. TypeScript checks every case and narrows each getter. Full code includes the helper."],
    ["reactive-html", "reactiveHTML", "Swap views", "An ordinary TypeScript switch returns different templates. Type a note and add a minute twice. The handler reads the latest time and the note survives. Ready switches templates. Brew creates a fresh input."],
    ["template-reuse", "templateReuse", "Reuse an input", "Type a note into each box and add a minute. Replacing the DOM loses the note. The same template at the same position keeps it. Mark ready and brew again to see both views reset."],
  ]],
  ["Lists & tables", [
    ["tickets", "tickets", "Add and remove rows", "Add tickets and serve one in the middle. Only that ticket disappears. The surviving IDs stay the same."],
    ["filter-menu", "filterMenu", "Filter a menu", "Search for tea, then try coffee and clear the field. Derive the count and list from one filtered result. Keeping only the search text in state means there’s no second list to synchronize."],
    ["paginate", "pagedOrders", "Paginate orders", "Go to the last page. Only one order remains and Next becomes unavailable. Store just the page number and derive the slice of orders."],
    ["sort", "sortOrders", "Sort editable rows", "Write a note on the smallest order, then put the largest first. Sorting a copy preserves the original data. Keying by ID moves the input with its order."],
    ["reorder", "reorder", "Reorder tickets", "Type a drink next to Ana, then reverse the queue. The drink stays with Ana while the position number changes."],
    ["list-identity", "positionTrap", "Positional identity", "Type a drink for Ana and reverse the queue. The input stays in the first position and now belongs to Bo. Both rows come from the same template."],
    ["compare-lists", "compareLists", "Keep row state", "In both lists, type Oat for Ana and add a cup to her order. Reverse the queue. With .map(), the note stays in the first input and all cup counts reset. With each, both follow Ana. Serve the first order and compare the cleanup counts."],
    ["row-moves", "rowMoves", "Count DOM moves", "Try Last to first. The backward scan moves five rows to get the last one to the front. Each keeps the longest group already in relative order and moves just one row. Try the opposite direction, then Reverse. Counts are per action."],
    ["order-tree", "orderTree", "Nested drafts", "Give Tea a note and reverse the queue. Queue owns the ordering, Ticket owns the layout and Notes owns each draft. The key keeps the field with its drink. Here drink names are unique. In a real queue use an order ID."],
    ["nested-stations", "nestedStations", "Override a station", "Type a note in the Annex, then choose Inherit bar and Move bar. Existing rows keep their notes. Add another ticket. Both old and new rows read the same station getter, which can override the main value."],
  ]],
  ["Forms & keyboard", [
    ["shared-validation", "sharedValidation", "Share a validation rule", "Type one letter, then two. The browser, the hint and the button share one computed error. Clear the field and the hint disappears, but the button stays disabled."],
    ["review-order", "reviewOrder", "Review an order", "Enter a name and review the order. Switch to delivery and add an address. Each edit creates a new draft, so the old review no longer counts. Confirm to save the order, or reset just the draft."],
    ["input", "listen", "Read an input", "Type a lowercase name. Check currentTarget before reading the input. The ticket uses uppercase while the field keeps the original text."],
    ["greeting", "greeting", "Fill a field", "Type a pickup name, then use Sam. Notice how the button updates the same field you just edited."],
    ["pickup-field", "pickupField", "Lock a field", "Edit the pickup name, then lock it. The checkbox updates a boolean signal that disables both the text field and the button. Unlock it and select the name using the DOM reference."],
    ["stock", "stock", "Disable a button", "Sell the last item. A boolean getter adds disabled when true and removes it when false. ARIA attributes retain the text true or false."],
    ["property", "property", "Checkbox properties", "Toggle the temperature. The dot writes directly to the checkbox’s current checked property, even though the checkbox itself is disabled."],
    ["check", "check", "Bind a checkbox", "Toggle oat milk. A checkbox uses its boolean checked property, so the price follows a true or false choice."],
    ["select-all", "bulkSelect", "Select all", "Select one drink to see the mixed state. Select all, then clear all. Derive both checkbox properties from the selection so they never drift apart."],
    ["number", "number", "Numeric input", "Enter 12, then leave the field. Numeric drafts commit on change. Normalization limits the order to six cups."],
    ["compare-binding", "compareBinding", "Validate a number", "Both fields share one quantity. Enter 12 and leave the field to cap it at six. Try 12 again, then clear the field and leave it. Even when the signal stays at six, both inputs must restore six."],
    ["edit-draft", "editDraft", "Save or discard", "Edit the name and discard it. Then save a different name. The ticket only reads the committed value. The draft lets you cancel changes and block empty names."],
    ["compare-events", "keyboardSave", "Enter and Escape", "Edit the drink and press Enter to save. Escape clears only the field. Check the event and element types before using key and value. For a touch-friendly version with a Save button, see Keyboard shortcuts under bind."],
    ["shortcuts", "shortcuts", "Keyboard shortcuts", "Type a note and press Enter or Save. Escape clears the draft. Both ways of saving read the same signal, so the keyboard handler only needs the key."],
    ["debounce", "debounce", "Debounce edits", "Type quickly, then pause. Each keystroke cancels the previous timer before starting a new one. Only the settled note is saved."],
  ]],
  ["Requests & timers", [
    ["latest-request", "checkDepartures", "Retry a request", "Pick Ridge, then Lake. Only the latest schedule counts. Turn on Simulate offline, refresh, then turn it off and retry. Clear cancels the request. Full code shows the guide’s latestRequest helper built from effect, computed and signal. Counts come from sample schedules."],
    ["live-fetch", "fetchCustomer", "Live fetch queue", "Queue 10 loads one user at a time. Burst 10 starts five pairs. The second request in each pair triggers cleanup and cancels the first. The log keeps the last 12 attempts. Average time and JSON bytes cover all successful responses since reset, measured through body download and before parsing."],
    ["request-lifecycle", "requestLifecycle", "Cancel requests", "Choose Slow latte, then Fast tea. The request signal starts a new effect run. Cleanup aborts the old request, and both callbacks check for cancellation before updating the screen. Try Fail, then Fast tea to retry. Cancel clears the selection. Full code includes the simulated server."],
    ["late-reply", "lateReply", "Ignore stale replies", "Choose tea after latte, then deliver the latte late. When work cannot be cancelled, cleanup can still mark the previous reply as stale. Only the guarded display keeps the newer choice."],
    ["pending-ticket", "pendingTicket", "Avoid cancellation", "Issue a ticket, then switch stations. The guarded effect cancels before it checks the ID. If you issue the ticket, save the station with it. If you only receive an ID, onUpdate can read the station without subscribing to it."],
    ["notice", "temporaryNotice", "Timed notice", "Save an order and send it a second later. Each notice gets a full 2.5 seconds because cleanup cancels the previous timeout. A fresh object restarts the timer even when the text repeats."],
    ["returned-timer", "returnedTimer", "Timer cleanup", "Try the same steps. Both timers stop. The experimental returning helper waits for setup to return a view and cleanup together. Open Full code to see how it works."],
  ]],
  ["DOM & cleanup", [
    ["ref", "focus", "Focus a field", "Pass a plain object to the ref attribute. Select order uses field.current to highlight the drink. Remove the input to clear the reference, then restore it to connect a new field."],
    ["measure", "measure", "Measure a ticket", "Mount the ticket. Resize the window, close it and mount again to read a fresh width. This is a one-time measurement."],
    ["element-callback", "elementCallback", "Focus after insertion", "Edit the note. A guide-only helper combines the ref attribute and onMount to focus the field and start a timer. Close it to stop the timer."],
    ["mount-timing", "mountTiming", "Cancel a mount", "Mount the ticket. The effect runs before insertion, while the three deferred callbacks can measure its width. Now mount and remove it in the same turn. The raw microtask still runs on a detached node. The guard and onMount both skip it. For a one-off measurement the guard suffices. onMount also owns cleanup returned by the callback and preserves the diagnostic path and error boundary."],
    ["view-cleanup", "cleanupLifetime", "View and effect cleanup", "Open a ticket, rename it twice, then close. The effect cleans up its previous run on every rename. The view stays alive until Close. Return cleanup for work tied to a run. Register onCleanup for work tied to the whole view."],
    ["failed-setup", "failedSetup", "Failed setup", "Both printers subscribe before their views throw. Send an order after failure. The first listener was already registered for cleanup. The second never returned its cleanup, so it still receives the order. Each test uses a fresh local event source."],
    ["snapshot", "snapshot", "Stamp a ticket", "Switch stations. The ticket keeps its original stamp because only ticket is watched. Issue the next ticket to sample the current station."],
    ["compare-updates", "stampComparison", "Watch one value", "Issue a ticket, then switch stations. The effect reads both values and updates the display. The printed ticket keeps its original station until another ticket is issued."],
  ]],
  ["Styling & themes", [
    ["live-badge", "liveBadge", "Status badge", "Toggle the order state. The same rule colors the badge and its dot. Only the values change. Keep selectors and property names static, and include units in the getter."],
    ["compare-classes", "compareClasses", "Toggle classes", "Toggle any combination of flags. Both tickets get the same class names. The helper handles filtering and joining. For a single flag, a conditional string is enough."],
    ["style", "fill", "Share style objects", "Pour from the pitcher into the cup. Both bars share the same shape through ...bar. Each width getter drives both the bar and its label. Spread copies the properties, so call inline() on the new object to make it attachable."],
    ["compare-styles", "compareStyles", "Change one style", "Add outlines, then pour. The helper updates width alone. The string replaces the entire inline style, so the second outline disappears. A CSS class would keep both outlines safe if you control the styling."],
    ["css-tag", "reactiveCss", "Live CSS rules", "Advance one ticket and toggle Urgent. Both bars follow their own getters. Hover over the second bar for a rule on a child element. The tag shares one stylesheet and keeps values local to each ticket. Remove both orders to release the rule. TypeScript checks the getters. Run bun run check:css to check property names and static values."],
    ["inline-styles", "progressStyles", "Progress bars", "Add outlines, then advance the bars. Only inline() edits one property and preserves the outline. A custom property can be written either way. The guide-only inlineCss tag returns a string and accepts numeric getters. Full code includes its implementation."],
    ["css-theme", "cssTheme", "Theme colors", "Switch the theme, override the annex and switch again. Only Main follows the parent now. Inherit theme removes the local custom property so the browser resumes inheritance."],
    ["css-container", "responsiveTicket", "Container queries", "Narrow the ticket without resizing your window. The button simulates a narrower parent. CSS decides when the price moves below the name. No resize listener is needed."],
    ["local-rules", "scopedRules", "Local rules", "Advance one order. All three meters use the same CSS variable. A stylesheet names the class globally. Native @scope limits the rule to this view in supporting browsers. The css tag shares one rule and puts the live width in a custom property on each meter. Include the unit in the value. Full code shows how."],
    ["dual-css", "dualCss", "Style precedence", "Change the rule to green. Only the first sample changes. Both brown samples have an inline background that wins over the normal rule in either attachment order. Remove inline to reveal the latest rule."],
    ["bare-ticket", "bareTicket", "Combine styles", "Click Brewing on one ticket. Two attachments share the button. inline() rounds it and css supplies the live color. Open Extras to see a nested button that gets neither. Use separate attachments for distinct properties."],
    ["sheet-ticket", "sheetTicket", "Scope a stylesheet", "Open Extras and click Brewing. The sheet targets every button inside that ticket, even buttons created later by another template. Try Direct children only to exclude the nested button while preserving ticket state. Attach the rule to the common parent."],
  ]],
  ["Charts & graphics", [
    ["geometry", "geometry", "Resize a circle", "Grow the radius. The circle stays centered because only r changes."],
    ["spark", "spark", "Line chart", "Toggle the rush. A new list of points moves the middle of the line without rebuilding the chart."],
    ["svg-fragments", "svgFragments", "Compose SVG paths", "The first two rows use identical static path data. Only the first path was parsed inside an SVG. Inserting an HTML path into an SVG later leaves it blank. Toggle the peak. The independently created svg fragment renders and stays live."],
    ["svg-tag", "svgTemplates", "Animate geometry", "Grow both circles. The svg tag binds the radius directly. The html version uses a CSS property, which only works for geometry exposed to CSS. SVG slots share the HTML template engine and check dynamic attribute names at runtime."],
  ]],
  ["Navigation & errors", [
    ["compare-query-param", "compareQueryParam", "Browser history", "Toggle queryParam and then manual. Each writes its own query parameter. Go Back twice and Forward twice, or reload. Both versions follow the URL. Choosing Bar removes that parameter."],
    ["recovery", "recovery", "Retry a printer", "Jam the printer, then add a latte. The order still works. Retry the printer to see the current total."],
    ["compare-boundary", "compareBoundary", "Catch view errors", "Type a note in each field. Disconnect, reconnect, then retry. A catch inside the status getter keeps its input and recovers automatically. The boundary replaces the failed view. Retry creates a fresh field."],
  ]],
]

export const recipes = cookbook.flatMap(([category, entries]) =>
  entries.map(([slug, demo, title, hint]) => ({ category, slug, demo, title, hint })))
export const demosByHash = new Map(recipes.map(recipe => ["#" + recipe.slug, recipe]))
// Keep old bookmarks working.
demosByHash.set("#compare-context", demosByHash.get("#share-state")!)
demosByHash.set("#compare-refs", demosByHash.get("#ref")!)
