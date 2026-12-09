package com.kwaklabs.maedobyeok;

import java.util.Locale;

/**
 * 웹에서 띄운 화면이 달라는 그림·글꼴·소리가 APK 에 든 것인지 가린다 (decisions.md 765번).
 *
 * <p>Vite 는 그림 파일의 이름에 내용의 해시를 붙인다(`street-Bx3kQ9aP.png`). 웹에 배포한 화면과 APK 에 담은 화면은 주소(`/app/`·`/`)가
 * 달라 JS·CSS 의 이름은 다르지만, 그림·글꼴·소리는 내용이 같으면 이름도 같다. 그래서 이름이 같은 파일이 APK 에 있으면 그것이 곧 서버가 줄
 * 파일이다. 그림을 고치면 이름이 바뀌어 APK 에 없으므로 그때만 서버에서 받는다.
 */
final class BundledMedia {
  /** `cap sync` 가 화면을 복사해 두는 자리. */
  static final String DIR = "public/assets";

  private BundledMedia() {}

  /**
   * 요청 경로가 `…/assets/이름.확장자` 꼴의 그림·글꼴·소리면 그 이름을, 아니면 null 을 낸다. JS·CSS·HTML 은 맡지 않는다: 늘 웹의 것을
   * 받아야 웹 배포가 바로 보인다.
   */
  static String fileName(String path) {
    if (path == null) return null;
    int slash = path.lastIndexOf('/');
    if (slash < 0 || !path.substring(0, slash).endsWith("/assets")) return null;
    String name = path.substring(slash + 1);
    if (name.isEmpty() || name.contains("..") || name.indexOf('\\') >= 0) return null;
    return mimeType(name) == null ? null : name;
  }

  /** 맡는 확장자의 MIME 형식. 맡지 않는 파일이면 null. */
  static String mimeType(String name) {
    int dot = name.lastIndexOf('.');
    if (dot < 0) return null;
    switch (name.substring(dot + 1).toLowerCase(Locale.ROOT)) {
      case "png":
        return "image/png";
      case "webp":
        return "image/webp";
      case "jpg":
      case "jpeg":
        return "image/jpeg";
      case "gif":
        return "image/gif";
      case "avif":
        return "image/avif";
      case "svg":
        return "image/svg+xml";
      case "woff2":
        return "font/woff2";
      case "woff":
        return "font/woff";
      case "ttf":
        return "font/ttf";
      case "otf":
        return "font/otf";
      case "ogg":
        return "audio/ogg";
      case "mp3":
        return "audio/mpeg";
      case "wav":
        return "audio/wav";
      default:
        return null;
    }
  }
}
