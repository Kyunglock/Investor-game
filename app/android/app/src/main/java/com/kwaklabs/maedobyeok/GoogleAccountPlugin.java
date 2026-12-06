package com.kwaklabs.maedobyeok;

import android.os.CancellationSignal;
import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

/**
 * 구글 계정 고르기 (decisions.md 751번). 설정의 "구글 계정 연결" 단추가 부른다. 기기의 구글 계정 선택 창을 띄워 ID 토큰을 받아 화면에 돌려준다.
 * 토큰은 서버(POST /api/account/google)가 확인한다: 여기서는 이메일·이름을 꺼내지 않는다.
 *
 * <p>clientId는 구글 Cloud의 "웹 애플리케이션" OAuth 클라이언트 ID다(서버가 내려 준다). 이 앱의 패키지·서명 SHA-1로 만든 "Android" 클라이언트가
 * 같은 프로젝트에 있어야 구글이 토큰을 내준다 (docs/app.md).
 */
@CapacitorPlugin(name = "GoogleAccount")
public class GoogleAccountPlugin extends Plugin {

  @PluginMethod
  public void signIn(PluginCall call) {
    String clientId = call.getString("clientId", "");
    if (clientId == null || clientId.isEmpty()) {
      call.reject("clientId가 없다", "INVALID");
      return;
    }
    GetCredentialRequest request =
        new GetCredentialRequest.Builder()
            .addCredentialOption(new GetSignInWithGoogleOption.Builder(clientId).build())
            .build();
    CredentialManager.create(getContext())
        .getCredentialAsync(
            getActivity(),
            request,
            new CancellationSignal(),
            ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
              @Override
              public void onResult(GetCredentialResponse response) {
                Credential credential = response.getCredential();
                if (credential instanceof CustomCredential
                    && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(
                        credential.getType())) {
                  JSObject result = new JSObject();
                  result.put(
                      "idToken",
                      GoogleIdTokenCredential.createFrom(credential.getData()).getIdToken());
                  call.resolve(result);
                } else {
                  call.reject("구글 계정이 아니다", "FAILED");
                }
              }

              @Override
              public void onError(@NonNull GetCredentialException e) {
                // 사용자가 창을 닫았으면 CANCELED: 화면은 아무 말도 하지 않는다. 다만 구글은 이 앱의 서명(SHA-1)이 등록되지
                // 않았을 때도 "[16] ..." 취소로 돌려준다: 그건 실패로 알려 이유가 화면에 보이게 한다 (753번).
                String message = String.valueOf(e.getMessage());
                boolean closed =
                    e instanceof GetCredentialCancellationException && !message.contains("[16]");
                call.reject(e.getClass().getSimpleName() + ": " + message, closed ? "CANCELED" : "FAILED");
              }
            });
  }
}
