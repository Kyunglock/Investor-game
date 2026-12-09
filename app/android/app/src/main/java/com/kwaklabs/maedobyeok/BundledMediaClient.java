package com.kwaklabs.maedobyeok;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import java.io.IOException;
import java.io.InputStream;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/**
 * 웹 주소를 띄우는 앱(테스트판)이 그림·글꼴·소리는 APK 에 든 것을 쓰게 한다 (decisions.md 765번).
 *
 * <p>테스트판 APK 는 운영 웹의 `/app/?test=1` 을 띄우는데(699번), `cap sync` 가 담아 둔 화면(`assets/public`)의 그림은 쓰지 않고 서버에서
 * 다시 받았다. 서버가 주는 것과 이름(내용 해시)이 같은 파일이 APK 에 있으면 서버로 가지 않고 그것을 준다. 없으면(새 그림, JS·CSS·HTML)
 * 예전처럼 서버에서 받는다.
 */
final class BundledMediaClient extends BridgeWebViewClient {
  private final AssetManager assets;
  private final String host;
  private volatile Set<String> names;

  BundledMediaClient(Bridge bridge, String serverUrl) {
    super(bridge);
    this.assets = bridge.getContext().getAssets();
    this.host = Uri.parse(serverUrl).getHost();
  }

  @Override
  public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
    WebResourceResponse media = bundled(request);
    return media != null ? media : super.shouldInterceptRequest(view, request);
  }

  private WebResourceResponse bundled(WebResourceRequest request) {
    if (host == null || !"GET".equalsIgnoreCase(request.getMethod())) return null;
    Uri url = request.getUrl();
    if (!host.equalsIgnoreCase(url.getHost())) return null;
    String name = BundledMedia.fileName(url.getPath());
    if (name == null || !names().contains(name)) return null;
    // 일부만 달라는 요청(<audio> 의 Range)은 서버에 맡긴다: 여기서는 파일을 통째로만 준다.
    Map<String, String> asked = request.getRequestHeaders();
    if (asked != null) {
      for (String key : asked.keySet()) {
        if ("Range".equalsIgnoreCase(key)) return null;
      }
    }
    try {
      InputStream in = assets.open(BundledMedia.DIR + "/" + name);
      Map<String, String> headers = new HashMap<>();
      headers.put("Cache-Control", "public, max-age=31536000, immutable");
      return new WebResourceResponse(BundledMedia.mimeType(name), null, 200, "OK", headers, in);
    } catch (IOException e) {
      return null;
    }
  }

  /** APK 에 든 파일 이름. 처음 물을 때 한 번만 훑는다(WebView 의 요청 스레드에서 불린다). */
  private Set<String> names() {
    Set<String> known = names;
    if (known != null) return known;
    synchronized (this) {
      if (names == null) {
        try {
          String[] listed = assets.list(BundledMedia.DIR);
          names = listed == null ? Collections.emptySet() : new HashSet<>(Arrays.asList(listed));
        } catch (IOException e) {
          names = Collections.emptySet();
        }
      }
      return names;
    }
  }
}
