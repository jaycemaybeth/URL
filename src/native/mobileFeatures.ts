import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Share } from '@capacitor/share';
import { StatusBar, Style } from '@capacitor/status-bar';

export function isNativeRuntime(): boolean {
  return Capacitor.isNativePlatform();
}

export async function configureStatusBar(): Promise<void> {
  if (!isNativeRuntime()) return;
  try {
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setOverlaysWebView({ overlay: false });
  } catch {
    // Ignore plugin errors on unsupported devices/platforms.
  }
}

export async function triggerSelectionHaptic(): Promise<void> {
  if (!isNativeRuntime()) return;
  try {
    await Haptics.selectionStart();
    await Haptics.selectionChanged();
    await Haptics.selectionEnd();
  } catch {
    // Ignore plugin errors to avoid blocking UX.
  }
}

export async function triggerImpactHaptic(): Promise<void> {
  if (!isNativeRuntime()) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // Ignore plugin errors to avoid blocking UX.
  }
}

export async function shareCurrentModule(title: string, text: string): Promise<boolean> {
  try {
    if (isNativeRuntime()) {
      await Share.share({ title, text });
      return true;
    }
    const nav = typeof globalThis !== 'undefined' ? (globalThis.navigator as Navigator | undefined) : undefined;
    if (nav && typeof nav.share === 'function') {
      await nav.share({ title, text });
      return true;
    }
    if (nav?.clipboard) {
      await nav.clipboard.writeText(`${title}\n${text}`);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export async function scheduleTestNotification(): Promise<boolean> {
  if (!isNativeRuntime()) return false;
  try {
    const permission = await LocalNotifications.requestPermissions();
    if (permission.display !== 'granted') return false;

    await LocalNotifications.schedule({
      notifications: [
        {
          id: 1001,
          title: 'MedSeal+',
          body: 'Notificación local de prueba lista.',
          schedule: { at: new Date(Date.now() + 3000) },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

const DAILY_REMINDER_ID = 2001;

function parseTimeToHourMinute(dailyTime: string): { hour: number; minute: number } | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(dailyTime);
  if (!match) return null;
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

export async function configureDailyReminder(enabled: boolean, dailyTime: string): Promise<boolean> {
  if (!isNativeRuntime()) return false;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] });
    if (!enabled) return true;

    const parsed = parseTimeToHourMinute(dailyTime);
    if (!parsed) return false;

    const permission = await LocalNotifications.requestPermissions();
    if (permission.display !== 'granted') return false;

    await LocalNotifications.schedule({
      notifications: [
        {
          id: DAILY_REMINDER_ID,
          title: 'MedSeal+',
          body: 'Revisa tus módulos clínicos prioritarios del día.',
          schedule: {
            on: { hour: parsed.hour, minute: parsed.minute },
            repeats: true,
            allowWhileIdle: true,
          },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

export async function isDailyReminderScheduled(): Promise<boolean> {
  if (!isNativeRuntime()) return false;
  try {
    const pending = await LocalNotifications.getPending();
    return pending.notifications.some((notification) => notification.id === DAILY_REMINDER_ID);
  } catch {
    return false;
  }
}

export async function cancelDailyReminder(): Promise<boolean> {
  if (!isNativeRuntime()) return false;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] });
    return true;
  } catch {
    return false;
  }
}
