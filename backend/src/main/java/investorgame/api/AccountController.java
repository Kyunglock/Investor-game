package investorgame.api;

import investorgame.session.GoogleAccounts;
import investorgame.session.GoogleAccounts.GoogleSignIn;
import investorgame.session.SessionService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 구글 계정 연결 (decisions.md 751번). 안드로이드 앱의 설정에서 고른다. 로그인은 선택이다. */
@RestController
@RequestMapping("/api/account")
class AccountController {

  private final GoogleAccounts google;
  private final SessionService sessions;
  private final SessionCookies cookies;

  AccountController(GoogleAccounts google, SessionService sessions, SessionCookies cookies) {
    this.google = google;
    this.sessions = sessions;
    this.cookies = cookies;
  }

  /** 계정 연결이 켜져 있는지(구글 클라이언트 ID)와 이 기기의 세션이 묶여 있는지. */
  @GetMapping
  AccountView get(@CookieValue(name = SessionCookies.NAME, required = false) String token) {
    Optional<UUID> session = cookies.session(token);
    return new AccountView(
        google.clientId().orElse(null), session.map(google::linked).orElse(false));
  }

  /**
   * 구글 ID 토큰으로 계정에 묶거나 계정의 회사를 불러온다. 쿠키가 바뀌면 새 쿠키만 싣는다: 지금 쿠키를 연장하는 Set-Cookie가 함께 가면 어느 것이 남을지 알 수
   * 없어 여기서는 세션을 연장하지 않고 찾기만 한다.
   */
  @PostMapping("/google")
  ResponseEntity<GoogleResult> google(
      @CookieValue(name = SessionCookies.NAME, required = false) String token,
      @Valid @RequestBody GoogleRequest request) {
    String ip = ClientIp.current();
    Optional<UUID> session =
        token == null || token.isBlank() ? Optional.empty() : sessions.resolve(token, ip);
    GoogleSignIn result = google.signIn(session, request.idToken(), ip);
    var response = ResponseEntity.ok();
    if (result.token() != null) {
      response.header(HttpHeaders.SET_COOKIE, cookies.create(result.token()).toString());
    }
    return response.body(new GoogleResult(true, result.switched()));
  }

  record AccountView(String googleClientId, boolean linked) {}

  record GoogleRequest(@NotBlank String idToken) {}

  record GoogleResult(boolean linked, boolean switched) {}
}
