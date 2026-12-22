import UIKit

/// Reads window traits and iOS 27.1+ reserved division regions for iPhone Duo layouts.
@objc public final class DuoLayoutManager: NSObject {
    private static func sizeClassName(_ sizeClass: UIUserInterfaceSizeClass) -> String {
        switch sizeClass {
        case .compact:
            return "compact"
        case .regular:
            return "regular"
        default:
            return "unspecified"
        }
    }


    private static func verticalBarEdgeName(_ traits: UITraitCollection) -> String {
        if #available(iOS 27.1, *) {
            switch traits.verticalBarEdge {
            case .leading:
                return "leading"
            case .trailing:
                return "trailing"
            default:
                return "unspecified"
            }
        }
        return "unspecified"
    }

    @objc public static func layoutPayload(for window: UIWindow?) -> [String: Any] {
        guard let window = window else {
            return emptyPayload()
        }

        let bounds = window.bounds
        let traits = window.traitCollection
        var payload: [String: Any] = [
            "width": bounds.width,
            "height": bounds.height,
            "horizontalSizeClass": sizeClassName(traits.horizontalSizeClass),
            "verticalSizeClass": sizeClassName(traits.verticalSizeClass),
            "hasDivisionCapability": false,
            "division": NSNull(),
            "verticalBarEdge": verticalBarEdgeName(traits),
        ]

        guard let rootView = window.rootViewController?.view else {
            return payload
        }

        let insets = rootView.safeAreaInsets
        payload["safeAreaInsets"] = [
            "top": insets.top,
            "left": insets.left,
            "bottom": insets.bottom,
            "right": insets.right,
        ]

        if #available(iOS 27.1, *) {
            payload.merge(divisionPayload(from: rootView)) { _, new in new }
            payload["occlusionRegions"] = occlusionRegionsPayload(from: rootView)
        } else {
            payload["occlusionRegions"] = []
        }

        return payload
    }

    @available(iOS 27.1, *)
    private static func divisionPayload(from view: UIView) -> [String: Any] {
        let inactive = view.reservedRegions(kind: .division, options: [.includeInactive])
        let hasCapability = !inactive.isEmpty

        guard let active = view.reservedRegions(kind: .division).first(where: { $0.isActive }) else {
            return [
                "hasDivisionCapability": hasCapability,
                "division": NSNull(),
            ]
        }

        let frame = active.frame
        return [
            "hasDivisionCapability": hasCapability,
            "division": [
                "x": frame.minX,
                "y": frame.minY,
                "width": frame.width,
                "height": frame.height,
                "isActive": active.isActive,
            ],
        ]
    }

    @available(iOS 27.1, *)
    private static func occlusionRegionsPayload(from view: UIView) -> [[String: Any]] {
        view.reservedRegions(kind: .occlusion)
            .filter { $0.isActive }
            .map { region in
                let frame = region.frame
                return [
                    "x": frame.minX,
                    "y": frame.minY,
                    "width": frame.width,
                    "height": frame.height,
                    "isActive": region.isActive,
                ]
            }
    }

    private static func emptyPayload() -> [String: Any] {
        return [
            "width": 0.0,
            "height": 0.0,
            "horizontalSizeClass": "unspecified",
            "verticalSizeClass": "unspecified",
            "hasDivisionCapability": false,
            "division": NSNull(),
            "safeAreaInsets": NSNull(),
            "occlusionRegions": [] as [[String: Any]],
        ]
    }
}