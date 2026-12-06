import { Capacitor, registerPlugin } from '@capacitor/core'
import { api } from '@web/api/client'

/**
 * 구글 계정 연결 (decisions.md 751번). 로그인은 선택이다: 설정의 단추로 지금 회사를 구글 계정에 묶어 두면 앱을 지우거나 기기를 바꿔도 같은
 * 계정으로 되찾는다. 이미 회사가 묶인 계정으로 들어오면 묻지 않고 계정 쪽 회사를 불러온다(이 기기의 회사는 버린다).
 *
 * 안드로이드 앱에만 있다: 기기의 구글 계정 선택 창은 앱 안의 플러그인(GoogleAccountPlugin.java)이 띄운다. 토큰은 서버가 확인한다.
 */
const plugin = registerPlugin<{
  signIn(options: { clientId: string }): Promise<{ idToken: string }>
}>('GoogleAccount')

export type AccountState = { clientId: string; linked: boolean }
/** linked: 지금 회사를 묶었다. switched: 계정의 회사로 바뀌었다(화면을 다시 불러야 한다). canceled: 창을 닫았다. */
export type LinkResult = 'linked' | 'switched' | 'canceled' | 'failed'

/** 이 화면이 계정 선택 창을 띄울 수 있는가: 안드로이드 앱이고 플러그인이 든 빌드다. */
export function googleAvailable(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('GoogleAccount')
}

/** 서버에 계정 연결이 켜져 있으면 그 상태. 꺼져 있거나(클라이언트 ID 없음) 앱이 아니면 null: 단추를 그리지 않는다. */
export async function accountState(): Promise<AccountState | null> {
  if (!googleAvailable()) return null
  const { data } = await api.GET('/api/account').catch(() => ({ data: undefined }))
  return data?.googleClientId ? { clientId: data.googleClientId, linked: data.linked } : null
}

let lastError = ''
/** 마지막 연결이 실패한 까닭 (753번): 설정 화면이 작게 보여 준다. 기기의 계정 창이 낸 말이거나 '서버'다. */
export const linkError = () => lastError

export async function linkGoogle(clientId: string): Promise<LinkResult> {
  lastError = ''
  let idToken: string
  try {
    idToken = (await plugin.signIn({ clientId })).idToken
  } catch (e) {
    const { code, message } = e as { code?: string; message?: string }
    if (code === 'CANCELED') return 'canceled'
    lastError = (message ?? '').slice(0, 160)
    return 'failed'
  }
  const { data } = await api
    .POST('/api/account/google', { body: { idToken } })
    .catch(() => ({ data: undefined }))
  if (!data?.linked) {
    lastError = '서버가 계정을 확인하지 못했어요'
    return 'failed'
  }
  return data.switched ? 'switched' : 'linked'
}
