/* eslint-disable jsx-a11y/alt-text -- React Native Image uses accessibilityLabel. */
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Alert, Image, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import * as SecureStore from "expo-secure-store";
import { buildMobileUrl, fetchMobileResponseWithTimeout, readMobileJson } from "../api/sqc";
import { OFFICIAL_GUEST_SOLO_IDS } from "./officialSoloIds";
import type { MobileBootstrap, MobileChallenge } from "../types/sqc";
import { createGuestChunkStorage, createGuestSoloStore, type GuestReceipt, type GuestRun } from "./guestSolo";
import { projectGuestSoloCatalogueProgress } from "./guestSoloCatalogueProgress";

type Store = ReturnType<typeof createGuestSoloStore>;
const Context = createContext<{ store: Store; ready: boolean; error: string | null; retry(): void } | null>(null);
export function GuestSoloProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createGuestSoloStore(createGuestChunkStorage({
    getItem: async key => Platform.OS === "web" ? globalThis.localStorage.getItem(key) : SecureStore.getItemAsync(key),
    setItem: async (key, value) => { if (Platform.OS === "web") globalThis.localStorage.setItem(key, value); else await SecureStore.setItemAsync(key, value); },
  }), OFFICIAL_GUEST_SOLO_IDS));
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    void store.load().then(() => { if (alive) { setReady(true); setError(null); } }, () => { if (alive) setError("Local Solo progress could not be loaded. Existing data has not been replaced. Retry when storage is available."); });
    return () => { alive = false; };
  }, [store, attempt]);
  return <Context.Provider value={{ store, ready, error, retry: () => setAttempt(v => v + 1) }}>{children}</Context.Provider>;
}
export function useGuestSolo() {
  const value = useContext(Context);
  if (!value) throw new Error("Guest Solo provider is missing.");
  const state = useSyncExternalStore(value.store.subscribe, value.store.snapshot, value.store.snapshot);
  return { ...value, state };
}
async function checkPublicProof(run: GuestRun, gameId?: string): Promise<GuestReceipt> {
  const response = await fetchMobileResponseWithTimeout(buildMobileUrl("/api/mobile/guest-solo"), { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ ...run, ...(gameId ? { gameId } : {}) }) }, 20000);
  const result = await readMobileJson<{ ok: boolean; proof?: GuestReceipt; message?: string }>(response, "public Solo proof");
  if (!response.ok || !result.ok || !result.proof) throw new Error(result.message || "Public proof could not be checked. Try again.");
  return result.proof;
}
function Button({ label, onPress, disabled = false }: { label: string; onPress(): void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[s.button, disabled && { opacity: 0.45 }]}><Text style={s.buttonText}>{label}</Text></Pressable>;
}
export function GuestSoloSummary({ bootstrap, onOpen }: { bootstrap: MobileBootstrap; onOpen(id: string): void }) {
  const { state, ready, error, retry } = useGuestSolo();
  const { active, activeUnavailable, unlocked, completedCount, unavailableCompletedCount } = projectGuestSoloCatalogueProgress(state, bootstrap.challenges);
  return <View style={s.panel} accessibilityLabel="Local Solo progress">
    <Text accessibilityRole="header" style={s.title}>Solo, no registration required.</Text>
    <Text style={s.copy}>Progress and Coats of Arms stay on this device, separate from signed-in accounts. No automatic cloud transfer. Multiplayer and account sync require sign-in.</Text>
    {error ? <><Text accessibilityRole="alert" style={s.error}>{error}</Text><Button label="Retry local Solo storage" onPress={retry} /></> : null}
    {ready ? <>
      {active ? <><Text style={s.copy}>Active: {active.title}</Text><Button label={`Continue ${active.title}`} onPress={() => onOpen(active.id)} /></> : activeUnavailable ? <Text style={s.copy}>Your active Solo Side Quest is saved on this device. Its details are not available in the current quest catalogue. Pull down to refresh when connected. Starting another Solo Side Quest replaces this active run.</Text> : <Text style={s.copy}>Choose an Official Solo Side Quest to start.</Text>}
      <Text accessibilityRole="header" style={s.title}>Local Trophy Cabinet</Text>
      <Text style={s.copy}>{completedCount} local Coats of Arms unlocked</Text>
      {unavailableCompletedCount > 0 ? <Text style={s.copy}>{unavailableCompletedCount} of your saved Coats of Arms cannot be displayed in the current quest catalogue. Pull down to refresh when connected. Your progress stays on this device.</Text> : null}
      {unlocked.map(challenge => <View key={challenge.id}>
        {challenge.badgeIdentity.imageUrl ? <Image accessible accessibilityLabel={`${challenge.title} local Coat of Arms`} source={{ uri: new URL(challenge.badgeIdentity.imageUrl, "https://sidequestchess.com").toString() }} style={s.coat} resizeMode="contain" /> : null}
        <Button label={`View ${challenge.title} local Coat of Arms`} onPress={() => onOpen(challenge.id)} />
      </View>)}
    </> : !error ? <Text accessibilityLiveRegion="polite" style={s.copy}>Loading local Solo progress…</Text> : null}
  </View>;
}
export function GuestOfficialSoloCard({ challenge }: { challenge: MobileChallenge }) {
  const { store, state, ready, error, retry } = useGuestSolo();
  const run = state.active?.challengeId === challenge.id ? state.active : null;
  const completed = state.completed[challenge.id];
  const receipt = run ? state.receipt : completed;
  const [provider, setProvider] = useState<GuestRun["provider"]>(run?.provider ?? "lichess");
  const [username, setUsername] = useState(run?.username ?? state.active?.username ?? "");
  const [game, setGame] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const mount = useRef(false);
  useLayoutEffect(() => {
    mount.current = true;
    return () => { mount.current = false; };
  }, []);
  async function action(kind: "start" | "check" | "submit" | "deactivate" | "reset", expectedActive?: GuestRun | null) {
    // A native Alert callback can outlive the guest presentation after sign-in.
    // Do not admit a new local mutation from a card that is no longer mounted.
    if (!mount.current || busy) return;
    setBusy(true); setFailure(null);
    try {
      if (kind === "start") await store.start(challenge.id, provider, username, expectedActive);
      else if (kind === "deactivate") await store.deactivate(challenge.id);
      else if (kind === "reset") await store.reset(challenge.id);
      else {
        const reference = game.trim().replace(/^https:\/\/lichess\.org\//i, "").replace(/[?#].*$/, "").replace(/\/(?:white|black)$/, "");
        if (kind === "submit" && !reference) throw new Error("Paste a public game ID or Chess.com game URL first.");
        await store.check(active => checkPublicProof(active, kind === "submit" ? reference : undefined));
      }
    } catch (caught) { setFailure(caught instanceof Error ? caught.message : "Local Solo action failed. Try again."); }
    finally { setBusy(false); }
  }
  function startLocalQuest() {
    if (!mount.current || busy || !ready || error) return;
    const snapshot = store.snapshot();
    const active = snapshot.active;
    if (active?.challengeId === challenge.id || snapshot.completed[challenge.id]) return;
    if (active && !snapshot.completed[active.challengeId]) {
      Alert.alert("Switch active local Side Quest?", "Starting this Side Quest replaces your current unfinished local run and clears its latest proof result. Your completed Coats of Arms stay on this device.", [
        { text: "Keep current", style: "cancel" },
        { text: "Switch Side Quest", style: "destructive", onPress: () => void action("start", active) },
      ]);
      return;
    }
    void action("start", active);
  }
  function confirm(kind: "deactivate" | "reset") {
    Alert.alert(kind === "reset" ? "Reset local completion?" : "Deactivate local Side Quest?", kind === "reset" ? "This removes only this device's local proof and Coat of Arms. No account progress changes." : "Your local completed Coats of Arms are kept.", [{ text: "Cancel", style: "cancel" }, { text: kind === "reset" ? "Reset" : "Deactivate", style: "destructive", onPress: () => void action(kind) }]);
  }
  return <View style={s.panel} accessibilityLabel={`${challenge.title} local Solo details`}>
    <Text accessibilityRole="header" style={s.title}>{challenge.title}</Text>
    {challenge.badgeIdentity.imageUrl ? <Image accessibilityLabel={`${challenge.title} Coat of Arms`} source={{ uri: new URL(challenge.badgeIdentity.imageUrl, "https://sidequestchess.com").toString() }} style={s.coat} resizeMode="contain" /> : null}
    <Text style={s.copy}>{challenge.objective}</Text><Text style={s.copy}>{challenge.flavor}</Text>
    <Text accessibilityRole="header" style={s.title}>Conditions</Text>
    {(challenge.conditions?.length ? challenge.conditions : challenge.rules).map((rule, i) => <Text key={i} style={s.copy}>{i + 1}. {rule}</Text>)}
    <Text style={s.copy}>Local Solo — no registration. Only your chosen public chess username and public game reference are sent for a proof check. No chess-site password. Progress stays on this device and does not count toward account or multiplayer rewards.</Text>
    {error ? <><Text accessibilityRole="alert" style={s.error}>{error}</Text><Button label="Retry local Solo storage" onPress={retry} /></> : null}
    {completed ? <><Text accessibilityRole="header" style={s.title}>Coat of Arms unlocked on this device</Text><Button label="Reset local Side Quest" disabled={busy || !ready} onPress={() => confirm("reset")} /></> : run ? <>
      <Text style={s.copy}>Active · {run.provider === "lichess" ? "Lichess" : "Chess.com"}: {run.username} · Started {new Date(run.startedAt).toLocaleString()}</Text>
      <Text style={s.copy}>Play a new finished public game after this start time, then check it.</Text>
      <Button label={busy ? "Checking local proof…" : "Check latest public game"} disabled={busy || !ready} onPress={() => void action("check")} />
      <TextInput accessibilityLabel="Local Solo specific proof game" style={s.input} value={game} onChangeText={setGame} placeholder="Lichess game ID or Chess.com URL" placeholderTextColor="#b9afc4" autoCapitalize="none" autoCorrect={false} maxLength={200} />
      <Button label="Submit local game/link" disabled={busy || !ready} onPress={() => void action("submit")} />
      <Button label="Deactivate local Side Quest" disabled={busy || !ready} onPress={() => confirm("deactivate")} />
    </> : <>
      <Text accessibilityRole="header" style={s.title}>Start on this device</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Local Solo chess provider" style={s.row}>{(["lichess", "chesscom"] as const).map(p => <Pressable key={p} accessibilityRole="radio" accessibilityState={{ checked: provider === p }} accessibilityLabel={p === "lichess" ? "Lichess" : "Chess.com"} onPress={() => setProvider(p)} style={s.button}><Text style={s.buttonText}>{provider === p ? "● " : "○ "}{p === "lichess" ? "Lichess" : "Chess.com"}</Text></Pressable>)}</View>
      <TextInput accessibilityLabel="Public chess username for local Solo" style={s.input} value={username} onChangeText={setUsername} placeholder="Public chess username" placeholderTextColor="#b9afc4" autoCapitalize="none" autoCorrect={false} maxLength={30} />
      <Button label={busy ? "Starting local Side Quest…" : "Start Solo without an account"} disabled={busy || !ready || Boolean(error)} onPress={startLocalQuest} />
    </>}
    {receipt ? <Text accessibilityRole="alert" style={receipt.status === "failed" ? s.error : s.copy}>{receipt.status === "passed" ? "Completed locally" : receipt.status === "failed" ? "Not completed" : "Waiting for eligible proof"}: {receipt.summary}</Text> : null}
    {failure ? <Text accessibilityRole="alert" style={s.error}>{failure}</Text> : null}
  </View>;
}
const s = StyleSheet.create({ panel: { padding: 18, gap: 12, borderRadius: 22, backgroundColor: "#19131f", borderWidth: 1, borderColor: "#655438" }, title: { color: "#fff7e8", fontSize: 21, fontWeight: "700" }, copy: { color: "#eee1ce", fontSize: 15, lineHeight: 22 }, error: { color: "#ffb5b5", fontSize: 15, lineHeight: 22 }, input: { color: "#fff7e8", borderWidth: 1, borderColor: "#b9afc4", borderRadius: 12, padding: 13, fontSize: 16 }, button: { minHeight: 48, padding: 13, borderWidth: 1, borderColor: "#c5a66c", borderRadius: 15, alignItems: "center", justifyContent: "center" }, buttonText: { color: "#ffe0a0", fontSize: 16, fontWeight: "700", textAlign: "center" }, coat: { width: "100%", height: 150 }, row: { flexDirection: "row", flexWrap: "wrap", gap: 10 } });
