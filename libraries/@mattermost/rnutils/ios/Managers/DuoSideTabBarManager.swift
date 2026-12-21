import UIKit

/// Native Liquid Glass vertical tab capsule for iPhone Duo side-bar poses.
@objc public final class DuoSideTabBarManager: NSObject {
    @objc public static let shared = DuoSideTabBarManager()

    private weak var hostWindow: UIWindow?
    private var barView: DuoSideTabBarView?
    weak var delegate: RNUtilsDelegate?

  private override init() {
        super.init()
    }

    @objc public func refreshLayoutIfNeeded() {
        DispatchQueue.main.async { [weak self] in
            self?.barView?.setNeedsLayout()
            self?.barView?.layoutIfNeeded()
        }
    }

    @objc public func update(from config: NSDictionary) {
        DispatchQueue.main.async { [weak self] in
            self?.apply(config)
        }
    }

    private func apply(_ config: NSDictionary) {
        let visible = (config["visible"] as? Bool) ?? false
        let selectedIndex = (config["selectedIndex"] as? Int) ?? 0
        let accentHex = config["accentColor"] as? String ?? "#166de0"
        let mutedHex = config["mutedColor"] as? String ?? "#3D3C40"
        let badgeValues = config["badges"] as? [Int] ?? []

        guard visible else {
            barView?.removeFromSuperview()
            barView = nil
            hostWindow = nil
            return
        }

        guard let window = UIApplication.shared.delegate?.window ?? nil else {
            return
        }
        hostWindow = window

        let bar: DuoSideTabBarView
        if let existing = barView, existing.window === window {
            bar = existing
        } else {
            barView?.removeFromSuperview()
            bar = DuoSideTabBarView()
            bar.onSelect = { [weak self] index in
                self?.delegate?.sendEvent(name: "DuoSideTabBarPressed", result: ["index": index])
            }
            window.addSubview(bar)
            barView = bar
        }

        bar.apply(
            selectedIndex: selectedIndex,
            accentColor: UIColor.fromHex(accentHex) ?? .systemBlue,
            mutedColor: UIColor.fromHex(mutedHex) ?? .secondaryLabel,
            badges: badgeValues
        )
        bar.setNeedsLayout()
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