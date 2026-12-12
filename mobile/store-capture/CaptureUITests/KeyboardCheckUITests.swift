import UIKit
import XCTest

// Keyboard and safety-sheet check of the installed TEST-ONLY build (club.yurutore.app) on the iOS Simulator.
// The build is the reviewed source (29b5435 = 1.0(8), or the fix 2f047a1) built unsigned for the simulator, with
// vendor/supabase.js replaced by a fictional, network-free stand-in (signed in as a fictional user; 12 fictional users,
// 30 long posts; every write refused and counted). It is not the signed IPA. Nothing is sent: no report, block or deletion.
//
// Driven the way a person uses the app: the app's own labels, ordinary taps on the one visible match, typing with the
// software keyboard. No script injection, no coordinate taps. What must exist for the steps to go on is required (a miss
// stops the test: "stopped", a flow or infrastructure failure). What the check is about is recorded as a check, pass or
// fail, and the test goes on, so a defect of the old build is reported, not turned into a stop or into a pass.
// The result is one JSON attachment "keyboard-check-result" (also written when the test stops); evaluate.cjs reads it.
final class KeyboardCheckUITests: XCTestCase {
    private let appBundleID = "club.yurutore.app"
    private let wait: TimeInterval = 20

    // Copied from the strings table of app.js at 29b5435 (ja: lines 92-290, en: 383-580); unchanged in 2f047a1.
    private struct Labels {
        let page, community, profileTab, menuAria, reportPost, blockUser, cancel, notePh, reportTitle, reportUser: String
        let blockDo, blockTitle, back, deleteAccount, del1Title, del1Go, del2Title: String
        init(_ lang: String) {
            if lang == "ja" {
                page = "ゆるトレ倶楽部"; community = "みんな"; profileTab = "プロフ"; menuAria = "この投稿のメニュー"
                reportPost = "この投稿を通報"; blockUser = "このユーザーをブロック"; cancel = "やめる"
                notePh = "補足があれば書いてね（任意）"; reportTitle = "通報する"; reportUser = "このユーザーを通報"
                blockDo = "ブロックする"; blockTitle = "ブロックしますか？"; back = "← もどる"
                deleteAccount = "アカウントを削除"; del1Title = "アカウントを削除しますか？"; del1Go = "削除へ進む"
                del2Title = "本当に削除しますか？"
            } else {
                page = "Yurutore Club"; community = "Community"; profileTab = "Profile"; menuAria = "Post menu"
                reportPost = "Report post"; blockUser = "Block this user"; cancel = "Not now"
                notePh = "Anything else you want to add (optional)"; reportTitle = "Report"; reportUser = "Report user"
                blockDo = "Block"; blockTitle = "Block this user?"; back = "← Back"
                deleteAccount = "Delete account"; del1Title = "Delete your account?"; del1Go = "Continue to delete"
                del2Title = "Are you sure?"
            }
        }
    }
    // The final "delete" button (legal.del2Confirm) is never looked up or tapped.

    // Buttons that close the software keyboard: the "Done" of WKWebView's accessory bar (iPhone), with the simulator in English
    // or Japanese. Exactly one visible match is used; with none (iPad has no such bar), the sheet title is tapped (an ordinary
    // tap on non-editable text, which ends editing in WebKit). Which one was used is recorded.
    // The iPad keyboard's own "Hide keyboard" key is deliberately not used: in run 48548034386 (iPad, Japanese) it left the
    // field focused with only the floating minimised-keyboard bar on screen, and the next focused field (after a relaunch)
    // got a keyboard of height 0 (frame (0, 1376, 1032, 0), 53 keys, nothing on screen). That state is iPadOS's, caused by
    // the test's own key press, not by the app.
    private let dismissLabels = ["Done", "完了"]

    private var app: XCUIApplication?
    private var l: Labels?
    private var meta: [String: Any] = [:]
    private var checks: [[String: Any]] = []
    private var zoom: [String: Any] = [:]
    private var phase = "start"
    private var dumped = false
    private var saved = false
    private var writesBefore = 0
    private var launches = 0
    private var scrollTrace: [String] = []      // steps of bringPostIntoBand / openMenu, kept also when a stop happens inside
    private var scrollTraceName = "scroll-trace"

    override func setUpWithError() throws {
        continueAfterFailure = false
    }

    // At the first failure: the screen, the accessibility tree and the result so far (completed = false, where it stopped).
    override func record(_ issue: XCTIssue) {
        if !dumped, let app = app {
            dumped = true
            attachScreen("failure-screen")
            let tree = XCTAttachment(string: app.debugDescription)
            tree.name = "failure-accessibility-tree"
            tree.lifetime = .keepAlways
            add(tree)
            keepScrollTrace()   // a stop inside bringPostIntoBand or openMenu: its steps so far (nothing when none is open)
            meta["stoppedAt"] = phase
            meta["stopReason"] = issue.compactDescription
            saveResult(completed: false)
        }
        super.record(issue)
    }

