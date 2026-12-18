import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { isAdminUser } from '@/lib/admin';
import { isCloudConfigured } from '@/lib/cloud/config';
import { runManualAppImprovement } from '@/lib/cloud/jobs';

/**
 * アプリ改善の手動実行（管理者専用）。
 * 自動実行のスケジュールを待たず、対象 Issue の確認とジョブ開始を行う。
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!isAdminUser(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (!isCloudConfigured()) {
      return NextResponse.json(
        { error: 'アプリ改善の実行に必要な設定が不足しています' },
        { status: 503 },
      );
    }

    const result = await runManualAppImprovement(req.nextUrl.origin);
    return NextResponse.json({ ok: true, ...result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Manual app improvement error:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
