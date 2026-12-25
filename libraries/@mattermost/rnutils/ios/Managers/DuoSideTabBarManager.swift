import UIKit

/// Installs the system tab bar controller as the window root.
/// UIKit owns the Liquid Glass dock and chooses the edge.
@objc public final class DuoSideTabBarManager: NSObject {
    @objc public static let shared = DuoSideTabBarManager()

    private var dock: DuoDockController?
    weak var delegate: RNUtilsDelegate?

    private override init() {
        super.init()
    }

    @objc public func refreshLayoutIfNeeded() {
        DispatchQueue.main.async { [weak self] in
            self?.dock?.view.setNeedsLayout()
        }
    }

    func update(visible: Bool, selectedIndex: Int, accentHex: String, mutedHex: String, badgeValues: [Int]) {
        DispatchQueue.main.async { [weak self] in
            self?.apply(
                visible: visible,
                selectedIndex: selectedIndex,
                accentHex: accentHex,
                mutedHex: mutedHex,
                badgeValues: badgeValues
            )
        }
    }

    private func apply(visible: Bool, selectedIndex: Int, accentHex: String, mutedHex: String, badgeValues: [Int]) {
        guard visible else {
            removeDockIfNeeded()
            return
        }
        guard let dock = ensureDock() else {
            return
        }
        if #available(iOS 18.0, *) {
            dock.setTabBarHidden(false, animated: false)
        }
        dock.update(
            selectedIndex: selectedIndex,
            accent: UIColor.fromHex(accentHex) ?? .systemBlue,
            muted: UIColor.fromHex(mutedHex) ?? .secondaryLabel,
            badges: badgeValues
        )
    }

    private func removeDockIfNeeded() {
        guard let dock else {
            return
        }
        guard let window = Self.keyWindow() else {
            self.dock = nil
            return
        }
        let content = dock.unwrapContent()
        if window.rootViewController === dock {
            window.rootViewController = content
        }
        self.dock = nil
    }

    private static func keyWindow() -> UIWindow? {
        if let window = UIApplication.shared.delegate?.window ?? nil {
            return window
        }
        return UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap(\.windows)
            .first { $0.isKeyWindow }
    }

    private func ensureDock() -> DuoDockController? {
        if let dock {
            return dock
        }
        guard let window = Self.keyWindow(),
              let root = window.rootViewController,
              !(root is DuoDockController) else {
            return dock
        }
        let created = DuoDockController(content: root)
        created.onSelect = { [weak self] index in
            self?.delegate?.sendEvent(name: "DuoSideTabBarPressed", result: ["index": index])
        }
        window.rootViewController = created
        created.installSystemDockIfNeeded()
        dock = created
        return created
    }
}

private extension UIColor {
    static func fromHex(_ hex: String) -> UIColor? {
        var cleaned = hex.trimmingCharacters(in: .whitespacesAndNewlines)
        if cleaned.hasPrefix("#") {
            cleaned.removeFirst()
        }
        guard cleaned.count == 6, let value = UInt64(cleaned, radix: 16) else {
            return nil
        }
        let r = CGFloat((value >> 16) & 0xFF) / 255.0
        let g = CGFloat((value >> 8) & 0xFF) / 255.0
        let b = CGFloat(value & 0xFF) / 255.0
        return UIColor(red: r, green: g, blue: b, alpha: 1)
    }
}
