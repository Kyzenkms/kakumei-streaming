import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { getApiBase } from './api';
import { usePrefs } from './prefs';

const DISMISS_KEY = 'kakumei.update.dismissed';
const SEEN_KEY = 'kakumei.whatsnew';
// Hardcoded floor: older incompatible builds below this version cannot skip the upgrade gate.
const HARDCODED_MIN_SUPPORTED = '1.0.0';

type UpdateInfo = {
  latest: string;
  min?: string;
  mandatory?: boolean;
  title?: string;
  subtitle?: string;
  whatsNew?: string[];
  url: string;
};

const KAKUMEI_2_UPGRADE_HIGHLIGHTS = [
  'Kakumei 2.0 Crystal OLED UI — Pure black contrast with frosted glass cards and fluid motion',
  '5x Faster Downloads — Priority tgdl v2 + parallel anime resolver & instant prefetch',
  'Editorial Weekly Pulse — Visual timeline layout for upcoming premieres and schedules',
  'Custom Avatar Studio & Caption Backing — Personalized player chrome and studio themes',
];

function parts(v: string): number[] {
  return String(v || '0').split(/[.\-+]/).map((n) => parseInt(n, 10) || 0);
}

export function isNewer(a: string, b: string): boolean {
  const pa = parts(a);
  const pb = parts(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  }
  return false;
}

const WHATS_NEW: Record<string, string[]> = {
  '1.1.17': [
    'Frosted glassmorphism update & What\'s New banner with Skip support and mandatory floor gate',
    'Instant upgrade prompt when Kakumei 2.0 (Crystal OLED UI) is ready for your phone',
    'Faster download link resolution across direct file mirrors and anime servers',
  ],
  '1.1.16': [
    'Downloads are direct now: links open straight at the file — no link-generator page in between',
    'Anime downloads fixed: episodes find their real download files instead of a player page',
    'Live TV grew up: every channel category — News, regional, devotional, music and more, 1,200+ channels',
    'The main server tab is now simply "Kakumei"',
  ],
  '1.1.15': [
    'Chat now shows who said what: colour + avatar per person',
    'Tiny message bubble over the video when someone chats — tap to open the party',
    'Bell toggle in the party header to turn bubbles off',
    'This update is required — older versions must update to keep watching',
  ],
  '1.1.14': [
    'App now installs and shows as "Kakumei" instead of the long package-style name',
    'Desktop host now actually drives party sync (position, play/pause, seeks)',
    'Removed the desktop +10s guest seek on resume — resumes match the host exactly',
  ],
  '1.1.13': [
    'Sync is now exact — guests no longer land 10 seconds (or a minute) ahead on resume',
    'Party panel keeps showing the live room after switching episodes or streams',
    'Settings now has a Legal page (DMCA, privacy, terms)',
  ],
  '1.0.13': [
    'Switching episodes no longer ends the party or reloads to the resolving page',
    'Guests hop episodes in place — chat, sync and controls stay connected',
    'Sync no longer jumps about a minute ahead when the host phone clock differs from the PC',
  ],
  '1.0.12': [
    'Party host screen stays awake so the room code never dies mid-session',
    'Hosting reconnects the instant you return to the app',
    'Join errors now say what actually happened (code wrong vs host offline vs network)',
    'Keep the party app open while hosting — closing it ends the room for guests',
  ],
  '1.0.11': [
    'Watch party host reconnects itself — "party code does not exist" is gone',
    'Guests retry the join while the host re-registers instead of failing',
    'Anime episodes that only have embed servers open straight away (no stuck spinner)',
    'Stream requests time out with a Retry instead of loading forever',
    'Subtitles follow the real video clock (250ms) and never double-render',
  ],
  '1.0.10': [
    'Joining a party from Home now opens the host\'s exact title, season and episode',
    'Party sync: guests follow episode and dub changes instantly, drift stays clamped',
    'Party chat no longer doubles your own messages',
  ],
  '1.0.9': [
    'Watch party joining fixed: "failed to create new data channels" is gone',
    'Player controls sit dead-centre in landscape and portrait',
    'Subtitle colour picker is now a real wheel — drag for any colour',
    'Watch Party button on Home: create or join a room from the corner',
    'Cards show full titles — no more cut-off names in search',
  ],
  '1.0.8': [
    'Watch party joining fixed: guests now register with the signaling server',
    'Party invite opens Kakumei directly with the room code, at the right episode',
  ],
  '1.0.7': [
    'Seek bar rebuilt: drag anywhere on it, no more snapping back to the start',
    'Subtitles stay on the track you picked when switching episodes or qualities',
    'Subtitle sync now covers ±30 seconds, with WebVTT timing-map support',
    'Colour wheel: 24 hues plus black, charcoal and 8 tone levels',
    'Wrong-movie subtitle matches filtered out on the server',
  ],
  '1.0.6': [
    'Episode lists now come from Kakumei itself, so seasons and episode numbers match exactly',
    'Series opened from search show the correct episodes right away',
    'Next episode follows Kakumei ordering, skipping episodes the source does not carry',
  ],
  '1.0.5': [
    'Colour picker rebuilt: tap a hue, then a tone',
    'Seek bar no longer snaps back after seeking',
    'Series opened from search now load the full episode list',
    'Playback starts sooner: metadata loads after the stream',
    'Next episode preloads in the background while you watch',
  ],
  '1.0.4': [
    'Player rebuilt: portrait and landscape each get their own controls',
    'Episodes now have a season dropdown and instant search',
    'Watch party docks to the side while the video shrinks beside chat',
    'Audio row highlights the language you are watching',
    'New Black Luxury theme plus a custom colour wheel',
    'Background play toggle in Settings',
    'Smarter anime matching — right season, no live-action mix-ups',
  ],
};

