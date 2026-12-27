import XCTest
@testable import ZonacardsUI

final class GroupSelectionTests: XCTestCase {
    private let opts: [ZCOption<String>] = [
        ZCOption("pe-lim", label: "Lima", group: "Perú"), ZCOption("pe-cus", label: "Cusco", group: "Perú"),
        ZCOption("pe-x", label: "Cerrada", enabled: false, group: "Perú"),
        ZCOption("co-bog", label: "Bogotá", group: "Colombia"), ZCOption("sin", label: "Sin grupo"),
    ]

    func testOneButtonPerGroupCountingOnlyEnabledOptions() {
        let b = ZCGroupSelection.buttons(opts, selected: [])
        XCTAssertEqual(b.map { $0.name }, ["Perú", "Colombia"])
        XCTAssertEqual(b.map { $0.total }, [2, 1])
        XCTAssertTrue(b.allSatisfy { !$0.all })
    }

    func testMarkedWhenAllItsOptionsAreSelected() {
        XCTAssertEqual(ZCGroupSelection.buttons(opts, selected: ["pe-lim", "pe-cus"]).map { $0.all }, [true, false])
    }

    func testTogglingSelectsTheGroupAndThenClearsIt() {
        let on = ZCGroupSelection.toggle(opts, selected: ["co-bog"], group: "Perú")
        XCTAssertEqual(on, ["co-bog", "pe-lim", "pe-cus"])
        XCTAssertEqual(ZCGroupSelection.toggle(opts, selected: on, group: "Perú"), ["co-bog"])
    }

    func testNoButtonsWithOneGroupOrNone() {
        XCTAssertTrue(ZCGroupSelection.buttons(opts.filter { $0.group != "Colombia" }, selected: []).isEmpty)
        XCTAssertTrue(ZCGroupSelection.buttons([ZCOption(1, label: "a"), ZCOption(2, label: "b")], selected: []).isEmpty)
    }
}
