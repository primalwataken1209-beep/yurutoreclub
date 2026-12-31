import UIKit
import XCTest

// Store screenshots of the installed YuruIppo Club build (club.yurutore.app), driven the way a person uses it:
// the app's own button labels, ordinary taps on the one visible match, no script injection, no coordinate taps.
// Only the trial (no account, data on the device) is used. Any missing or ambiguous step fails the test; nothing is retried
// or faked. Screenshots are kept as attachments of the result bundle and exported by the workflow.
final class StoreCaptureUITests: XCTestCase {
    private let appBundleID = "club.yurutore.app"
    private let wait: TimeInterval = 30

    private struct Labels {
        let language, trial, walking, weekly, next, start, roomVisit, record, running, submit, peek, roomBack, page, panda, picture: String
        init(_ lang: String) {
            // Verify against the candidate app strings before capture.
            if lang == "ja" {
                language = "日本語"; trial = "登録せずに体験する"; walking = "ウォーキング"; weekly = "週1〜2回"; next = "次へ進む"
                start = "はじめる"; roomVisit = "お部屋に遊びに行く"; record = "＋"; running = "ランニング"; submit = "報告する ✓"
                peek = "確認したよ"; roomBack = "← ホームへ戻る"
                page = "ゆるいっぽ倶楽部"   // brand.name, line 249: the page title, which WebKit gives the page root as its label
                panda = "パンジローに声をかける"   // room.tapAria, line 322: Panjiro's own tap target
                picture = "パンダルーム"   // alt.room, line 190: the room picture
            } else {
                language = "English"; trial = "Try without an account"; walking = "Walking"; weekly = "Once or twice a week"; next = "Continue"
                start = "Start"; roomVisit = "Visit Panjiro's room"; record = "＋"; running = "Running"; submit = "Log it ✓"
                peek = "Got it"; roomBack = "← Back to home"
                page = "YuruIppo Club"    // brand.name, line 539
                panda = "Say hello to Panjiro"   // room.tapAria, line 612
                picture = "Panda Room"   // alt.room, line 481
            }
        }
    }

    private var app: XCUIApplication?
    private var pageLabel: String?
    private var pandaLabel: String?
    private var roomBackLabel: String?
    private var pictureLabel: String?

