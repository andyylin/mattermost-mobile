import UIKit

final class DuoSideTabBarView: UIView {
    var onSelect: ((Int) -> Void)?

    private let glassHost = UIVisualEffectView()
    private let stack = UIStackView()
    private var buttons: [UIButton] = []
    private var badgeLabels: [UILabel] = []

    private let symbols = [
        "house",
        "magnifyingglass",
        "at",
        "bookmark",
        "person.circle",
    ]

    private let sideInset: CGFloat = 10
    private let bottomInset: CGFloat = 12
    private let itemSize: CGFloat = 44

    override init(frame: CGRect) {
        super.init(frame: frame)
        isUserInteractionEnabled = true
        backgroundColor = .clear
        translatesAutoresizingMaskIntoConstraints = false

        glassHost.translatesAutoresizingMaskIntoConstraints = false
        addSubview(glassHost)

        stack.axis = .vertical
        stack.alignment = .center
        stack.distribution = .equalSpacing
        stack.spacing = 4
        stack.translatesAutoresizingMaskIntoConstraints = false
        glassHost.contentView.addSubview(stack)

        for index in 0..<5 {
            let button = UIButton(type: .system)
            button.tag = index
            button.translatesAutoresizingMaskIntoConstraints = false
            button.addTarget(self, action: #selector(tabTapped(_:)), for: .touchUpInside)
            if let image = UIImage(systemName: symbols[index])?.withRenderingMode(.alwaysTemplate) {
                button.setImage(image, for: .normal)
            }
            button.accessibilityLabel = accessibilityLabel(for: index)
            NSLayoutConstraint.activate([
                button.widthAnchor.constraint(equalToConstant: itemSize),
                button.heightAnchor.constraint(equalToConstant: itemSize),
            ])
            let badge = UILabel()
            badge.translatesAutoresizingMaskIntoConstraints = false
            badge.font = .systemFont(ofSize: 10, weight: .semibold)
            badge.textAlignment = .center
            badge.layer.cornerRadius = 8
            badge.clipsToBounds = true
            badge.isHidden = true
            button.addSubview(badge)
            NSLayoutConstraint.activate([
                badge.topAnchor.constraint(equalTo: button.topAnchor, constant: 4),
                badge.trailingAnchor.constraint(equalTo: button.trailingAnchor, constant: -4),
                badge.heightAnchor.constraint(equalToConstant: 16),
                badge.widthAnchor.constraint(greaterThanOrEqualToConstant: 16),
            ])
            badgeLabels.append(badge)
            buttons.append(button)
            stack.addArrangedSubview(button)
        }

        NSLayoutConstraint.activate([
            glassHost.leadingAnchor.constraint(equalTo: leadingAnchor),
            glassHost.trailingAnchor.constraint(equalTo: trailingAnchor),
            glassHost.topAnchor.constraint(equalTo: topAnchor),
            glassHost.bottomAnchor.constraint(equalTo: bottomAnchor),
            stack.leadingAnchor.constraint(equalTo: glassHost.contentView.leadingAnchor, constant: 6),
            stack.trailingAnchor.constraint(equalTo: glassHost.contentView.trailingAnchor, constant: -6),
            stack.topAnchor.constraint(equalTo: glassHost.contentView.topAnchor, constant: 8),
            stack.bottomAnchor.constraint(equalTo: glassHost.contentView.bottomAnchor, constant: -8),
        ])

        installGlassEffect()
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        guard window != nil else { return }
        anchorToSideStrip()
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        anchorToSideStrip()
    }

    func apply(selectedIndex: Int, accentColor: UIColor, mutedColor: UIColor, badges: [Int]) {
        for (index, button) in buttons.enumerated() {
            let focused = index == selectedIndex
            button.tintColor = focused ? accentColor : mutedColor.withAlphaComponent(0.48)
            let symbolName = focused ? focusedSymbol(for: index) : symbols[index]
            if let image = UIImage(systemName: symbolName)?.withRenderingMode(.alwaysTemplate) {
                button.setImage(image, for: .normal)
            }
            if index < badgeLabels.count {
                updateBadge(badgeLabels[index], value: index < badges.count ? badges[index] : 0, accent: accentColor)
            }
        }
    }

    private func anchorToSideStrip() {
        guard let window = window, let rootView = window.rootViewController?.view else {
            return
        }
        let isRTL = effectiveUserInterfaceLayoutDirection == .rightToLeft
        let barWidth = itemSize + 12
        let barHeight = (itemSize * 5) + (4 * 4) + 16
        frame.size = CGSize(width: barWidth, height: barHeight)

        let insets = rootView.safeAreaInsets
        let stripWidth = isRTL ? insets.right : insets.left
        let centeredInStrip = max(sideInset, (stripWidth - barWidth) / 2)
        if isRTL {
            frame.origin.x = rootView.bounds.width - stripWidth + centeredInStrip
        } else {
            frame.origin.x = centeredInStrip
        }
        frame.origin.y = rootView.bounds.height - insets.bottom - barHeight - bottomInset
    }

    private func installGlassEffect() {
        if #available(iOS 26.0, *) {
            #if compiler(>=6.2)
            let effect = UIGlassEffect(style: .regular)
            glassHost.effect = effect
            glassHost.cornerConfiguration = .capsule()
            return
            #endif
        }
        glassHost.effect = UIBlurEffect(style: .systemChromeMaterial)
        glassHost.layer.cornerRadius = 28
        glassHost.clipsToBounds = true
    }

    @objc private func tabTapped(_ sender: UIButton) {
        onSelect?(sender.tag)
    }

    private func focusedSymbol(for index: Int) -> String {
        switch index {
        case 0: return "house.fill"
        case 4: return "person.circle.fill"
        default: return symbols[index]
        }
    }

    private func accessibilityLabel(for index: Int) -> String {
        switch index {
        case 0: return "Home"
        case 1: return "Search"
        case 2: return "Mentions"
        case 3: return "Saved"
        case 4: return "Account"
        default: return "Tab"
        }
    }

    private func updateBadge(_ label: UILabel, value: Int, accent: UIColor) {
        if value > 0 {
            label.isHidden = false
            label.backgroundColor = accent
            label.textColor = .white
            label.text = value > 99 ? "99+" : "\(value)"
        } else if value < 0 {
            label.isHidden = false
            label.backgroundColor = accent
            label.text = ""
            label.textColor = .clear
        } else {
            label.isHidden = true
        }
    }
}