export function WhatsNew() {
  const { t } = usePrefs();
  const [entry, setEntry] = useState<{ version: string; items: string[] } | null>(null);

  useEffect(() => {
    const version = Constants.expoConfig?.version || '';
    const items = WHATS_NEW[version];
    if (!items) return;
    let alive = true;
    AsyncStorage.getItem(SEEN_KEY).then((seen) => {
      if (!alive || seen === version) return;
      setTimeout(() => { if (alive) setEntry({ version, items }); }, 700);
    }).catch(() => {});
    return () => { alive = false; };
  }, []);

  if (!entry) return null;
  const dismiss = () => {
    AsyncStorage.setItem(SEEN_KEY, entry.version).catch(() => {});
    setEntry(null);
  };

  return (
    <View style={styles.wnWrap}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.62)' }]} onPress={dismiss} />
      <LinearGradient
        colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.05)', 'rgba(22,20,30,0.94)']}
        style={styles.wnCard}
      >
        <View style={[styles.wnGlow, { backgroundColor: t.accent }]} />
        <Text style={[styles.wnKicker, { color: t.accent }]}>NEW IN {entry.version}</Text>
        <Text style={styles.wnTitle}>What&apos;s new</Text>
        <View style={{ gap: 11, marginTop: 16 }}>
          {entry.items.map((line) => (
            <View key={line} style={styles.wnRow}>
              <View style={[styles.wnDot, { backgroundColor: t.accent }]} />
              <Text style={styles.wnItem}>{line}</Text>
            </View>
          ))}
        </View>
        <Pressable onPress={dismiss} style={[styles.wnBtn, { backgroundColor: t.accent }]}>
          <Text style={[styles.wnBtnText, { color: t.onAccent }]}>Start watching</Text>
        </Pressable>
      </LinearGradient>
    </View>
  );
}

