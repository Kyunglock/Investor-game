package com.kwaklabs.maedobyeok;

import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

/**
 * 앱 글자 크기는 휴대폰 글꼴 크기 설정을 따르지 않고 디자인한 크기로 고정한다 (decisions.md 417번, #578). 안드로이드 WebView는 시스템
 * 글꼴 크기를 textZoom으로 반영해 px로 박은 글자까지 키우는데, 상자·장면은 그대로라 줄바꿈·넘침이 생긴다.
 */
public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    // 앱 안에 둔 플러그인은 super.onCreate 전에 등록한다 (decisions.md 751번).
    registerPlugin(GoogleAccountPlugin.class);
    super.onCreate(savedInstanceState);
    fixTextZoom();
    useBundledMedia();
  }

  @Override
  public void onResume() {
    super.onResume();
    // 켠 채 글꼴 크기를 바꾸면 액티비티가 다시 만들어지지만(configChanges에 fontScale이 없다), 돌아올 때마다 한 번 더 맞춘다.
    fixTextZoom();
  }

  @Override
  public void onPause() {
    super.onPause();
    // WebView는 쿠키를 얼마 뒤에야 디스크에 적는다. 앱을 바로 닫으면 방금 받은 쿠키(세션 연장, 테스트판 쿠키)가 사라져 다시 켤 때
    // 테스트판 코드를 또 물었다. 뒤로 갈 때마다 적어 둔다.
    CookieManager.getInstance().flush();
  }

  /**
   * 웹 주소를 띄우는 앱(테스트판, decisions.md 699번)은 그림·글꼴·소리를 서버에서 받지 않고 APK 에 든 것을 쓴다 (765번). 화면을 담은 본
   * 앱은 띄우는 주소가 없어 손대지 않는다: 그쪽은 Capacitor 가 모든 파일을 APK 에서 준다.
   */
  private void useBundledMedia() {
    if (getBridge() == null) return;
    String serverUrl = getBridge().getServerUrl();
    if (serverUrl == null || serverUrl.trim().isEmpty()) return;
    getBridge().setWebViewClient(new BundledMediaClient(getBridge(), serverUrl));
  }

  private void fixTextZoom() {
    if (getBridge() == null) return;
    WebView view = getBridge().getWebView();
    if (view != null) view.getSettings().setTextZoom(100);
  }
}
