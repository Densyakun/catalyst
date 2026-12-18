export type ConnectionRiskLevel = 'safe' | 'caution' | 'high';

export interface ConnectionRiskAssessment {
  level: ConnectionRiskLevel;
  reasons: string[];
  guidance: string[];
}

/**
 * 人と人をつなぐ場面（共有アイデアの公開・支援の申し出）で、
 * 詐欺・犯罪への加担や個人情報の漏洩を防ぐための具体的な対策例。
 */
export const CONNECTION_RISK_MEASURES = [
  '金銭のやり取りはアプリ内の共有・支援機能を使い、金額と履歴を必ず記録する',
  '口座番号・暗証番号・認証コード・本人確認書類を人に渡したり教えたりしない',
  '「必ず儲かる」「元本保証」「保証金を先払い」などの勧誘は詐欺を疑う',
  '外部の連絡先（個人LINE・DMなど）へ早急に誘導する相手とはやり取りしない',
  '犯罪や違法行為への協力・代行・名義貸しを頼まれたら断り、記録を残す',
  '不安を感じた場合は送金・返信せず、消費者ホットライン（188）や警察相談専用電話（#9110）に相談する',
] as const;

const HIGH_RISK_RULES: Array<{ reason: string; pattern: RegExp }> = [
  {
    reason: '犯罪・違法行為への協力や代行の持ちかけ',
    pattern: /(一緒に|手伝って|代わりに|代行).*(詐欺|横領|脱税|万引き|窃盗|不正アクセス|ハッキング|薬物|覚醒剤)|(詐欺|横領|脱税|万引き|窃盗|不正アクセス|ハッキング|薬物|覚醒剤).*(手伝|代行|やろう|持ちかけ)/,
  },
  {
    reason: '口座・名義・本人確認書類の貸借や売買',
    pattern: /(口座|名義|キャッシュカード|本人確認書類|マイナンバー).*(貸し|貸して|売り|売って|譲って|渡して|提供して)/,
  },
  {
    reason: 'パスワードや認証情報の要求',
    pattern: /(パスワード|暗証番号|pin|ワンタイム|認証コード|クレジットカード番号|カード番号).*(教えて|送って|入力して|伝えて)|(教えて|送って|入力して).*(パスワード|暗証番号|ワンタイム|認証コード)/i,
  },
  {
    reason: '確実な利益や高額報酬をうたう勧誘',
    pattern: /(必ず|確実に).*(儲かる|増える|稼げる)|元本保証|高配当.*保証|簡単.*高収入|高額報酬.*(送金|振込|受取|受取)/,
  },
  {
    reason: '先払い・保証金・手数料の送金要求',
    pattern: /(先に|前払い|先払い).*(振込|送金|支払)|(保証金|手数料).*(先に|前払い|先払い|振込|送金)|保証金を(払|納|送)/,
  },
];

const CAUTION_RULES: Array<{ reason: string; pattern: RegExp }> = [
  {
    reason: 'アプリ外の連絡先への誘導',
    pattern: /(line|ライン|dm|sns|テレグラム|telegram|whatsapp|外部サイト|個人の連絡先).*(追加|連絡|登録|送って|教えて)/i,
  },
  {
    reason: '至急の支払い・送金の要求',
    pattern: /(今すぐ|至急|急いで|期限内に).*(支払|振込|送金|入金)/,
  },
  {
    reason: '個人情報の共有を求める内容',
    pattern: /(電話番号|住所|本名|メールアドレス|個人情報).*(教えて|共有して|送って)/,
  },
];

function normalizeText(values: Array<string | null | undefined>): string {
  return values
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
    .join('\n')
    .normalize('NFKC');
}

export function assessConnectionRisk(
  values: Array<string | null | undefined>,
): ConnectionRiskAssessment {
  const text = normalizeText(values);
  if (!text) {
    return { level: 'safe', reasons: [], guidance: [] };
  }

  const highReasons = HIGH_RISK_RULES
    .filter((rule) => rule.pattern.test(text))
    .map((rule) => rule.reason);
  if (highReasons.length > 0) {
    return {
      level: 'high',
      reasons: highReasons,
      guidance: [...CONNECTION_RISK_MEASURES],
    };
  }

  const cautionReasons = CAUTION_RULES
    .filter((rule) => rule.pattern.test(text))
    .map((rule) => rule.reason);
  if (cautionReasons.length > 0) {
    return {
      level: 'caution',
      reasons: cautionReasons,
      guidance: [...CONNECTION_RISK_MEASURES],
    };
  }

  return { level: 'safe', reasons: [], guidance: [] };
}

export function riskErrorMessage(assessment: ConnectionRiskAssessment): string {
  return `安全上の理由で送信できません（${assessment.reasons.join('、')}）。${assessment.guidance.slice(0, 3).join(' / ')}`;
}