export function UpdateGate() {
  const { t } = usePrefs();
  const [forced, setForced] = useState<UpdateInfo | null>(null);
  const [soft, setSoft] = useState<UpdateInfo | null>(null);

  useEffect(() => {
    const current = Constants.expoConfig?.version || '1.1.17';
    if (Platform.OS === 'android' && isNewer(HARDCODED_MIN_SUPPORTED, current)) {
      setForced({
        latest: '2.0.0',
        min: HARDCODED_MIN_SUPPORTED,
        mandatory: true,
        title: 'Required Kakumei Update',
        subtitle: 'This version is below the minimum supported build floor. Install the latest APK to keep watching.',
        whatsNew: KAKUMEI_2_UPGRADE_HIGHLIGHTS,
        url: 'https://noctra.solisk.org/downloads/kakumei-2.0.0.apk',
      });
      return;
    }

    let alive = true;
    (async () => {
      const bases = Array.from(new Set([getApiBase(), 'https://noctra.solisk.org'].filter(Boolean)));
      for (const base of bases) {
        try {
          const ctl = new AbortController();
          const timer = setTimeout(() => ctl.abort(), 5000);
          const r = await fetch(`${base}/version.json`, { signal: ctl.signal, cache: 'no-store' });
          clearTimeout(timer);
          if (!r.ok) continue;
          const payload = await r.json();
          const info: UpdateInfo | undefined = payload?.kakumei2?.android || payload?.android;
          if (!alive || !info?.latest || !info?.url) continue;

          if (Boolean(info.mandatory) || isNewer(info.min || '0.0.0', current)) {
            setForced({
              ...info,
              whatsNew: info.whatsNew?.length ? info.whatsNew : KAKUMEI_2_UPGRADE_HIGHLIGHTS,
            });
            return;
          }
          if (isNewer(info.latest, current)) {
            const dismissed = await AsyncStorage.getItem(`${DISMISS_KEY}:${info.latest}`);
            if (alive && dismissed !== '1') {
              setSoft({
                ...info,
                whatsNew: info.whatsNew?.length ? info.whatsNew : KAKUMEI_2_UPGRADE_HIGHLIGHTS,
              });
            }
          }
          return;
        } catch {
          /* try next base URL or continue offline */
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (forced) {
    const bullets = forced.whatsNew?.length ? forced.whatsNew : KAKUMEI_2_UPGRADE_HIGHLIGHTS;
    return (
      <View style={styles.lockWrap}>
        <LinearGradient
          colors={['rgba(245,158,11,0.18)', 'rgba(255,255,255,0.06)', 'rgba(12,13,20,0.96)']}
          style={styles.glassCard}
        >
          <View style={[styles.glassOrb, { backgroundColor: '#f59e0b' }]} />
          <View style={[styles.tierBadge, { borderColor: 'rgba(245,158,11,0.45)', backgroundColor: 'rgba(245,158,11,0.14)' }]}>
            <Text style={[styles.tierBadgeText, { color: '#fbbf24' }]}>REQUIRED UPDATE · HARDCODED</Text>
          </View>
          <Text style={styles.lockTitle}>{forced.title || 'Update required to continue'}</Text>
          <Text style={styles.lockBody}>
            {forced.subtitle || `Kakumei ${forced.latest} is required for your device. Earlier builds are disabled.`}
          </Text>
          <View style={styles.whatsNewBox}>
            <Text style={styles.whatsNewLabel}>WHAT&apos;S NEW IN v{forced.latest}</Text>
            {bullets.map((line) => (
              <View key={line} style={styles.wnRow}>
                <View style={[styles.wnDot, { backgroundColor: '#fbbf24' }]} />
                <Text style={styles.wnItem}>{line}</Text>
              </View>
            ))}
          </View>
          <Pressable style={[styles.lockBtn, { backgroundColor: '#f59e0b' }]} onPress={() => Linking.openURL(forced.url)}>
            <Text style={[styles.lockBtnText, { color: '#09090b' }]}>Update to v{forced.latest}</Text>
          </Pressable>
          <Text style={styles.mandatoryFoot}>This mandatory update cannot be skipped or dismissed.</Text>
        </LinearGradient>
      </View>
    );
  }

  if (!soft) return null;
  const bullets = soft.whatsNew?.length ? soft.whatsNew : KAKUMEI_2_UPGRADE_HIGHLIGHTS;
  const dismissSoft = () => {
    AsyncStorage.setItem(`${DISMISS_KEY}:${soft.latest}`, '1').catch(() => {});
    setSoft(null);
  };

  return (
    <View style={styles.wnWrap}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(3,4,9,0.72)' }]} onPress={dismissSoft} />
      <LinearGradient
        colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.06)', 'rgba(13,15,24,0.94)']}
        style={styles.glassCard}
      >
        <View style={[styles.glassOrb, { backgroundColor: t.accent }]} />
        <View style={styles.tierRow}>
          <View style={[styles.tierBadge, { borderColor: 'rgba(255,255,255,0.24)', backgroundColor: 'rgba(255,255,255,0.08)' }]}>
            <Text style={[styles.tierBadgeText, { color: t.accent }]}>KAKUMEI v{soft.latest} AVAILABLE</Text>
          </View>
          <Pressable hitSlop={12} onPress={dismissSoft} style={styles.skipChip}>
            <Text style={styles.skipChipText}>Skip</Text>
          </Pressable>
        </View>
        <Text style={styles.lockTitle}>{soft.title || `Kakumei ${soft.latest} · Newer Crystal UI`}</Text>
        <Text style={styles.lockBody}>
          {soft.subtitle || 'Upgrade to Kakumei 2.0 for the OLED crystal redesign and faster downloads, or skip for later.'}
        </Text>
        <View style={styles.whatsNewBox}>
          <Text style={styles.whatsNewLabel}>WHAT&apos;S NEW</Text>
          {bullets.map((line) => (
            <View key={line} style={styles.wnRow}>
              <View style={[styles.wnDot, { backgroundColor: t.accent }]} />
              <Text style={styles.wnItem}>{line}</Text>
            </View>
          ))}
        </View>
        <View style={styles.softActions}>
          <Pressable style={styles.skipBtn} onPress={dismissSoft}>
            <Text style={styles.skipBtnText}>Skip</Text>
          </Pressable>
          <Pressable style={[styles.updateBtn, { backgroundColor: t.accent }]} onPress={() => Linking.openURL(soft.url)}>
            <Text style={[styles.lockBtnText, { color: t.onAccent }]}>Update Now</Text>
          </Pressable>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  lockWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    elevation: 9999,
    backgroundColor: 'rgba(4,5,10,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  glassCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    padding: 22,
    overflow: 'hidden',
    gap: 12,
  },
  glassOrb: {
    position: 'absolute',
    top: -54,
    right: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    opacity: 0.22,
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tierBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  tierBadgeText: { fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1 },
  skipChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  skipChipText: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '700' },
  lockTitle: { color: '#ffffff', fontSize: 22, fontWeight: '800', lineHeight: 28 },
  lockBody: { color: '#b4b8c8', fontSize: 13.5, lineHeight: 20 },
  whatsNewBox: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(0,0,0,0.45)',
    padding: 14,
    gap: 9,
  },
  whatsNewLabel: { color: 'rgba(255,255,255,0.58)', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 },
  lockBtn: { borderRadius: 999, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  lockBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  mandatoryFoot: { color: 'rgba(255,255,255,0.55)', fontSize: 11.5, textAlign: 'center', marginTop: 2 },
  softActions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  skipBtn: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 13,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipBtnText: { color: 'rgba(255,255,255,0.85)', fontSize: 14, fontWeight: '700' },
  updateBtn: { flex: 1, borderRadius: 999, paddingVertical: 13, alignItems: 'center', justifyContent: 'center' },
  wnWrap: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 9998, elevation: 9998, alignItems: 'center', justifyContent: 'center', padding: 20,
  },
  wnCard: {
    width: '100%', maxWidth: 420, borderRadius: 26, borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)', padding: 22, overflow: 'hidden',
  },
  wnGlow: { position: 'absolute', top: -46, right: -34, width: 150, height: 150, borderRadius: 75, opacity: 0.22 },
  wnKicker: { fontSize: 11, fontWeight: '800', letterSpacing: 3 },
  wnTitle: { color: '#ffffff', fontSize: 26, fontWeight: '800', marginTop: 6 },
  wnRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  wnDot: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  wnItem: { flex: 1, color: 'rgba(255,255,255,0.86)', fontSize: 13.5, lineHeight: 19 },
  wnBtn: { borderRadius: 999, paddingVertical: 13, alignItems: 'center', marginTop: 22 },
  wnBtnText: { fontSize: 15, fontWeight: '800' },
});
