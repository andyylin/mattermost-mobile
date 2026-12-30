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
            "verticalBarEdge": "unspecified",
        ]
    }

  /// Returns true when `rhs` would not change any JS layout derived from `lhs`.
  static func isLayoutPayloadEqual(_ lhs: [String: Any], _ rhs: [String: Any]) -> Bool {
      if roundedDimension(lhs["width"]) != roundedDimension(rhs["width"]) {
          return false
      }
      if roundedDimension(lhs["height"]) != roundedDimension(rhs["height"]) {
          return false
      }
      if stringValue(lhs, "horizontalSizeClass") != stringValue(rhs, "horizontalSizeClass") {
          return false
      }
      if stringValue(lhs, "verticalSizeClass") != stringValue(rhs, "verticalSizeClass") {
          return false
      }
      if boolValue(lhs, "hasDivisionCapability") != boolValue(rhs, "hasDivisionCapability") {
          return false
      }
      if stringValue(lhs, "verticalBarEdge") != stringValue(rhs, "verticalBarEdge") {
          return false
      }
      if !areInsetsEqual(lhs["safeAreaInsets"], rhs["safeAreaInsets"]) {
          return false
      }
      if !areDivisionEqual(lhs["division"], rhs["division"]) {
          return false
      }
      if !areOcclusionRegionsEqual(lhs["occlusionRegions"], rhs["occlusionRegions"]) {
          return false
      }
      return true
  }

  static func sideTabBarPoseEdge(from payload: [String: Any]) -> String {
      stringValue(payload, "verticalBarEdge") ?? "unspecified"
  }

  private static func roundedDimension(_ value: Any?) -> Int {
      guard let number = value as? NSNumber else {
          return 0
      }
      return Int(number.doubleValue.rounded())
  }

  private static func stringValue(_ payload: [String: Any], _ key: String) -> String? {
      payload[key] as? String
  }

  private static func boolValue(_ payload: [String: Any], _ key: String) -> Bool {
      (payload[key] as? NSNumber)?.boolValue ?? false
  }

  private static func areInsetsEqual(_ lhs: Any?, _ rhs: Any?) -> Bool {
      guard let left = lhs as? [String: Any], let right = rhs as? [String: Any] else {
          return (lhs is NSNull || lhs == nil) && (rhs is NSNull || rhs == nil)
      }
      let keys = ["top", "left", "bottom", "right"]
      for key in keys {
          if roundedDimension(left[key]) != roundedDimension(right[key]) {
              return false
          }
      }
      return true
  }

  private static func areDivisionEqual(_ lhs: Any?, _ rhs: Any?) -> Bool {
      guard let left = lhs as? [String: Any], let right = rhs as? [String: Any] else {
          return (lhs is NSNull || lhs == nil) && (rhs is NSNull || rhs == nil)
      }
      let keys = ["x", "y", "width", "height"]
      for key in keys {
          if roundedDimension(left[key]) != roundedDimension(right[key]) {
              return false
          }
      }
      if boolValue(left, "isActive") != boolValue(right, "isActive") {
          return false
      }
      return true
  }

  private static func occlusionRegionSortKey(_ region: [String: Any]) -> String {
      let keys = ["x", "y", "width", "height"]
      return keys.map { key in
          String(roundedDimension(region[key]))
      }.joined(separator: ",")
  }

  private static func sortedOcclusionRegions(_ regions: [[String: Any]]) -> [[String: Any]] {
      regions.sorted { lhs, rhs in
          occlusionRegionSortKey(lhs) < occlusionRegionSortKey(rhs)
      }
  }

  private static func areOcclusionRegionsEqual(_ lhs: Any?, _ rhs: Any?) -> Bool {
      let left = sortedOcclusionRegions((lhs as? [[String: Any]]) ?? [])
      let right = sortedOcclusionRegions((rhs as? [[String: Any]]) ?? [])
      if left.count != right.count {
          return false
      }
      for index in left.indices {
          if !areDivisionEqual(left[index], right[index]) {
              return false
          }
      }
      return true
  }
}