    func testKeyboardAndSafetySheets() throws {
        let env = ProcessInfo.processInfo.environment
        let lang = try XCTUnwrap(env["KB_LANG"], "KB_LANG is not set")
        let device = try XCTUnwrap(env["KB_DEVICE"], "KB_DEVICE is not set")
        let variant = try XCTUnwrap(env["KB_VARIANT"], "KB_VARIANT is not set")
        XCTAssertTrue(["ja", "en"].contains(lang) && ["iphone", "ipad"].contains(device) && ["target", "fix"].contains(variant),
                      "unexpected KB_LANG/KB_DEVICE/KB_VARIANT")
        meta = ["variant": variant, "device": device, "lang": lang]
        let l = Labels(lang)
        self.l = l
        let app = XCUIApplication(bundleIdentifier: appBundleID)
        self.app = app

        // A: long feed, post menu, block confirm, report sheet with the keyboard.
        launch(app, lang)
        let window = windowFrame(app)
        meta["window"] = ["width": Double(window.width), "height": Double(window.height)]
        openTab(app, l.community)
        let anchor = bringPostIntoBand(app, 20)
        let anchorY = postText(app, 20).frame.minY

        phase = "A1 feed menu, cancel"
        tapMenu(app, forPost: 20)
        let menuButtons = [button(app, l.reportPost, exact: false), button(app, l.blockUser, exact: false), button(app, l.cancel, exact: true)]
        check("feedMenuShown", menuButtons.allSatisfy { inside($0.frame, window) }, "menu buttons inside the window: \(menuButtons.map { $0.frame })")
        attachScreen("\(device)-\(lang)-\(variant)-A1-menu")
        menuButtons[2].tap()
        check("feedMenuClosed", gone(app.buttons.matching(contains(l.reportPost))), "menu gone after cancel")
        check("feedScrollKeptMenu", abs(postText(app, 20).frame.minY - anchorY) <= 2, "post #20 at \(postText(app, 20).frame.minY), was \(anchorY)")
        checkWrites(app, "A1")

        phase = "A2 feed block confirm, cancel"
        tapMenu(app, forPost: 20)
        button(app, l.blockUser, exact: false).tap()
        let blockTitle = app.staticTexts.matching(NSPredicate(format: "label == %@", l.blockTitle))
        require(blockTitle.firstMatch.waitForExistence(timeout: wait), "block confirm sheet")
        let blockCancel = button(app, l.cancel, exact: true)
        check("feedBlockShown", inside(blockCancel.frame, window) && inside(button(app, l.blockDo, exact: true).frame, window), "block confirm inside the window")
        blockCancel.tap()
        check("feedBlockClosed", gone(blockTitle), "block confirm gone after cancel")
        check("feedScrollKeptBlock", abs(postText(app, 20).frame.minY - anchorY) <= 2, "post #20 at \(postText(app, 20).frame.minY), was \(anchorY)")
        checkWrites(app, "A2")

        phase = "A3 feed report sheet, keyboard"
        tapMenu(app, forPost: 20)
        button(app, l.reportPost, exact: false).tap()
        keyboardRound(app, l, window, name: "feed", anchor: (anchor, anchorY))
        checkWrites(app, "A3")

        // B: another user's profile (a layer above the feed): block confirm, post menu, report sheet with the keyboard.
        phase = "B relaunch"
        relaunch(app, lang)
        openTab(app, l.community)
        phase = "B open profile"
        _ = bringPostIntoBand(app, 1)
        tapAuthor(app, forPost: 1, name: "テスト1 Test")
        require(app.buttons.matching(NSPredicate(format: "label == %@", l.back)).firstMatch.waitForExistence(timeout: wait), "profile screen")

        phase = "B1 profile block confirm, cancel"
        button(app, l.blockUser, exact: true).tap()
        require(blockTitle.firstMatch.waitForExistence(timeout: wait), "block confirm sheet on the profile")
        let pBlockCancel = button(app, l.cancel, exact: true)
        attachScreen("\(device)-\(lang)-\(variant)-B1-block")
        pBlockCancel.tap()
        check("profileBlockClosed", gone(blockTitle), "block confirm gone after cancel (a sheet behind the profile would not get the tap)")
        check("profileStillOpen1", app.buttons.matching(NSPredicate(format: "label == %@", l.back)).firstMatch.exists, "profile still open")
        checkWrites(app, "B1")

        phase = "B2 profile post menu, cancel"
        tapMenuOnProfile(app, forPost: 1)
        let pCancel = button(app, l.cancel, exact: true)
        check("profileMenuShown", inside(pCancel.frame, window), "menu cancel inside the window")
        pCancel.tap()
        check("profileMenuClosed", gone(app.buttons.matching(contains(l.reportPost))), "menu gone after cancel")
        checkWrites(app, "B2")

        phase = "B3 profile report sheet, keyboard"
        button(app, l.reportUser, exact: false).tap()
        keyboardRound(app, l, window, name: "profile", anchor: nil)
        check("profileStillOpen2", app.buttons.matching(NSPredicate(format: "label == %@", l.back)).firstMatch.exists, "profile still open")
        checkWrites(app, "B3")

        // C: account deletion confirms (shared confirm sheet): show and cancel only.
        phase = "C relaunch"
        relaunch(app, lang)
        openTab(app, l.profileTab)
        phase = "C1 deletion step 1, cancel"
        let del = scrollToButton(app, l.deleteAccount)
        del.tap()
        let t1 = app.staticTexts.matching(NSPredicate(format: "label == %@", l.del1Title))
        require(t1.firstMatch.waitForExistence(timeout: wait), "deletion step 1")
        button(app, l.cancel, exact: true).tap()
        check("deletion1Closed", gone(t1), "step 1 gone after cancel")
        checkWrites(app, "C1")
        phase = "C2 deletion step 2, cancel"
        button(app, l.deleteAccount, exact: true).tap()
        require(t1.firstMatch.waitForExistence(timeout: wait), "deletion step 1 again")
        button(app, l.del1Go, exact: true).tap()
        let t2 = app.staticTexts.matching(NSPredicate(format: "label == %@", l.del2Title))
        require(t2.firstMatch.waitForExistence(timeout: wait), "deletion step 2")
        attachScreen("\(device)-\(lang)-\(variant)-C2-final-confirm")
        button(app, l.cancel, exact: true).tap()
        check("deletion2Closed", gone(t2), "final confirm gone after cancel (its delete button was not tapped)")
        checkWrites(app, "C2")

        phase = "end"
        // The stand-in's count lives in the page and starts at 0 on every launch, so the total adds the count read right
        // before each relaunch (end of A, end of B) to the count now (end of C).
        let total = writesBefore + markerWrites(app)
        meta["writesTotal"] = total
        check("noWrites", total == 0, "stand-in counted \(total) refused writes over the three launches")
        saveResult(completed: true)
    }

