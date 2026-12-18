export type PeerRiskLevel = 'low' | 'medium' | 'high';
export type PeerRiskSeverity = 'medium' | 'high';

export interface PeerSafetyFinding {
  code: string;
  severity: PeerRiskSeverity;
  message: string;
}

export interface PeerSafetyAssessment {
  allowed: boolean;
  riskLevel: PeerRiskLevel;
  findings: PeerSafetyFinding[];
  guidance: string;
}

interface SafetyRule {
  code: string;
  severity: PeerRiskSeverity;
  message: string;
  pattern: RegExp;
}

export const PEER_SAFETY_GUIDANCE =
  'Katalyse内の共有機能で完結させ、外部への直接送金やパスワード・認証コードなどの秘密情報の提供には応じないでください。不安な場合は取引を中止し、相手を確認してから通報・取消してください。';

const SAFETY_RULES: SafetyRule[] = [
  {
    code: 'off_platform_payment',
    severity: 'high',
    message: '外部への直接送金・振込・暗号資産の要求',
    pattern: /(振込|送金|口座番号|口座へ|先払い|前払い|先に支払|保証金|供託金|ギフトカード|giftcard|itunes|bitcoin|ビットコイン|暗号資産|crypto|paypay|venmo|banktransfer|wiretransfer)/,
  },
  {
    code: 'credential_request',
    severity: 'high',
    message: 'パスワード・認証コード・本人確認情報の要求',
    pattern: /(パスワード|暗証番号|認証コード|確認コード|ワンタイム|otp|セキュリティコード|cvv|カード番号|クレジットカード番号|マイナンバー|本人確認書類|身分証明書|運転免許証|在留カード|銀行口座|口座情報)/,
  },
  {
    code: 'guaranteed_profit',
    severity: 'high',
    message: '元本保証・高配当などの不審な勧誘',
    pattern: /(必ず儲かる|絶対に儲かる|確実に儲かる|必ず稼げる|元本保証|返金保証|高配当|高利回り|不労所得|guaranteedreturn|riskfree|noscam)/,
  },
  {
    code: 'urgency_pressure',
    severity: 'medium',
    message: '期限や緊急性を強調する表現',
    pattern: /(今すぐ|急いで|至急|本日中|今日中|今だけ|限定.{0,4}(枠|人数)|返事がなければ)/,
  },
  {
    code: 'off_platform_contact',
    severity: 'medium',
    message: '外部連絡先やリンクへの誘導',
    pattern: /(lineid|line@|ライン|telegram|テレグラム|whatsapp|discord|電話番号|携帯番号|外部サイト|https?:\/\/|www\.)/,
  },
];

function normalize(value: string): { text: string; compact: string } {
  const text = value.normalize('NFKC').toLowerCase();
  return {
    text,
    compact: text.replace(/[\s\u200B-\u200D\uFEFF]+/g, ''),
  };
}

export function assessPeerContent(input: {
  title?: string | null;
  description?: string | null;
  message?: string | null;
}): PeerSafetyAssessment {
  const raw = [input.title, input.description, input.message]
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
    .join('\n');
  const normalized = normalize(raw);

  const findings = SAFETY_RULES
    .filter((rule) => rule.pattern.test(normalized.text) || rule.pattern.test(normalized.compact))
    .map(({ code, severity, message }) => ({ code, severity, message }));

  const hasHigh = findings.some((finding) => finding.severity === 'high');
  const hasMedium = findings.some((finding) => finding.severity === 'medium');
  const riskLevel: PeerRiskLevel = hasHigh ? 'high' : hasMedium ? 'medium' : 'low';

  return {
    allowed: !hasHigh,
    riskLevel,
    findings,
    guidance: PEER_SAFETY_GUIDANCE,
  };
}

export function peerSafetyBlockMessage(assessment: PeerSafetyAssessment): string {
  const detected = assessment.findings
    .map((finding) => finding.message)
    .join('、');
  return detected
    ? `安全上の理由でこの内容は登録できません（検出: ${detected}）。${PEER_SAFETY_GUIDANCE}`
    : `安全上の理由でこの内容は登録できません。${PEER_SAFETY_GUIDANCE}`;
}
