import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private var tirai: UIView?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = AppViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
        if let pintasan = connectionOptions.shortcutItem { bukaSetelahSiap(pintasan) }
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }

    func windowScene(_ windowScene: UIWindowScene, performActionFor shortcutItem: UIApplicationShortcutItem, completionHandler: @escaping (Bool) -> Void) {
        completionHandler(buka(shortcutItem))
    }

    func sceneDidEnterBackground(_ scene: UIScene) {
        guard tirai == nil, let window = window else { return }
        let tirai = UIView(frame: window.bounds)
        tirai.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        tirai.backgroundColor = .systemBackground
        let logo = UIImageView(image: UIImage(named: "Splash"))
        logo.frame = tirai.bounds
        logo.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        logo.contentMode = .scaleAspectFill
        tirai.addSubview(logo)
        window.addSubview(tirai)
        self.tirai = tirai
    }

    func sceneWillEnterForeground(_ scene: UIScene) {
        tirai?.removeFromSuperview()
        tirai = nil
    }

    private var tanda: NSObjectProtocol?

    private func bukaSetelahSiap(_ pintasan: UIApplicationShortcutItem) {
        tanda = NotificationCenter.default.addObserver(forName: .capacitorViewDidAppear, object: nil, queue: .main) { [weak self] _ in
            guard let self else { return }
            if let tanda = self.tanda { NotificationCenter.default.removeObserver(tanda) }
            self.tanda = nil
            _ = self.buka(pintasan)
        }
    }

    private func buka(_ pintasan: UIApplicationShortcutItem) -> Bool {
        guard let alamat = URL(string: "leosiqra://buka/\(pintasan.type)") else { return false }
        return ApplicationDelegateProxy.shared.application(UIApplication.shared, open: alamat, options: [:])
    }
}
