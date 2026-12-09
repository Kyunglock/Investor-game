package com.kwaklabs.maedobyeok;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

/** 웹에서 띄운 화면의 요청 가운데 APK 의 파일로 답할 것만 가리는지 (decisions.md 765번). */
public class BundledMediaTest {

  @Test
  public void 그림_글꼴_소리는_이름을_낸다() {
    assertEquals("street-Bx3kQ9aP.png", BundledMedia.fileName("/app/assets/street-Bx3kQ9aP.png"));
    assertEquals("arena-C0ffee12.webp", BundledMedia.fileName("/app/assets/arena-C0ffee12.webp"));
    assertEquals("jua-korean-400-normal-Dq1.woff2", BundledMedia.fileName("/app/assets/jua-korean-400-normal-Dq1.woff2"));
    assertEquals("hit-A1b2C3d4.ogg", BundledMedia.fileName("/assets/hit-A1b2C3d4.ogg"));
    assertEquals("UP-Z9.PNG", BundledMedia.fileName("/app/assets/UP-Z9.PNG"));
  }

  @Test
  public void 화면의_코드는_늘_웹에서_받는다() {
    assertNull(BundledMedia.fileName("/app/"));
    assertNull(BundledMedia.fileName("/app/index.html"));
    assertNull(BundledMedia.fileName("/app/assets/index-Cg6DF752.js"));
    assertNull(BundledMedia.fileName("/app/assets/index-BiUQdSPU.css"));
    assertNull(BundledMedia.fileName("/api/idle/state"));
  }

  @Test
  public void assets_폴더_바로_아래가_아니면_맡지_않는다() {
    // 해시가 붙지 않는 파일(app/public)은 이름이 같아도 내용이 다를 수 있다.
    assertNull(BundledMedia.fileName("/app/favicon.png"));
    assertNull(BundledMedia.fileName("/app/assets/sub/a.png"));
    assertNull(BundledMedia.fileName("/app/myassets/a.png"));
    assertNull(BundledMedia.fileName("/app/assets/"));
    assertNull(BundledMedia.fileName("a.png"));
    assertNull(BundledMedia.fileName(null));
  }

  @Test
  public void 확장자로_형식을_정한다() {
    assertEquals("image/png", BundledMedia.mimeType("a.png"));
    assertEquals("image/webp", BundledMedia.mimeType("a.webp"));
    assertEquals("font/woff2", BundledMedia.mimeType("a.woff2"));
    assertEquals("audio/mpeg", BundledMedia.mimeType("a.mp3"));
    assertNull(BundledMedia.mimeType("a.js"));
    assertNull(BundledMedia.mimeType("noext"));
  }
}
