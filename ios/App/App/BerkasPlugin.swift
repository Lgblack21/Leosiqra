import UIKit
import WebKit
import Capacitor

@objc(BerkasPlugin)
public class BerkasPlugin: CAPPlugin, CAPBridgedPlugin, WKNavigationDelegate {
    public let identifier = "BerkasPlugin"
    public let jsName = "Berkas"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "simpan", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "bagikan", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cetak", returnType: CAPPluginReturnPromise),
    ]

    private var halamanCetak: WKWebView?
    private var judulCetak = "Leosiqra"
    private var panggilanCetak: CAPPluginCall?

    @objc func simpan(_ call: CAPPluginCall) {
        guard let berkas = tulisSementara(call) else { return }
        tampilkanPilihan([berkas], call)
    }

    @objc func bagikan(_ call: CAPPluginCall) {
        var isi: [Any] = []
        if call.getString("data") != nil {
            guard let berkas = tulisSementara(call) else { return }
            isi.append(berkas)
        }
        if let teks = call.getString("teks"), !teks.isEmpty { isi.append(teks) }
        if isi.isEmpty {
            call.reject("Tidak ada yang dibagikan.", "KOSONG")
            return
        }
        tampilkanPilihan(isi, call)
    }

    @objc func cetak(_ call: CAPPluginCall) {
        let html = call.getString("html")
        let judul = call.getString("judul") ?? "Leosiqra"
        DispatchQueue.main.async {
            guard let html = html else {
                if let halaman = self.bridge?.webView { self.bukaCetak(halaman, judul) }
                call.resolve()
                return
            }
            let pengaturan = WKWebViewConfiguration()
            pengaturan.defaultWebpagePreferences.allowsContentJavaScript = false
            let halaman = WKWebView(frame: CGRect(x: 0, y: 0, width: 595, height: 842), configuration: pengaturan)
            halaman.navigationDelegate = self
            self.panggilanCetak?.resolve()
            self.panggilanCetak = call
            self.judulCetak = judul
            self.halamanCetak = halaman
            halaman.loadHTMLString(html, baseURL: URL(string: "https://www.leosiqra.com/"))
        }
    }

    public func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard webView === halamanCetak else { return }
        bukaCetak(webView, judulCetak)
        panggilanCetak?.resolve()
        panggilanCetak = nil
    }

    private func bukaCetak(_ halaman: WKWebView, _ judul: String) {
        let info = UIPrintInfo(dictionary: nil)
        info.jobName = judul
        info.outputType = .general
        let pencetak = UIPrintInteractionController.shared
        pencetak.printInfo = info
        pencetak.printFormatter = halaman.viewPrintFormatter()
        pencetak.present(animated: true) { _, _, _ in self.halamanCetak = nil }
    }

    private func tulisSementara(_ call: CAPPluginCall) -> URL? {
        guard let teks = call.getString("data"), let isi = Data(base64Encoded: teks, options: .ignoreUnknownCharacters) else {
            call.reject("Isi berkas tidak valid.", "TIDAK_VALID")
            return nil
        }
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent("bagikan", isDirectory: true)
        let berkas = folder.appendingPathComponent(namaAman(call.getString("nama")))
        do {
            try? FileManager.default.removeItem(at: folder)
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            try isi.write(to: berkas, options: [.atomic, .completeFileProtection])
            return berkas
        } catch {
            call.reject("Berkas gagal disiapkan.", "GAGAL", error)
            return nil
        }
    }

    private func namaAman(_ nama: String?) -> String {
        let terlarang = CharacterSet(charactersIn: "\\/:*?\"<>|").union(.controlCharacters)
        let bersih = (nama ?? "").components(separatedBy: terlarang).joined(separator: "-")
            .trimmingCharacters(in: CharacterSet(charactersIn: ". "))
        return bersih.isEmpty ? "leosiqra" : String(bersih.suffix(120))
    }

    private func tampilkanPilihan(_ isi: [Any], _ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let layar = self.bridge?.viewController else {
                call.reject("Layar belum siap.", "GAGAL")
                return
            }
            let pilihan = UIActivityViewController(activityItems: isi, applicationActivities: nil)
            pilihan.completionWithItemsHandler = { _, selesai, _, galat in
                if let galat = galat {
                    call.reject("Berkas gagal dibagikan.", "GAGAL", galat)
                } else {
                    call.resolve(["cara": "bagikan", "batal": !selesai])
                }
            }
            pilihan.popoverPresentationController?.sourceView = layar.view
            var atas = layar
            while let berikut = atas.presentedViewController, !berikut.isBeingDismissed { atas = berikut }
            atas.present(pilihan, animated: true)
        }
    }
}
