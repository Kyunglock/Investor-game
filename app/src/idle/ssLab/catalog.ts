export type SSConcept = {
  id: string
  name: string
  title: string
  role: string
  color: string
  symbol: string
  skill: string
  trigger: string
  effect: string
  synergy: string
  visual: string
}

export const SS_CATS: readonly SSConcept[] = [
  {
    id: '01-eclipse',
    name: '월식냥',
    title: '검은 달의 사수',
    role: '집중 공격',
    color: '#d9b66d',
    symbol: '☾',
    skill: '개기월식',
    trigger: '일정 횟수 사격 시 초승달 표식을 남깁니다.',
    effect:
      '아군 명중으로 달을 채우고, 완충되면 누적 타격에 비례한 추가 피해를 줍니다. 피해에는 상한이 있으며 대상 처치 시 남은 충전은 다음 대상으로 이어집니다.',
    synergy: '빠르게 사격하는 동료',
    visual: '초승달 → 보름달 → 금빛 테두리의 검은 달',
  },
  {
    id: '02-solar',
    name: '일륜냥',
    title: '새벽을 여는 빛',
    role: '지속 화력',
    color: '#ffba48',
    symbol: '☀',
    skill: '태양의 장전',
    trigger: '연속 사격으로 열기를 모읍니다.',
    effect:
      '열기가 차면 잠시 아군 탄환에 태양의 불씨를 붙입니다. 불씨는 적중한 대상에게 짧은 지속 피해를 주며 중첩에는 상한이 있습니다.',
    synergy: '끊김 없이 공격하는 편성',
    visual: '작은 태양 충전 → 금빛 탄환 → 불씨 잔광',
  },
  {
    id: '03-nebula',
    name: '성운냥',
    title: '별구름의 설계자',
    role: '광역 공격',
    color: '#b788ec',
    symbol: '✧',
    skill: '성운 집속',
    trigger: '주기적으로 대상 주변에 별구름을 만듭니다.',
    effect:
      '구름 안에 들어온 탄환의 일부 에너지를 저장한 뒤 주변 적에게 나누어 방출합니다. 같은 탄환은 한 번만 저장합니다.',
    synergy: '여러 적을 상대하는 편성',
    visual: '보랏빛 구름 → 별빛 응축 → 방사형 별 조각',
  },
  {
    id: '04-comet',
    name: '혜성냥',
    title: '궤도를 가르는 섬광',
    role: '관통 공격',
    color: '#6ecfce',
    symbol: '➶',
    skill: '혜성 탄도',
    trigger: '일정 횟수 사격 후 다음 탄환을 강화합니다.',
    effect:
      '강화 탄환이 일직선의 적을 관통합니다. 뒤쪽 대상일수록 피해가 줄며 관통 횟수에는 제한이 있습니다.',
    synergy: '일렬로 몰려오는 적',
    visual: '민트색 조준선 → 혜성 탄환 → 짧은 은빛 꼬리',
  },
  {
    id: '05-chrono',
    name: '시간냥',
    title: '한 발 앞선 순간',
    role: '재사용 지원',
    color: '#cba16b',
    symbol: '⌛',
    skill: '모래시계 역행',
    trigger: '모래시계가 차면 재사용 대기 중인 아군 스킬 하나를 고릅니다.',
    effect:
      '남은 대기시간이 가장 긴 스킬을 조금 앞당깁니다. 시간냥 자신의 스킬과 다른 시간 단축 효과는 대상에서 제외합니다.',
    synergy: '대기시간이 긴 강력한 스킬',
    visual: '모래 상승 → 시계 고리 역회전 → 아군 금빛 맥동',
  },
  {
    id: '06-thunder',
    name: '뇌운냥',
    title: '먹구름 속 번개',
    role: '연쇄 공격',
    color: '#f4d953',
    symbol: 'ϟ',
    skill: '연쇄 뇌격',
    trigger: '명중으로 전하를 충전합니다.',
    effect:
      '완충된 탄환이 가까운 적에게 차례로 번개를 전달합니다. 같은 적에게 되돌아가지 않으며 단일 대상에게는 첫 타격만 적용됩니다.',
    synergy: '밀집한 적 무리',
    visual: '노란 전하 → 지그재그 번개 → 작은 잔류 스파크',
  },
  {
    id: '07-lotus',
    name: '설련냥',
    title: '설원에 피는 온기',
    role: '방어 회복',
    color: '#f3b8cf',
    symbol: '❀',
    skill: '설련의 가호',
    trigger: '방어선이 피해를 받은 뒤 주기적으로 발동합니다.',
    effect:
      '방어선의 체력을 조금 회복하고 잠시 보호막을 씌웁니다. 체력이 가득 차 있으면 보호막만 부여합니다.',
    synergy: '오래 버티는 전투',
    visual: '연꽃 개화 → 흰 꽃잎 → 분홍 보호막',
  },
  {
    id: '08-obsidian',
    name: '흑요냥',
    title: '균열을 읽는 눈',
    role: '방어 약화',
    color: '#bf6ed4',
    symbol: '◆',
    skill: '흑요의 균열',
    trigger: '같은 대상을 연속으로 맞히면 균열을 새깁니다.',
    effect:
      '일정 시간 대상이 받는 피해를 늘립니다. 중첩되지 않고 지속시간만 갱신되어 집중 공격을 돕습니다.',
    synergy: '보스 집중 공격',
    visual: '보라 균열 표식 → 결정 파편 → 균열 섬광',
  },
  {
    id: '09-crystal',
    name: '수정냥',
    title: '빛을 나누는 결정',
    role: '분열 공격',
    color: '#9de6df',
    symbol: '◇',
    skill: '수정 굴절',
    trigger: '주기적으로 다음 탄환에 수정막을 씌웁니다.',
    effect:
      '첫 대상에 명중하면 작은 파편 탄환이 근처 다른 적에게 퍼집니다. 파편은 다시 분열하지 않습니다.',
    synergy: '중앙의 적을 먼저 겨냥하는 편성',
    visual: '수정 렌즈 → 굴절 광선 → 세 갈래 파편',
  },
  {
    id: '10-white-night',
    name: '백야냥',
    title: '꺼지지 않는 별등',
    role: '공격 지원',
    color: '#bfccff',
    symbol: '✦',
    skill: '백야의 등불',
    trigger: '주기적으로 팀 위에 등불을 밝힙니다.',
    effect:
      '짧은 시간 아군의 치명타 확률을 높입니다. 이미 확률 상한에 도달한 동료에게는 치명타 피해 보너스를 대신 줍니다.',
    synergy: '치명타 중심 편성',
    visual: '별등 점등 → 은빛 오라 → 탄환의 별빛 반짝임',
  },
  {
    id: '11-dragon',
    name: '용왕냥',
    title: '푸른 물결의 왕',
    role: '범위 제어',
    color: '#74c39c',
    symbol: '≈',
    skill: '용왕의 해일',
    trigger: '진주가 차면 전방으로 해일을 보냅니다.',
    effect:
      '넓은 범위에 피해를 주고 일반 적을 잠시 둔화합니다. 둔화가 통하지 않는 보스에게는 추가 타격을 줍니다.',
    synergy: '빠르게 접근하는 적 대응',
    visual: '진주 발광 → 청록 물결 → 금빛 물보라',
  },
  {
    id: '12-phoenix',
    name: '봉황냥',
    title: '다시 타오르는 날개',
    role: '위기 역전',
    color: '#ff8661',
    symbol: '♨',
    skill: '불사조의 날개',
    trigger: '방어선 체력이 낮아질 때 긴 대기시간을 두고 발동합니다.',
    effect:
      '짧은 보호막으로 방어선을 지키고 강화 탄환을 연속 발사합니다. 무적이나 무한 부활은 제공하지 않습니다.',
    synergy: '위험 구간을 돌파하는 편성',
    visual: '붉은 깃털 → 양옆 날개 섬광 → 금빛 불꽃 탄환',
  },
  {
    id: '13-guardian',
    name: '해태냥',
    title: '성문을 지키는 종',
    role: '방어 지원',
    color: '#c8ad8c',
    symbol: '◉',
    skill: '수호의 종',
    trigger: '주기적으로 금빛 방울을 울립니다.',
    effect:
      '방어선이 받는 다음 몇 번의 피해를 줄입니다. 효과가 끝날 때 막아 낸 피해 일부를 충격파로 돌려줍니다.',
    synergy: '큰 공격을 버티는 전투',
    visual: '종의 파동 → 돌빛 문양 → 원형 반격파',
  },
  {
    id: '14-deer',
    name: '천록냥',
    title: '숲의 숨결',
    role: '성장 지원',
    color: '#b4ce8b',
    symbol: '♧',
    skill: '천록의 축복',
    trigger: '아군이 적을 처치하면 새싹을 모읍니다.',
    effect:
      '새싹이 차면 잠시 팀 공격속도를 높입니다. 처치가 없는 보스전에서는 느리게 자동 충전합니다.',
    synergy: '잔적 처치와 보스전 연결',
    visual: '새싹 수집 → 잎사귀 고리 → 연녹색 발광',
  },
  {
    id: '15-mer-cat',
    name: '인어냥',
    title: '진주빛 선율',
    role: '약화 지원',
    color: '#b3b9f8',
    symbol: '♫',
    skill: '진주의 노래',
    trigger: '주기적으로 전방에 음파를 보냅니다.',
    effect:
      '맞은 일반 적의 공격속도를 잠시 낮춥니다. 제어에 면역인 보스에게는 진주 표식을 남겨 다음 아군 타격을 강화합니다.',
    synergy: '공격 빈도가 높은 적 대응',
    visual: '조개 빛 → 겹쳐지는 음파 → 진주 표식',
  },
  {
    id: '16-gold',
    name: '황금냥',
    title: '황금 왕관의 명령',
    role: '단발 강화',
    color: '#ffd16b',
    symbol: '♛',
    skill: '왕의 일격',
    trigger: '주기적으로 공격력이 가장 높은 동료에게 왕관을 부여합니다.',
    effect:
      '그 동료의 다음 한 발을 강화합니다. 분열·추가 타격은 원본 한 발에만 적용해 보너스가 반복되지 않습니다.',
    synergy: '한 발이 강한 동료',
    visual: '작은 왕관 → 황금 장전 → 동전형 충격 고리',
  },
  {
    id: '17-count',
    name: '백작냥',
    title: '붉은 계약의 사수',
    role: '마무리 공격',
    color: '#df7998',
    symbol: '♜',
    skill: '진홍의 계약',
    trigger: '주기적으로 체력이 낮은 적에게 계약을 남깁니다.',
    effect:
      '대상의 잃은 체력에 비례한 추가 피해를 줍니다. 보스 피해에는 별도 상한을 두며 즉사 효과는 없습니다.',
    synergy: '마지막 체력을 빠르게 정리',
    visual: '루비 인장 → 붉은 선 → 작은 장미빛 폭발',
  },
  {
    id: '18-dream',
    name: '몽환냥',
    title: '구름 위의 자장가',
    role: '군중 제어',
    color: '#c6a2ef',
    symbol: '☁',
    skill: '꿈구름',
    trigger: '주기적으로 적 무리 위에 작은 꿈구름을 띄웁니다.',
    effect:
      '일반 적을 잠시 멈추며 피해를 받으면 깨어납니다. 보스에게는 정지 대신 짧은 피해 약화를 적용합니다.',
    synergy: '방어선이 회복할 시간 확보',
    visual: '보랏빛 구름 → 졸음 별 → 깨어나는 별가루',
  },
  {
    id: '19-prism',
    name: '무지개냥',
    title: '일곱 빛의 합주',
    role: '다양성 지원',
    color: '#e6b5e2',
    symbol: '❖',
    skill: '프리즘 합주',
    trigger: '서로 다른 동료가 명중할 때마다 색을 모읍니다.',
    effect:
      '여러 동료의 색이 모이면 무지개 탄환이 발사됩니다. 같은 동료의 연속 사격만으로는 빠르게 완성되지 않습니다.',
    synergy: '다양한 동료가 함께 사격하는 팀',
    visual: '색 조각 → 프리즘 회전 → 무지개 부채꼴 섬광',
  },
  {
    id: '20-star-warden',
    name: '별수호냥',
    title: '마지막 별의 방패',
    role: '보호 반격',
    color: '#83cde9',
    symbol: '★',
    skill: '별의 보루',
    trigger: '주기적으로 방어선 앞에 별 방패를 펼칩니다.',
    effect:
      '정해진 양의 피해를 흡수합니다. 방패가 소진되거나 시간이 끝나면 남은 에너지를 별 탄환으로 바꾸며 피해에는 상한이 있습니다.',
    synergy: '방어와 공격을 함께 챙기는 편성',
    visual: '별 방패 → 금빛 균열 → 별 탄환 반격',
  },
]

/** URL 플래그가 아니라 서버가 승인한 테스트 회사만 허용한다. */
export function canUseSSLab(company: { sandbox?: boolean } | null | undefined) {
  return company?.sandbox === true
}

/** 시험 뽑기는 균등 확률이며 실제 뽑기 확률·재화·보유 목록에 관여하지 않는다. */
export function drawSS(count: 1 | 10, random = Math.random): SSConcept[] {
  return Array.from(
    { length: count },
    () => SS_CATS[Math.min(SS_CATS.length - 1, Math.max(0, Math.floor(random() * SS_CATS.length)))],
  )
}
