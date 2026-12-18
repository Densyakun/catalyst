import { describe, expect, it } from 'vitest';

import {
  assessPeerContent,
  PEER_SAFETY_GUIDANCE,
  peerSafetyBlockMessage,
} from '../../src/lib/safety/peer-guard';

describe('assessPeerContent', () => {
  it('blocks direct bank transfer solicitations', () => {
    const result = assessPeerContent({
      description: '保証金として先に銀行振込してください。口座番号を教えます。',
    });
    expect(result.allowed).toBe(false);
    expect(result.riskLevel).toBe('high');
    expect(result.findings.map((finding) => finding.code)).toContain('off_platform_payment');
  });

  it('blocks requests for passwords or verification codes', () => {
    const result = assessPeerContent({
      message: '本人確認のため認証コードとパスワードを教えてください。',
    });
    expect(result.allowed).toBe(false);
    expect(result.findings.map((finding) => finding.code)).toContain('credential_request');
  });

  it('blocks guaranteed-profit scams', () => {
    const result = assessPeerContent({
      title: '元本保証で必ず儲かる副業の招待',
    });
    expect(result.allowed).toBe(false);
    expect(result.findings.map((finding) => finding.code)).toContain('guaranteed_profit');
  });

  it('detects obfuscated wording with spaces and full-width characters', () => {
    const result = assessPeerContent({
      message: '先に振　込をお願いします。',
    });
    expect(result.allowed).toBe(false);
    expect(result.riskLevel).toBe('high');
  });

  it('allows ordinary community messages', () => {
    const result = assessPeerContent({
      title: '地域の清掃活動を手伝ってほしい',
      message: '道具はこちらで用意します。一緒に進めるメンバーを募集しています。',
    });
    expect(result.allowed).toBe(true);
    expect(result.riskLevel).toBe('low');
    expect(result.findings).toEqual([]);
    expect(result.guidance).toBe(PEER_SAFETY_GUIDANCE);
  });

  it('flags medium-risk urgency without blocking', () => {
    const result = assessPeerContent({
      message: '今すぐ申し込んでください。',
    });
    expect(result.allowed).toBe(true);
    expect(result.riskLevel).toBe('medium');
    expect(result.findings.map((finding) => finding.code)).toContain('urgency_pressure');
  });

  it('builds a user-facing block message with detected risks', () => {
    const result = assessPeerContent({
      message: '暗号資産で送金してください。',
    });
    const message = peerSafetyBlockMessage(result);
    expect(message).toContain('安全上の理由でこの内容は登録できません');
    expect(message).toContain('外部への直接送金');
    expect(message).toContain(PEER_SAFETY_GUIDANCE);
  });
});
