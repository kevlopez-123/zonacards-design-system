import XCTest
@testable import ZonacardsUI

final class SheetStackTests: XCTestCase {
    func testOpenPushBackAndClose() {
        let s = ZCSheetStack<String>()
        XCTAssertFalse(s.isOpen); XCTAssertNil(s.current)
        s.open("Evento")
        XCTAssertTrue(s.isOpen); XCTAssertEqual(s.current, "Evento"); XCTAssertNil(s.backTo()); XCTAssertEqual(s.depth, 1)
        s.push("Inscripción"); s.push("Pago")
        XCTAssertEqual(s.current, "Pago"); XCTAssertEqual(s.backTo(), "Inscripción"); XCTAssertEqual(s.depth, 3)
        XCTAssertEqual(s.all, ["Evento", "Inscripción", "Pago"])
        s.back(); XCTAssertEqual(s.current, "Inscripción"); XCTAssertEqual(s.backTo(), "Evento")
        s.back(); XCTAssertEqual(s.current, "Evento"); XCTAssertNil(s.backTo())
        s.back(); XCTAssertFalse(s.isOpen)
        s.back(); XCTAssertFalse(s.isOpen)
        s.open("A"); s.push("B"); s.close()
        XCTAssertFalse(s.isOpen); XCTAssertEqual(s.depth, 0)
    }

    func testOpenReplacesWhatWasThere() {
        let s = ZCSheetStack<Int>()
        s.open(1); s.push(2); s.open(3)
        XCTAssertEqual(s.all, [3])
    }
}