    // The report sheet is open. Focus the note field, require nothing about the result: record whether the software
    // keyboard really appeared, whether the field stayed visible, whether the page zoomed, typing, closing the keyboard,
    // and cancelling the sheet.
    private func keyboardRound(_ app: XCUIApplication, _ l: Labels, _ window: CGRect, name: String, anchor: (XCUIElement, CGFloat)?) {
        let notes = app.textViews.matching(NSPredicate(format: "placeholderValue == %@", l.notePh))
        require(notes.firstMatch.waitForExistence(timeout: wait), "report sheet note field (\(name))")
        require(notes.count == 1, "expected one note field (\(name)), found \(notes.count)")
        let note = notes.element(boundBy: 0)
        // In Japanese the title and the send button read the same ("通報する"); the title is the topmost such text.
        let titles = app.staticTexts.matching(NSPredicate(format: "label == %@", l.reportTitle)).allElementsBoundByIndex
            .filter { $0.frame.maxY <= note.frame.minY }
        require(titles.count == 1, "expected one report sheet title above the note field (\(name)), found \(titles.count)")
        let title = titles[0]
        let cancel = button(app, l.cancel, exact: true)
        settle(0.7)
        let before = measure(app, title, cancel)
        check("\(name)SheetShown", inside(note.frame, window) && inside(cancel.frame, window), "note \(note.frame), cancel \(cancel.frame)")
        check("\(name)BaselineNotZoomed", abs(before["pageWidth"]! - before["windowWidth"]!) <= 1, "before focus: \(before)")
        attachScreen("\(meta["device"]!)-\(meta["lang"]!)-\(meta["variant"]!)-\(name)-1-before-focus")

        note.tap()
        let keyboard = app.keyboards.firstMatch
        let appeared = keyboard.waitForExistence(timeout: 8)
        settle(1.0)
        // The same full condition as before; if it is not met at the first read, read again for up to 3 s more so that a
        // keyboard still sliding in is told apart from one that stays at height 0 (both reads are recorded).
        var kf = appeared ? keyboard.frame : .zero
        var keys = appeared ? keyboard.keys.count : 0
        let firstFrame = kf
        // A stored closure: the instance method needs an explicit self (Work's note; not compiled on Windows).
        let full = { kf.height >= 150 && kf.width >= window.width * 0.5 && self.inside(kf, window) && keys >= 10 }
        let shown = appeared && (full() || waitUntil(3) {
            kf = keyboard.frame
            keys = keyboard.keys.count
            return full()
        })
        let minimised = appeared && kf.height < 1 ? " (keyboard present with height 0: minimised or off screen, not shown)" : ""
        check("\(name)KeyboardShown", shown, "keyboard exists=\(appeared) frame=\(kf) keys=\(keys) (first read \(firstFrame))\(minimised)")
        attachScreen("\(meta["device"]!)-\(meta["lang"]!)-\(meta["variant"]!)-\(name)-2-keyboard")
        let atKeyboard = measure(app, title, cancel)
        zoom["\(name)Keyboard"] = verdict(before, atKeyboard)
        if shown {
            let nf = note.frame
            check("\(name)FieldAboveKeyboard", nf.maxY <= kf.minY + 1 && nf.minY >= window.minY, "note \(nf), keyboard top \(kf.minY)")
            note.typeText("test")
            // The accessibility value of the web text area can lag behind the keys: run 48291157702 read "t" 0.1-0.4 s after
            // typing, while its screenshot 4.5 s later showed "test" in the field. So wait up to 5 s for the value to settle;
            // the check still needs the whole text (the field was empty before), and the first value read is recorded.
            let first = (note.value as? String) ?? ""
            var value = first
            let typed = value.lowercased() == "test" || waitUntil(5) {
                value = (note.value as? String) ?? ""
                return value.lowercased() == "test"
            }
            check("\(name)Typed", typed, "note value \"\(value)\" (first read \"\(first)\")")
        } else {
            check("\(name)FieldAboveKeyboard", false, "no keyboard")
            check("\(name)Typed", false, "no keyboard")
        }

        // Close the keyboard.
        let closers = app.buttons.matching(NSPredicate(format: "label IN %@", dismissLabels as NSArray)).allElementsBoundByIndex.filter { $0.isHittable }
        var how = "none"
        if closers.count == 1 { how = "button \(closers[0].label)"; closers[0].tap() }
        else if title.isHittable { how = "tap on the sheet title (\(closers.count) keyboard buttons)"; title.tap() }
        let closed = !keyboard.exists || waitUntil(5) { !keyboard.exists }
        check("\(name)KeyboardClosed", closed, "closed by \(how)")
        settle(1.0)
        attachScreen("\(meta["device"]!)-\(meta["lang"]!)-\(meta["variant"]!)-\(name)-3-after-keyboard")
        zoom["\(name)AfterKeyboard"] = verdict(before, measure(app, title, cancel))

        // Cancel the sheet (the send button is never tapped).
        let reachable = cancel.exists && cancel.isHittable && inside(cancel.frame, window)
        check("\(name)CancelReachable", reachable, "cancel \(cancel.frame) hittable=\(cancel.isHittable)")
        if reachable { cancel.tap() }
        check("\(name)SheetClosed", reachable && gone(notes), "report sheet gone after cancel")
        if let a = anchor {
            let (post, y) = a
            check("\(name)ScrollKept", reachable && abs(post.frame.minY - y) <= 2, "anchor at \(post.frame.minY), was \(y)")
        }
    }

