import XCTest

// Store screenshots of the installed Yurutore Club build (club.yurutore.app), driven the way a person uses it:
// the app's own button labels, ordinary taps on the one visible match, no script injection, no coordinate taps.
// Only the trial (no account, data on the device) is used. Any missing or ambiguous step fails the test; nothing is retried
// or faked. Screenshots are kept as attachments of the result bundle and exported by the workflow.
final class StoreCaptureUITests: XCTestCase {
    private let appBundleID = "club.yurutore.app"
    private let wait: TimeInterval = 30

    private struct Labels {
        let language, trial, walking, weekly, next, start, roomVisit, record, running, submit, goHome, peek, roomBack: String
        init(_ lang: String) {
            // Copied from the strings table of app.js at 68c197c (ja: lines 248-328, en: 538-618; activities 747, 2485, 2489).
            if lang == "ja" {
                language = "日本語"; trial = "まずは体験してみる"; walking = "ウォーキング"; weekly = "週1〜2回"; next = "次へ進む"
                start = "はじめる"; roomVisit = "お部屋に遊びに行く"; record = "＋"; running = "ランニング"; submit = "報告する ✓"
                goHome = "ホームへ戻る"; peek = "部屋を見てみる！"; roomBack = "← ホームへ戻る"
            } else {
                language = "English"; trial = "Just look around first"; walking = "Walking"; weekly = "Once or twice a week"; next = "Continue"
                start = "Start"; roomVisit = "Visit Panjiro's room"; record = "＋"; running = "Running"; submit = "Log it ✓"
                goHome = "Back to home"; peek = "Take a look inside"; roomBack = "← Back to home"
            }
        }
    }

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

        // Screen 1: the activity record sheet with an activity chosen (no note, no photo).
        tap(app, l.record, exact: true)
        tap(app, l.running, exact: false)
        XCTAssertTrue(find(app, l.submit, exact: true).waitForExistence(timeout: wait), "record sheet")
        settle()
        shoot("\(device)-\(lang)-1-record")

        // Save, leave the praise screen by its own button, open the room. Furniture notices are closed with their own button.
        tap(app, l.submit, exact: true)
        tap(app, l.goHome, exact: true)
        tap(app, l.roomVisit, exact: false)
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

    // Lets the last animation finish before a screenshot; it does not replace any check above.
    private func settle() {
        _ = XCTWaiter.wait(for: [expectation(description: "settle")], timeout: 2)
    }

    private func shoot(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }
}