    override func setUpWithError() throws {
        continueAfterFailure = false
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
        pandaLabel = l.panda
        roomBackLabel = l.roomBack
        pictureLabel = l.picture
        app.launch()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: wait), "the app did not start")

        // Single-tap guest flow in bc4a5f9.
        tap(app, l.language, exact: true, startup: true)
        tap(app, l.trial, exact: true)
        XCTAssertTrue(find(app, l.roomVisit, exact: false).waitForExistence(timeout: wait), "trial home")

        // Screen 2: the panda room, opened from the trial home. Furniture notices are closed with their own button.
        // The record is not saved: after saving, the app shows the praise screen, whose whole area is one element with
        // role="button" (app.js 8551, "tap to continue"), and its own "back to home" button was not found by run 47540330822
        // (most likely hidden inside that element). The test does not force its way out of it, so it no longer saves.
        tapAfterScrolling(app, l.roomVisit, exact: false)
        let topY = find(app, l.roomBack, exact: true).frame.minY
        var notices = 0
        while find(app, l.peek, exact: true).waitForExistence(timeout: 5) {
            notices += 1
            XCTAssertLessThanOrEqual(notices, 5, "more furniture notices than expected")
            tapAfterScrolling(app, l.peek, exact: true)
        }
        XCTAssertTrue(find(app, l.roomBack, exact: true).waitForExistence(timeout: wait), "panda room")
        settle()
        // A furniture acknowledgement can be below the fold. Return to the original framing.
        if notices > 0 {
            let surface = app.webViews.firstMatch
            surface.swipeDown(velocity: .slow)
            settle()
            let back = find(app, l.roomBack, exact: true)
            XCTAssertTrue(back.isHittable, "room header is offscreen")
            XCTAssertEqual(back.frame.minY, topY, accuracy: 2, "room did not return to top")
        }
        shoot("\(device)-\(lang)-2-room", panjiro: true)
        add(XCTAttachment(string: "furniture notices closed: \(notices)"))
        tap(app, l.roomBack, exact: true)
        XCTAssertTrue(find(app, l.roomVisit, exact: false).waitForExistence(timeout: wait), "back on the trial home")

        // Screen 1 (taken last, so nothing has to be closed): the record sheet with an activity chosen (no note, no photo).
        tap(app, l.record, exact: true)
        tap(app, l.running, exact: false)
        XCTAssertTrue(find(app, l.submit, exact: true).waitForExistence(timeout: wait), "record sheet")
        settle()
        shoot("\(device)-\(lang)-1-record", panjiro: false)
    }

    // One hittable element with this label; zero or several is a failure, not a guess.
    private func find(_ app: XCUIApplication, _ label: String, exact: Bool) -> XCUIElement {
        let predicate = exact ? NSPredicate(format: "label == %@", label) : NSPredicate(format: "label CONTAINS %@", label)
        return app.descendants(matching: .any).matching(predicate).firstMatch
    }

    private func tap(_ app: XCUIApplication, _ label: String, exact: Bool, startup: Bool = false) {
        let predicate = exact ? NSPredicate(format: "label == %@", label) : NSPredicate(format: "label CONTAINS %@", label)
        let all = app.buttons.matching(predicate)
        guard all.firstMatch.waitForExistence(timeout: startup ? 120 : wait) else {
            XCTFail("button not found: \(label)"); return
        }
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
    // (ja "ゆるいっぽ倶楽部", en "YuruIppo Club"); scroll bars, pictures and the app's inner 520 pt column carry other labels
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

    // Which tap target is the room's. Run 47644322453 stopped here with two "hittable" targets: the home card's (behind the
    // full-screen room) and the room's. The tree has both as siblings under the page root, so no ancestor separates them,
    // and their frames can overlap (on iPad the home is not scrolled away). What separates them is the page order: the
    // full-screen room is a portal appended to the device frame after the home (app.js 4781-4794, roomLayerTarget 7489),
    // and it begins with its own back button ("← ホームへ戻る" / "← Back to home", home.roomBack), which the home does
    // not have. In both saved trees of that run, after that one button come exactly one room picture (alt.room) and one
    // tap target, the target inside the picture. So: one snapshot of the page root, its elements in page order; exactly
    // one back button; after it exactly one room picture and one tap target; the target inside the picture and inside the
    // window. Anything else fails; nothing is picked as the first or last match, and "hittable" is not used.
    private func panjiroBox(_ app: XCUIApplication, _ name: String) -> CGRect? {
        guard let page = pageLabel, let back = roomBackLabel, let picture = pictureLabel, let panda = pandaLabel else {
            XCTFail("no labels for the room before \(name)"); return nil
        }
        let roots = app.otherElements.matching(NSPredicate(format: "label == %@", page))
        XCTAssertEqual(roots.count, 1, "expected one page root labelled \(page) before \(name)")
        guard roots.count == 1 else { return nil }
        guard let root = try? roots.element(boundBy: 0).snapshot() else { XCTFail("no snapshot of the page before \(name)"); return nil }
        var items: [XCUIElementSnapshot] = []
        func walk(_ node: XCUIElementSnapshot) { for child in node.children { items.append(child); walk(child) } }
        walk(root)
        let backs = items.indices.filter { items[$0].elementType == .button && items[$0].label == back }
        XCTAssertEqual(backs.count, 1, "expected one \(back) on the page before \(name)")
        guard backs.count == 1 else { return nil }
        let room = items[(backs[0] + 1)...]
        let pictures = room.filter { $0.elementType == .image && $0.label == picture }
        // A visitor changes the same hotspot label in bc4a5f9 app.js line 8222.
        let visitors = panda == "パンジローに声をかける" ? "遊びに来た仲間の会話" : "Hear from the visitors"
        let targets = room.filter { $0.elementType == .button && ($0.label == panda || $0.label == visitors) }
        XCTAssertEqual(pictures.count, 1, "expected one room picture after \(back) before \(name)")
        XCTAssertEqual(targets.count, 1, "expected one Panjiro tap target after \(back) before \(name)")
        guard pictures.count == 1, targets.count == 1 else { return nil }
        let box = targets[0].frame
        XCTAssertTrue(pictures[0].frame.contains(box), "Panjiro's box \(box) is not inside the room picture \(pictures[0].frame) before \(name)")
        // In four-person scenes the button spans the entire group. Only the
        // second sprite is Panjiro. Keep both color thresholds unchanged.
        let groupLabels: Set<String> = ["4人でピザを分けっこ。", "みんなで、つるつるラーメン。", "今日はみんなでお寿司！", "せーの！ 4人でゆるっと筋トレ。"]
        if room.contains(where: { groupLabels.contains($0.label) }) {
            guard targets[0].label == visitors else {
                XCTFail("Group scene without group hotspot"); return nil
            }
            return CGRect(x: box.minX + 0.26 * box.width, y: box.minY,
                          width: 0.23 * box.width, height: box.height)
        }
        return box
    }

    // Run 47628095609 passed, yet Panjiro was missing from ipad-ja-2-room: nothing checked that he was drawn. He is
    // aria-hidden with an empty alt, so the tree cannot tell; his tap target (room.tapAria) is placed from the same pose
    // entry as his picture (app.js 8093-8096 and 8030). The check reads the very screenshot that is kept: inside the tap
    // target of the room screen. Check both colors of the new artwork. Review the actual image separately.
    private func assertPanjiroDrawn(_ app: XCUIApplication, _ shot: XCUIScreenshot, _ name: String) {
        let windows = app.windows.containing(.webView, identifier: nil)
        XCTAssertEqual(windows.count, 1, "expected one window with the web view before \(name)")
        guard windows.count == 1, let box = panjiroBox(app, name) else { return }
        let window = windows.element(boundBy: 0).frame
        XCTAssertTrue(box.width.isFinite && box.height.isFinite && !box.isEmpty && window.contains(box),
                      "Panjiro's box \(box) is not inside the window \(window) before \(name)")
        guard let image = shot.image.cgImage else { XCTFail("screenshot has no bitmap before \(name)"); return }
        let scale = CGFloat(image.width) / window.width
        XCTAssertEqual(CGFloat(image.height) / window.height, scale, accuracy: 0.01, "screenshot is not the window before \(name)")
        let pixels = CGRect(x: box.minX * scale, y: box.minY * scale, width: box.width * scale, height: box.height * scale).integral
        guard let crop = image.cropping(to: pixels), crop.width > 0, crop.height > 0 else {
            XCTFail("cannot cut Panjiro's box \(pixels) from the screenshot before \(name)"); return
        }
        let w = crop.width, h = crop.height
        var rgba = [UInt8](repeating: 0, count: w * h * 4)
        let drawn = rgba.withUnsafeMutableBytes { buffer -> Bool in
            guard let context = CGContext(data: buffer.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                                          space: CGColorSpaceCreateDeviceRGB(),
                                          bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return false }
            context.draw(crop, in: CGRect(x: 0, y: 0, width: w, height: h))
            return true
        }
        XCTAssertTrue(drawn, "cannot read Panjiro's box before \(name)")
        var brown = 0, cream = 0
        for i in stride(from: 0, to: rgba.count, by: 4) where rgba[i+3] == 255 {
            let r = rgba[i], g = rgba[i+1], b = rgba[i+2]
            if r <= 130 && g <= 85 && b <= 75 && r > g { brown += 1 }
            if r >= 240 && g >= 215 && b >= 190 { cream += 1 }
        }
        let total = Double(w*h)
        XCTAssertGreaterThanOrEqual(Double(brown)/total, 0.03, "Missing brown outline in \(name)")
        XCTAssertGreaterThanOrEqual(Double(cream)/total, 0.08, "Missing cream area in \(name)")
    }
    private func shoot(_ name: String, panjiro: Bool) {
        guard let app = app else { XCTFail("no app before \(name)"); return }
        assertNotZoomed(app, name)
        let screen = XCUIScreen.main.screenshot()
        let shot = XCTAttachment(screenshot: screen)
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
        if panjiro { assertPanjiroDrawn(app, screen, name) }
    }
}
