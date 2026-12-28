import UIKit
import WebKit
import Capacitor

class AppViewController: CAPBridgeViewController {
    private var penjaga: PenjagaNavigasi?

    override open func instanceDescriptor() -> InstanceDescriptor {
        let descriptor = super.instanceDescriptor()
        descriptor.allowedNavigationHostnames = ["www.leosiqra.com"]
        descriptor.errorPath = nil
        return descriptor
    }

    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(EmoneyPlugin())
        bridge?.registerPluginInstance(BilahSistemPlugin())
        bridge?.registerPluginInstance(BerkasPlugin())
        guard let webView = webView else { return }
        webView.allowsBackForwardNavigationGestures = true
        if let asli = webView.navigationDelegate as? WebViewDelegationHandler {
            let penjaga = PenjagaNavigasi(asli: asli)
            self.penjaga = penjaga
            webView.navigationDelegate = penjaga
        }
    }
}

final class PenjagaNavigasi: NSObject, WKNavigationDelegate {
    private let asli: WebViewDelegationHandler

    init(asli: WebViewDelegationHandler) {
        self.asli = asli
        super.init()
    }

    override func responds(to aSelector: Selector!) -> Bool {
        super.responds(to: aSelector) || asli.responds(to: aSelector)
    }

    override func forwardingTarget(for aSelector: Selector!) -> Any? {
        asli.responds(to: aSelector) ? asli : super.forwardingTarget(for: aSelector)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        asli.webView(webView, didFailProvisionalNavigation: navigation, withError: error)
        let kode = error as NSError
        let dibatalkan = kode.domain == NSURLErrorDomain && kode.code == NSURLErrorCancelled
        let dialihkan = kode.domain == "WebKitErrorDomain" && kode.code == 102
        if !dibatalkan && !dialihkan { tampilkanGalat(webView) }
    }

    private func tampilkanGalat(_ webView: WKWebView) {
        guard let berkas = Bundle.main.url(forResource: "galat", withExtension: "html", subdirectory: "public"),
              let isi = try? String(contentsOf: berkas, encoding: .utf8) else { return }
        webView.loadHTMLString(isi, baseURL: URL(string: "https://www.leosiqra.com/app"))
    }
}
