import ExpoModulesCore
import UIKit

public class LockRemindIosModule: Module {
  public func definition() -> ModuleDefinition {
    Name("LockRemindIos")

    AsyncFunction("prepareLockScreenImage") { (payload: [String: Any]) -> [String: Any] in
      guard let items = payload["items"] as? [[String: Any]] else {
        throw NSError(domain: "LockRemindIos", code: 1, userInfo: [NSLocalizedDescriptionKey: "缺少提醒投影数据"])
      }

      let width: CGFloat = 1170
      let height: CGFloat = 2532
      let renderer = UIGraphicsImageRenderer(size: CGSize(width: width, height: height))
      let image = renderer.image { context in
        UIColor(red: 0.91, green: 0.93, blue: 0.90, alpha: 1).setFill()
        context.fill(CGRect(x: 0, y: 0, width: width, height: height))

        let titleAttributes: [NSAttributedString.Key: Any] = [
          .font: UIFont.systemFont(ofSize: 42, weight: .semibold),
          .foregroundColor: UIColor(red: 0.09, green: 0.19, blue: 0.18, alpha: 1)
        ]
        NSString(string: "留在眼前的事").draw(at: CGPoint(x: 72, y: 210), withAttributes: titleAttributes)

        var y: CGFloat = 360
        for item in items.prefix(6) {
          let symbol = item["symbol"] as? String ?? "•"
          let text = item["text"] as? String ?? ""
          let time = item["time"] as? String ?? "未设时间"
          let displayMode = payload["displayMode"] as? String ?? "TEXT_SYMBOL"
          let line: String
          if displayMode == "SYMBOL" {
            line = "\(symbol)  \(time)"
          } else if displayMode == "TEXT" {
            line = "\(text)  \(time)"
          } else {
            line = "\(symbol)  \(text)  \(time)"
          }
          let attributes: [NSAttributedString.Key: Any] = [
            .font: UIFont.systemFont(ofSize: 34, weight: .medium),
            .foregroundColor: UIColor(red: 0.09, green: 0.19, blue: 0.18, alpha: 1)
          ]
          NSString(string: line).draw(in: CGRect(x: 72, y: y, width: width - 144, height: 78), withAttributes: attributes)
          y += 112
        }
      }

      guard let png = image.pngData() else {
        throw NSError(domain: "LockRemindIos", code: 2, userInfo: [NSLocalizedDescriptionKey: "锁屏图片生成失败"])
      }

      let filename = "lockremind-lockscreen-\(Int(Date().timeIntervalSince1970)).png"
      let url = FileManager.default.temporaryDirectory.appendingPathComponent(filename)
      try png.write(to: url, options: .atomic)

      UIImageWriteToSavedPhotosAlbum(image, nil, nil, nil)
      return ["path": url.path, "savedToPhotosAttempted": true]
    }
  }
}
