import UIKit
import Capacitor

@objc(BilahSistemPlugin)
public class BilahSistemPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "BilahSistemPlugin"
    public let jsName = "BilahSistem"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setColor", returnType: CAPPluginReturnPromise),
    ]

    @objc func setColor(_ call: CAPPluginCall) {
        guard let hex = call.getString("color"), let warna = UIColor.capacitor.color(fromHex: hex) else {
            call.reject("color wajib diisi")
            return
        }
        DispatchQueue.main.async {
            var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0
            warna.getRed(&r, green: &g, blue: &b, alpha: nil)
            let terang = 0.299 * r + 0.587 * g + 0.114 * b > 0.6
            self.bridge?.statusBarStyle = terang ? .darkContent : .lightContent
            call.resolve()
        }
    }
}
