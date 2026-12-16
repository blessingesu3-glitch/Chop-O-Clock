import { NextRequest } from 'next/server';
import webpush from 'web-push';
import { checkConfigured, jsonError } from '@/lib/notifications/server';
import { localFields, dueNow } from '@/lib/notifications/due';
import { getAdmin } from '@/lib/supabase/server';
export const runtime = 'nodejs';
export const maxDuration = 60;
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return jsonError('Unauthorized', 401);
  if (!checkConfigured()) return jsonError('Push is not configured', 503);
  const admin = getAdmin()!;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT!, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  const {data:rows,error} = await admin.from('push_subscriptions').select('id,user_id,subscription,timezone,workdays,local_time,last_decision_date,last_notified_date').eq('enabled',true).limit(1000);
  if (error) return jsonError('Unable to load reminders', 500);
  const now = new Date(); const windowMin = Math.min(20, Math.max(1, +(process.env.REMINDER_WINDOW_MINUTES || 6)));
  let sent=0, skipped=0, failed=0;
  for (const row of rows || []) {
    try {
      const nowLocal = localFields(now, row.timezone);
      if (!dueNow(row,now,windowMin)) {skipped++;continue;}
      if (row.user_id) {
        const {data:decision,error:decisionError} = await admin.from('dinner_decisions').select('id').eq('user_id',row.user_id).eq('local_date',nowLocal.localDate).limit(1);
        if (decisionError) {failed++;continue;}
        if (decision?.length) {skipped++;continue;}
      }
      // Conditional claim prevents overlapping cron invocations from sending duplicates.
      const {data:claimed,error:claimError} = await admin.from('push_subscriptions').update({ last_notified_date:nowLocal.localDate }).eq('id',row.id).or(`last_notified_date.is.null,last_notified_date.lt.${nowLocal.localDate}`).select('id');
      if (claimError || !claimed?.length) {skipped++;continue;}
      try {
        await webpush.sendNotification(row.subscription, JSON.stringify({ title:"Omo, you don close? ⏰",body:"It's Chop O'Clock! What are we eating tonight?",date:nowLocal.localDate }), {TTL:60*60,urgency:'normal'});
        sent++;
      } catch (pushError) {
        failed++;
        const status = (pushError as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await admin.from('push_subscriptions').delete().eq('id',row.id);
        else await admin.from('push_subscriptions').update({ last_notified_date:null }).eq('id',row.id);
      }
    } catch { failed++; }
  }
  return Response.json({sent,skipped,failed, checked:(rows || []).length, runAt: now.toISOString()});
}
