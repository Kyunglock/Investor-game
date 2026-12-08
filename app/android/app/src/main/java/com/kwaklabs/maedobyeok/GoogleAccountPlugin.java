package com.kwaklabs.maedobyeok;

import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.os.Build;
import android.os.CancellationSignal;
import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CredentialOption;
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
import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.security.MessageDigest;

/**
 * 구글 계정 고르기 (decisions.md 751번). 설정의 "구글 계정 연결" 단추가 부른다. 기기의 구글 계정 선택 창을 띄워 ID 토큰을 받아 화면에 돌려준다.
 * 토큰은 서버(POST /api/account/google)가 확인한다: 여기서는 이메일·이름을 꺼내지 않는다.
 *
 * <p>clientId는 구글 Cloud의 "웹 애플리케이션" OAuth 클라이언트 ID다(서버가 내려 준다). 이 앱의 패키지·서명 SHA-1로 만든 "Android" 클라이언트가
 * 같은 프로젝트에 있어야 구글이 토큰을 내준다 (docs/app.md).
 */
@CapacitorPlugin(name = "GoogleAccount")
public class GoogleAccountPlugin extends Plugin {

  /**
   * 이 기기에 깔린 앱의 패키지와 서명 SHA-1 (decisions.md 761번). 구글은 이 둘이 등록된 Android 클라이언트와 같아야 토큰을 내준다.
   * 서명은 어디서 받았느냐에 따라 다르다(Play 는 앱 서명 키, Actions 의 APK 는 업로드 키). 연결이 실패하면 화면이 이 값을 보여 준다:
   * 구글 Cloud 에 무엇을 등록해야 하는지 짐작하지 않고 그대로 옮겨 적게.
   */
  @PluginMethod
  public void appSignature(PluginCall call) {
    JSObject result = new JSObject();
    result.put("packageName", getContext().getPackageName());
    result.put("sha1", signingSha1());
    call.resolve(result);
  }

  /** 지금 서명의 SHA-1 지문(AB:CD:… 꼴). 서명자가 여럿이면 쉼표로 잇는다. 읽지 못하면 빈 글. */
  @SuppressWarnings("deprecation")
  private String signingSha1() {
    try {
      PackageManager manager = getContext().getPackageManager();
      String name = getContext().getPackageName();
      Signature[] signers;
      boolean all = false;
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        SigningInfo info =
            manager.getPackageInfo(name, PackageManager.GET_SIGNING_CERTIFICATES).signingInfo;
        if (info == null) return "";
        all = info.hasMultipleSigners();
        signers = all ? info.getApkContentsSigners() : info.getSigningCertificateHistory();
      } else {
        signers = manager.getPackageInfo(name, PackageManager.GET_SIGNATURES).signatures;
        all = true;
      }
      if (signers == null || signers.length == 0) return "";
      StringBuilder out = new StringBuilder();
      // 키를 바꾼 내력이면 마지막이 지금 서명이다.
      for (int i = all ? 0 : signers.length - 1; i < signers.length; i++) {
        byte[] digest = MessageDigest.getInstance("SHA-1").digest(signers[i].toByteArray());
        if (out.length() > 0) out.append(", ");
        for (int b = 0; b < digest.length; b++) {
          if (b > 0) out.append(':');
          out.append(String.format("%02X", digest[b]));
        }
      }
      return out.toString();
    } catch (Exception e) {
      return "";
    }
  }

  /**
   * 계정을 골라 ID 토큰을 받는다. 구글의 길은 둘이다 (decisions.md 762번): 단추용 계정 선택 창(GetSignInWithGoogleOption)과 아래에서
   * 올라오는 계정 시트(GetGoogleIdOption). 먼저 단추용 창을 띄우고, 사용자가 닫은 것이 아닌데 실패하면 시트로 한 번 더 묻는다.
   * 단추용 창은 무엇이 틀렸든 "[16] Account reauth failed"만 돌려주지만 시트는 구글 Cloud 설정이 틀렸을 때 "[28444] Developer
   * console is not set up correctly"처럼 까닭을 가려 준다: 둘 다 실패하면 두 말을 함께 돌려준다.
   */
  @PluginMethod
  public void signIn(PluginCall call) {
    String clientId = call.getString("clientId", "");
    if (clientId == null || clientId.isEmpty()) {
      call.reject("clientId가 없다", "INVALID");
      return;
    }
    ask(
        new GetSignInWithGoogleOption.Builder(clientId).build(),
        new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
          @Override
          public void onResult(GetCredentialResponse response) {
            finish(call, response);
          }

          @Override
          public void onError(@NonNull GetCredentialException e) {
            // 사용자가 창을 닫았으면 CANCELED: 화면은 아무 말도 하지 않는다. 다만 구글은 이 앱의 서명(SHA-1)이 등록되지
            // 않았을 때도 "[16] ..." 취소로 돌려준다: 그건 실패다 (753번).
            if (closedByUser(e)) {
              call.reject(describe(e), "CANCELED");
              return;
            }
            String first = describe(e);
            ask(
                new GetGoogleIdOption.Builder()
                    .setServerClientId(clientId)
                    .setFilterByAuthorizedAccounts(false)
                    .build(),
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                  @Override
                  public void onResult(GetCredentialResponse response) {
                    finish(call, response);
                  }

                  @Override
                  public void onError(@NonNull GetCredentialException second) {
                    call.reject(first + " / " + describe(second), "FAILED");
                  }
                });
          }
        });
  }

  private void ask(
      CredentialOption option,
      CredentialManagerCallback<GetCredentialResponse, GetCredentialException> callback) {
    GetCredentialRequest request =
        new GetCredentialRequest.Builder().addCredentialOption(option).build();
    CredentialManager.create(getContext())
        .getCredentialAsync(
            getActivity(),
            request,
            new CancellationSignal(),
            ContextCompat.getMainExecutor(getContext()),
            callback);
  }

  private static void finish(PluginCall call, GetCredentialResponse response) {
    Credential credential = response.getCredential();
    if (credential instanceof CustomCredential
        && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())) {
      JSObject result = new JSObject();
      result.put("idToken", GoogleIdTokenCredential.createFrom(credential.getData()).getIdToken());
      call.resolve(result);
    } else {
      call.reject("구글 계정이 아니다", "FAILED");
    }
  }

  private static boolean closedByUser(GetCredentialException e) {
    return e instanceof GetCredentialCancellationException
        && !String.valueOf(e.getMessage()).contains("[16]");
  }

  private static String describe(GetCredentialException e) {
    return e.getClass().getSimpleName() + ": " + e.getMessage();
  }
}
