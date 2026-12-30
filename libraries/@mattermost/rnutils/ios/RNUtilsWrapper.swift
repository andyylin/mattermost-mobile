import Foundation
import React

@objc public class RNUtilsWrapper: NSObject {
    @objc public weak var delegate: RNUtilsDelegate? = nil
    @objc private var hasRegisteredLoad = false
    private var debounceWorkItem: DispatchWorkItem?
    private var lastPublishedDuoLayoutPayload: [String: Any]?
    private var lastPublishedRoundedWidth: Int?
    private var lastPublishedRoundedHeight: Int?
    private var lastSideTabBarPoseEdge: String?
    private weak var observedWindow: UIWindow?
    private weak var observedRootView: UIView?
    private var windowAttachAttempts = 0
    
    deinit {
        DispatchQueue.main.sync {
            if let window = self.observedWindow {
                window.removeObserver(self, forKeyPath: "frame")
            }
            if let rootView = self.observedRootView {
                rootView.removeObserver(self, forKeyPath: "bounds")
            }
            NotificationCenter.default.removeObserver(self, name: UIDevice.orientationDidChangeNotification, object: nil)
            NotificationCenter.default.removeObserver(self, name: UIScene.didActivateNotification, object: nil)
        }
    }

    private func currentWindow() -> UIWindow? {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        func rank(_ scene: UIWindowScene) -> Int {
            switch scene.activationState {
            case .foregroundActive:
                return 0
            case .foregroundInactive:
                return 1
            default:
                return 2
            }
        }
        for scene in scenes.sorted(by: { rank($0) < rank($1) }) {
            if scene.activationState != .foregroundActive && scene.activationState != .foregroundInactive {
                continue
            }
            if let key = scene.windows.first(where: { $0.isKeyWindow }) {
                return key
            }
            if let first = scene.windows.first {
                return first
            }
        }
        if let window = UIApplication.shared.delegate?.window ?? nil {
            return window
        }
        return nil
    }
    
    func getSharedDirectory() -> URL? {
        let fileManager = FileManager.default
        return fileManager.containerURL(forSecurityApplicationGroupIdentifier: getAppGroupId())
    }
    
    func getDatabasePath() -> String {
        guard let sharedDirectory = getSharedDirectory() else {
            return ""
        }
        return sharedDirectory.appendingPathComponent("databases").path
    }
    
    func getWindowSize() -> (CGSize?, CGSize?) {
        guard let window = currentWindow() else { return (nil, nil) }
        return (window.screen.bounds.size, window.bounds.size)
    }
    
    func isRunningInFullScreen() -> Bool {
        guard let window = currentWindow() else { return false }
        let screenWidth = window.screen.bounds.size.width
        let windowWidth = window.bounds.size.width
        return windowWidth >= screenWidth * (2.0 / 3.0)
    }
    
    func isRunningInFullScreen(screen: CGSize?, bounds: CGSize?) -> Bool {
        guard let screenWidth = screen?.width,
              let windowWidth = bounds?.width else {return false}
        return windowWidth >= screenWidth * (2.0 / 3.0)
    }
    
