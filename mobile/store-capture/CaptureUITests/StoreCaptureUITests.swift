import XCTest

// Store screenshots of the installed Yurutore Club build (club.yurutore.app), driven the way a person uses it:
// the app's own button labels, ordinary taps on the one visible match, no script injection, no coordinate taps.
// Only the trial (no account, data on the device) is used. Any missing or ambiguous step fails the test; nothing is retried
// or faked. Screenshots are kept as attachments of the result bundle and exported by the workflow.
final class StoreCaptureUITests: XCTestCase {
    private let appBundleID = "club.yurutore.app"
    private let wait: TimeInterval = 30

    private struct Labels {
        let language, trial, walking, weekly, next, start, roomVisit, record, running, submit, peek, roomBack, page: String
        init(_ lang: String) {
            // Copied from the strings table of app.js at 68c197c, unchanged in 73dfaaf and 52d60cf (ja: lines 248-328, en: 538-618; activities 747, 2485, 2489).
            if lang == "ja" {
                language = "日本語"; trial = "まずは体験してみる"; walking = "ウォーキング"; weekly = "週1〜2回"; next = "次へ進む"
                start = "はじめる"; roomVisit = "お部屋に遊びに行く"; record = "＋"; running = "ランニング"; submit = "報告する ✓"
                peek = "部屋を見てみる！"; roomBack = "← ホームへ戻る"
                page = "ゆるトレ倶楽部"   // brand.name, line 249: the page title, which WebKit gives the page root as its label
            } else {
                language = "English"; trial = "Just look around first"; walking = "Walking"; weekly = "Once or twice a week"; next = "Continue"
                start = "Start"; roomVisit = "Visit Panjiro's room"; record = "＋"; running = "Running"; submit = "Log it ✓"
                peek = "Take a look inside"; roomBack = "← Back to home"
                page = "Yurutore Club"    // brand.name, line 539
            }
        }
    }

    private var app: XCUIApplication?
    private var pageLabel: String?
    private var dumped = false

    override func setUpWithError() throws {
        continueAfterFailure = false
    }

    // At the first failure, keep what the app showed: a screenshot and the accessibility tree the test searched
    // (run 47540330822 failed with neither). Both are attachments of the result bundle; trial screens with fictional data only.
    override func record(_ issue: XCTIssue) {
        if !dumped, let app = app {
            dumped = true
            let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
            shot.name = "failure-screen"
            shot.lifetime = .keepAlways
            add(shot)
            let tree = XCTAttachment(string: app.debugDescription)
            tree.name = "failure-accessibility-tree"
            tree.lifetime = .keepAlways
            add(tree)
        }
        super.record(issue)
    }

