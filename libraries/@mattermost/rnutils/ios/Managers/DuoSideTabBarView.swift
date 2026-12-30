import UIKit

/// The app's real tab bar controller. UIKit places the Liquid Glass dock
/// from the window trait. This class does not draw a bar or choose an edge.
final class DuoDockController: UITabBarController, UITabBarControllerDelegate {
    private let content: UIViewController
    private let hosts: [DuoDockHostController]
    private var suppressSelection = false
    private var embeddedHost: DuoDockHostController?
    var onSelect: ((Int) -> Void)?

    init(content: UIViewController) {
        self.content = content
        self.hosts = (0..<5).map { _ in DuoDockHostController() }
        super.init(nibName: nil, bundle: nil)
        for host in hosts {
            host.dockRoot = self
        }
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) {
        fatalError("init(coder:) is not used")
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        delegate = self
        if #available(iOS 26.0, *) {
            tabBarMinimizeBehavior = .never
        }
    }

  /// Call only after this controller is the window root so React can be embedded safely.
    func installSystemDockIfNeeded() {
        if #available(iOS 18.0, *) {
            guard tabs.isEmpty else {
                return
            }
            mode = .automatic
            tabs = makeTabs()
            if let host = selectedViewController as? DuoDockHostController {
                embedContent(in: host)
            } else {
                embedContent(in: hosts[0])
            }
        }
    }

    func update(selectedIndex: Int, accent: UIColor, muted: UIColor, badges: [Int]) {
        tabBar.tintColor = accent
        if #available(iOS 18.0, *) {
            let current = tabs
            for (index, tab) in current.enumerated() {
                tab.badgeValue = index < badges.count && badges[index] > 0 ? String(badges[index]) : nil
            }
            guard current.indices.contains(selectedIndex) else {
                return
            }
            let tab = current[selectedIndex]
            guard selectedTab !== tab else {
                return
            }
            suppressSelection = true
            selectedTab = tab
            suppressSelection = false
            if let host = host(for: tab) {
                embedContent(in: host)
            }
        }
        tabBar.unselectedItemTintColor = muted
    }

    func tabBarController(_ tabBarController: UITabBarController, didSelectTab selectedTab: UITab, previousTab: UITab?) {
        if let host = host(for: selectedTab) {
            embedContent(in: host)
        }
        guard !suppressSelection, let index = Int(selectedTab.identifier) else {
            return
        }
        onSelect?(index)
    }

    func unwrapContent() -> UIViewController {
        if content.parent != nil {
            content.willMove(toParent: nil)
            content.view.removeFromSuperview()
            content.removeFromParent()
        }
        embeddedHost = nil
        return content
    }

    private func host(for tab: UITab) -> DuoDockHostController? {
        guard let index = Int(tab.identifier), hosts.indices.contains(index) else {
            return nil
        }
        return hosts[index]
    }

    private func embedContent(in host: DuoDockHostController) {
        guard embeddedHost !== host else {
            return
        }
        embeddedHost = host
        host.embed(content)
    }

    private func makeTabs() -> [UITab] {
        let titles = ["Home", "Search", "Mentions", "Saved", "Account"]
        let symbols = ["house", "magnifyingglass", "at", "bookmark", "person"]
        return titles.enumerated().map { index, title in
            let host = hosts[index]
            let tab = UITab(title: title, image: UIImage(systemName: symbols[index]), identifier: "\(index)") { _ in
                host
            }
            tab.allowsHiding = false
            if #available(iOS 26.1, *) {
                tab.selectedImage = UIImage(systemName: "\(symbols[index]).fill")
            }
            return tab
        }
    }
}

final class DuoDockHostController: UIViewController {
    weak var dockRoot: UIViewController?

    func embed(_ content: UIViewController) {
        guard content.parent !== self else {
            return
        }
        if let window = view.window ?? content.view.window ?? dockRoot?.view.window,
           window.rootViewController === content,
           let dockRoot {
            window.rootViewController = dockRoot
        }
        if content.parent != nil {
            content.willMove(toParent: nil)
            content.view.removeFromSuperview()
            content.removeFromParent()
        }
        addChild(content)
        content.view.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(content.view)
        NSLayoutConstraint.activate([
            content.view.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            content.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            content.view.topAnchor.constraint(equalTo: view.topAnchor),
            content.view.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])
        content.didMove(toParent: self)
    }
}