    private func sendDimensionsChangedDebounced() {
        debounceWorkItem?.cancel()
        let workItem = DispatchWorkItem { [weak self] in
            guard let self = self else { return }
            let (screen, bounds) = getWindowSize()
            guard let screen = screen, let bounds = bounds else {return}

            // Determine which dimensions to use
            var width: CGFloat = 0
            var height: CGFloat = 0

            // Use window bounds so foldable and multi-window layouts see the real size.
            width = bounds.width
            height = bounds.height

            let roundedWidth = Int(width.rounded())
            let roundedHeight = Int(height.rounded())

            if roundedWidth == 0 || roundedHeight == 0 {
                return
            }

            guard let window = currentWindow() else { return }
            let layoutPayload = DuoLayoutManager.layoutPayload(for: window)
            let dimensionsUnchanged = lastPublishedRoundedWidth == roundedWidth &&
                lastPublishedRoundedHeight == roundedHeight
            let layoutUnchanged: Bool
            if let lastPublishedDuoLayoutPayload {
                layoutUnchanged = DuoLayoutManager.isLayoutPayloadEqual(lastPublishedDuoLayoutPayload, layoutPayload)
            } else {
                layoutUnchanged = false
            }

            if dimensionsUnchanged && layoutUnchanged {
                return
            }

            if !dimensionsUnchanged {
                isSplitView(screen: screen, bounds: bounds)
            }

            if !layoutUnchanged {
                publishDuoLayout(payload: layoutPayload)
            }

            if dimensionsUnchanged {
                return
            }

            lastPublishedRoundedWidth = roundedWidth
            lastPublishedRoundedHeight = roundedHeight
            delegate?.sendEvent(name: "DimensionsChanged", result: [
                "width": width,
                "height": height
            ])
        }
        debounceWorkItem = workItem
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.1, execute: workItem)
    }
    
    @objc public func captureEvents() {
        DispatchQueue.main.async {
            NotificationCenter.default.addObserver(self, selector: #selector(self.orientationChanged), name: UIDevice.orientationDidChangeNotification, object: nil)
            NotificationCenter.default.addObserver(self, selector: #selector(self.sceneDidActivate), name: UIScene.didActivateNotification, object: nil)
            self.attachWindowObserver()
        }
    }

    @objc private func sceneDidActivate() {
        attachWindowObserver()
        sendDimensionsChangedDebounced()
    }

    private func attachWindowObserver() {
        guard let window = currentWindow() else {
            // SceneDelegate assigns the window after the RN module starts, so retry
            // until the Duo window exists. Without this, fold changes never publish.
            if windowAttachAttempts < 50 {
                windowAttachAttempts += 1
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) { [weak self] in
                    self?.attachWindowObserver()
                }
            }
            return
        }

        if observedWindow !== window {
            if let previous = observedWindow {
                previous.removeObserver(self, forKeyPath: "frame")
            }
            window.addObserver(self, forKeyPath: "frame", options: .new, context: nil)
            observedWindow = window
        }

        // Folding can resize the root view without a window frame KVO on Duo.
        guard let rootView = window.rootViewController?.view else {
            if windowAttachAttempts < 50 {
                windowAttachAttempts += 1
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) { [weak self] in
                    self?.attachWindowObserver()
                }
            }
            publishDuoLayout(for: window)
            return
        }
        if observedRootView !== rootView {
            if let previous = observedRootView {
                previous.removeObserver(self, forKeyPath: "bounds")
            }
            rootView.addObserver(self, forKeyPath: "bounds", options: .new, context: nil)
            observedRootView = rootView
        }
        windowAttachAttempts = 0
        publishDuoLayout(for: window)
    }
    
    @objc private func orientationChanged() {
        sendDimensionsChangedDebounced()
    }
    
    override public func observeValue(forKeyPath keyPath: String?, of object: Any?, change: [NSKeyValueChangeKey : Any]?, context: UnsafeMutableRawPointer?) {
        if keyPath == "frame" || keyPath == "bounds" {
            sendDimensionsChangedDebounced()
        }
    }
    
    @objc func isSplitView(screen: CGSize, bounds: CGSize) {
        if UIDevice.current.userInterfaceIdiom == .pad {
            delegate?.sendEvent(name: "SplitViewChanged", result: [
                "isSplit": !isRunningInFullScreen(screen: screen, bounds: bounds),
                "isTablet": UIDevice.current.userInterfaceIdiom == .pad,
            ])
        }
    }

    private func publishDuoLayout(for window: UIWindow) {
        publishDuoLayout(payload: DuoLayoutManager.layoutPayload(for: window))
    }

    private func publishDuoLayout(payload: [String: Any]) {
        if let lastPublishedDuoLayoutPayload,
           DuoLayoutManager.isLayoutPayloadEqual(lastPublishedDuoLayoutPayload, payload) {
            return
        }
        lastPublishedDuoLayoutPayload = payload
        delegate?.sendEvent(name: "DuoLayoutChanged", result: payload)

        let poseEdge = DuoLayoutManager.sideTabBarPoseEdge(from: payload)
        if lastSideTabBarPoseEdge != poseEdge {
            lastSideTabBarPoseEdge = poseEdge
            DuoSideTabBarManager.shared.refreshLayoutIfNeeded()
        }
    }

    @objc public func updateDuoSideTabBar(visible: Bool, selectedIndex: Double, accentColor: String?, mutedColor: String?, badges: [NSNumber]) {
        let badgeValues = badges.map { $0.intValue }
        DuoSideTabBarManager.shared.delegate = delegate
        DuoSideTabBarManager.shared.update(
            visible: visible,
            selectedIndex: Int(selectedIndex),
            accentHex: accentColor ?? "#166de0",
            mutedHex: mutedColor ?? "#3D3C40",
            badgeValues: badgeValues
        )
    }

    @objc public func getDuoLayoutState() -> Dictionary<String, Any> {
        if Thread.isMainThread {
            if let window = currentWindow() {
                // Read the live window, but do not mark it published. A tap calls
                // this while the fold event is still in flight; treating the read
                // as published would drop DuoLayoutChanged and leave the old pose.
                return DuoLayoutManager.layoutPayload(for: window)
            }
            return lastPublishedDuoLayoutPayload ?? DuoLayoutManager.layoutPayload(for: nil)
        }
        if let lastPublishedDuoLayoutPayload {
            return lastPublishedDuoLayoutPayload
        }
        return DuoLayoutManager.layoutPayload(for: nil)
    }
    
    @objc public func getAppGroupId() -> String {
        let bundle = Bundle.main
        guard let appGroupId = bundle.object(forInfoDictionaryKey: "AppGroupIdentifier") as? String else {
            return ""
        }
        
        return appGroupId
    }
    
    @objc public func appGroupSharedDirectory() -> Dictionary<String, Any> {
        let fileManager = FileManager.default
        let sharedDirectory = fileManager.containerURL(forSecurityApplicationGroupIdentifier: getAppGroupId())
        let databasePath = sharedDirectory?.appendingPathComponent("databases")
        var results = Dictionary<String, Any>()
        
        guard let dbPath = databasePath,
              let shared = sharedDirectory else {
            results["sharedDirectory"] = ""
            results["databasePath"] = ""
            return results
        }
        
        try? fileManager.createDirectory(at: dbPath, withIntermediateDirectories: true, attributes: nil)
        
        results["sharedDirectory"] = shared.path
        results["databasePath"] = dbPath.path
        return results
    }
    
    @objc public func deleteDatabaseDirectory(databaseName: String?, shouldRemoveDirectory: Bool) -> Dictionary<String, Any> {
        let appGroupDatabaseDir = getDatabasePath()
        guard !appGroupDatabaseDir.isEmpty else {
            return [
                "error": "No app group directory found",
                "success": false
            ]
        }
        
        guard let name = databaseName, !name.isEmpty else {
            return [
                "error": "database name should not be null or empty",
                "success": false
            ]
        }
        
        let databaseFile = "\(appGroupDatabaseDir)/\(name).db"
        let databaseDirOrFile = shouldRemoveDirectory ? appGroupDatabaseDir : databaseFile
        let fileManager = FileManager.default
        
        let walFile = "\(databaseFile)-wal"
        if !shouldRemoveDirectory && fileManager.fileExists(atPath: walFile) {
            try? fileManager.removeItem(atPath: walFile)
        }
        
        let shmFile = "\(databaseFile)-shm"
        if !shouldRemoveDirectory && fileManager.fileExists(atPath: shmFile) {
            try? fileManager.removeItem(atPath: shmFile)
        }
        
        do {
            try fileManager.removeItem(atPath: databaseDirOrFile)
            return [
                "error": "",
                "success": true
            ]
        } catch {
            return [
                "error": error.localizedDescription,
                "success": false
            ]
        }
    }
    
    @objc public func renameDatabase(databaseName: String?, newDatabaseName: String?) -> Dictionary<String, Any> {
        guard let appGroupDir = getSharedDirectory() else {
            return [
                "error": "No app group directory found",
                "success": false
            ]
        }
        
        guard let name = databaseName,
              let newName = newDatabaseName,
              !name.isEmpty, !newName.isEmpty else {
            return [
                "error": "database name and the new database name should not be null or empty",
                "success": false
            ]
        }
        
        let fileManager = FileManager.default
        let databaseDir = "\(appGroupDir.path)/\(name).db"
        let walFile = "\(databaseDir)-wal"
        let shmFile = "\(databaseDir)-shm"
        if !fileManager.fileExists(atPath: databaseDir) {
            return [
                "error": "database file is not does not exists",
                "success": false
            ]
        }
        
        let newDatabaseDir = "\(appGroupDir.path)/\(newName).db"
        let destinationFileExists = fileManager.fileExists(atPath: newDatabaseDir)
        let dstWal = "\(newDatabaseDir)-wal"
        let dstShm = "\(newDatabaseDir)-shm"
        
        if !destinationFileExists && fileManager.fileExists(atPath: walFile) {
            try? fileManager.moveItem(atPath: walFile, toPath: dstWal)
        }
        
        if !destinationFileExists && fileManager.fileExists(atPath: shmFile) {
            try? fileManager.moveItem(atPath: shmFile, toPath: dstShm)
        }
        
        do {
            try fileManager.moveItem(atPath: databaseDir, toPath: newDatabaseDir)
            return [
                "error": "",
                "success": true
            ]
        } catch {
            return [
                "error": error.localizedDescription,
                "success": false
            ]
        }
    }
    
    @objc public func deleteEntitiesFile() -> NSNumber {
        guard let appGroupDir = getSharedDirectory() else {
            return NSNumber(false)
        }
        
        let file = "\(appGroupDir)/entities"
        do {
            try FileManager.default.removeItem(atPath: file)
            return NSNumber(true)
        } catch {
            return NSNumber(false)
        }
    }
    
    @objc public func isRunningInSplitView() -> Dictionary<String, Any> {
        let queue = DispatchQueue.main
            let group = DispatchGroup()
            var shouldBeConsideredFullScreen = true
            group.enter()
            queue.async(group: group) { [weak self] in
              shouldBeConsideredFullScreen = self?.isRunningInFullScreen() ?? true
              group.leave()
            }
            group.wait()
            return [
              "isSplit": !shouldBeConsideredFullScreen,
              "isTablet": UIDevice.current.userInterfaceIdiom == .pad,
            ]
    }
    
    @objc public func getWindowDimensions() -> Dictionary<String, Any> {
        let queue = DispatchQueue.main
            let group = DispatchGroup()
            var dimensions = [
                "width": 0.0,
                "height": 0.0
            ]
            group.enter()
            queue.async(group: group) { [weak self] in
                if let (_, frame) = self?.getWindowSize(),
                   let frame = frame {
                    dimensions = [
                        "width": frame.width,
                        "height": frame.height
                    ]
                }
              group.leave()
            }
            group.wait()
            return dimensions
    }

    @objc public func setHasRegisteredLoad() {
        hasRegisteredLoad = true
    }

    @objc public func getHasRegisteredLoad() -> Dictionary<String, Any> {
        return ["hasRegisteredLoad": hasRegisteredLoad]
    }
    
    @objc public func unlockOrientation() {
        DispatchQueue.main.async {
            OrientationManager.shared.unlockOrientation()
            UIDevice.current.setValue(UIInterfaceOrientation.unknown.rawValue, forKey: "orientation")
            UINavigationController.attemptRotationToDeviceOrientation()
        }
        self.sendDimensionsChangedDebounced()
    }
    
    @objc public func lockOrientation() {
        DispatchQueue.main.async {
            OrientationManager.shared.lockOrientation()
            UIDevice.current.setValue(UIInterfaceOrientation.portrait.rawValue, forKey: "orientation")
            UINavigationController.attemptRotationToDeviceOrientation()
        }
    }

    @objc public func createZipFile(sourcePaths: [String]) -> Dictionary<String, Any> {
        let fileManager = FileManager.default
        let dateFormatter = DateFormatter()
        dateFormatter.dateFormat = "yyyy-MM-dd-HHmmss"
        let currentDate = dateFormatter.string(from: Date())
        let destinationURL = fileManager.temporaryDirectory.appendingPathComponent("Logs_\(currentDate).zip")
        let tempDirectory = fileManager.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        
        do {
            try fileManager.createDirectory(at: destinationURL.deletingLastPathComponent(), withIntermediateDirectories: true, attributes: nil)
            
            let coordinator = NSFileCoordinator()
            var coordinatorError: NSError?
            var zipFilePath: String?
            
            try fileManager.createDirectory(at: tempDirectory, withIntermediateDirectories: true, attributes: nil)
            
            // Copy files to temp directory
            for sourcePath in sourcePaths {
                let sourceURL = URL(fileURLWithPath: sourcePath)
                let destinationTempURL = tempDirectory.appendingPathComponent(sourceURL.lastPathComponent)
                do {
                    try fileManager.copyItem(at: sourceURL, to: destinationTempURL)
                } catch {
                    // Clean up temp directory if copy fails
                    try? fileManager.removeItem(at: tempDirectory)
                    return [
                        "error": "Failed to copy file: \(error.localizedDescription)",
                        "success": false
                    ]
                }
            }
            
            var moveError: Error?
            coordinator.coordinate(readingItemAt: tempDirectory, options: [.forUploading], error: &coordinatorError) { (zipURL) in
                do {
                    try fileManager.moveItem(at: zipURL, to: destinationURL)
                    zipFilePath = destinationURL.path
                } catch let error {
                    moveError = error
                }
            }
            
            // Clean up temp directory regardless of success or failure
            try? fileManager.removeItem(at: tempDirectory)
            
            if let error = moveError ?? coordinatorError {
                // Clean up destination file if move failed
                try? fileManager.removeItem(at: destinationURL)
                return [
                    "error": error.localizedDescription,
                    "success": false
                ]
            }
            
            return [
                "error": "",
                "success": true,
                "zipFilePath": zipFilePath ?? ""
            ]
        } catch {
            // Clean up both temp directory and destination file in case of any other errors
            try? fileManager.removeItem(at: tempDirectory)
            try? fileManager.removeItem(at: destinationURL)
            return [
                "error": error.localizedDescription,
                "success": false
            ]
        }
    }
}