    func testCaptureTrialScreens() throws {
        let env = ProcessInfo.processInfo.environment
        let lang = try XCTUnwrap(env["CAPTURE_LANG"], "CAPTURE_LANG is not set")
        let device = try XCTUnwrap(env["CAPTURE_DEVICE"], "CAPTURE_DEVICE is not set")
        XCTAssertTrue(lang == "ja" || lang == "en", "CAPTURE_LANG must be ja or en")
        let l = Labels(lang)
        let app = XCUIApplication(bundleIdentifier: appBundleID)
        self.app = app
        pageLabel = l.page
        app.launch()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: wait), "the app did not start")

        // Welcome: choose the language with the app's own switch, then the trial (two screens, same label).
        tap(app, l.language, exact: true)
        tap(app, l.trial, exact: true)
        tap(app, l.trial, exact: true)
        // First-run questions with fictional answers.
        tap(app, l.walking, exact: false)
        tap(app, l.weekly, exact: false)
        tap(app, l.next, exact: true)
        let name = app.textFields.firstMatch
        XCTAssertTrue(name.waitForExistence(timeout: wait), "nickname field")
        name.tap()
        name.typeText("Panda")
        tap(app, l.start, exact: true)
        XCTAssertTrue(find(app, l.roomVisit, exact: false).waitForExistence(timeout: wait), "trial home")

        // Screen 2: the panda room, opened from the trial home. Furniture notices are closed with their own button.
        // The record is not saved: after saving, the app shows the praise screen, whose whole area is one element with
        // role="button" (app.js 8551, "tap to continue"), and its own "back to home" button was not found by run 47540330822
        // (most likely hidden inside that element). The test does not force its way out of it, so it no longer saves.
        tapAfterScrolling(app, l.roomVisit, exact: false)
        var notices = 0
        while find(app, l.peek, exact: true).waitForExistence(timeout: 5) {
            notices += 1
            XCTAssertLessThanOrEqual(notices, 5, "more furniture notices than expected")
            tap(app, l.peek, exact: true)
        }
        XCTAssertTrue(find(app, l.roomBack, exact: true).waitForExistence(timeout: wait), "panda room")
        settle()
        shoot("\(device)-\(lang)-2-room")
        add(XCTAttachment(string: "furniture notices closed: \(notices)"))
        tap(app, l.roomBack, exact: true)
        XCTAssertTrue(find(app, l.roomVisit, exact: false).waitForExistence(timeout: wait), "back on the trial home")

        // Screen 1 (taken last, so nothing has to be closed): the record sheet with an activity chosen (no note, no photo).
        tap(app, l.record, exact: true)
        tap(app, l.running, exact: false)
        XCTAssertTrue(find(app, l.submit, exact: true).waitForExistence(timeout: wait), "record sheet")
        settle()
        shoot("\(device)-\(lang)-1-record")
    }

    // One hittable element with this label; zero or several is a failure, not a guess.
    private func find(_ app: XCUIApplication, _ label: String, exact: Bool) -> XCUIElement {
        let predicate = exact ? NSPredicate(format: "label == %@", label) : NSPredicate(format: "label CONTAINS %@", label)
        return app.descendants(matching: .any).matching(predicate).firstMatch
    }

    private func tap(_ app: XCUIApplication, _ label: String, exact: Bool) {
        let predicate = exact ? NSPredicate(format: "label == %@", label) : NSPredicate(format: "label CONTAINS %@", label)
        let all = app.buttons.matching(predicate)
        XCTAssertTrue(all.firstMatch.waitForExistence(timeout: wait), "button not found: \(label)")
        let hittable = all.allElementsBoundByIndex.filter { $0.isHittable }
        XCTAssertEqual(hittable.count, 1, "expected one visible button: \(label)")
        hittable[0].tap()
    }

    // The trial home scrolls inside the app's own element .screen (overflow-y:auto; index.html 80), which is not exposed as
    // a scroll view; the web view's own scroll bars (run 47542549931: vertical 100%) belong to the zoomed page, not to it.
    // A slow upward swipe on the web view scrolls .screen (the room picture in it only scrolls sideways and lets vertical
    // pans through: touch-action pan-x pan-y, index.html 1295-1301). Exactly one button must match; each swipe must move it
    // up; at most 4 swipes. No change, ambiguity or the limit fail. Then the usual one-visible-button tap.
    private func tapAfterScrolling(_ app: XCUIApplication, _ label: String, exact: Bool) {
        let maxSwipes = 4
        let predicate = exact ? NSPredicate(format: "label == %@", label) : NSPredicate(format: "label CONTAINS %@", label)
        let all = app.buttons.matching(predicate)
        XCTAssertTrue(all.firstMatch.waitForExistence(timeout: wait), "button not found: \(label)")
        XCTAssertEqual(all.count, 1, "expected one button: \(label)")
        let target = all.element(boundBy: 0)
        let surface = app.webViews.firstMatch
        var swipes = 0
        while !target.isHittable {
            XCTAssertLessThan(swipes, maxSwipes, "not visible after \(maxSwipes) swipes: \(label)")
            let before = target.frame.minY
            surface.swipeUp(velocity: .slow)
            swipes += 1
            settle()
            let after = target.frame.minY
            XCTAssertLessThan(after, before - 1, "swipe \(swipes) did not move \(label) (y \(before) -> \(after))")
        }
        add(XCTAttachment(string: "swipes before \(label): \(swipes)"))
        tap(app, label, exact: exact)
    }

    // 68c197c: the nickname field had font-size 14px (index.html 147), so iOS zoomed the page by 16/14 when it got focus,
    // and Capacitor 8.5.3 turns pinch zoom off, so the zoom stayed (run 47542549931: page 503 pt wide in a 440 pt window,
    // cut off at the right). The candidate 73dfaaf sets those fields to 16px; this check stays and is how the simulator run
    // confirms it. Images of a zoomed page would not show the app as laid out; stop instead of taking them.
    // The page root is found by its own label, not by position: in run 47625213243 "otherElements.firstMatch" was the web
    // view's 30 pt vertical scroll bar. The page root is the one element of type Other labelled with the page title
    // (ja "ゆるトレ倶楽部", en "Yurutore Club"); scroll bars, pictures and the app's inner 520 pt column carry other labels
    // or none. Its width is that of the laid-out page: 503 pt when zoomed in a 440 pt window (run 47542549931), 440 pt
    // when not (run 47625213243). It is compared with the one window that holds the web view. Zero or several matches,
    // an empty frame or a non-finite size fail.
    private func assertNotZoomed(_ app: XCUIApplication, _ name: String) {
        guard let label = pageLabel else { XCTFail("no page label before \(name)"); return }
        let windows = app.windows.containing(.webView, identifier: nil)
        XCTAssertEqual(windows.count, 1, "expected one window with the web view before \(name)")
        let roots = app.otherElements.matching(NSPredicate(format: "label == %@", label))
        XCTAssertEqual(roots.count, 1, "expected one page root labelled \(label) before \(name)")
        let window = windows.element(boundBy: 0).frame
        let page = roots.element(boundBy: 0).frame
        for (what, r) in [("window", window), ("page root", page)] {
            XCTAssertTrue(r.width.isFinite && r.height.isFinite && !r.isEmpty, "\(what) frame unusable before \(name): \(r)")
        }
        XCTAssertEqual(page.width, window.width, accuracy: 1,
                       "page zoomed before \(name): \(page.width) pt wide in a \(window.width) pt window")
    }

    // Lets the last animation finish before a screenshot; it does not replace any check above.
    private func settle() {
        _ = XCTWaiter.wait(for: [expectation(description: "settle")], timeout: 2)
    }

    private func shoot(_ name: String) {
        guard let app = app else { XCTFail("no app before \(name)"); return }
        assertNotZoomed(app, name)
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }
}