    // Zoom is judged from the page itself, not from x/width of one element: the page root's width against the window
    // (a zoomed page is wider than the window; run 47542549931: 503 pt in 440 pt) together with the height of two sheet
    // elements against before focus (zoom scales heights; moving the layout does not). "none" needs all three unchanged,
    // "zoom" needs a wider page and a taller element; anything else is "undetermined" (never counted as a pass).
    private func measure(_ app: XCUIApplication, _ title: XCUIElement, _ cancel: XCUIElement) -> [String: Double] {
        let root = app.otherElements.matching(NSPredicate(format: "label == %@", l!.page))
        let page = root.count == 1 ? root.element(boundBy: 0).frame : .zero
        return ["pageWidth": Double(page.width), "windowWidth": Double(windowFrame(app).width),
                "titleHeight": title.exists ? Double(title.frame.height) : 0, "cancelHeight": cancel.exists ? Double(cancel.frame.height) : 0,
                "pageRoots": Double(root.count)]
    }

    private func verdict(_ before: [String: Double], _ now: [String: Double]) -> [String: Any] {
        func ratio(_ k: String) -> Double { (before[k] ?? 0) > 0 ? (now[k] ?? 0) / before[k]! : 0 }
        let page = (now["windowWidth"] ?? 0) > 0 ? (now["pageWidth"] ?? 0) / now["windowWidth"]! : 0
        let t = ratio("titleHeight"), c = ratio("cancelHeight")
        let steady: (Double) -> Bool = { $0 >= 0.97 && $0 <= 1.03 }
        var v = "undetermined"
        if now["pageRoots"] == 1 && abs((now["pageWidth"] ?? 0) - (now["windowWidth"] ?? 0)) <= 1 && steady(t) && steady(c) { v = "none" }
        else if now["pageRoots"] == 1 && page > 1.02 && (t > 1.05 || c > 1.05) { v = "zoom" }
        return ["verdict": v, "checkIndex": checks.count, "pageToWindow": page, "titleHeightRatio": t, "cancelHeightRatio": c, "before": before, "now": now]
    }

    // MARK: steps

    private func launch(_ app: XCUIApplication, _ lang: String) {
        phase = "launch"
        app.launch()
        require(app.wait(for: .runningForeground, timeout: wait), "the app did not start")
        let marker = markerElement(app)
        require(marker.waitForExistence(timeout: 30), "the test stand-in is not loaded (no yt-mock element)")
        require(marker.label.contains("lang=\(lang)"), "stand-in language: \(marker.label)")
        launches += 1
        check("standInLoaded\(launches)", true, marker.label)
        let roots = app.otherElements.matching(NSPredicate(format: "label == %@", l!.page))
        require(roots.firstMatch.waitForExistence(timeout: wait) && roots.count == 1, "one page root labelled \(l!.page)")
    }

    private func relaunch(_ app: XCUIApplication, _ lang: String) {
        // Read this launch's count before it is lost with the page (also counts a write after the last flow check).
        writesBefore += markerWrites(app)
        app.terminate()
        launch(app, lang)
    }

    // A tab of the bottom navigation: the one visible button labelled as a tab (isTabLabel) in the bottom 140 pt of the window.
    private func openTab(_ app: XCUIApplication, _ label: String) {
        phase = "open tab \(label)"
        let window = windowFrame(app)
        let all = app.buttons.matching(contains(label))
        require(all.firstMatch.waitForExistence(timeout: wait), "tab button \(label)")
        let tabs = all.allElementsBoundByIndex.filter { isTabLabel($0.label, label) && $0.isHittable && $0.frame.minY >= window.maxY - 140 }
        require(tabs.count == 1, "expected one \(label) tab, found \(tabs.count)")
        tabs[0].tap()
        settle(1.0)
    }

    private func postText(_ app: XCUIApplication, _ n: Int) -> XCUIElement {
        let q = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "#\(n) "))
        require(q.firstMatch.waitForExistence(timeout: wait), "post #\(n)")
        require(q.count == 1, "expected one post #\(n), found \(q.count)")
        return q.element(boundBy: 0)
    }

    // Scroll the feed (the app's own .screen) with slow swipes until post #n is in the middle band of the window. At most 40
    // gestures in all (swipes and recovery drags; a read after waiting is not a gesture), checked before each one. A swipe
    // that does not move the post gets a bounded recovery (at most 2 per call): read again after 1.5 s, else one drag
    // (recoveryDrag). If neither moves it, the test stops unless the post is already usable where it is (notOperable).
    // Every step and the post's y before and after it are kept in the attachment "scroll-trace-post-<n>": on success here,
    // and on any stop inside (cap, navigation, drag range, notOperable) by record(_:), which attaches scrollTrace.
    @discardableResult
    private func bringPostIntoBand(_ app: XCUIApplication, _ n: Int) -> XCUIElement {
        let post = postText(app, n)
        let window = windowFrame(app)
        let top = window.minY + 100, bottom = window.maxY - 320
        let surface = app.webViews.firstMatch
        var gestures = 0, swipes = 0, drags = 0, lateReads = 0, recoveries = 0
        scrollTraceName = "scroll-trace-post-\(n)"
        scrollTrace = ["post #\(n), window \(window), band y \(top)...\(bottom), at most 40 gestures"]
        let counts = { "\(gestures) gestures (\(swipes) swipes, \(drags) drags), \(lateReads) late reads, \(recoveries) recoveries" }
        while !(post.frame.minY >= top && post.frame.minY <= bottom) {
            require(gestures < 40, "post #\(n) not in view after 40 gestures (y \(post.frame.minY); \(counts()))")
            let y = post.frame.minY
            let up = y > bottom
            let t0 = Date()
            if up { surface.swipeUp(velocity: .slow) } else { surface.swipeDown(velocity: .slow) }
            gestures += 1; swipes += 1
            settle(0.8)
            let after = post.frame.minY
            scrollTrace.append("gesture \(gestures): swipe \(up ? "up" : "down") on the web view, \(String(format: "%.1f", Date().timeIntervalSince(t0))) s: y \(y) -> \(after)")
            if abs(after - y) <= 1 {
                // A swipe that did not move the post. Run 48563565674 stopped at swipe 11 (post #20 at y 1087, in view) and
                // run 48920730218 at swipe 10 (post #20 at y 1599, out of view), both iPad English, with more posts below.
                // In 48920730218 all ten swipes were the same synthesized path (press at the window's centre + 100 pt, drag
                // 200 pt up in 0.27 s, release), the screen recording shows about 2.2 s of scrolling after each of swipes
                // 1-9 and none after swipe 10, and the mock's write count stayed 0 (no tap). Why that one swipe was not
                // turned into a scroll is not known. Runs that never hit a non-moving swipe take exactly the same steps.
                var moved = false
                if recoveries < 2 {
                    recoveries += 1
                    settle(1.5)
                    let late = post.frame.minY
                    if abs(late - y) > 1 {
                        lateReads += 1
                        moved = true
                        scrollTrace.append("  recovery \(recoveries): no gesture; read again 1.5 s later, moved late: y \(y) -> \(late)")
                    } else {
                        // the cap is checked before the drag, so the total never goes past 40
                        require(gestures < 40, "swipe \(gestures) did not move post #\(n) (y \(y)) and no gesture is left for a recovery drag (\(counts()))")
                        scrollTrace.append("  recovery \(recoveries): still y \(late) 1.5 s later; drag next")
                        let navTop = navigationTop(app, window)
                        let (from, to) = recoveryDrag(window, navTop, up: up)
                        require(from >= window.minY + 100 && to >= window.minY + 100 && max(from, to) <= navTop - 60,
                                "recovery drag \(window.midX),\(from) -> \(to) not inside the scroll area (y \(window.minY + 100)...\(navTop - 60))")
                        let origin = app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0))
                        let start = origin.withOffset(CGVector(dx: window.midX, dy: from))
                        let end = origin.withOffset(CGVector(dx: window.midX, dy: to))
                        let t1 = Date()
                        start.press(forDuration: 0.05, thenDragTo: end, withVelocity: .slow, thenHoldForDuration: 0.3)
                        gestures += 1; drags += 1
                        settle(0.8)
                        let dragged = post.frame.minY
                        moved = abs(dragged - y) > 1
                        scrollTrace.append("gesture \(gestures): recovery \(recoveries) drag (\(window.midX), \(from)) -> (\(window.midX), \(to)), " +
                                           "press 0.05 s, hold 0.3 s, navigation top \(navTop), \(String(format: "%.1f", Date().timeIntervalSince(t1))) s: y \(y) -> \(dragged)")
                    }
                }
                if moved { continue }
                scrollTrace.append("no movement (\(counts())); checking whether post #\(n) is usable where it is")
                let why = notOperable(app, n, post, window)
                require(why == nil, "swipe \(swipes) did not move post #\(n) (y \(y)), and it cannot be used where it is: \(why ?? "")")
                scrollTrace.append("usable where it is: \(post.frame)")
                break
            }
        }
        scrollTrace.append("in place: \(post.frame); \(counts())")
        keepScrollTrace()
        return post
    }

    // The recovery drag: 300 pt on the app column with no fling (pressed 0.05 s, slow, held 0.3 s before lifting), from a start
    // point other than the swipe's: 70 % of the window height (but at least 60 pt above the navigation top) going up, 30 %
    // going down. The caller requires both ends inside y 100 ... navigation top - 60. It is a drag on the scroll area, not a
    // tap; a press that somehow became a tap would show up as a mock write at the next write check.
    private func recoveryDrag(_ window: CGRect, _ navTop: CGFloat, up: Bool) -> (CGFloat, CGFloat) {
        let from = up ? min(window.minY + window.height * 0.70, navTop - 60) : window.minY + window.height * 0.30
        return (from, up ? from - 300 : from + 300)
    }

    // Attach the scroll trace once (success here; at a failure, record(_:) calls this) and clear it.
    private func keepScrollTrace() {
        guard !scrollTrace.isEmpty else { return }
        let a = XCTAttachment(string: scrollTrace.joined(separator: "\n"))
        a.name = scrollTraceName
        a.lifetime = .keepAlways
        add(a)
        scrollTrace = []
    }

    // Why post #n cannot be used where it is now, or nil: its text wholly in the window between the top 100 pt and the top of
    // the fixed navigation (read from the page, as for the deletion button), and its own menu button (page order, one) wholly
    // between the status bar (top 60 pt) and the navigation's top, with exactly one hittable menu button at that frame.
    private func notOperable(_ app: XCUIApplication, _ n: Int, _ post: XCUIElement, _ window: CGRect) -> String? {
        let navTop = navigationTop(app, window)
        let text = post.frame
        if !(inside(text, window) && text.minY >= window.minY + 100 && text.maxY <= navTop) {
            return "text \(text) not between y \(window.minY + 100) and the navigation top \(navTop)"
        }
        let menu = frameBeforePost(app, n) { $0.elementType == .button && $0.label == self.l!.menuAria }
        if !(inside(menu, window) && menu.minY >= window.minY + 60 && menu.maxY <= navTop) {
            return "menu \(menu) not between y \(window.minY + 60) and the navigation top \(navTop)"
        }
        let hits = app.buttons.matching(NSPredicate(format: "label == %@", l!.menuAria)).allElementsBoundByIndex
            .filter { $0.isHittable && near($0.frame, menu) }
        if hits.count != 1 { return "\(hits.count) hittable menu buttons at \(menu)" }
        return nil
    }

    // The menu button of post #n: in page order, the one menu button between the previous post's text and #n's text.
    private func tapMenu(_ app: XCUIApplication, forPost n: Int) {
        let frame = frameBeforePost(app, n) { $0.elementType == .button && $0.label == self.l!.menuAria }
        openMenu(app, frame: frame, "\(phase), feed post #\(n)", backs: 0) {
            self.frameBeforePost(app, n) { $0.elementType == .button && $0.label == self.l!.menuAria }
        }
    }

    // Tap the one hittable menu button at this frame (tapButton) and wait for the menu, recognised by its report button.
    // Run 48927811379 (old build, iPad, English, A1) stopped because the menu never appeared: the tap was synthesized at
    // (738, 575), the centre of post #20's menu button (727, 565, 21 x 20), the only menu button at that frame (the others at
    // y 250 and 880); the screen recording shows no change at all for the 7 s after it (no menu, no highlight), while the
    // same build opened this menu on iPad Japanese and iPhone English. What is recorded is a tap at the right place with no
    // visible effect; why the menu did not open is not known (not shown to be a lost tap, nor a product bug). In all 28 menu
    // taps of the 7 decided runs the menu was there at the first check, 2-4 s after the tap.
    // So: if the menu is not there 8 s after the tap and nothing else changed, tap once more, again the one hittable menu
    // button at that frame. "Nothing else changed": no cancel button (no sheet or menu open); the layer's number of "back"
    // buttons (feed 0, profile 1) before the first tap and now; 0 refused writes before the first tap and now; and the menu
    // button found again now for the same post #n in the same layer (resolve: the caller's own lookup) at the same frame;
    // if that lookup finds another frame, stop; after it (it takes time) all of this and "no report button" once more, right
    // before the second tap. Refused writes before the first tap stop at once. Never a third tap, never another element; after a second tap the caller's
    // checks decide as before (the menu still missing stays a failure). The steps are kept in the attachment
    // "menu-trace-<phase…>" (at a failure by record(_:)).
    private func openMenu(_ app: XCUIApplication, frame: CGRect, _ what: String, backs layerBacks: Int, resolve: () -> CGRect) {
        let menu = app.buttons.matching(contains(l!.reportPost))
        let cancels = app.buttons.matching(NSPredicate(format: "label == %@", l!.cancel))
        let backs = app.buttons.matching(NSPredicate(format: "label == %@", l!.back))
        let backsBefore = backs.count, writesBefore = markerWrites(app)
        scrollTraceName = "menu-trace-\(what)"
        scrollTrace = ["\(what): menu button \(frame), \(backsBefore) back buttons, \(writesBefore) refused writes"]
        require(writesBefore == 0, "\(what): \(writesBefore) refused writes before the menu tap")
        for attempt in 1...2 {
            let t0 = Date()
            tapButton(app, label: l!.menuAria, frame: frame)
            let shown = menu.firstMatch.waitForExistence(timeout: 8)
            scrollTrace.append("tap \(attempt) at (\(frame.midX), \(frame.midY)): menu \(shown ? "shown" : "not shown") " +
                               "\(String(format: "%.1f", Date().timeIntervalSince(t0))) s after the tap began")
            if shown || attempt == 2 { break }
            let c = cancels.count, b = backs.count, w = markerWrites(app)
            scrollTrace.append("  before a second tap: \(c) cancel buttons, \(b) back buttons, \(w) refused writes")
            if c != 0 || backsBefore != layerBacks || b != layerBacks || writesBefore != 0 || w != 0 {
                scrollTrace.append("  something else changed (expected 0 cancel, \(layerBacks) back, 0 writes): no second tap")
                break
            }
            let again = resolve()
            scrollTrace.append("  post's menu button found again at \(again)")
            require(near(again, frame), "\(what): menu button found again at \(again), not at \(frame); no second tap")
            // The lookup takes time: right before the second tap, check again (a late menu or anything else: no second tap).
            let m2 = menu.count, c2 = cancels.count, b2 = backs.count, w2 = markerWrites(app)
            scrollTrace.append("  right before a second tap: \(m2) report buttons, \(c2) cancel buttons, \(b2) back buttons, \(w2) refused writes")
            if m2 != 0 || c2 != 0 || b2 != layerBacks || w2 != 0 {
                scrollTrace.append("  menu appeared late or something else changed: no second tap")
                break
            }
        }
        keepScrollTrace()
        settle(0.7)
    }

    // On another user's profile the feed stays underneath, so post #n is in the tree twice. Run 48291157702 showed that the
    // accessibility tree is flat (feed and profile are siblings under the page) and that the feed's copy (y 186) and the
    // profile's (y 526) were both reported hittable, so isHittable cannot tell the front layer. What does tell them apart is
    // page order: the profile layer (.room-full-view) comes after the whole feed and starts with its own header button
    // "← もどる". So: exactly one such button; post #n exactly once before it (the feed) and exactly once after it (the profile);
    // the profile's menu is the one menu button between the profile's previous post text (or the header) and its #n text.
    // Swipe (at most 8, each must move the profile's #n) until that text is in the window; then tap the one hittable menu
    // button at exactly that frame. Never firstMatch, never the feed's copy.
    private func tapMenuOnProfile(_ app: XCUIApplication, forPost n: Int) {
        let window = windowFrame(app)
        var swipes = 0
        var found = profilePost(app, n)
        while !inside(found.post, window.insetBy(dx: 0, dy: 100)) {
            require(swipes < 8, "post #\(n) not in view on the profile after 8 swipes (y \(found.post.minY))")
            let y = found.post.minY
            app.webViews.firstMatch.swipeUp(velocity: .slow)
            swipes += 1
            settle(0.8)
            found = profilePost(app, n)
            require(abs(found.post.minY - y) > 1, "swipe \(swipes) did not move the profile's post #\(n)")
        }
        openMenu(app, frame: found.menu, "\(phase), profile post #\(n)", backs: 1) { self.profilePost(app, n).menu }
    }

    // Frames of the profile's post #n text and of its menu button, found by page order as described above.
    private func profilePost(_ app: XCUIApplication, _ n: Int) -> (post: CGRect, menu: CGRect) {
        let items = pageItems(app)
        let backs = items.indices.filter { items[$0].elementType == .button && items[$0].label == l!.back }
        require(backs.count == 1, "expected one \(l!.back) button (the profile header), found \(backs.count)")
        let back = backs[0]
        let posts = items.indices.filter { items[$0].elementType == .staticText && items[$0].label.hasPrefix("#\(n) ") }
        let feedCopies = posts.filter { $0 < back }, profileCopies = posts.filter { $0 > back }
        require(feedCopies.count == 1 && profileCopies.count == 1,
                "expected post #\(n) once in the feed and once on the profile, found \(feedCopies.count) and \(profileCopies.count)")
        let at = profileCopies[0]
        let isPost: (XCUIElementSnapshot) -> Bool = { $0.elementType == .staticText && $0.label.range(of: "^#[0-9]+ ", options: .regularExpression) != nil }
        let start = max(back + 1, (items[(back + 1)..<at].lastIndex(where: isPost) ?? back) + 1)
        let menus = items[start..<at].filter { $0.elementType == .button && $0.label == l!.menuAria }
        require(menus.count == 1, "expected one menu button for the profile's post #\(n), found \(menus.count)")
        return (items[at].frame, menus[0].frame)
    }

    // Every element under the page root, in page order.
    private func pageItems(_ app: XCUIApplication) -> [XCUIElementSnapshot] {
        let roots = app.otherElements.matching(NSPredicate(format: "label == %@", l!.page))
        require(roots.count == 1, "one page root")
        guard let root = try? roots.element(boundBy: 0).snapshot() else { require(false, "no snapshot of the page"); return [] }
        var items: [XCUIElementSnapshot] = []
        func walk(_ node: XCUIElementSnapshot) { for child in node.children { items.append(child); walk(child) } }
        walk(root)
        return items
    }

    private func tapAuthor(_ app: XCUIApplication, forPost n: Int, name: String) {
        let frame = frameBeforePost(app, n) { $0.elementType == .button && $0.label.contains(name) }
        let q = app.buttons.matching(contains(name)).allElementsBoundByIndex.filter { $0.isHittable && near($0.frame, frame) }
        require(q.count == 1, "expected one author button of post #\(n), found \(q.count)")
        q[0].tap()
        settle(1.0)
    }

    private func frameBeforePost(_ app: XCUIApplication, _ n: Int, _ match: (XCUIElementSnapshot) -> Bool) -> CGRect {
        let roots = app.otherElements.matching(NSPredicate(format: "label == %@", l!.page))
        require(roots.count == 1, "one page root")
        guard let root = try? roots.element(boundBy: 0).snapshot() else { require(false, "no snapshot of the page"); return .zero }
        var items: [XCUIElementSnapshot] = []
        func walk(_ node: XCUIElementSnapshot) { for child in node.children { items.append(child); walk(child) } }
        walk(root)
        let isPost: (XCUIElementSnapshot) -> Bool = { $0.elementType == .staticText && $0.label.range(of: "^#[0-9]+ ", options: .regularExpression) != nil }
        let at = items.indices.filter { items[$0].elementType == .staticText && items[$0].label.hasPrefix("#\(n) ") }
        require(at.count == 1, "expected post #\(n) once in the page, found \(at.count)")
        let start = (items[..<at[0]].lastIndex(where: isPost) ?? -1) + 1
        let hits = items[start..<at[0]].filter(match)
        require(hits.count == 1, "expected one matching button for post #\(n), found \(hits.count)")
        return hits[0].frame
    }

    private func tapButton(_ app: XCUIApplication, label: String, frame: CGRect) {
        let q = app.buttons.matching(NSPredicate(format: "label == %@", label)).allElementsBoundByIndex.filter { $0.isHittable && near($0.frame, frame) }
        require(q.count == 1, "expected one visible \(label) at \(frame), found \(q.count)")
        q[0].tap()
    }

    // Scroll until the one button with this label is hittable and lies wholly between the status bar (top 60 pt) and the top
    // of the fixed bottom navigation, so its centre (where XCUITest taps) cannot land on a tab. Run 48542258291 stopped here
    // with the old fixed margin (maxY <= window - 120 = 836): at the end of the page the button was at y 813-853, fully above
    // the navigation bar (top 867), and the page could not scroll further.
    private func scrollToButton(_ app: XCUIApplication, _ label: String) -> XCUIElement {
        let q = app.buttons.matching(NSPredicate(format: "label == %@", label))
        require(q.firstMatch.waitForExistence(timeout: wait) && q.count == 1, "one \(label) button")
        let b = q.element(boundBy: 0)
        let window = windowFrame(app)
        let navTop = navigationTop(app, window)
        var swipes = 0
        while !(b.isHittable && b.frame.minY >= window.minY + 60 && b.frame.maxY <= navTop) {
            require(swipes < 8, "\(label) not in view above the navigation (top \(navTop)) after 8 swipes, at \(b.frame)")
            let y = b.frame.minY
            app.webViews.firstMatch.swipeUp(velocity: .slow)
            swipes += 1
            settle(0.8)
            require(abs(b.frame.minY - y) > 1, "swipe \(swipes) did not move \(label) (at \(b.frame), navigation top \(navTop))")
        }
        return b
    }

    // Top of the fixed bottom navigation, read from the page: the one element that directly holds the profile tab button
    // (labelled as a tab, isTabLabel, inside the window's bottom 140 pt, as openTab; post authors' "…のプロフィール" buttons
    // are not tab labels even when they lie behind the bar, as in run 48924058502); it must sit on the bottom edge, be centred
    // and hold the tabs (see below). No candidate or more than one stops the test. Its top is the highest of its own frame and its children's (the raised "+" button). The landmark's name ("navigation") is not used, as WebKit
    // may localise it. If the bar cannot be found this way the test stops; there is no fixed-margin fallback.
    private func navigationTop(_ app: XCUIApplication, _ window: CGRect) -> CGFloat {
        let roots = app.otherElements.matching(NSPredicate(format: "label == %@", l!.page))
        require(roots.count == 1, "one page root")
        guard let root = try? roots.element(boundBy: 0).snapshot() else { require(false, "no snapshot of the page"); return window.minY }
        var bars: [XCUIElementSnapshot] = []
        func walk(_ node: XCUIElementSnapshot) {
            for child in node.children {
                if child.elementType == .button && isTabLabel(child.label, l!.profileTab) && child.frame.minY >= window.maxY - 140
                    && inside(child.frame, window) { bars.append(node) }
                walk(child)
            }
        }
        walk(root)
        require(bars.count == 1, "expected one bar holding the \(l!.profileTab) tab, found \(bars.count)")
        let bar = bars[0].frame
        // Not "full width": on iPad the app is a centred column, and run 48548034386 showed its bar at (256, 1287, 520, 89) in a
        // 1032-wide window. What the stop condition needs is the bar's top, so the bar must be on the bottom edge, inside the
        // window, at most 200 pt tall, and hold all the tabs (at least 4 buttons of its own), so a small wrapper around one tab
        // (whose top would be lower than the real bar's) is not taken for it. The button must still end above the bar's top
        // whatever its x, which is stricter than needing to clear the bar's width.
        let tabs = bars[0].children.filter { $0.elementType == .button }.count
        require(inside(bar, window) && abs(bar.maxY - window.maxY) <= 1 && bar.height <= 200 && tabs >= 4 && abs(bar.midX - window.midX) <= 1,
                "the bar holding the \(l!.profileTab) tab is not a centred bar on the bottom edge with the tabs: \(bar), \(tabs) buttons")
        return bars[0].children.reduce(bar.minY) { min($0, $1.frame.minY) }
    }

    // One visible button with this label (exact or contained); zero or several stop the test.
    private func button(_ app: XCUIApplication, _ label: String, exact: Bool) -> XCUIElement {
        let q = app.buttons.matching(exact ? NSPredicate(format: "label == %@", label) : contains(label))
        require(q.firstMatch.waitForExistence(timeout: wait), "button \(label)")
        settle(0.3)
        let hits = q.allElementsBoundByIndex.filter { $0.isHittable }
        require(hits.count == 1, "expected one visible button \(label), found \(hits.count)")
        return hits[0]
    }

    // MARK: helpers

    private func markerElement(_ app: XCUIApplication) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "yt-mock ")).firstMatch
    }

    // Right after each flow: this launch's refused-write count must be 0. A write fails either build; it is never treated as a
    // side effect of zoom (evaluate.cjs requires every writes* check and noWrites).
    private func checkWrites(_ app: XCUIApplication, _ flow: String) {
        let n = markerWrites(app)
        check("writes\(flow)", n == 0, "refused writes in this launch after \(flow): \(n)")
    }

    private func markerWrites(_ app: XCUIApplication) -> Int {
        let q = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "yt-mock "))
        require(q.count == 1, "one stand-in marker")
        let label = q.element(boundBy: 0).label
        guard let r = label.range(of: "writes=[0-9]+$", options: .regularExpression), let n = Int(label[r].dropFirst(7)) else {
            require(false, "stand-in marker without a count: \(label)"); return -1
        }
        return n
    }

    private func windowFrame(_ app: XCUIApplication) -> CGRect {
        let windows = app.windows.containing(.webView, identifier: nil)
        require(windows.count == 1, "expected one window with the web view")
        let f = windows.element(boundBy: 0).frame
        require(f.width.isFinite && f.height.isFinite && !f.isEmpty, "window frame unusable: \(f)")
        return f
    }

    private func contains(_ label: String) -> NSPredicate { NSPredicate(format: "label CONTAINS %@", label) }
    // A bottom-navigation tab's label: exactly one icon, one space and the tab's name ("👤 プロフ", "💬 Community"), as in every
    // saved tree of the fix and old builds. Run 48924058502 (old build, iPhone, Japanese) showed why "contains" is not enough:
    // the post author's button "テスト2 Testさんのプロフィール" at y 901 (behind the bar, still in the accessibility tree) also
    // contains "プロフ", sits in the window's bottom 140 pt, and made a second bar candidate.
    private func isTabLabel(_ label: String, _ name: String) -> Bool {
        let parts = label.split(separator: " ", omittingEmptySubsequences: false)
        return parts.count == 2 && !parts[0].isEmpty && parts[0].count == 1 && String(parts[1]) == name
    }
    private func inside(_ r: CGRect, _ window: CGRect) -> Bool { !r.isEmpty && window.insetBy(dx: -1, dy: -1).contains(r) }
    private func near(_ a: CGRect, _ b: CGRect) -> Bool { abs(a.minX - b.minX) <= 1 && abs(a.minY - b.minY) <= 1 && abs(a.width - b.width) <= 1 && abs(a.height - b.height) <= 1 }

    private func gone(_ q: XCUIElementQuery) -> Bool { q.count == 0 || waitUntil(4) { q.count == 0 } }

    private func waitUntil(_ seconds: TimeInterval, _ cond: @escaping () -> Bool) -> Bool {
        let end = Date().addingTimeInterval(seconds)
        while Date() < end {
            if cond() { return true }
            settle(0.25)
        }
        return cond()
    }

    private func settle(_ seconds: TimeInterval) {
        _ = XCTWaiter.wait(for: [expectation(description: "settle")], timeout: seconds)
    }

    private func require(_ ok: Bool, _ message: String) {
        if !ok { XCTFail("[\(phase)] \(message)") }
    }

    private func check(_ id: String, _ ok: Bool, _ detail: String) {
        checks.append(["id": id, "ok": ok, "phase": phase, "detail": detail])
    }

    private func attachScreen(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }

    private func saveResult(completed: Bool) {
        if saved { return }
        saved = true
        var result = meta
        result["completed"] = completed
        result["checks"] = checks
        result["zoom"] = zoom
        result["schema"] = "yurutore-keyboard-check-1"
        let data = (try? JSONSerialization.data(withJSONObject: result, options: [.sortedKeys, .prettyPrinted])) ?? Data("{\"schema\":\"unserializable\"}".utf8)
        let a = XCTAttachment(data: data, uniformTypeIdentifier: "public.json")
        a.name = "keyboard-check-result"
        a.lifetime = .keepAlways
        add(a)
    }
}
