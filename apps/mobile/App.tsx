/* eslint-disable jsx-a11y/alt-text, @typescript-eslint/no-unused-vars, @typescript-eslint/no-require-imports */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { ClerkProvider, useAuth, useClerk, useSSO, useSignIn, useSignUp, useUser } from "@clerk/clerk-expo";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import * as Clipboard from "expo-clipboard";
import * as Application from "expo-application";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import { LinearGradient } from "expo-linear-gradient";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  Animated,
  BackHandler,
  Easing,
  findNodeHandle as findNativeNodeHandle,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StatusBar,
  Vibration,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type ImageSourcePropType,
  type GestureResponderEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
  type StyleProp,
  type TextStyle,
} from "react-native";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { blockMobileCommunityCreator, buildMobileUrl, getApiBaseUrl, deleteMobileAccount, deleteMobileCustomSideQuest, fetchMobileAccountState, fetchMobileBootstrap, runMobileCommunityLikeAction, runMobileGroupQuestAction, runMobileQuestAction, saveMobileCustomSideQuest, submitMobileSupportMessage, updateMobileChessUsernames } from "./src/api/sqc";
import { completeMultiplayerCreateTransition, consumeMultiplayerCreateIntent, initialMultiplayerCreateIntent, requestMultiplayerCreateIntent, scheduleMultiplayerCreateOpen } from "./src/multiplayer/createIntent";
import { findSignedOutPublicMultiplayerQuest, getSignedOutPublicMultiplayerCatalog } from "./src/multiplayer/publicCatalog";
import { finalizeMobileAccountDeletion } from "./src/account/finalizeMobileAccountDeletion";
import { createMobileSessionGuard, loadMobileAccount } from "./src/account/loadMobileAccount";
import { createMobileAccountStartupCoordinator } from "./src/account/mobileAccountStartup";
import { createAccountSoloStartConfirmation } from "./src/account/accountSoloStartConfirmation";
import { clerkPublishableKey, clerkTokenCache, isClerkMobileAuthConfigured } from "./src/auth/clerk";
import { shouldExposeAppleSignIn } from "./src/auth/appleSignInReadiness";
import { createAuthAttemptGuard } from "./src/auth/authAttemptGuard";
import { completeAppleOAuth, completeAppleSignIn } from "./src/auth/completeAppleSignIn";
import { startNativeAppleSignIn } from "./src/auth/startNativeAppleSignIn";
import { isFacebookSignInEnabled } from "./src/auth/isFacebookSignInEnabled";
import { completeSocialSignIn, socialSignInErrorMessage } from "./src/auth/completeSocialSignIn";
import { appleAuthSupportReference, type AppleAuthDiagnostic } from "./src/auth/appleAuthDiagnostics";
import { isAppleSignInCancellation, runAppleSignInWithOAuthFallback } from "./src/auth/runAppleSignInWithOAuthFallback";
import { completeMobilePasswordReset, prepareMobilePasswordReset, verifyMobilePasswordResetCode as verifyMobilePasswordResetCodeWithClerk } from "./src/auth/mobilePasswordReset";
import { continueMobilePasswordSignInSecondFactor, startMobilePasswordSignIn } from "./src/auth/mobilePasswordSignIn";
import { getAppRowInteraction } from "./src/accessibility/appRowInteraction";
import { getMobileActionFeedbackAnnouncement } from "./src/accessibility/actionFeedbackAnnouncement";
import { createModalProofFeedbackSession } from "./src/accessibility/modalProofFeedbackSession";
import { getCustomConditionMutationFeedback, getCustomConditionSaveFeedback, getNextCustomConditionFeedbackRevision } from "./src/accessibility/customConditionMutationFeedback";
import { confirmedMobileCustomBuilderSave, MOBILE_CUSTOM_BUILDER_UNCONFIRMED } from "./src/custom/mobileCustomBuilderSave";
import { createDateTimePickerModalSessionController, handleNativeDateTimePickerChange } from "./src/accessibility/dateTimePickerModalSession";
import { createModalAccessibilityController } from "./src/accessibility/modalAccessibility";
import { getPasswordAuthFieldSemantics } from "./src/accessibility/passwordAuthFieldSemantics";
import { createLiveProgrammaticScrollPreference, createReducedMotionPreferenceController, shouldAnimateRefreshIcon } from "./src/accessibility/reducedMotionPreference";
import { OFFLINE_MOBILE_BOOTSTRAP } from "./src/data/offlineBootstrap";
import { GuestSoloProvider, GuestSoloSummary, GuestOfficialSoloCard, useGuestSolo } from "./src/guest/GuestSoloUI";
import { projectGuestSoloCatalogueProgress } from "./src/guest/guestSoloCatalogueProgress";
import { resolveMobileSoloMode } from "./src/guest/soloPresentationMode";
import { MAX_CUSTOM_CONDITIONS, getCustomConditionSlotCount, transitionCustomConditionState, type CustomConditionState } from "./src/custom/customConditionCapacity";
import { shouldStackActiveQuestSummary } from "./src/layout/activeQuestLayout";
import { getTodayDashboardLayout, MOBILE_CONTENT_HORIZONTAL_PADDING, TODAY_DASHBOARD_MAX_WIDTH, TODAY_DASHBOARD_PANE_GAP } from "./src/layout/todayDashboardLayout";
import { catalogDetailId, catalogPreviewId, dismissCatalogPreview, getQuestCatalogLayout, previewCatalogQuest, QUEST_CATALOG_PANE_GAP, questCatalogPreviewOffset, shouldShowCompactCatalogPreview, transitionCatalogDetail, type QuestCatalogSelection } from "./src/layout/questCatalogLayout";
import { createMobileHomeProofRefreshCoordinator, toMobileHomeProofRefreshActionState, type MobileHomeProofRefreshActionState, type MobileHomeProofRefreshFeedback, type MobileHomeProofRefreshSnapshot } from "./src/home/mobileHomeProofRefresh";
import { buildLatestGameNotice } from "./src/home/latestGameNotice";
import { describeMobileBoard, describeMobileBoardSquare } from "./src/proof/mobileBoardAccessibility";
import { resolveMobileSoloProofFeedback } from "./src/proof/mobileSoloProofFeedback";
import { shouldUseDevTrackerPreview } from "./src/preview/devTrackerPreview";
import { createMobileCommunityCreatorReportSubmitter } from "./src/reports/communityCreatorReport";
import { canReportCommunityMultiplayerQuest, createMobileCommunityReportSubmitter } from "./src/reports/communityMultiplayerReport";
import { buildMobileSupportMessage, canComposeMobileSupportMessage } from "./src/support/buildMobileSupportMessage";
import { buildMobileSupportEmailUrl } from "./src/support/mobileSupportContact";
import { confirmedMobileSupportReceipt, MobileSupportRefusal, MOBILE_SUPPORT_UNCONFIRMED } from "./src/support/mobileSupportSubmission";
import { getMobileCandidateIdentity as resolveMobileCandidateIdentity, type MobileCandidateConfig } from "./src/support/mobileCandidateIdentity";
import type { MobileAccountResponse, MobileAccountState, MobileBootstrap, MobileChallenge, MobileCustomSideQuest, MobileGroupQuestParticipantRow, MobileGroupQuestSummary, MobileSupportMessage } from "./src/types/sqc";

type AppTab = "home" | "sideQuests" | "multiplayerSideQuests" | "officialLeaderboards" | "coatOfArms" | "account";
type SideQuestCatalogIntent = "official" | "community-discover" | "my-custom" | "create-custom";
type ChessAccountProvider = "lichess" | "chesscom";

// Infer the mounted native instance from its component: this works in both
// SDK 54's class-based declarations and the newer generated Strict TS API.
type PressableRef = ComponentRef<typeof Pressable>;

function findNodeHandle(target: PressableRef | null): number | null {
  // The generated API also permits undefined when a target is unavailable.
  return findNativeNodeHandle(target) ?? null;
}

type HelpTopic = "activeSolo" | "solo" | "proof" | "coat" | "multiplayerDetail" | "multiplayer" | "accounts";

const HELP_TOPICS: Record<HelpTopic, { title: string; body: string }> = {
  activeSolo: {
    title: "Your active Side Quest",
    body: "This card shows the Solo Side Quest you are trying now. Play a new public game on the Lichess or Chess.com username you connected, then come back and check proof.",
  },
  solo: {
    title: "Choosing a Solo Side Quest",
    body: "Pick one Solo Side Quest at a time. After you choose it, play a new public Lichess or Chess.com game so Side Quest Chess has a fresh game to check.",
  },
  proof: {
    title: "Why proof may not work yet",
    body: "Proof checks your newest public games after you choose a Side Quest. If it does not pass, make sure the game is finished, public, played on your connected username, and matches the rule.",
  },
  coat: {
    title: "Coat of Arms",
    body: "Completing a Side Quest unlocks its Coat of Arms. Your unlocked Coats of Arms stay in your account and appear in the Trophy Cabinet.",
  },
  multiplayerDetail: {
    title: "This Multiplayer Side Quest",
    body: "This page shows the time window, rules, players, and leaderboard. Join while it is open, play matching public games during the window, then refresh proof to update your progress.",
  },
  multiplayer: {
    title: "Multiplayer Side Quests",
    body: "Multiplayer Side Quests are shared challenges with their own rules, time window, players, and leaderboard. Join an official challenge, join a community challenge, or create one for friends.",
  },
  accounts: {
    title: "Connecting a chess username",
    body: "Add your public Lichess or Chess.com username so Side Quest Chess knows which games belong to you. It only reads public game records and never needs your chess-site password.",
  },
};

const MULTIPLAYER_PROVIDER_MODES = [
  { id: "both", label: "Lichess or Chess.com" },
  { id: "lichess", label: "Lichess only" },
  { id: "chesscom", label: "Chess.com only" },
] as const;

const MULTIPLAYER_CREATE_MAX_QUESTS = 4;
const MULTIPLAYER_CREATE_LIST_PAGE_SIZE = 8;

const MULTIPLAYER_RULE_OPTIONS = {
  timeControl: ["Any time control", "Bullet", "Blitz", "Rapid", "Classical"],
  rated: ["Any rated state", "Rated only", "Casual only"],
  color: ["Any color", "White only", "Black only"],
} as const;

const CUSTOM_RULE_PIECES = ["king", "queen", "rook", "bishop", "knight", "pawn"] as const;
const CUSTOM_RULE_OWNERS = ["my", "opponent"] as const;
const CUSTOM_RULE_CONDITIONS = ["gone", "still on board", "moved", "not moved", "on square", "move sequence", "opening sequence", "game result"] as const;
const CUSTOM_RULE_TIMINGS = ["by move", "at move", "at game end"] as const;
const CUSTOM_RULE_QUANTIFIERS = ["any one", "at least", "exactly", "all"] as const;
const CUSTOM_RULE_LOGICS = ["all", "any"] as const;
const CUSTOM_RULE_FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const CUSTOM_RULE_RESULTS = ["win", "draw", "lose"] as const;

const CUSTOM_QUEST_TEMPLATES = [
  { title: "Win the game", helper: "Default friendly template: complete the Side Quest by winning your next public game.", condition: "game result" as const, result: "win" as const, piece: "queen" as const },
  { title: "Draw the game", helper: "For stubborn escape artists: hold the game to a draw.", condition: "game result" as const, result: "draw" as const, piece: "queen" as const },
  { title: "Queen adventure", helper: "Build a piece-story challenge around your queen moving, vanishing, or landing somewhere weird.", condition: "moved" as const, result: "win" as const, piece: "queen" as const },
  { title: "Knight dare", helper: "Start from a horse-crime idea and tune the exact condition after selecting it.", condition: "moved" as const, result: "win" as const, piece: "knight" as const },
] as const;

type CustomRulePiece = typeof CUSTOM_RULE_PIECES[number];
type CustomRuleOwner = typeof CUSTOM_RULE_OWNERS[number];
type CustomRuleCondition = typeof CUSTOM_RULE_CONDITIONS[number];
type CustomRuleTiming = typeof CUSTOM_RULE_TIMINGS[number];
type CustomRuleQuantifier = typeof CUSTOM_RULE_QUANTIFIERS[number];
type CustomRuleLogic = typeof CUSTOM_RULE_LOGICS[number];
type CustomRuleResult = typeof CUSTOM_RULE_RESULTS[number];
type CustomRuleRequirement = {
  id: string;
  piece: CustomRulePiece;
  owner: CustomRuleOwner;
  condition: CustomRuleCondition;
  timing: CustomRuleTiming;
  moveNumber: number;
  quantifier: CustomRuleQuantifier;
  count: number;
  identity: string;
  targetSquare: string;
  moveSequence: string;
  openingSequence: string;
  result: CustomRuleResult;
  negated: boolean;
};

type CustomLibraryQuest = {
  id: string;
  name: string;
  summary: string;
  config: string;
  visibility?: "private" | "public";
  lifecycle?: "draft" | "published" | "archived";
  createdAt?: string;
  updatedAt?: string;
  creatorName?: string;
  ownedByYou?: boolean;
  badgeImageUrl?: string | null;
  stats?: MobileCustomSideQuest["stats"];
  likeSummary?: MobileCustomSideQuest["likeSummary"];
};

type CommunityBrowseView = "discover" | "mine";
type CommunityBrowseFilter = "all" | "popular" | "new" | "completed";
type CommunityBrowseSort = "popular" | "liked" | "newest" | "az";
type CustomLibraryFilter = "all" | "published" | "drafts" | "public" | "archived";
type MultiplayerCatalogTab = "official" | "community";
type MultiplayerQuestChoiceSource = MultiplayerCatalogTab;
type MultiplayerCommunityFilter = "open" | "all" | "joined" | "hosted" | "finished";
type MultiplayerCommunitySort = "closing" | "liked" | "newest" | "players";

const MULTIPLAYER_DEFAULT_INVITE_COPY = "A Multiplayer Side Quest where everyone tries the same Side Quests with fresh public games.";
const SQC_WEB_BASE_URL = getApiBaseUrl();
const facebookSignInEnabled = isFacebookSignInEnabled(process.env.EXPO_PUBLIC_ENABLE_FACEBOOK_SIGN_IN);


const MOBILE_CHESS_PIECES: Record<string, string> = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
};
const MOBILE_CHESS_START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

type MobileBoardSquare = { square: string; piece?: string; highlight?: boolean; fileLabel?: string; rankLabel?: string };

function parseMobileFenBoard(fen?: string | null, highlightUci?: string | null, orientation: "white" | "black" = "white"): MobileBoardSquare[] | null {
  const placement = fen?.trim().split(/\s+/)[0];
  if (!placement) return null;
  const ranks = placement.split("/");
  if (ranks.length !== 8) return null;

  const highlights = new Set<string>();
  if (highlightUci && /^[a-h][1-8][a-h][1-8]/i.test(highlightUci)) {
    highlights.add(highlightUci.slice(0, 2).toLowerCase());
    highlights.add(highlightUci.slice(2, 4).toLowerCase());
  }

  const boardBySquare = new Map<string, MobileBoardSquare>();
  for (let rankIndex = 0; rankIndex < ranks.length; rankIndex += 1) {
    let fileIndex = 0;
    for (const token of ranks[rankIndex]) {
      if (/\d/.test(token)) {
        for (let offset = 0; offset < Number(token); offset += 1) {
          const square = `${String.fromCharCode(97 + fileIndex)}${8 - rankIndex}`;
          boardBySquare.set(square, { square, highlight: highlights.has(square) });
          fileIndex += 1;
        }
        continue;
      }
      if (!MOBILE_CHESS_PIECES[token]) return null;
      const square = `${String.fromCharCode(97 + fileIndex)}${8 - rankIndex}`;
      boardBySquare.set(square, { square, piece: token, highlight: highlights.has(square) });
      fileIndex += 1;
    }
    if (fileIndex !== 8) return null;
  }

  const files = orientation === "black" ? ["h", "g", "f", "e", "d", "c", "b", "a"] : ["a", "b", "c", "d", "e", "f", "g", "h"];
  const displayRanks = orientation === "black" ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const displayBoard = displayRanks.flatMap((rank, rankDisplayIndex) =>
    files.map((file, fileDisplayIndex) => {
      const square = `${file}${rank}`;
      const item = boardBySquare.get(square);
      if (!item) return null;
      return {
        ...item,
        rankLabel: fileDisplayIndex === 0 ? String(rank) : undefined,
        fileLabel: rankDisplayIndex === 7 ? file : undefined,
      };
    }),
  );

  return displayBoard.every(Boolean) ? displayBoard as MobileBoardSquare[] : null;
}

function isFailedReceipt(receipt?: MobileAccountState["latestReceipt"] | null) {
  return receipt?.status === "failed" || receipt?.headline?.toLowerCase().includes("failed") === true;
}


function isPendingReceipt(receipt?: MobileAccountState["latestReceipt"] | null) {
  return Boolean(receipt && receipt.status !== "passed" && !isFailedReceipt(receipt));
}

function getReceiptFailureText(receipt?: MobileAccountState["latestReceipt"] | null) {
  if (!receipt || !isFailedReceipt(receipt)) return null;
  const diagnosticText = receipt.failureDiagnostic?.explanation?.trim();
  const detailText = receipt.detail?.trim();
  const text = diagnosticText && !isGenericBoardDiagnostic(diagnosticText) ? diagnosticText : detailText || diagnosticText;
  if (!text) return "That game did not match this Side Quest goal. Try again after your next public game.";
  return text.replace(/latest game checked\s*[—-]\s*side quest not completed\.?/i, "That game did not match this Side Quest goal.");
}

function normalizeProofGameReference(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";

  const lichessMatch = trimmed.match(/lichess\.org\/(?:game\/)?([A-Za-z0-9]{8,12})/i);
  if (lichessMatch?.[1]) return lichessMatch[1];

  const chessComMatch = trimmed.match(/chess\.com\/game\/(?:live|daily)\/(\d+)/i);
  if (chessComMatch?.[1]) return trimmed;

  return trimmed;
}

function isGenericBoardDiagnostic(text: string) {
  return /final board from the same latest game/i.test(text) || /verified board attached to the completed quest/i.test(text);
}

function getCheckActionMessage(receipt?: MobileAccountState["latestReceipt"] | null) {
  if (!receipt) return "No qualifying game found yet. Play a fresh public game on your connected chess account, then check again.";
  if (receipt.status === "passed" || receipt.headline?.toLowerCase().includes("passed")) return "Quest completed. Your proof is ready.";
  if (isFailedReceipt(receipt)) return `${getReceiptFailureText(receipt) ?? "That game did not match this Side Quest goal."} Try another fresh public game, then check again.`;
  return "No qualifying game found yet. Make sure the game is public, finished, on your connected username, and played after you picked this Side Quest.";
}

function getProofCheckDisplay(label: string, receipt?: MobileAccountState["latestReceipt"] | null) {
  if (label === "not yet") return "Not checked yet";
  if (receipt?.status === "passed" || receipt?.headline?.toLowerCase().includes("passed")) return `${label} · completed`;
  if (isFailedReceipt(receipt)) return label === "not yet" ? "Not checked yet · not completed" : `${label} · not completed`;
  return `${label} · no new eligible game found`;
}

function ActiveQuestMiniFailureBoard({ receipt }: { receipt: MobileAccountState["latestReceipt"] }) {
  const diagnostic = receipt?.failureDiagnostic;
  const fen = diagnostic?.fenAtBreak ?? receipt?.finalPositionFen;
  const uci = diagnostic?.uci ?? receipt?.lastMoveUci;
  const orientation = mobileBoardOrientation(diagnostic?.playerColor);
  const board = parseMobileFenBoard(fen, uci, orientation);

  if (!board) {
    return <ActiveQuestUnavailableMiniBoard />;
  }

  return (
    <View style={compactStyles.currentFailureMiniBoard}>
      {board.map((square, index) => (
        <View key={square.square} style={[compactStyles.currentFailureMiniSquare, (Math.floor(index / 8) + index) % 2 === 0 ? compactStyles.failureBoardSquareLight : compactStyles.failureBoardSquareDark, square.highlight ? compactStyles.failureBoardSquareHighlight : null]}>
          {square.highlight ? <View style={compactStyles.currentFailureMiniHighlightRing} /> : null}
          <Text style={[compactStyles.currentFailureMiniPiece, square.piece && square.piece === square.piece.toUpperCase() ? compactStyles.failureBoardPieceWhite : compactStyles.failureBoardPieceBlack]}>{square.piece ? MOBILE_CHESS_PIECES[square.piece] : ""}</Text>
        </View>
      ))}
    </View>
  );
}

function ActiveQuestUnavailableMiniBoard() {
  return (
    <View style={compactStyles.currentFailureMiniBoard}>
      {Array.from({ length: 64 }).map((_, index) => (
        <View key={`unavailable-${index}`} style={[compactStyles.currentFailureMiniSquare, (Math.floor(index / 8) + index) % 2 === 0 ? compactStyles.emptyBoardSquareLight : compactStyles.emptyBoardSquareDark]}>
          {index === 27 ? <MaterialCommunityIcons name="checkerboard" size={13} color="rgba(245,200,106,.5)" /> : null}
        </View>
      ))}
    </View>
  );
}

function ActiveQuestEmptyMiniBoard() {
  const board = parseMobileFenBoard(MOBILE_CHESS_START_FEN);

  return (
    <View style={compactStyles.currentProofIntegratedBoard}>
      {(board ?? []).map((square, index) => (
        <View key={square.square} style={[compactStyles.currentFailureMiniSquare, (Math.floor(index / 8) + index) % 2 === 0 ? compactStyles.failureBoardSquareLight : compactStyles.failureBoardSquareDark]}>
          <Text style={[compactStyles.currentProofMiniPiece, square.piece && square.piece === square.piece.toUpperCase() ? compactStyles.failureBoardPieceWhite : compactStyles.failureBoardPieceBlack]}>{square.piece ? MOBILE_CHESS_PIECES[square.piece] : ""}</Text>
        </View>
      ))}
    </View>
  );
}

function useActiveQuestSummaryLayout(summaryWidth?: number) {
  const { width, fontScale } = useWindowDimensions();
  return shouldStackActiveQuestSummary({ width: summaryWidth ?? width, fontScale });
}

function ActiveQuestNoGameSummary({ goal, pickedLabel, latestCheckLabel, statusLabel, summaryWidth }: { goal?: string; pickedLabel?: string; latestCheckLabel?: string; statusLabel?: string; summaryWidth?: number }) {
  const stackSummary = useActiveQuestSummaryLayout(summaryWidth);
  return (
    <View style={[compactStyles.currentEmptyBoardPanel, stackSummary && compactStyles.currentSummaryPanelStacked]}>
      <ActiveQuestEmptyMiniBoard />
      <View style={[compactStyles.currentProofTextBlock, stackSummary && compactStyles.currentProofTextBlockStacked]}>
        {goal ? <Text style={compactStyles.currentQuestMeta}><Text style={compactStyles.currentQuestMetaStrong}>Goal: </Text>{goal}</Text> : null}
        {pickedLabel ? <Text style={compactStyles.currentQuestMeta} numberOfLines={1}><Text style={compactStyles.currentQuestMetaStrong}>Picked: </Text>{pickedLabel}</Text> : null}
        {latestCheckLabel ? <Text style={compactStyles.currentQuestMeta} numberOfLines={2}><Text style={compactStyles.currentQuestMetaStrong}>Latest check: </Text>{latestCheckLabel}</Text> : null}
        {statusLabel ? <Text style={compactStyles.currentQuestMeta} numberOfLines={1}><Text style={compactStyles.currentQuestMetaStrong}>Status: </Text><Text style={statusLabel === "Completed" ? compactStyles.currentQuestMetaGood : compactStyles.currentQuestMetaDanger}>{statusLabel}</Text></Text> : null}
        <Text style={compactStyles.currentEmptyBoardCopy} numberOfLines={4}>Starting position shown until your next public game is available. Play on Lichess or Chess.com, then come back and refresh proof.</Text>
      </View>
    </View>
  );
}


function ActiveQuestMiniProofBoard({ receipt, goal, pickedLabel, latestCheckLabel, statusLabel, summaryWidth }: { receipt: MobileAccountState["latestReceipt"]; goal?: string; pickedLabel?: string; latestCheckLabel?: string; statusLabel?: string; summaryWidth?: number }) {
  const stackSummary = useActiveQuestSummaryLayout(summaryWidth);
  const orientation = mobileBoardOrientation(receipt?.playerColor ?? receipt?.failureDiagnostic?.playerColor);
  const board = parseMobileFenBoard(receipt?.finalPositionFen, receipt?.lastMoveUci ?? undefined, orientation);

  if (!receipt || receipt.status !== "passed" || !board) return null;

  return (
    <View style={[compactStyles.currentProofInlinePanel, stackSummary && compactStyles.currentSummaryPanelStacked]}>
      <View style={compactStyles.currentProofIntegratedBoard}>
        {board.map((square, index) => (
          <View key={square.square} style={[compactStyles.currentFailureMiniSquare, (Math.floor(index / 8) + index) % 2 === 0 ? compactStyles.failureBoardSquareLight : compactStyles.failureBoardSquareDark, square.highlight ? compactStyles.currentProofMiniSquareHighlight : null]}>
            {square.highlight ? <View style={compactStyles.currentProofMiniHighlightDot} /> : null}
            <Text style={[compactStyles.currentProofMiniPiece, square.piece && square.piece === square.piece.toUpperCase() ? compactStyles.failureBoardPieceWhite : compactStyles.failureBoardPieceBlack]}>{square.piece ? MOBILE_CHESS_PIECES[square.piece] : ""}</Text>
          </View>
        ))}
      </View>
      <View style={[compactStyles.currentProofTextBlock, stackSummary && compactStyles.currentProofTextBlockStacked]}>
        {goal ? <Text style={compactStyles.currentQuestMeta}><Text style={compactStyles.currentQuestMetaStrong}>Goal: </Text>{goal}</Text> : null}
        {pickedLabel ? <Text style={compactStyles.currentQuestMeta} numberOfLines={1}><Text style={compactStyles.currentQuestMetaStrong}>Picked: </Text>{pickedLabel}</Text> : null}
        {latestCheckLabel ? <Text style={compactStyles.currentQuestMeta} numberOfLines={2}><Text style={compactStyles.currentQuestMetaStrong}>Latest check: </Text>{latestCheckLabel}</Text> : null}
        {statusLabel ? <Text style={compactStyles.currentQuestMeta} numberOfLines={1}><Text style={compactStyles.currentQuestMetaStrong}>Status: </Text><Text style={statusLabel === "Completed" ? compactStyles.currentQuestMetaGood : compactStyles.currentQuestMetaDanger}>{statusLabel}</Text></Text> : null}
        <Text style={compactStyles.currentFailureCopy} numberOfLines={3}>{receipt.lastMoveSan || receipt.lastMoveUci ? `Final position · ${receipt.lastMoveSan ?? receipt.lastMoveUci}` : "Final verified chess position from the completed Side Quest."}</Text>
      </View>
    </View>
  );
}

function ActiveQuestFailureSummary({ receipt, goal, pickedLabel, latestCheckLabel, statusLabel, summaryWidth }: { receipt: MobileAccountState["latestReceipt"]; goal?: string; pickedLabel?: string; latestCheckLabel?: string; statusLabel?: string; summaryWidth?: number }) {
  const stackSummary = useActiveQuestSummaryLayout(summaryWidth);
  const failureText = getReceiptFailureText(receipt);
  if (!failureText) return null;

  return (
    <View style={[compactStyles.currentFailurePanel, stackSummary && compactStyles.currentSummaryPanelStacked]}>
      <ActiveQuestMiniFailureBoard receipt={receipt} />
      <View style={[compactStyles.currentProofTextBlock, stackSummary && compactStyles.currentProofTextBlockStacked]}>
        {goal ? <Text style={compactStyles.currentQuestMeta}><Text style={compactStyles.currentQuestMetaStrong}>Goal: </Text>{goal}</Text> : null}
        {pickedLabel ? <Text style={compactStyles.currentQuestMeta} numberOfLines={1}><Text style={compactStyles.currentQuestMetaStrong}>Picked: </Text>{pickedLabel}</Text> : null}
        {latestCheckLabel ? <Text style={compactStyles.currentQuestMeta} numberOfLines={2}><Text style={compactStyles.currentQuestMetaStrong}>Latest check: </Text>{latestCheckLabel}</Text> : null}
        {statusLabel ? <Text style={compactStyles.currentQuestMeta} numberOfLines={1}><Text style={compactStyles.currentQuestMetaStrong}>Status: </Text><Text style={statusLabel === "Completed" ? compactStyles.currentQuestMetaGood : compactStyles.currentQuestMetaDanger}>{statusLabel}</Text></Text> : null}
        <Text style={compactStyles.currentFailureCopy} numberOfLines={3}>{failureText}</Text>
      </View>
    </View>
  );
}

function FailureDiagnosticBoard({ receipt }: { receipt: MobileAccountState["latestReceipt"] }) {
  const diagnostic = receipt?.failureDiagnostic;
  const fen = diagnostic?.fenAtBreak ?? receipt?.finalPositionFen;
  const uci = diagnostic?.uci ?? receipt?.lastMoveUci;
  const orientation = mobileBoardOrientation(diagnostic?.playerColor);
  const board = parseMobileFenBoard(fen, uci, orientation);

  if (!receipt || !isFailedReceipt(receipt)) return null;

  const moveLabel = diagnostic?.moveNumber ? `Move ${diagnostic.moveNumber}` : diagnostic?.ply ? `Ply ${diagnostic.ply}` : "Breaker position";
  const moveText = diagnostic?.san ?? diagnostic?.uci ?? receipt.lastMoveSan ?? receipt.lastMoveUci ?? null;
  const boardTitle = board && moveText ? `${moveLabel} · ${moveText}` : diagnostic?.label ?? "Side Quest not completed";
  const boardContext = board
    ? `${orientation === "black" ? "Shown from Black’s side" : "Shown from White’s side"} · highlighted squares show the breaker move`
    : "Board position unavailable · reason shown below";
  const boardAccessibilityLabel = board ? describeMobileBoard({
    purpose: "Rule-break position",
    orientation,
    highlightedMove: uci,
    squares: board,
  }) : "Rule-break chess board unavailable.";

  return (
    <View style={compactStyles.failureBoardPanel}>
      <View style={compactStyles.failureBoardHeader}>
        <Text accessible accessibilityRole="text" accessibilityLabel={boardAccessibilityLabel} style={compactStyles.failureBoardKicker}>Side Quest Chess referee board</Text>
        <Text style={compactStyles.failureBoardMove}>{boardTitle}</Text>
        <Text style={compactStyles.failureBoardSubhead}>{boardContext}</Text>
      </View>
      {board ? (
        <View style={compactStyles.failureBoardFrame}>
          <View style={compactStyles.failureBoardInnerFrame}>
            <View accessible={false} style={compactStyles.failureBoard}>
              {board.map((square, index) => (
                <View accessible accessibilityRole="text" accessibilityLabel={describeMobileBoardSquare(square)} key={square.square} style={[compactStyles.failureBoardSquare, (Math.floor(index / 8) + index) % 2 === 0 ? compactStyles.failureBoardSquareLight : compactStyles.failureBoardSquareDark, square.highlight ? compactStyles.failureBoardSquareHighlight : null]}>
                  {square.rankLabel ? <Text accessible={false} style={compactStyles.failureBoardRankLabel}>{square.rankLabel}</Text> : null}
                  {square.fileLabel ? <Text accessible={false} style={compactStyles.failureBoardFileLabel}>{square.fileLabel}</Text> : null}
                  {square.highlight ? <View style={compactStyles.failureBoardHighlightRing} /> : null}
                  <Text accessible={false} style={[compactStyles.failureBoardPiece, square.piece && square.piece === square.piece.toUpperCase() ? compactStyles.failureBoardPieceWhite : compactStyles.failureBoardPieceBlack]}>{square.piece ? MOBILE_CHESS_PIECES[square.piece] : ""}</Text>
                </View>
              ))}
            </View>
          </View>
          <View style={compactStyles.failureBoardLegendRow}>
            <View style={compactStyles.failureBoardLegendSwatch} />
            <Text style={compactStyles.failureBoardLegendText}>Breaker move squares</Text>
          </View>
        </View>
      ) : (
        <View style={compactStyles.failureBoardUnavailable}>
          <MaterialCommunityIcons name="checkerboard" size={30} color="rgba(245,200,106,.88)" />
          <View style={compactStyles.failureBoardUnavailableCopyBlock}>
            <Text accessibilityRole="header" style={compactStyles.failureBoardUnavailableTitle}>Board position unavailable</Text>
            <Text style={compactStyles.failureBoardUnavailableCopy}>Side Quest Chess still checked the latest game and kept the reason below. Try refreshing after the provider finishes publishing the full game record.</Text>
          </View>
        </View>
      )}
      <Text style={compactStyles.failureBoardCopy}>{getReceiptFailureText(receipt)}</Text>
    </View>
  );
}


type VictoryProofBoardInput = {
  finalPositionFen?: string | null;
  lastMoveUci?: string | null;
  lastMoveSan?: string | null;
  playerColor?: "white" | "black" | null;
  provider?: string | null;
  gameId?: string | null;
};

function mobileBoardOrientation(playerColor?: "white" | "black" | null): "white" | "black" {
  return playerColor === "black" ? "black" : "white";
}

function VictoryProofBoard({ proof }: { proof: VictoryProofBoardInput | null | undefined }) {
  const orientation = mobileBoardOrientation(proof?.playerColor);
  const board = parseMobileFenBoard(proof?.finalPositionFen, proof?.lastMoveUci ?? undefined, orientation);

  if (!board) return null;

  const moveText = proof?.lastMoveSan ?? proof?.lastMoveUci ?? null;
  const sourceText = [proof?.provider, proof?.gameId].filter(Boolean).join(" · ");
  const boardAccessibilityLabel = describeMobileBoard({
    purpose: "Final verified position",
    orientation,
    highlightedMove: proof?.lastMoveUci,
    squares: board,
  });

  return (
    <View style={compactStyles.failureBoardPanel}>
      <View style={compactStyles.failureBoardHeader}>
        <Text accessible accessibilityRole="text" accessibilityLabel={boardAccessibilityLabel} style={compactStyles.failureBoardKicker}>Side Quest Chess proof board</Text>
        <Text style={compactStyles.failureBoardMove}>{moveText ? `Final position · ${moveText}` : "Verified final position"}</Text>
        <Text style={compactStyles.failureBoardSubhead}>{sourceText || "This is the verified board attached to the completed quest."}</Text>
      </View>
      <View style={compactStyles.failureBoardFrame}>
        <View style={compactStyles.failureBoardInnerFrame}>
          <View accessible={false} style={compactStyles.failureBoard}>
            {board.map((square, index) => (
              <View accessible accessibilityRole="text" accessibilityLabel={describeMobileBoardSquare(square)} key={square.square} style={[compactStyles.failureBoardSquare, (Math.floor(index / 8) + index) % 2 === 0 ? compactStyles.failureBoardSquareLight : compactStyles.failureBoardSquareDark, square.highlight ? compactStyles.failureBoardSquareHighlight : null]}>
                {square.rankLabel ? <Text accessible={false} style={compactStyles.failureBoardRankLabel}>{square.rankLabel}</Text> : null}
                {square.fileLabel ? <Text accessible={false} style={compactStyles.failureBoardFileLabel}>{square.fileLabel}</Text> : null}
                {square.highlight ? <View style={compactStyles.failureBoardHighlightRing} /> : null}
                <Text accessible={false} style={[compactStyles.failureBoardPiece, square.piece && square.piece === square.piece.toUpperCase() ? compactStyles.failureBoardPieceWhite : compactStyles.failureBoardPieceBlack]}>{square.piece ? MOBILE_CHESS_PIECES[square.piece] : ""}</Text>
              </View>
            ))}
          </View>
        </View>
        {proof?.lastMoveUci ? (
          <View style={compactStyles.failureBoardLegendRow}>
            <View style={compactStyles.failureBoardLegendSwatch} />
            <Text style={compactStyles.failureBoardLegendText}>Final move squares</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function getMultiplayerInviteUrl(quest: Pick<MobileGroupQuestSummary, "id" | "inviteMode" | "inviteKey">) {
  const baseUrl = `${SQC_WEB_BASE_URL}/groupquests/${encodeURIComponent(quest.id)}`;
  const key = quest.inviteMode === "private-key" ? quest.inviteKey?.trim() : "";
  return key ? `${baseUrl}?invite=${encodeURIComponent(key)}` : baseUrl;
}

function cleanMultiplayerTitle(title: string) {
  return title
    .replace(/\s+Demo(?=\s+Results\b|$)/gi, "")
    .replace(/([a-z])Room(?=\d|$)/g, "$1 Multiplayer Side Quest ")
    .replace(/\brooms\b/gi, "Multiplayer Side Quests")
    .replace(/\broom\b/gi, "Multiplayer Side Quest")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function cleanMultiplayerInviteCopy(copy?: string | null) {
  const trimmed = copy?.trim();
  if (!trimmed) return MULTIPLAYER_DEFAULT_INVITE_COPY;
  return trimmed.replace(/A shared Multiplayer Side Quest where every player proves the same bad idea with fresh public games\.?/gi, MULTIPLAYER_DEFAULT_INVITE_COPY);
}

function getMultiplayerInviteMessage(quest: Pick<MobileGroupQuestSummary, "id" | "title" | "inviteMode" | "inviteKey" | "inviteCopy">) {
  const intro = cleanMultiplayerInviteCopy(quest.inviteCopy);
  return `Join my Multiplayer Side Quest on Side Quest Chess: ${cleanMultiplayerTitle(quest.title)}\n${intro}\n${getMultiplayerInviteUrl(quest)}`;
}

function titleCaseRuleValue(value: string) {
  return value.slice(0, 1).toUpperCase() + value.slice(1);
}

function getCustomConditionLabel(index: number) {
  return `Condition ${String.fromCharCode(65 + Math.min(index, 25))}`;
}

function customConditionUsesPiece(condition: CustomRuleCondition) {
  return condition !== "move sequence" && condition !== "opening sequence" && condition !== "game result";
}

function getCustomConditionTypeCopy(condition: CustomRuleCondition) {
  if (condition === "move sequence") return { title: "Move sequence", helper: "A required sequence of algebraic moves, not tied to one piece." };
  if (condition === "opening sequence") return { title: "Opening sequence", helper: "Paste opening notation like 1.e4 e5 2.f4." };
  if (condition === "game result") return { title: "Game result", helper: "Require a win, draw, or loss." };
  return { title: titleCaseRuleValue(condition), helper: "A piece-based condition." };
}

function getCustomPieceMaxCount(piece: CustomRulePiece) {
  if (piece === "pawn") return 8;
  if (piece === "king" || piece === "queen") return 1;
  return 2;
}

function getCustomPieceLabel(piece: CustomRulePiece, count: number) {
  if (count === 1) return piece;
  if (piece === "king") return "king";
  if (piece === "queen") return "queen";
  return piece === "pawn" ? "pawns" : `${piece}s`;
}

function getCustomRuleCountOptions(piece: CustomRulePiece) {
  const max = getCustomPieceMaxCount(piece);
  return Array.from({ length: max }, (_, index) => index + 1);
}

function normalizeCustomRuleCount(piece: CustomRulePiece, count: number) {
  return Math.min(Math.max(1, count), getCustomPieceMaxCount(piece));
}

function getCustomPieceIdentityOptions(piece: CustomRulePiece) {
  if (piece === "pawn") return ["any", ...CUSTOM_RULE_FILES.map((file) => `${file}-pawn`)];
  if (piece === "rook" || piece === "bishop" || piece === "knight") return ["any", "queenside", "kingside"];
  return ["original"];
}

function customPieceNeedsIdentityChoice(piece: CustomRulePiece) {
  return piece !== "king" && piece !== "queen";
}

function normalizeCustomPieceIdentity(piece: CustomRulePiece, identity: string) {
  const options = getCustomPieceIdentityOptions(piece);
  return options.includes(identity) ? identity : options[0];
}

function getCustomPieceIdentityLabel(piece: CustomRulePiece, identity: string) {
  const normalized = normalizeCustomPieceIdentity(piece, identity);
  if (normalized === "original") return piece;
  if (normalized === "any") return piece === "pawn" ? "any pawn" : `any ${piece}`;
  if (normalized.endsWith("-pawn")) return `${normalized.slice(0, 1)}-pawn`;
  return `${normalized} ${piece}`;
}

function getCustomPieceIdentityChoices(piece: CustomRulePiece) {
  if (piece === "pawn") {
    return [
      { id: "any", label: "Any pawn", identity: "any", helper: "One or more pawns; choose count below if needed." },
      { id: "all", label: "All pawns", identity: "any", quantifier: "all" as CustomRuleQuantifier, helper: "Every pawn for that side." },
      ...CUSTOM_RULE_FILES.map((file) => ({ id: `${file}-pawn`, label: `${file}-pawn`, identity: `${file}-pawn`, helper: "A specific starting pawn." })),
    ];
  }
  if (piece === "rook" || piece === "bishop" || piece === "knight") {
    const plural = `${piece}s`;
    return [
      { id: "any", label: `Either ${piece}`, identity: "any", helper: "One of the two is enough." },
      { id: "both", label: `Both ${plural}`, identity: "any", quantifier: "all" as CustomRuleQuantifier, helper: "Both starting pieces must match." },
      { id: "queenside", label: `Queenside ${piece}`, identity: "queenside", helper: "The starting piece on the queen side." },
      { id: "kingside", label: `Kingside ${piece}`, identity: "kingside", helper: "The starting piece on the king side." },
    ];
  }
  return [];
}

function isCustomPieceIdentityChoiceSelected(piece: CustomRulePiece, currentIdentity: string, currentQuantifier: CustomRuleQuantifier, choice: ReturnType<typeof getCustomPieceIdentityChoices>[number]) {
  const normalized = normalizeCustomPieceIdentity(piece, currentIdentity);
  if (choice.id === "all" || choice.id === "both") return normalized === "any" && currentQuantifier === "all";
  if (choice.id === "any") return normalized === "any" && currentQuantifier !== "all";
  return normalized === choice.identity;
}

function normalizeCustomSquare(value: string) {
  const cleaned = value.trim().toLowerCase();
  return /^[a-h][1-8]$/.test(cleaned) ? cleaned : "e4";
}

function normalizeCustomMoveNumber(value: string | number) {
  const numeric = typeof value === "number" ? value : Number.parseInt(value.replace(/[^0-9]/g, ""), 10);
  if (!Number.isFinite(numeric)) return 1;
  return Math.min(Math.max(1, numeric), 300);
}

function formatCustomMoveNumberInput(value: string) {
  const digits = value.replace(/[^0-9]/g, "").slice(0, 3);
  if (!digits) return "";
  return String(normalizeCustomMoveNumber(digits));
}

function normalizeCustomMoveSequence(value: string) {
  const cleaned = value
    .replace(/[^a-zA-Z0-9+#=xXO\-–—.\s]/g, " ")
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.slice(0, 180);
}

function normalizeCustomOpeningSequence(value: string) {
  return value
    .replace(/\{[^}]*\}/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\$\d+/g, " ")
    .replace(/(?:1-0|0-1|1\/2-1\/2|\*)/g, " ")
    .replace(/\d+\.{1,3}/g, " ")
    .replace(/[!?]+/g, "")
    .replace(/[^a-zA-Z0-9+#=xXO\-–—.\s]/g, " ")
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);
}

function getCustomOpeningMoves(value: string) {
  return normalizeCustomOpeningSequence(value)
    .split(/\s+/)
    .map((move) => move.trim())
    .filter(Boolean)
    .slice(0, 40);
}

function getCustomOpeningPreview(value: string) {
  const moves = getCustomOpeningMoves(value);
  if (!moves.length) return "No moves parsed yet.";
  return moves.join(" → ");
}

function getCustomRequirementValidation(input: Omit<CustomRuleRequirement, "id">) {
  if (input.condition === "on square" && !/^[a-h][1-8]$/.test(normalizeCustomSquare(input.targetSquare))) {
    return "Use a real board square like e4, h8, or a1.";
  }
  if (input.condition === "move sequence" && !normalizeCustomMoveSequence(input.moveSequence)) {
    return "Add at least one algebraic move to the move sequence.";
  }
  if (input.condition === "opening sequence" && !getCustomOpeningMoves(input.openingSequence).length) {
    return "Add an opening line from move 1, for example 1.e4 e5 2.f4.";
  }
  return null;
}

function getCustomTimingSummary(timing: CustomRuleTiming, moveNumber: number) {
  if (timing === "by move") return `by move ${moveNumber}`;
  if (timing === "at move") return `at move ${moveNumber}`;
  return "at game end";
}

function buildCustomPieceRuleSummary(input: Omit<CustomRuleRequirement, "id">) {
  const timing = getCustomTimingSummary(input.timing, input.moveNumber);
  if (input.condition === "move sequence") {
    const sequence = normalizeCustomMoveSequence(input.moveSequence) || "e4 e5";
    const positiveRule = `Game must include the move sequence “${sequence}” ${timing}.`;
    return input.negated ? `It must NOT be true that ${positiveRule.slice(0, 1).toLowerCase()}${positiveRule.slice(1)}` : positiveRule;
  }
  if (input.condition === "opening sequence") {
    const sequence = getCustomOpeningMoves(input.openingSequence).join(" ") || "e4 e5 f4";
    const positiveRule = `Opening line from move 1 must match “${sequence}”.`;
    return input.negated ? `It must NOT be true that ${positiveRule.slice(0, 1).toLowerCase()}${positiveRule.slice(1)}` : positiveRule;
  }
  if (input.condition === "game result") {
    const resultRule = input.result === "win" ? "Win a game." : input.result === "draw" ? "Draw a game." : "Finish with a loss.";
    const negatedRule = input.result === "win" ? "Do not win the game." : input.result === "draw" ? "Do not draw the game." : "Do not lose the game.";
    return input.negated ? negatedRule : resultRule;
  }
  const owner = input.owner === "my" ? "your" : "opponent's";
  const count = normalizeCustomRuleCount(input.piece, input.count);
  const identity = getCustomPieceIdentityLabel(input.piece, input.identity);
  const pieceLabel = input.identity && normalizeCustomPieceIdentity(input.piece, input.identity) !== "any"
    ? identity
    : getCustomPieceLabel(input.piece, input.quantifier === "all" ? getCustomPieceMaxCount(input.piece) : count);
  const hasSpecificIdentity = customPieceNeedsIdentityChoice(input.piece) && input.identity && normalizeCustomPieceIdentity(input.piece, input.identity) !== "any";
  const hasSingleUniquePiece = getCustomPieceMaxCount(input.piece) === 1;
  const ownerPossessive = input.owner === "my" ? "your" : "your opponent's";
  const allPieceSubject = input.quantifier === "all" && !hasSpecificIdentity && !hasSingleUniquePiece
    ? getCustomPieceMaxCount(input.piece) === 2
      ? `both of ${ownerPossessive} ${pieceLabel}`
      : `all ${getCustomPieceMaxCount(input.piece)} of ${ownerPossessive} ${pieceLabel}`
    : null;
  const quantifier = input.quantifier === "all"
    ? `all ${getCustomPieceMaxCount(input.piece)}`
    : input.quantifier === "any one"
      ? "any 1"
      : `${input.quantifier} ${count}`;
  const condition = input.condition === "on square" ? `on ${normalizeCustomSquare(input.targetSquare)}` : input.condition;
  const subject = allPieceSubject ?? (hasSpecificIdentity || hasSingleUniquePiece ? `${owner} ${pieceLabel}` : `${owner} ${quantifier} ${pieceLabel}`);
  const positiveRule = `${titleCaseRuleValue(subject)} must be ${condition} ${timing}.`;
  return input.negated ? `It must NOT be true that ${positiveRule.slice(0, 1).toLowerCase()}${positiveRule.slice(1)}` : positiveRule;
}

function cleanCustomRuleSummaryText(value: string) {
  return value
    .replace(/game\s+result\s+must\s+be\s+win\.?/gi, "Win a game.")
    .replace(/game\s+result\s+must\s+be\s+draw\.?/gi, "Draw a game.")
    .replace(/game\s+result\s+must\s+be\s+lose\.?/gi, "Finish with a loss.")
    .replace(/\b(your|opponent's) any 1 (king|queen)\b/gi, (_match, owner: string, piece: string) => `${owner} ${piece}`)
    .replace(/\b(your|opponent's) any 1 ((?:queenside|kingside) (?:rook|bishop|knight)|[a-h]-pawn)\b/gi, (_match, owner: string, piece: string) => `${owner} ${piece}`)
    .replace(/\.\./g, ".")
    .replace(/\s+/g, " ")
    .trim();
}

function buildCustomRuleBlock(input: Omit<CustomRuleRequirement, "id">) {
  if (input.condition === "move sequence") {
    return {
      type: "moveSequence",
      sequence: normalizeCustomMoveSequence(input.moveSequence),
      timing: input.timing === "by move" ? { byMove: input.moveNumber } : input.timing === "at move" ? { atMove: input.moveNumber } : { atGameEnd: true },
      negate: input.negated,
    };
  }
  if (input.condition === "opening sequence") {
    return {
      type: "openingSequence",
      raw: input.openingSequence,
      moves: getCustomOpeningMoves(input.openingSequence),
      anchor: "gameStart",
      negate: input.negated,
    };
  }
  if (input.condition === "game result") {
    return {
      type: "gameResult",
      result: input.result,
      negate: input.negated,
    };
  }
  return {
    type: "pieceState",
    piece: input.piece,
    owner: input.owner,
    selector: {
      quantifier: input.quantifier,
      count: input.quantifier === "all" ? getCustomPieceMaxCount(input.piece) : normalizeCustomRuleCount(input.piece, input.count),
      maxAvailable: getCustomPieceMaxCount(input.piece),
      identity: normalizeCustomPieceIdentity(input.piece, input.identity),
    },
    condition: input.condition,
    targetSquare: input.condition === "on square" ? normalizeCustomSquare(input.targetSquare) : null,
    timing: input.timing === "by move" ? { byMove: input.moveNumber } : input.timing === "at move" ? { atMove: input.moveNumber } : { atGameEnd: true },
    negate: input.negated,
  };
}

function buildCustomRuleSetSummary(input: { logic: CustomRuleLogic; requirements: Array<Omit<CustomRuleRequirement, "id">> }) {
  const summaries = input.requirements.map(buildCustomPieceRuleSummary);
  if (summaries.length <= 1) return summaries[0] ?? "No requirement yet.";
  const joiner = input.logic === "all" ? " AND " : " OR ";
  return summaries.join(joiner);
}

function buildCustomPieceRuleConfig(input: { logic: CustomRuleLogic; requirements: Array<Omit<CustomRuleRequirement, "id">> }) {
  return JSON.stringify({
    version: 2,
    logic: input.logic,
    blocks: input.requirements.map(buildCustomRuleBlock),
  });
}

function getDefaultCustomRequirement(id: string): CustomRuleRequirement {
  return {
    id,
    piece: "queen",
    owner: "my",
    condition: "game result",
    timing: "by move",
    moveNumber: 15,
    quantifier: "any one",
    count: 1,
    identity: "original",
    targetSquare: "e4",
    moveSequence: "e4 e5 Nf3",
    openingSequence: "1.e4 e5 2.f4",
    result: "win",
    negated: false,
  };
}

function getCustomTimingFromConfig(timing: unknown): { timing: CustomRuleTiming; moveNumber: number } {
  if (timing && typeof timing === "object") {
    const timingRecord = timing as Record<string, unknown>;
    if (typeof timingRecord.atMove === "number") return { timing: "at move", moveNumber: normalizeCustomMoveNumber(timingRecord.atMove) };
    if (typeof timingRecord.byMove === "number") return { timing: "by move", moveNumber: normalizeCustomMoveNumber(timingRecord.byMove) };
  }
  return { timing: "at game end", moveNumber: 15 };
}

function parseCustomRuleRequirements(config: string): { logic: CustomRuleLogic; requirements: CustomRuleRequirement[] } | null {
  try {
    const parsed = JSON.parse(config) as { logic?: unknown; blocks?: unknown };
    const blocks = Array.isArray(parsed.blocks) ? parsed.blocks : [];
    const requirements = blocks.map((block, index): CustomRuleRequirement | null => {
      if (!block || typeof block !== "object") return null;
      const record = block as Record<string, unknown>;
      const base = getDefaultCustomRequirement(`saved-condition-${index + 1}`);
      const { timing, moveNumber } = getCustomTimingFromConfig(record.timing);
      if (record.type === "moveSequence") {
        return { ...base, condition: "move sequence", timing, moveNumber, moveSequence: typeof record.sequence === "string" ? record.sequence : base.moveSequence, negated: record.negate === true };
      }
      if (record.type === "openingSequence") {
        const moves = Array.isArray(record.moves) ? record.moves.filter((move): move is string => typeof move === "string").join(" ") : "";
        return { ...base, condition: "opening sequence", openingSequence: typeof record.raw === "string" ? record.raw : moves || base.openingSequence, negated: record.negate === true };
      }
      if (record.type === "gameResult") {
        const result = CUSTOM_RULE_RESULTS.includes(record.result as CustomRuleResult) ? record.result as CustomRuleResult : base.result;
        return { ...base, condition: "game result", result, negated: record.negate === true };
      }
      if (record.type !== "pieceState") return null;
      const selector = record.selector && typeof record.selector === "object" ? record.selector as Record<string, unknown> : {};
      const piece = CUSTOM_RULE_PIECES.includes(record.piece as CustomRulePiece) ? record.piece as CustomRulePiece : base.piece;
      const owner = CUSTOM_RULE_OWNERS.includes(record.owner as CustomRuleOwner) ? record.owner as CustomRuleOwner : base.owner;
      const condition = CUSTOM_RULE_CONDITIONS.includes(record.condition as CustomRuleCondition) ? record.condition as CustomRuleCondition : base.condition;
      const quantifier = CUSTOM_RULE_QUANTIFIERS.includes(selector.quantifier as CustomRuleQuantifier) ? selector.quantifier as CustomRuleQuantifier : base.quantifier;
      return {
        ...base,
        piece,
        owner,
        condition,
        timing,
        moveNumber,
        quantifier,
        count: typeof selector.count === "number" ? normalizeCustomRuleCount(piece, selector.count) : base.count,
        identity: typeof selector.identity === "string" ? normalizeCustomPieceIdentity(piece, selector.identity) : base.identity,
        targetSquare: typeof record.targetSquare === "string" ? normalizeCustomSquare(record.targetSquare) : base.targetSquare,
        negated: record.negate === true,
      };
    }).filter((requirement): requirement is CustomRuleRequirement => Boolean(requirement));
    return { logic: CUSTOM_RULE_LOGICS.includes(parsed.logic as CustomRuleLogic) ? parsed.logic as CustomRuleLogic : "all", requirements };
  } catch {
    return null;
  }
}

function getCustomRuleDetailLines(config: string, fallbackSummary: string) {
  const parsed = parseCustomRuleRequirements(config);
  if (parsed?.requirements.length) {
    return {
      logicLabel: parsed.logic === "all" ? "Complete every condition" : "Complete any one condition",
      lines: parsed.requirements.map((requirement) => cleanCustomRuleSummaryText(buildCustomPieceRuleSummary(requirement))),
    };
  }

  return {
    logicLabel: "Rule summary",
    lines: [cleanCustomRuleSummaryText(fallbackSummary)],
  };
}

type MobileMultiplayerInviteMode = NonNullable<MobileGroupQuestSummary["inviteMode"]>;

function normalizeMobileInviteMode(mode?: MobileGroupQuestSummary["inviteMode"]): MobileMultiplayerInviteMode {
  if (mode === "private-key" || mode === "unlisted-link") return mode;
  return "public";
}

function getInviteModeOptionCopy(mode: MobileMultiplayerInviteMode) {
  if (mode === "public") return { title: "Public", helper: "Visible in Browse" };
  if (mode === "unlisted-link") return { title: "Unlisted link", helper: "Only players with the link can join" };
  return { title: "Invite code", helper: "Only players with the invite code or link can join" };
}

function getMultiplayerRuleOptionCopy(ruleId: string, option: string) {
  if (ruleId === "timeControl") {
    if (option === "Any time control") return { title: "Any", helper: "Bullet, blitz, rapid, or classical" };
    return { title: option, helper: `${option} games only` };
  }
  if (ruleId === "rated") {
    if (option === "Any rated state") return { title: "Any", helper: "Rated or casual games count" };
    if (option === "Rated only") return { title: "Rated", helper: "Only rated games count" };
    return { title: "Casual", helper: "Only casual games count" };
  }
  if (option === "Any color") return { title: "Any side", helper: "Games as White or Black count" };
  if (option === "White only") return { title: "Play as White", helper: "Only games where you have the white pieces count" };
  return { title: "Play as Black", helper: "Only games where you have the black pieces count" };
}

function formatMultiplayerRuleLabelForPlayers(label: string) {
  if (/^color$/i.test(label)) return "Side to play";
  if (/^rated$/i.test(label)) return "Rated games";
  if (/^time\s*control$/i.test(label)) return "Time control";
  return label;
}

function formatMultiplayerRuleValueForPlayers(value: string) {
  return value
    .replace(/^Any color$/i, "Play as White or Black")
    .replace(/^White only$/i, "Play as White")
    .replace(/^Black only$/i, "Play as Black")
    .replace(/^Any rated state$/i, "Rated or casual games count")
    .replace(/^Rated only$/i, "Rated games only")
    .replace(/^Casual only$/i, "Casual games only")
    .replace(/^Any time control$/i, "Any normal time control")
    .replace(/^Fresh public games inside this window$/i, "Play a fresh public game before the time runs out");
}

type BrowseQuest = MobileChallenge & {
  browseKind: "live" | "coming-soon";
  releaseDate?: string;
};

type MobileShellState = {
  bootstrap: MobileBootstrap | null;
  account: MobileAccountResponse | null;
  selectedChallengeId: string | null;
  pendingSideQuestDetailId: string | null;
  pendingCompletedDetailId: string | null;
  pendingSideQuestCatalogIntent: SideQuestCatalogIntent | null;
  activeTab: AppTab;
  loading: boolean;
  refreshing: boolean;
  refreshFeedback: MobileHomeProofRefreshFeedback | null;
  catalogMode: "live" | "offline";
  catalogNotice: string | null;
};

type CompletionCelebrationMode = "solo" | "multiplayer";

type CompletionCelebrationFamily = "triumphant" | "absurd" | "surgical" | "dark" | "mythic";


const DEFAULT_BADGE_IDENTITY: MobileChallenge["badgeIdentity"] = {
  name: "Coat of Arms",
  motif: "Side Quest Chess",
  rarity: "Verified",
  unlockCopy: "Side Quest completed.",
  imageUrl: null,
  colors: { primary: "#f5c86a", secondary: "#8b5a2b", glow: "#f5c86a" },
  heraldry: {
    shield: "♞",
    charge: "Verified proof",
    crest: "Side Quest Chess",
    motto: "Proof accepted",
    meaning: "This Coat of Arms marks a completed Side Quest.",
    weirdness: "The paperwork survived the refresh.",
  },
};


const COMMUNITY_SIDE_QUEST_COLOR_PALETTES: Array<MobileChallenge["badgeIdentity"]["colors"]> = [
  { primary: "#f5c86a", secondary: "#8b5a2b", glow: "#f5c86a" },
  { primary: "#60f0af", secondary: "#145c44", glow: "#60f0af" },
  { primary: "#76a9ff", secondary: "#1e3f78", glow: "#76a9ff" },
  { primary: "#ff5f9f", secondary: "#6e1d3f", glow: "#ff5f9f" },
  { primary: "#c084fc", secondary: "#4c1d95", glow: "#c084fc" },
  { primary: "#fb7185", secondary: "#7f1d1d", glow: "#fb7185" },
  { primary: "#2dd4bf", secondary: "#134e4a", glow: "#2dd4bf" },
  { primary: "#f97316", secondary: "#7c2d12", glow: "#f97316" },
  { primary: "#38bdf8", secondary: "#075985", glow: "#38bdf8" },
  { primary: "#a3e635", secondary: "#365314", glow: "#a3e635" },
  { primary: "#e879f9", secondary: "#701a75", glow: "#e879f9" },
  { primary: "#facc15", secondary: "#713f12", glow: "#facc15" },
  { primary: "#4ade80", secondary: "#14532d", glow: "#4ade80" },
  { primary: "#818cf8", secondary: "#312e81", glow: "#818cf8" },
  { primary: "#f472b6", secondary: "#831843", glow: "#f472b6" },
  { primary: "#22d3ee", secondary: "#164e63", glow: "#22d3ee" },
  { primary: "#fb923c", secondary: "#7c2d12", glow: "#fb923c" },
  { primary: "#bef264", secondary: "#3f6212", glow: "#bef264" },
  { primary: "#93c5fd", secondary: "#1e3a8a", glow: "#93c5fd" },
  { primary: "#fda4af", secondary: "#881337", glow: "#fda4af" },
  { primary: "#5eead4", secondary: "#115e59", glow: "#5eead4" },
  { primary: "#fdba74", secondary: "#9a3412", glow: "#fdba74" },
  { primary: "#86efac", secondary: "#166534", glow: "#86efac" },
  { primary: "#a5b4fc", secondary: "#3730a3", glow: "#a5b4fc" },
  { primary: "#f0abfc", secondary: "#86198f", glow: "#f0abfc" },
  { primary: "#67e8f9", secondary: "#155e75", glow: "#67e8f9" },
  { primary: "#fde047", secondary: "#854d0e", glow: "#fde047" },
  { primary: "#34d399", secondary: "#065f46", glow: "#34d399" },
  { primary: "#60a5fa", secondary: "#1d4ed8", glow: "#60a5fa" },
  { primary: "#f9a8d4", secondary: "#9d174d", glow: "#f9a8d4" },
  { primary: "#14b8a6", secondary: "#0f766e", glow: "#14b8a6" },
  { primary: "#ea580c", secondary: "#7c2d12", glow: "#ea580c" },
  { primary: "#84cc16", secondary: "#3f6212", glow: "#84cc16" },
  { primary: "#6366f1", secondary: "#312e81", glow: "#6366f1" },
  { primary: "#ec4899", secondary: "#831843", glow: "#ec4899" },
  { primary: "#06b6d4", secondary: "#164e63", glow: "#06b6d4" },
  { primary: "#eab308", secondary: "#713f12", glow: "#eab308" },
  { primary: "#10b981", secondary: "#064e3b", glow: "#10b981" },
  { primary: "#3b82f6", secondary: "#1e40af", glow: "#3b82f6" },
  { primary: "#d946ef", secondary: "#701a75", glow: "#d946ef" },
];

function getCommunitySideQuestColors(seed: string): MobileChallenge["badgeIdentity"]["colors"] {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return COMMUNITY_SIDE_QUEST_COLOR_PALETTES[hash % COMMUNITY_SIDE_QUEST_COLOR_PALETTES.length] ?? DEFAULT_BADGE_IDENTITY.colors;
}

function getSafeBadgeIdentity(challenge?: MobileChallenge | null): MobileChallenge["badgeIdentity"] {
  return challenge?.badgeIdentity ?? DEFAULT_BADGE_IDENTITY;
}

function getSafeBadgeColors(challenge?: MobileChallenge | null): MobileChallenge["badgeIdentity"]["colors"] {
  return getSafeBadgeIdentity(challenge).colors ?? DEFAULT_BADGE_IDENTITY.colors;
}

type CompletionCelebrationUnlock = {
  challengeId: string;
  challengeTitle: string;
  badgeName: string;
  proofHref: string | null;
  reward: number;
  completedAt: string | null;
  family: CompletionCelebrationFamily;
  accentColor: string;
  flavorLine: string;
  mode: CompletionCelebrationMode;
  multiplayerPointsAwarded?: string | null;
  extraCompletedCount?: number;
};

type AccountUpdatedCallback = () => void | MobileAccountResponse | null | Promise<void | MobileAccountResponse | null>;
type PasswordSignUpResult = { status: "complete" } | { status: "verification_required"; identifier: string };
type PasswordSignInResult = { status: "complete" } | { status: "needs_second_factor" };

type StartAppleSignIn = (options?: { browserOnly?: boolean; onCredentialUnavailable?: () => void }) => Promise<void>;

type MobileAuthBridge = {
  configured: boolean;
  isLoaded: boolean;
  isSignedIn: boolean;
  getSessionToken: () => Promise<string | null>;
  startGoogleSignIn?: () => Promise<void>;
  startFacebookSignIn?: () => Promise<void>;
  startAppleSignIn?: StartAppleSignIn;
  startPasswordSignIn?: (credentials: { identifier: string; password: string }) => Promise<PasswordSignInResult>;
  completePasswordSignInSecondFactor?: (params: { code: string }) => Promise<void>;
  startPasswordSignUp?: (credentials: { identifier: string; password: string }) => Promise<PasswordSignUpResult>;
  attemptPasswordSignUpVerification?: (params: { code: string }) => Promise<void>;
  startPasswordReset?: (params: { identifier: string }) => Promise<{ identifier: string }>;
  verifyPasswordResetCode?: (params: { code: string }) => Promise<void>;
  completePasswordReset?: (params: { password: string }) => Promise<void>;
  signOut?: () => Promise<void>;
  isSessionCurrent?: () => boolean;
  signedInLabel: string | null;
};

const MOBILE_ACCOUNT_FALLBACK: MobileAccountResponse = {
  apiVersion: 1,
  authenticated: false,
  signInUrl: "",
  message: "Browse Side Quests now. Sign in when you want to save progress, proof, and Coat of Arms unlocks.",
};

WebBrowser.maybeCompleteAuthSession();

const CHALLENGE_COAT_IMAGE_ASSETS: Record<string, ImageSourcePropType> = {
  "finish-any-game": require("./assets/badges/v6/proof-loop-test-badge.png"),
  "knights-before-coffee": require("./assets/badges/v6/knights-before-coffee-badge.png"),
  "bishop-field-trip": require("./assets/badges/v6/bishop-field-trip-badge.png"),
  "early-king-walk": require("./assets/badges/v6/early-king-walk-badge.png"),
  "pawn-only-picnic": require("./assets/badges/v7/coming-soon-clean/pawn-only-picnic-badge.png"),
  "back-rank-goblin": require("./assets/badges/v7/coming-soon-clean/back-rank-goblin-badge.png"),
  "late-castle-lifestyle": require("./assets/badges/v7/coming-soon-clean/late-castle-lifestyle-badge.png"),
  "rook-lift-internship": require("./assets/badges/v7/coming-soon-clean/rook-lift-internship-badge.png"),
  "queen-side-quest": require("./assets/badges/v7/coming-soon-clean/queen-side-quest-badge.png"),
  "queen-never-heard-of-her": require("./assets/badges/v4/queen-never-heard-of-her.png"),
  "no-castle-club": require("./assets/badges/v4/no-castle-club-badge.png"),
  "the-blunder-gambit": require("./assets/badges/v4/the-blunder-gambit-badge.png"),
  "pawn-storm-maniac": require("./assets/badges/v4/pawn-storm-maniac-badge.png"),
  "rookless-rampage": require("./assets/badges/v4/rookless-rampage-badge.png"),
  "one-bishop-to-rule-them-all": require("./assets/badges/v4/one-bishop-to-rule-them-all-badge.png"),
  "knightmare-mode": require("./assets/badges/v4/knightmare-mode-badge.png"),
};

const SQC_GENERIC_COAT_GLOW_ASSET = require("./assets/badges/glow/sqc-coat-generic-glow.png") as ImageSourcePropType;

const CHALLENGE_COAT_GLOW_ASSETS: Record<string, ImageSourcePropType> = {
  "finish-any-game": require("./assets/badges/glow/finish-any-game-glow.png"),
  "knights-before-coffee": require("./assets/badges/glow/knights-before-coffee-glow.png"),
  "bishop-field-trip": require("./assets/badges/glow/bishop-field-trip-glow.png"),
  "early-king-walk": require("./assets/badges/glow/early-king-walk-glow.png"),
  "pawn-only-picnic": require("./assets/badges/glow/pawn-only-picnic-glow.png"),
  "queen-never-heard-of-her": require("./assets/badges/glow/queen-never-heard-of-her-glow.png"),
  "no-castle-club": require("./assets/badges/glow/no-castle-club-glow.png"),
  "the-blunder-gambit": require("./assets/badges/glow/the-blunder-gambit-glow.png"),
  "knightmare-mode": require("./assets/badges/glow/knightmare-mode-glow.png"),
};

const DIFFICULTY_RANK: Record<string, number> = {
  Easy: 1,
  Medium: 2,
  Hard: 3,
  Brutal: 4,
  Absurd: 5,
};

const MOBILE_COMING_SOON_QUESTS: BrowseQuest[] = [
  {
    id: "late-castle-lifestyle",
    title: "Late Castle Lifestyle",
    objective: "Castle after move 15, then win like the delay was strategic.",
    instruction: "Scheduled quest: wait far too long to castle, finally do it, then claim the king was fashionably late.",
    openingHint: "Safety arrived after the afterparty started.",
    reward: 180,
    category: "Restriction",
    difficulty: "Medium",
    completionRate: "Scheduled",
    flavor: "Not refusing safety. Just ghosting it for fifteen moves.",
    badge: "Fashionably Fortified",
    proofCallout: "Castled after move 15 · won the game",
    rules: [],
    requirement: { side: "either", result: "win" },
    badgeIdentity: {
      name: "Late Castle",
      motif: "♔",
      rarity: "Scheduled badge",
      unlockCopy: "Delay castling until it feels socially awkward, then win.",
      imageUrl: absoluteAssetUrl("/badges/v7/coming-soon-clean/late-castle-lifestyle-badge.png"),
      colors: { primary: "#a78bfa", secondary: "#f5c86a", glow: "rgba(167,139,250,.4)" },
      heraldry: {
        shield: "Purple dusk field with a crown arriving at a tower under a tiny moon.",
        charge: "Delayed castle gate",
        crest: "Pocket clock",
        motto: "Eventually Secure",
        meaning: "The clock marks the delayed castle; the tower proves the king finally accepted help.",
        weirdness: "Royal time management with tactical consequences.",
      },
    },
    browseKind: "coming-soon",
    releaseDate: "2026-06-25",
  },
  {
    id: "rook-lift-internship",
    title: "Rook Lift Internship",
    objective: "Lift a rook before move 18 and make the internship pay off.",
    instruction: "Scheduled quest: send a rook up the board early, pretend it has a badge, and win.",
    openingHint: "The rook asked for field experience.",
    reward: 220,
    category: "Style Quest",
    difficulty: "Medium",
    completionRate: "Scheduled",
    flavor: "A career-development program for castles with ambition.",
    badge: "Junior Tower Energy",
    proofCallout: "Early rook lift · won the game",
    rules: [],
    requirement: { side: "either", result: "win" },
    badgeIdentity: {
      name: "Rook Intern",
      motif: "♜",
      rarity: "Scheduled badge",
      unlockCopy: "Lift a rook early and convert the suspicious career move into a win.",
      imageUrl: absoluteAssetUrl("/badges/v7/coming-soon-clean/rook-lift-internship-badge.png"),
      colors: { primary: "#e87922", secondary: "#f5c86a", glow: "rgba(232,121,34,.38)" },
      heraldry: {
        shield: "Orange-gold field with a rook climbing a ladder over three files.",
        charge: "Rook on ladder",
        crest: "Intern badge",
        motto: "Promoted Too Soon",
        meaning: "The climbing rook marks the early lift; the badge means it was definitely not qualified.",
        weirdness: "Corporate mobility for a medieval tower.",
      },
    },
    browseKind: "coming-soon",
    releaseDate: "2026-07-02",
  },
  {
    id: "queen-side-quest",
    title: "Queen Side Quest",
    objective: "Win while your queen never leaves the first rank.",
    instruction: "Scheduled quest: keep the queen in headquarters for the whole public-game win.",
    openingHint: "The queen is managing from headquarters and refusing media questions.",
    reward: 900,
    category: "Streamer Hard",
    difficulty: "Brutal",
    completionRate: "Scheduled · streamer-hard",
    flavor: "Maximum power, minimum commute, maximum chat disbelief.",
    badge: "Remote Royalty",
    proofCallout: "Queen stayed on first rank · won the game",
    rules: [],
    requirement: { side: "either", result: "win" },
    badgeIdentity: {
      name: "Desk Queen",
      motif: "♛",
      rarity: "Scheduled brutal relic",
      unlockCopy: "Win while the queen refuses to leave the executive floor.",
      imageUrl: absoluteAssetUrl("/badges/v7/coming-soon-clean/queen-side-quest-badge.png"),
      colors: { primary: "#ff5f9f", secondary: "#a78bfa", glow: "rgba(255,95,159,.44)" },
      heraldry: {
        shield: "Deep pink field with a queen behind a gold desk and unopened battle map.",
        charge: "Stationary queen",
        crest: "Office crown",
        motto: "Lead From Home",
        meaning: "The desk queen marks royal restraint; the unopened map shows all ambition stayed local.",
        weirdness: "Remote work policy for the most powerful piece.",
      },
    },
    browseKind: "coming-soon",
    releaseDate: "2026-07-09",
  },
];

const SQC_COAT_OF_ARMS_ASSET = require("./assets/sqc-coat-of-arms.png") as ImageSourcePropType;
const SQC_MULTIPLAYER_SEAL_ASSET = require("./assets/stamps/sqc-multiplayer-seal.png") as ImageSourcePropType;
const MOBILE_BADGES_WITH_BAKED_BACKING = new Set(["pawn-storm-maniac", "no-castle-club", "knightmare-mode"]);
const SQC_GOLD_SEAL_ASSET = require("./assets/stamps/sqc-gold-seal.png") as ImageSourcePropType;
const SQC_SILVER_SEAL_ASSET = require("./assets/stamps/sqc-silver-seal.png") as ImageSourcePropType;
const SQC_BRONZE_SEAL_ASSET = require("./assets/stamps/sqc-bronze-seal.png") as ImageSourcePropType;
const SQC_COMPLETED_RED_SEAL_ASSET = require("./assets/stamps/quest-complete-red-wax-sqc-v3.png") as ImageSourcePropType;

const CHALLENGE_COAT_IMAGE_PATHS: Record<string, string> = {
  "finish-any-game": "/badges/v6/proof-loop-test-badge.png",
  "knights-before-coffee": "/badges/v6/knights-before-coffee-badge.png",
  "bishop-field-trip": "/badges/v6/bishop-field-trip-badge.png",
  "early-king-walk": "/badges/v6/early-king-walk-badge.png",
  "pawn-only-picnic": "/badges/v7/coming-soon-clean/pawn-only-picnic-badge.png",
  "queen-never-heard-of-her": "/badges/v4/queen-never-heard-of-her.png",
  "no-castle-club": "/badges/v4/no-castle-club-badge.png",
  "the-blunder-gambit": "/badges/v4/the-blunder-gambit-badge.png",
  "knightmare-mode": "/badges/v4/knightmare-mode-badge.png",
};

const RECOMMENDED_START_CHALLENGE_IDS = ["knights-before-coffee", "no-castle-club", "queen-never-heard-of-her"];
const LIVE_STREAMER_HARD_QUEST_IDS = ["queen-never-heard-of-her", "knightmare-mode", "rookless-rampage"];

const mobileOAuthRedirectUrl = AuthSession.makeRedirectUri({
  native: "sidequestchess://sso-callback",
  scheme: "sidequestchess",
  path: "sso-callback",
});

const TABS: Array<
  | { id: AppTab; label: string; iconKind: "image"; imagePath: string }
  | { id: AppTab; label: string; iconKind: "vector"; iconName: keyof typeof MaterialCommunityIcons.glyphMap }
> = [
  { id: "home", label: "Home", iconKind: "image", imagePath: "/brand/sqc-alt-logo-topbar-20260507-v2.png" },
  { id: "sideQuests", label: "Side Quests", iconKind: "image", imagePath: "/sqc-logo-v11.png" },
  { id: "multiplayerSideQuests", label: "Multiplayer Side Quests", iconKind: "vector", iconName: "account-group" },
  { id: "coatOfArms", label: "Trophy Cabinet", iconKind: "image", imagePath: "/badges/v6/proof-loop-test-badge.png" },
  { id: "account", label: "Account", iconKind: "vector", iconName: "account-circle" },
];

export default function App() {
  return (
    <SafeAreaProvider>
      <GuestSoloProvider>
      {isClerkMobileAuthConfigured() ? (
        <ClerkProvider publishableKey={clerkPublishableKey} tokenCache={clerkTokenCache} experimental={{ rethrowOfflineNetworkErrors: true }}>
          <ClerkMobileShell />
        </ClerkProvider>
      ) : (
        <MobileShell authBridge={signedOutAuthBridge} />
      )}
      </GuestSoloProvider>
    </SafeAreaProvider>
  );
}

function ClerkMobileShell() {
  const { getToken, isLoaded, isSignedIn, sessionId } = useAuth();
  const { signOut } = useClerk();
  const { startSSOFlow } = useSSO();
  const { signIn, setActive: setSignInActive, isLoaded: signInLoaded } = useSignIn();
  const { signUp, setActive: setSignUpActive, isLoaded: signUpLoaded } = useSignUp();
  const { user } = useUser();
  const [appleSignInAvailable, setAppleSignInAvailable] = useState(false);
  const signedInLabel = user?.fullName || user?.username || user?.primaryEmailAddress?.emailAddress || null;

  useEffect(() => {
    if (Platform.OS !== "ios") return;

    let active = true;
    void AppleAuthentication.isAvailableAsync()
      .then((available) => {
        if (active) setAppleSignInAvailable(available);
      })
      .catch(() => {
        if (active) setAppleSignInAvailable(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const appleSignInReady = shouldExposeAppleSignIn({
    platform: Platform.OS,
    nativeAvailable: appleSignInAvailable,
    signInLoaded,
    signUpLoaded,
  });

  const [authAttempts] = useState(createAuthAttemptGuard);
  const startSocialSignIn = useCallback((strategy: "oauth_google" | "oauth_facebook") => authAttempts.social(async () => {
    try {
      const result = await startSSOFlow({
        strategy,
        redirectUrl: mobileOAuthRedirectUrl,
      });

      await completeSocialSignIn(result);
    } catch (caught) {
      Alert.alert("Sign-in error", socialSignInErrorMessage(caught));
    }
  }), [authAttempts, startSSOFlow]);

  const startGoogleSignIn = useCallback(() => startSocialSignIn("oauth_google"), [startSocialSignIn]);
  const startFacebookSignIn = useCallback(() => startSocialSignIn("oauth_facebook"), [startSocialSignIn]);
  const startAppleSignIn = useCallback<StartAppleSignIn>((options) => authAttempts.social(async () => {
    // Attempt-local and memory-only; no provider payload, identifiers or telemetry.
    const appleDiagnostics: AppleAuthDiagnostic[] = [];
    const reportAppleDiagnostic = (event: AppleAuthDiagnostic) => {
      appleDiagnostics.push(event);
      if (appleDiagnostics.length > 24) appleDiagnostics.shift();
    };
    try {
      if (!signInLoaded || !signUpLoaded) {
        throw new Error("Sign-in is still loading. Try again in a moment.");
      }
      const transferOptions = { randomUUID: Crypto.randomUUID, redirectUrl: mobileOAuthRedirectUrl, onDiagnostic: reportAppleDiagnostic };
      await runAppleSignInWithOAuthFallback({
        browserOnly: options?.browserOnly,
        onCredentialUnavailable: options?.onCredentialUnavailable,
        startNative: () => startNativeAppleSignIn({
          requestCredential: () => AppleAuthentication.signInAsync({
            requestedScopes: [
              AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
              AppleAuthentication.AppleAuthenticationScope.EMAIL,
            ],
            nonce: Crypto.randomUUID(),
          }),
          createSignIn: (params) => signIn.create(params),
          createSignUp: (params) => signUp.create(params),
          setActive: setSignInActive ?? setSignUpActive,
          onDiagnostic: reportAppleDiagnostic,
        }),
        completeNative: (result) => completeAppleSignIn(result, transferOptions),
        startOAuth: () => startSSOFlow({
          strategy: "oauth_apple",
          redirectUrl: mobileOAuthRedirectUrl,
        }),
        completeOAuth: (result) => completeAppleOAuth(result, transferOptions),
        onDiagnostic: reportAppleDiagnostic,
      });
    } catch (caught) {
      if (isAppleSignInCancellation(caught)) return;
      Alert.alert("Sign-in error", `${socialSignInErrorMessage(caught)}\n\n${appleAuthSupportReference(appleDiagnostics)}`);
    }
  }), [authAttempts, setSignInActive, setSignUpActive, signIn, signInLoaded, signUp, signUpLoaded, startSSOFlow]);

  const startPasswordSignIn = useCallback(async ({ identifier, password }: { identifier: string; password: string }) => {
    if (!signInLoaded) throw new Error("Sign-in is still loading. Try again in a moment.");
    if (!setSignInActive) throw new Error("Sign-in is still loading. Try again in a moment.");
    return startMobilePasswordSignIn({
      identifier,
      password,
      createSignIn: (params) => signIn.create(params),
      attemptFirstFactor: (params) => signIn.attemptFirstFactor(params),
      prepareSecondFactor: (params) => signIn.prepareSecondFactor(params),
      setActive: (params) => setSignInActive(params),
    });
  }, [setSignInActive, signIn, signInLoaded]);

  const completePasswordSignInSecondFactor = useCallback(async ({ code }: { code: string }) => {
    if (!signInLoaded || !setSignInActive) throw new Error("Sign-in is still loading. Try again in a moment.");
    await continueMobilePasswordSignInSecondFactor({
      code,
      attemptSecondFactor: (params) => signIn.attemptSecondFactor(params),
      setActive: (params) => setSignInActive(params),
    });
  }, [setSignInActive, signIn, signInLoaded]);

  const startPasswordSignUp = useCallback(async ({ identifier, password }: { identifier: string; password: string }): Promise<PasswordSignUpResult> => {
    if (!signUpLoaded) throw new Error("Account creation is still loading. Try again in a moment.");
    const trimmedIdentifier = identifier.trim();
    const payload = trimmedIdentifier.includes("@")
      ? { emailAddress: trimmedIdentifier, password }
      : { username: trimmedIdentifier, password };
    const result = await signUp.create(payload);

    if (result.status === "complete" && result.createdSessionId && setSignUpActive) {
      await setSignUpActive({ session: result.createdSessionId });
      return { status: "complete" };
    }

    if (result.status === "missing_requirements") {
      if (result.unverifiedFields.includes("email_address")) {
        await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
        return { status: "verification_required", identifier: trimmedIdentifier };
      }

      if (result.missingFields.includes("email_address")) {
        throw new Error("Use an email address to create a password account in Side Quest Chess.");
      }
    }

    throw new Error(`Account creation needs another step: ${result.status}.`);
  }, [setSignUpActive, signUp, signUpLoaded]);

  const attemptPasswordSignUpVerification = useCallback(async ({ code }: { code: string }) => {
    if (!signUpLoaded) throw new Error("Account verification is still loading. Try again in a moment.");
    const result = await signUp.attemptEmailAddressVerification({ code: code.trim() });

    if (result.status === "complete" && result.createdSessionId && setSignUpActive) {
      await setSignUpActive({ session: result.createdSessionId });
      return;
    }

    if (result.status === "missing_requirements" && result.unverifiedFields.includes("email_address")) {
      throw new Error("That verification code did not complete sign-up. Check the email code and try again.");
    }

    throw new Error(`Account verification needs another step: ${result.status}.`);
  }, [setSignUpActive, signUp, signUpLoaded]);

  const startPasswordReset = useCallback(async ({ identifier }: { identifier: string }) => {
    if (!signInLoaded) throw new Error("Password reset is still loading. Try again in a moment.");
    return prepareMobilePasswordReset({ identifier, createSignIn: (params) => signIn.create(params) });
  }, [signIn, signInLoaded]);

  const verifyPasswordResetCode = useCallback(async ({ code }: { code: string }) => {
    if (!signInLoaded || !setSignInActive) throw new Error("Password reset is still loading. Try again in a moment.");
    await verifyMobilePasswordResetCodeWithClerk({
      code,
      attemptFirstFactor: (params) => signIn.attemptFirstFactor(params),
    });
  }, [setSignInActive, signIn, signInLoaded]);

  const completePasswordReset = useCallback(async ({ password }: { password: string }) => {
    if (!signInLoaded || !setSignInActive) throw new Error("Password reset is still loading. Try again in a moment.");
    await completeMobilePasswordReset({
      password,
      resetPassword: (params) => signIn.resetPassword(params),
      setActive: (params) => setSignInActive(params),
    });
  }, [setSignInActive, signIn, signInLoaded]);

  const authBridge = useMemo<MobileAuthBridge>(
    () => ({
      configured: true,
      isLoaded,
      isSignedIn: Boolean(isSignedIn),
      getSessionToken: async () => getToken(),
      startGoogleSignIn,
      startFacebookSignIn: facebookSignInEnabled ? startFacebookSignIn : undefined,
      startAppleSignIn: appleSignInReady ? startAppleSignIn : undefined,
      startPasswordSignIn: authAttempts.form(startPasswordSignIn),
      completePasswordSignInSecondFactor: authAttempts.form(completePasswordSignInSecondFactor),
      startPasswordSignUp: authAttempts.form(startPasswordSignUp),
      attemptPasswordSignUpVerification: authAttempts.form(attemptPasswordSignUpVerification),
      startPasswordReset: authAttempts.form(startPasswordReset),
      verifyPasswordResetCode: authAttempts.form(verifyPasswordResetCode),
      completePasswordReset: authAttempts.form(completePasswordReset),
      signOut,
      signedInLabel,
    }),
    [appleSignInReady, attemptPasswordSignUpVerification, authAttempts, completePasswordReset, completePasswordSignInSecondFactor, getToken, isLoaded, isSignedIn, signOut, signedInLabel, startAppleSignIn, startFacebookSignIn, startGoogleSignIn, startPasswordReset, startPasswordSignIn, startPasswordSignUp, verifyPasswordResetCode],
  );

  const sessionKey = isLoaded && isSignedIn && sessionId ? sessionId : "signed-out";
  return <SessionMobileShell key={sessionKey} authBridge={authBridge} />;
}

function SessionMobileShell({ authBridge }: { authBridge: MobileAuthBridge }) {
  const [locallySignedOut, setLocallySignedOut] = useState(false);
  const [sessionGuard] = useState(() => createMobileSessionGuard({
    getSessionToken: authBridge.getSessionToken,
    signOut: async () => { await authBridge.signOut?.(); },
    onInvalidate: () => setLocallySignedOut(true),
  }));
  const scopedBridge = useMemo<MobileAuthBridge>(() => ({
    ...authBridge,
    isSignedIn: !locallySignedOut && authBridge.isSignedIn,
    signedInLabel: locallySignedOut ? null : authBridge.signedInLabel,
    getSessionToken: locallySignedOut ? async () => null : sessionGuard.getSessionToken,
    isSessionCurrent: locallySignedOut ? () => true : sessionGuard.isCurrent,
    signOut: authBridge.signOut ? sessionGuard.signOut : undefined,
  }), [authBridge, locallySignedOut, sessionGuard]);

  return <MobileShell key={locallySignedOut ? "signed-out" : "session"} authBridge={scopedBridge} />;
}

const signedOutAuthBridge: MobileAuthBridge = {
  configured: false,
  isLoaded: true,
  isSignedIn: false,
  getSessionToken: async () => null,
  signedInLabel: null,
};

function MobileShell({ authBridge }: { authBridge: MobileAuthBridge }) {
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [programmaticScrollPreference] = useState(() => createLiveProgrammaticScrollPreference(true));
  const [scrollState, setScrollState] = useState({ y: 0, viewportHeight: 0, contentHeight: 0 });
  const [multiplayerCreateIntent, setMultiplayerCreateIntent] = useState(initialMultiplayerCreateIntent);
  const pendingMultiplayerCreateOpenToken = multiplayerCreateIntent.pendingToken;
  const pendingMultiplayerCreateQuestId = multiplayerCreateIntent.pendingQuestId;
  const [helpOpen, setHelpOpen] = useState(false);
  const [shell, setShell] = useState<MobileShellState>({
    bootstrap: null,
    account: null,
    selectedChallengeId: null,
    pendingSideQuestDetailId: null,
    pendingCompletedDetailId: null,
    pendingSideQuestCatalogIntent: null,
    activeTab: "home",
    loading: true,
    refreshing: false,
    refreshFeedback: null,
    catalogMode: "live",
    catalogNotice: null,
  });
  const [homeProofRefreshCoordinator] = useState(createMobileHomeProofRefreshCoordinator);
  const [startupAccountLoad] = useState(createMobileAccountStartupCoordinator<MobileAccountResponse>);

  useEffect(() => createReducedMotionPreferenceController({
    getInitialValue: () => AccessibilityInfo.isReduceMotionEnabled(),
    subscribe: (onChange) => {
      const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", onChange);
      return () => subscription.remove();
    },
    onChange: programmaticScrollPreference.setReduceMotionEnabled,
  }).start(), [programmaticScrollPreference]);

  const selectedChallenge = useMemo(() => {
    if (!shell.bootstrap) return null;
    return shell.bootstrap.challenges.find((challenge) => challenge.id === shell.selectedChallengeId) ?? shell.bootstrap.challenges[0] ?? null;
  }, [shell.bootstrap, shell.selectedChallengeId]);

  const loadBootstrap = useCallback(async ({ refresh = false } = {}) => {
    setShell((current) => ({ ...current, loading: !refresh, refreshing: refresh }));

    try {
      const nextBootstrap = await fetchMobileBootstrap();
      setShell((current) => ({
        ...current,
        bootstrap: nextBootstrap,
        account: current.account ?? MOBILE_ACCOUNT_FALLBACK,
        selectedChallengeId: current.selectedChallengeId ?? nextBootstrap.challenges[0]?.id ?? null,
        loading: false,
        refreshing: false,
        catalogMode: "live",
        catalogNotice: null,
      }));
    } catch (caught) {
      const offlineReason = caught instanceof Error ? caught.message : "Network request failed.";
      setShell((current) => ({
        ...current,
        bootstrap: current.bootstrap ?? OFFLINE_MOBILE_BOOTSTRAP,
        account: current.account ?? MOBILE_ACCOUNT_FALLBACK,
        selectedChallengeId: current.selectedChallengeId ?? OFFLINE_MOBILE_BOOTSTRAP.challenges[0]?.id ?? null,
        loading: false,
        refreshing: false,
        catalogMode: "offline",
        catalogNotice: offlineReason,
      }));
    }
  }, []);

  const applyAccount = useCallback((account: MobileAccountResponse) => {
    if (isAuthenticatedAccount(account)) startupAccountLoad.stop();
    setShell((current) => ({ ...current, account }));
  }, [startupAccountLoad]);

  const loadScopedAccount = useCallback((isCurrent = authBridge.isSessionCurrent) => loadMobileAccount({
    isLoaded: authBridge.isLoaded,
    isSignedIn: authBridge.isSignedIn,
    isCurrent,
    getSessionToken: authBridge.getSessionToken,
    fetchAccount: fetchMobileAccountState,
    applyAccount,
    applyFallback: () => setShell((current) => ({ ...current, account: MOBILE_ACCOUNT_FALLBACK })),
    applySignedInFallback: () => setShell((current) => ({ ...current, account: current.account ?? MOBILE_ACCOUNT_FALLBACK })),
    fallbackAccount: MOBILE_ACCOUNT_FALLBACK,
  }), [applyAccount, authBridge.getSessionToken, authBridge.isLoaded, authBridge.isSignedIn, authBridge.isSessionCurrent]);

  const loadAccount = useCallback(() => loadScopedAccount(), [loadScopedAccount]);

  const syncAccountForProofRefresh = useCallback(async (): Promise<MobileHomeProofRefreshSnapshot> => {
    if (!authBridge.isLoaded || !authBridge.isSignedIn) {
      throw new Error("The signed-in account is not ready.");
    }
    const sessionToken = await authBridge.getSessionToken();
    if (!sessionToken) throw new Error("The signed-in session is unavailable.");
    const account = await fetchMobileAccountState(sessionToken);
    if (authBridge.isSessionCurrent && !authBridge.isSessionCurrent()) {
      throw new Error("The signed-in session changed during refresh.");
    }
    if (!isAuthenticatedAccount(account)) throw new Error("The signed-in account could not be synced.");

    applyAccount(account);
    return {
      activeQuestId: account.activeQuest?.id ?? null,
      activeQuestStartedAt: account.activeQuest?.startedAt ?? null,
      activeQuestCompleted: Boolean(account.activeQuest?.completed),
      latestReceipt: account.latestReceipt ? {
        id: account.latestReceipt.id,
        challengeId: account.latestReceipt.challengeId,
        provider: account.latestReceipt.provider,
        status: account.latestReceipt.status,
        checkedAt: account.latestReceipt.checkedAt,
      } : null,
      feedback: getCheckActionMessage(account.latestReceipt),
    };
  }, [applyAccount, authBridge]);

  const refreshActiveHomeProof = useCallback((challengeId: string) => homeProofRefreshCoordinator.refresh({
    challengeId,
    syncAccount: syncAccountForProofRefresh,
    checkProof: async (currentChallengeId) => {
      const sessionToken = await authBridge.getSessionToken();
      if (!sessionToken) throw new Error("The signed-in session is unavailable.");
      return runMobileQuestAction({ sessionToken, action: "check", challengeId: currentChallengeId });
    },
  }), [authBridge, homeProofRefreshCoordinator, syncAccountForProofRefresh]);

  const refreshBoardAndAccount = useCallback(async () => {
    await Promise.all([loadBootstrap({ refresh: true }), loadAccount()]);
  }, [loadAccount, loadBootstrap]);

  const refreshCurrentScreen = useCallback(async () => {
    const accountForRefresh = shell.bootstrap ? getDevTrackerPreviewAccount(shell.account, shell.bootstrap) : shell.account;
    const activeQuestId = isAuthenticatedAccount(accountForRefresh) && accountForRefresh.activeQuest && !accountForRefresh.activeQuest.completed
      ? accountForRefresh.activeQuest.id
      : null;

    setShell((current) => ({ ...current, refreshing: true, refreshFeedback: null }));
    try {
      if (shell.activeTab === "home" && activeQuestId && authBridge.isSignedIn) {
        const refreshFeedback = await refreshActiveHomeProof(activeQuestId);
        if (refreshFeedback) {
          setShell((current) => current.activeTab === "home" ? { ...current, refreshFeedback } : current);
        }
        return;
      }

      await refreshBoardAndAccount();
    } finally {
      setShell((current) => ({ ...current, refreshing: false }));
    }
  }, [authBridge.isSignedIn, refreshActiveHomeProof, refreshBoardAndAccount, shell.account, shell.activeTab, shell.bootstrap]);

  if (shell.activeTab !== "home" && shell.refreshFeedback !== null) {
    setShell((current) => current.refreshFeedback === null ? current : { ...current, refreshFeedback: null });
  }

  useEffect(() => {
    if (shell.activeTab === "home") return;
    homeProofRefreshCoordinator.leaveHome();
  }, [homeProofRefreshCoordinator, shell.activeTab]);

  useEffect(() => {
    const bootstrapTimer = setTimeout(() => void loadBootstrap(), 0);
    return () => clearTimeout(bootstrapTimer);
  }, [loadBootstrap]);

  useEffect(() => startupAccountLoad.start({
    loadAccount: loadScopedAccount,
    isAuthenticated: isAuthenticatedAccount,
    shouldRetry: authBridge.isLoaded && authBridge.isSignedIn,
    isSessionCurrent: authBridge.isSessionCurrent,
  }), [authBridge.isLoaded, authBridge.isSignedIn, authBridge.isSessionCurrent, loadScopedAccount, startupAccountLoad]);

  useEffect(() => {
    if (Platform.OS !== "android") return;

    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (shell.activeTab !== "home") {
        selectTab("home");
        return true;
      }
      return false;
    });

    return () => subscription.remove();
  }, [shell.activeTab]);

  function selectChallenge(challengeId: string, nextTab: AppTab = "sideQuests") {
    setShell((current) => ({ ...current, selectedChallengeId: challengeId, activeTab: nextTab }));
  }

  function openChallengeDetail(challengeId: string) {
    setShell((current) => ({ ...current, selectedChallengeId: challengeId, pendingSideQuestDetailId: challengeId, pendingCompletedDetailId: null, pendingSideQuestCatalogIntent: null, activeTab: "sideQuests" }));
  }

  function openCompletedQuestDetail(challengeId: string) {
    setShell((current) => ({ ...current, selectedChallengeId: challengeId, pendingSideQuestDetailId: null, pendingCompletedDetailId: challengeId, pendingSideQuestCatalogIntent: null, activeTab: "sideQuests" }));
  }

  function clearPendingQuestOpen() {
    setShell((current) => ({ ...current, pendingSideQuestDetailId: null, pendingCompletedDetailId: null, pendingSideQuestCatalogIntent: null }));
  }

  function selectTab(activeTab: AppTab) {
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    setShell((current) => ({ ...current, activeTab, refreshFeedback: activeTab === "home" ? current.refreshFeedback : null, pendingSideQuestCatalogIntent: activeTab === "sideQuests" ? current.pendingSideQuestCatalogIntent : null }));
    setScrollState((current) => ({ ...current, y: 0 }));
    requestAnimationFrame(() => scrollViewRef.current?.scrollTo({ y: 0, animated: false }));
  }

  function openMultiplayerCreate(questId?: string) {
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    setMultiplayerCreateIntent((current) => requestMultiplayerCreateIntent(current, questId));
    setShell((current) => ({ ...current, activeTab: "multiplayerSideQuests", pendingSideQuestCatalogIntent: null }));
    setScrollState((current) => ({ ...current, y: 0 }));
    requestAnimationFrame(() => scrollViewRef.current?.scrollTo({ y: 0, animated: false }));
  }

  function openCustomSideQuests() {
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    setShell((current) => ({ ...current, activeTab: "sideQuests", pendingSideQuestCatalogIntent: "my-custom" }));
    setScrollState((current) => ({ ...current, y: 0 }));
    requestAnimationFrame(() => scrollViewRef.current?.scrollTo({ y: 0, animated: false }));
  }

  function openCustomSideQuestCreate() {
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    setShell((current) => ({ ...current, activeTab: "sideQuests", pendingSideQuestCatalogIntent: "create-custom" }));
    setScrollState((current) => ({ ...current, y: 0 }));
    requestAnimationFrame(() => scrollViewRef.current?.scrollTo({ y: 0, animated: false }));
  }

  function openSupport() {
    setHelpOpen(true);
  }

  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
    setScrollState({ y: contentOffset.y, viewportHeight: layoutMeasurement.height, contentHeight: contentSize.height });
  }

  function handleViewportLayout(event: LayoutChangeEvent) {
    const viewportHeight = event.nativeEvent.layout.height;
    setScrollState((current) => ({ ...current, viewportHeight }));
  }

  function handleContentSizeChange(_width: number, contentHeight: number) {
    setScrollState((current) => ({ ...current, contentHeight }));
  }

  const displayAccount = useMemo(() => (shell.bootstrap ? getDevTrackerPreviewAccount(shell.account, shell.bootstrap) : shell.account), [shell.account, shell.bootstrap]);
  const activeBackdropChallenge = useMemo(() => {
    if (!shell.bootstrap || !isAuthenticatedAccount(displayAccount) || !displayAccount.activeQuest?.id) return null;
    return shell.bootstrap.challenges.find((challenge) => challenge.id === displayAccount.activeQuest?.id) ?? null;
  }, [displayAccount, shell.bootstrap]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* SDK 54's native Android status bar theme already configures the dark background and non-translucent mode. */}
      <StatusBar barStyle="light-content" />
      <GradientBackdrop challenge={activeBackdropChallenge} />
      <View pointerEvents="none" style={styles.appWatermarkFrame}>
        <Image source={{ uri: absoluteAssetUrl("/sqc-logo-v11.png") }} style={styles.appWatermarkImage} resizeMode="contain" />
      </View>
      <ScrollView
        ref={scrollViewRef}
        style={styles.screen}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 96, 124) }]}
        refreshControl={<RefreshControl tintColor="#f5c86a" refreshing={shell.refreshing} onRefresh={() => void refreshCurrentScreen()} />}
        scrollEventThrottle={32}
        onScroll={handleScroll}
        onLayout={handleViewportLayout}
        onContentSizeChange={handleContentSizeChange}
      >
        {shell.loading ? (
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel="Loading the live quest board"
            accessibilityLiveRegion="polite"
            accessibilityState={{ busy: true }}
            style={styles.loadingCard}
          >
            <ActivityIndicator color="#f5c86a" />
            <Text style={styles.muted}>Loading the live quest board...</Text>
          </View>
        ) : null}

        {shell.catalogMode === "offline" ? (
          <View style={styles.catalogStateBanner} accessibilityLabel="Offline catalog notice">
            <Text accessibilityRole="header" style={styles.catalogStateTitle}>Offline Side Quest board</Text>
            <Text style={styles.catalogStateCopy}>{shell.catalogNotice ? `Showing the saved fallback board because the live board could not refresh: ${shell.catalogNotice}` : "Showing the saved fallback board. Pull to try the live board again."}</Text>
          </View>
        ) : null}

        {shell.bootstrap && selectedChallenge ? (
          <>
            <ActiveScreen
              activeTab={shell.activeTab}
              bootstrap={shell.bootstrap}
              catalogMode={shell.catalogMode}
              selectedChallenge={selectedChallenge}
              account={displayAccount}
              soloAccount={shell.account}
              authBridge={authBridge}
              onSelectChallenge={selectChallenge}
              pendingSideQuestDetailId={shell.pendingSideQuestDetailId}
              pendingCompletedDetailId={shell.pendingCompletedDetailId}
              pendingSideQuestCatalogIntent={shell.pendingSideQuestCatalogIntent}
              onOpenChallengeDetail={openChallengeDetail}
              onOpenCompletedQuestDetail={openCompletedQuestDetail}
              onConsumePendingQuestOpen={clearPendingQuestOpen}
              onSelectTab={selectTab}
              onOpenMultiplayerCreate={openMultiplayerCreate}
              onOpenSupport={openSupport}
              pendingMultiplayerCreateOpenToken={pendingMultiplayerCreateOpenToken}
              pendingMultiplayerCreateQuestId={pendingMultiplayerCreateQuestId}
              onConsumePendingMultiplayerCreate={() => {
                setMultiplayerCreateIntent(consumeMultiplayerCreateIntent);
              }}
              onRefreshActiveProof={refreshActiveHomeProof}
              homeProofRefreshFeedback={shell.refreshFeedback}
              onAccountUpdated={loadAccount}
              scrollOffsetY={scrollState.y}
              onScrollToY={(y, animated = true) => scrollViewRef.current?.scrollTo({ y, animated: programmaticScrollPreference.shouldAnimate(animated) })}
            />
          </>
        ) : null}
      </ScrollView>
      {shell.activeTab !== "home" ? (
        <FixedScreenCloseButton
          label={shell.activeTab === "sideQuests" ? "Close Solo Side Quests" : shell.activeTab === "multiplayerSideQuests" ? "Close Multiplayer Side Quests" : "Close screen"}
          top={Math.max(insets.top + 10, 56)}
          onPress={() => selectTab("home")}
        />
      ) : null}
      {isAuthenticatedAccount(displayAccount) ? (
        <GlobalHamburgerMenu activeTab={shell.activeTab} account={displayAccount} onSelectTab={selectTab} onOpenMultiplayerCreate={openMultiplayerCreate} onOpenCustomSideQuests={openCustomSideQuests} onOpenCustomSideQuestCreate={openCustomSideQuestCreate} onOpenSupport={openSupport} />
      ) : null}
      <HelpSupportModal visible={helpOpen} onClose={() => setHelpOpen(false)} signedIn={isAuthenticatedAccount(displayAccount) ? displayAccount : null} authBridge={authBridge} />
    </SafeAreaView>
  );

}

function FixedScreenCloseButton({ label, onPress, top }: { label: string; onPress: () => void; top: number }) {
  return (
    <View pointerEvents="box-none" style={[compactStyles.fixedScreenCloseLayer, { top }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} style={compactStyles.detailCloseButton} onPress={onPress}>
        <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
      </Pressable>
    </View>
  );
}


function GlobalHamburgerMenu({ activeTab, account, onSelectTab, onOpenMultiplayerCreate, onOpenCustomSideQuests, onOpenCustomSideQuestCreate, onOpenSupport }: { activeTab: AppTab; account: MobileAccountResponse | null; onSelectTab: (tab: AppTab) => void; onOpenMultiplayerCreate: () => void; onOpenCustomSideQuests: () => void; onOpenCustomSideQuestCreate?: () => void; onOpenSupport: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuTriggerRef = useRef<PressableRef>(null);
  const firstMenuItemRef = useRef<PressableRef>(null);
  const restoreMenuTriggerFocusRef = useRef(false);
  const restoreMenuTriggerFrameRef = useRef<ReturnType<typeof requestAnimationFrame> | null>(null);
  const insets = useSafeAreaInsets();
  const authenticated = isAuthenticatedAccount(account);
  const menuTop = Math.max(insets.top + 10, 56);

  function focusFirstMenuItem() {
    const nodeHandle = findNodeHandle(firstMenuItemRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  function restoreMenuTriggerFocus() {
    if (!restoreMenuTriggerFocusRef.current) return;
    restoreMenuTriggerFocusRef.current = false;
    const nodeHandle = findNodeHandle(menuTriggerRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  function dismissMenu() {
    restoreMenuTriggerFocusRef.current = true;
    setMenuOpen(false);
    if (Platform.OS !== "ios") {
      restoreMenuTriggerFrameRef.current = requestAnimationFrame(restoreMenuTriggerFocus);
    }
  }

  useEffect(() => () => {
    if (restoreMenuTriggerFrameRef.current !== null) {
      cancelAnimationFrame(restoreMenuTriggerFrameRef.current);
    }
  }, []);

  function openMenuTab(tab: AppTab) {
    setMenuOpen(false);
    onSelectTab(tab);
  }

  function openMultiplayerCreateFromMenu() {
    setMenuOpen(false);
    // Android can drop a second Modal presentation while the menu Modal is
    // still dismissing. Delay the create route until the menu has actually
    // cleared so the builder opens on the first tap.
    setTimeout(() => onOpenMultiplayerCreate(), Platform.OS === "android" ? 500 : 0);
  }

  const menuItems: Array<{ id: string; label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap; action: () => void; selected?: boolean }> = [
    { id: "home", label: "Home", icon: "home-variant", action: () => openMenuTab("home"), selected: activeTab === "home" },
    { id: "sideQuests", label: "Solo Side Quests", icon: "flag-checkered", action: () => openMenuTab("sideQuests"), selected: activeTab === "sideQuests" },
    { id: "multiplayer", label: "Multiplayer Side Quests", icon: "account-group", action: () => openMenuTab("multiplayerSideQuests"), selected: activeTab === "multiplayerSideQuests" },
    { id: "coats", label: "Trophy Cabinet", icon: "shield-star", action: () => openMenuTab("coatOfArms"), selected: activeTab === "coatOfArms" },
    { id: "custom", label: "My Custom Side Quests", icon: "pencil-ruler", action: () => { setMenuOpen(false); onOpenCustomSideQuests(); }, selected: activeTab === "sideQuests" },
    { id: "create-custom", label: "Create Custom Side Quest", icon: "plus-circle", action: () => { setMenuOpen(false); (onOpenCustomSideQuestCreate ?? onOpenCustomSideQuests)(); } },
    { id: "host", label: "Create Multiplayer Side Quest", icon: "plus-circle", action: openMultiplayerCreateFromMenu },
    { id: "account", label: authenticated ? "My Account" : "Sign in / Account", icon: "account-circle", action: () => openMenuTab("account"), selected: activeTab === "account" },
    { id: "support", label: "Help & Support", icon: "lifebuoy", action: () => { setMenuOpen(false); onOpenSupport(); } },
  ];

  return (
    <View pointerEvents="box-none" style={[compactStyles.globalMenuLayer, { top: menuTop }]}>
      <Pressable ref={menuTriggerRef} accessibilityRole="button" accessibilityLabel={menuOpen ? "Close main menu" : "Open main menu"} style={[compactStyles.homeMenuButton, compactStyles.globalMenuButton, menuOpen && compactStyles.homeMenuButtonActive]} onPress={() => setMenuOpen(true)}>
        <MaterialCommunityIcons name="menu" size={22} color={colors.paper} />
      </Pressable>
      <Modal visible={menuOpen} transparent animationType="fade" onShow={focusFirstMenuItem} onDismiss={restoreMenuTriggerFocus} onRequestClose={dismissMenu}>
        <View style={[compactStyles.homeMenuOverlay, compactStyles.globalMenuOverlay, { paddingTop: menuTop + 52 }]} accessibilityViewIsModal onAccessibilityEscape={dismissMenu}>
          <Pressable style={compactStyles.homeMenuBackdrop} accessibilityRole="button" accessibilityLabel="Close main menu" onPress={dismissMenu} />
          <View style={compactStyles.homeMenuPanel} accessibilityLabel="Main menu">
            <View style={compactStyles.homeMenuItems}>
              {menuItems.map((item, index) => (
                <Pressable ref={index === 0 ? firstMenuItemRef : undefined} key={item.id} accessibilityRole="button" accessibilityState={item.selected ? { selected: true } : undefined} accessibilityLabel={item.label} onAccessibilityEscape={dismissMenu} style={[compactStyles.homeMenuItem, item.selected && compactStyles.homeMenuItemActive]} onPress={item.action}>
                  <MaterialCommunityIcons name={item.icon} size={17} color={colors.gold} />
                  <Text style={compactStyles.homeMenuItemText} numberOfLines={1}>{item.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ScrollHintOverlay({ canScrollUp, canScrollDown, bottomInset }: { canScrollUp: boolean; canScrollDown: boolean; bottomInset: number }) {
  if (!canScrollUp && !canScrollDown) return null;

  const bottomHintOffset = Math.max(56, bottomInset + 48);

  return (
    <View pointerEvents="none" style={styles.scrollHintLayer}>
      <View style={[styles.scrollHintPill, { bottom: bottomHintOffset }]}>
        {canScrollUp ? <MaterialCommunityIcons name="chevron-up" size={18} color="rgba(255,247,232,.72)" /> : null}
        {canScrollDown ? <MaterialCommunityIcons name="chevron-down" size={18} color="rgba(255,247,232,.72)" /> : null}
      </View>
    </View>
  );
}

function ScrollHintedScrollView({ children, onScroll, onLayout, onContentSizeChange, scrollEventThrottle, ...props }: ScrollViewProps) {
  function handleHintScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    onScroll?.(event);
  }

  function handleHintLayout(event: LayoutChangeEvent) {
    onLayout?.(event);
  }

  function handleHintContentSizeChange(width: number, contentHeight: number) {
    onContentSizeChange?.(width, contentHeight);
  }

  return (
    <View style={styles.scrollHintFrame}>
      <ScrollView
        {...props}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
        scrollEventThrottle={scrollEventThrottle ?? 32}
        onScroll={handleHintScroll}
        onLayout={handleHintLayout}
        onContentSizeChange={handleHintContentSizeChange}
      >
        {children}
      </ScrollView>
    </View>
  );
}

function SpinningRefreshIcon({ spinning, size = 17, color = colors.gold }: { spinning: boolean; size?: number; color?: string }) {
  const [rotation] = useState(() => new Animated.Value(0));
  const [reduceMotionEnabled, setReduceMotionEnabled] = useState(true);

  useEffect(() => createReducedMotionPreferenceController({
    getInitialValue: () => AccessibilityInfo.isReduceMotionEnabled(),
    subscribe: (onChange) => {
      const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", onChange);
      return () => subscription.remove();
    },
    onChange: setReduceMotionEnabled,
  }).start(), []);

  const animate = shouldAnimateRefreshIcon(spinning, reduceMotionEnabled);

  useEffect(() => {
    if (!animate) {
      rotation.stopAnimation();
      rotation.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
      rotation.setValue(0);
    };
  }, [animate, rotation]);

  const rotate = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <MaterialCommunityIcons name={spinning ? "sync" : "refresh"} size={size} color={color} />
    </Animated.View>
  );
}

function TodayDashboard({
  bootstrap,
  account,
  authBridge,
  onSelectTab,
  onOpenMultiplayerCreate,
  onOpenSupport,
  onSelectChallenge,
  onOpenChallengeDetail,
  onRefreshActiveProof,
  homeProofRefreshFeedback,
  onAccountUpdated,
}: {
  bootstrap: MobileBootstrap;
  account: MobileAccountResponse | null;
  authBridge: MobileAuthBridge;
  onSelectTab: (tab: AppTab) => void;
  onOpenMultiplayerCreate: () => void;
  onOpenSupport: () => void;
  onSelectChallenge: (challengeId: string, nextTab?: AppTab) => void;
  onOpenChallengeDetail: (challengeId: string) => void;
  onRefreshActiveProof: (challengeId: string) => Promise<MobileHomeProofRefreshFeedback | null>;
  homeProofRefreshFeedback: MobileHomeProofRefreshFeedback | null;
  onAccountUpdated: AccountUpdatedCallback;
}) {
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const homeLayout = getTodayDashboardLayout({ width, fontScale, safeLeft: insets.left, safeRight: insets.right });
  const wideHome = homeLayout.mode === "two-pane";
  const soloMode = resolveMobileSoloMode({ ...authBridge, accountAuthenticated: isAuthenticatedAccount(account) });
  const signedIn = soloMode === "account" && isAuthenticatedAccount(account) ? account : null;
  const latestReceipt = signedIn?.latestReceipt;
  const latestGameNotice = buildLatestGameNotice(signedIn?.latestGameVisibility);
  const activeOfficialChallenge = signedIn?.activeQuest?.id ? bootstrap.challenges.find((challenge) => challenge.id === signedIn.activeQuest?.id) ?? null : null;
  const activeCustomQuest = signedIn?.activeQuest?.id ? [...(signedIn.customSideQuests ?? []), ...(signedIn.communitySideQuests ?? [])].find((quest) => quest.id === signedIn.activeQuest?.id) ?? null : null;
  const activeChallenge = activeOfficialChallenge ?? (signedIn?.activeQuest ? buildCustomActiveChallenge(signedIn.activeQuest, activeCustomQuest) : null);
  const activeCoatSource = activeChallenge
    ? getChallengeCoatImageSource(activeChallenge)
    : { uri: absoluteAssetUrl("/badges/v6/proof-loop-test-badge.png") };
  const activeQuestReceipt = latestReceipt?.challengeId === signedIn?.activeQuest?.id ? latestReceipt : null;
  const latestCheckText = activeQuestReceipt?.headline ? normalizeCheckHeadline(activeQuestReceipt.headline) : null;
  const latestCheckPassed = Boolean(latestCheckText?.toLowerCase().includes("passed"));
  const latestCheckFailed = isFailedReceipt(activeQuestReceipt);
  const canViewCurrentProof = Boolean(signedIn?.activeQuest?.completed || latestCheckPassed);
  const activeStatus = signedIn?.activeQuest?.completed || latestCheckPassed ? "Completed" : signedIn?.activeQuest ? "In progress" : "No active Side Quest";
  const activeQuestGoal = activeChallenge?.objective ?? activeChallenge?.proofCallout ?? "Choose one Side Quest to attempt in your next real chess game.";
  const activeQuestLatestCheck = formatLatestCheckTime(activeQuestReceipt?.checkedAt ?? signedIn?.activeQuest?.verifiedAt);
  const activeQuestPickedLabel = formatQuestPickedDate(signedIn?.activeQuest?.startedAt);
  const activeQuestProofNeeded = activeChallenge?.instruction ?? activeChallenge?.objective ?? activeChallenge?.proofCallout ?? "Play a new public game on your connected chess account that matches this Side Quest.";
  const officialPublic = (signedIn?.officialPublicGroupQuests ?? []).filter((quest) => quest.official || quest.id.startsWith("official-"));
  const activeMultiplayer = signedIn ? getActiveMultiplayerQuestsForAccount(signedIn) : [];
  const hasChessAccount = Boolean(signedIn?.chessAccounts.hasAny);
  const [actionState, setActionState] = useState<{ busy: boolean; message: string | null; error: string | null }>({ busy: false, message: null, error: null });
  const [groupQuestActionState, setGroupQuestActionState] = useState<{ busy: boolean; questId: string | null; message: string | null; error: string | null }>({
    busy: false,
    questId: null,
    message: null,
    error: null,
  });
  const [soloLikeBusyId, setSoloLikeBusyId] = useState<string | null>(null);
  const [currentDetailOpen, setCurrentDetailOpen] = useState(false);
  const [joinedMultiplayerId, setJoinedMultiplayerId] = useState<string | null>(null);
  const joinedMultiplayerQuest = joinedMultiplayerId ? activeMultiplayer.find((quest) => quest.id === joinedMultiplayerId) ?? null : null;
  const [officialMultiplayerId, setOfficialMultiplayerId] = useState<string | null>(null);
  const officialMultiplayerQuest = officialMultiplayerId ? officialPublic.find((quest) => quest.id === officialMultiplayerId) ?? null : null;
  const [showAllActiveMultiplayer, setShowAllActiveMultiplayer] = useState(false);
  const [showAllTrophyCabinet, setShowAllTrophyCabinet] = useState(false);
  const visibleActiveMultiplayer = showAllActiveMultiplayer ? activeMultiplayer : activeMultiplayer.slice(0, 5);
  const [completedProofId, setCompletedProofId] = useState<string | null>(null);
  const completedProofCloseButtonRef = useRef<PressableRef>(null);
  const [celebrationUnlock, setCelebrationUnlock] = useState<CompletionCelebrationUnlock | null>(null);
  const celebratedCompletionIds = useRef<Set<string>>(new Set());
  const previousCompletedIdsRef = useRef<Set<string> | null>(null);
  const signedInCompletedChallengeKey = signedIn?.progress.completedChallengeIds.join("|") ?? "";
  const completedProofRecord = completedProofId ? signedIn?.completedQuests.find((quest) => quest.id === completedProofId) ?? null : null;
  const completedProofOfficialChallenge = completedProofId ? bootstrap.challenges.find((challenge) => challenge.id === completedProofId) ?? null : null;
  const completedProofCustomQuest = completedProofId ? signedIn?.customSideQuests?.find((quest) => quest.id === completedProofId) ?? null : null;
  const completedProofChallenge = completedProofOfficialChallenge ?? (completedProofRecord ? buildCustomProofChallenge(completedProofRecord, completedProofCustomQuest) : null);
  const latestCompletedQuest = signedIn?.completedQuests[0] ?? null;
  const latestCompletedChallenge = latestCompletedQuest ? bootstrap.challenges.find((challenge) => challenge.id === latestCompletedQuest.id) ?? null : null;
  const unlockedCoatCount = (signedIn?.completedQuests.length ?? 0) + (signedIn?.multiplayerTrophies?.length ?? 0);
  const trophyCabinetItems = [
    ...(signedIn?.multiplayerTrophies ?? []).map((trophy) => ({ kind: "multiplayer" as const, trophy })),
    ...(signedIn?.completedQuests ?? []).map((quest) => ({ kind: "solo" as const, quest })),
  ];
  const visibleTrophyCabinetItems = showAllTrophyCabinet ? trophyCabinetItems : trophyCabinetItems.slice(0, 5);

  function handleSignIn() {
    onSelectTab("account");
  }

  function openCurrentProof() {
    const completedId = signedIn?.activeQuest?.id;
    if (completedId && signedIn.completedQuests.some((quest) => quest.id === completedId)) {
      setCurrentDetailOpen(false);
      setCompletedProofId(completedId);
      return;
    }
    showNativeOnlyNotice("This result is saved. Open it from the completed Side Quest card once account sync finishes.");
  }

  function closeCompletedProof() {
    setCompletedProofId(null);
  }

  function focusCompletedProofCloseButton() {
    const nodeHandle = findNodeHandle(completedProofCloseButtonRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  async function toggleActiveSoloLike() {
    if (!signedIn?.activeQuest?.id || !authBridge.isSignedIn) {
      Alert.alert("Sign in to like Side Quests", "Likes are saved to your Side Quest Chess account.");
      return;
    }
    if (soloLikeBusyId === signedIn.activeQuest.id) return;
    const likeSummary = activeCustomQuest?.likeSummary ?? getOfficialChallengeLikeSummary(account, signedIn.activeQuest.id);
    setSoloLikeBusyId(signedIn.activeQuest.id);
    try {
      const sessionToken = await authBridge.getSessionToken();
      await runMobileCommunityLikeAction({ sessionToken, targetType: "solo", targetId: signedIn.activeQuest.id, intent: likeSummary?.likedByViewer ? "unlike" : "like" });
      await Promise.resolve(onAccountUpdated());
    } catch (caught) {
      Alert.alert("Could not update like", caught instanceof Error ? caught.message : "Try again in a moment.");
    } finally {
      setSoloLikeBusyId(null);
    }
  }

  const showNewCompletionCelebration = useCallback((
    previousCompletedIds: Set<string>,
    nextAccount: MobileAccountResponse | null,
    mode: CompletionCelebrationMode,
    multiplayerPointsAwarded: string | null = null,
  ) => {
    if (!isAuthenticatedAccount(nextAccount)) return;

    const newlyCompleted = nextAccount.completedQuests.filter((quest) => !previousCompletedIds.has(quest.id) && !celebratedCompletionIds.current.has(quest.id));
    if (!newlyCompleted.length) return;

    newlyCompleted.forEach((quest) => celebratedCompletionIds.current.add(quest.id));
    const quest = newlyCompleted[0];
    const challenge = bootstrap.challenges.find((candidate) => candidate.id === quest.id) ?? null;
    setCelebrationUnlock({
      challengeId: quest.id,
      challengeTitle: quest.title,
      badgeName: quest.badgeName,
      proofHref: quest.proofHref,
      reward: quest.reward,
      completedAt: quest.completedAt,
      family: getCelebrationFamily(challenge),
      accentColor: getSafeBadgeColors(challenge).primary,
      flavorLine: getCelebrationFlavorLine(challenge),
      mode,
      multiplayerPointsAwarded,
      extraCompletedCount: Math.max(0, newlyCompleted.length - 1),
    });
  }, [bootstrap.challenges, setCelebrationUnlock]);

  useEffect(() => {
    if (!signedIn) {
      previousCompletedIdsRef.current = null;
      return;
    }

    const currentCompletedIds = getCompletedQuestIdSet(signedIn);
    const previousCompletedIds = previousCompletedIdsRef.current;
    previousCompletedIdsRef.current = currentCompletedIds;

    if (!previousCompletedIds) return;
    showNewCompletionCelebration(previousCompletedIds, signedIn, "solo");
  }, [signedIn, signedInCompletedChallengeKey, showNewCompletionCelebration]);

  async function runActiveCheck() {
    if (!signedIn?.activeQuest?.id || signedIn.activeQuest.completed) return;
    if (!authBridge.isSignedIn) {
      onAccountUpdated();
      const feedback = { busy: false, message: "Updated account state.", error: null };
      setActionState(feedback);
      return feedback;
    }

    setActionState({ busy: true, message: null, error: null });
    try {
      const result = await onRefreshActiveProof(signedIn.activeQuest.id);
      const feedback = toMobileHomeProofRefreshActionState(result);
      setActionState(feedback);
      return feedback;
    } catch (caught) {
      const feedback = { busy: false, message: null, error: caught instanceof Error ? caught.message : "Could not check this Side Quest." };
      setActionState(feedback);
      return feedback;
    }
  }

  function stopCardPress(event: GestureResponderEvent) {
    event.stopPropagation();
  }

  async function runGroupQuestAction(groupQuestId: string, action: "join" | "leave" | "refresh" | "update" | "remove-participant", payload?: Record<string, unknown>) {
    if (!authBridge.isSignedIn) {
      showNativeOnlyNotice("Sign in to manage Multiplayer Side Quests in the app.");
      return;
    }

    setGroupQuestActionState({ busy: true, questId: groupQuestId, message: null, error: null });
    try {
      const sessionToken = await authBridge.getSessionToken();
      const previousCompletedIds = signedIn ? getCompletedQuestIdSet(signedIn) : new Set<string>();
      const result = await runMobileGroupQuestAction({ sessionToken, groupQuestId, action, payload });
      const refreshedAccount = await Promise.resolve(onAccountUpdated());
      if (action === "refresh") {
        showNewCompletionCelebration(previousCompletedIds, coerceAccountResponse(refreshedAccount), "multiplayer", null);
      }
      if (action === "join" || action === "leave" || action === "update" || action === "remove-participant") {
        await waitMs(450);
        await Promise.resolve(onAccountUpdated());
      }
      setGroupQuestActionState({ busy: false, questId: groupQuestId, message: result.message, error: null });

      if (action === "join") {
        setOfficialMultiplayerId(groupQuestId);
        setJoinedMultiplayerId(null);
      }

      if (action === "leave") {
        setJoinedMultiplayerId((current) => current === groupQuestId ? null : current);
        setOfficialMultiplayerId((current) => current === groupQuestId ? null : current);
      }
    } catch (caught) {
      setGroupQuestActionState({
        busy: false,
        questId: groupQuestId,
        message: null,
        error: caught instanceof Error ? caught.message : "Could not update this Multiplayer Side Quest.",
      });
    }
  }

  if (!signedIn) {
    return (
      <View style={compactStyles.freshShell}>
        <View style={[compactStyles.freshHeader, compactStyles.freshHeaderCentered]}>
          <Text accessibilityRole="header" style={[compactStyles.freshTitle, compactStyles.centerText]}>Side Quest Chess</Text>
        </View>
        <View style={compactStyles.freshGuestCoatWrap}>
          <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.freshGuestCoatGlow} resizeMode="contain" />
          <Image source={SQC_COAT_OF_ARMS_ASSET} style={compactStyles.freshGuestCoat} resizeMode="contain" />
        </View>
        <View style={[compactStyles.freshPanelCentered, wideHome && compactStyles.homeDashboardColumnsWide, wideHome && compactStyles.homeGuestColumnsWide]}>
          <View style={[compactStyles.homeGuestPane, wideHome && compactStyles.homeDashboardPaneWide]}>
          {soloMode === "guest" ? <>
            <Text accessibilityRole="header" style={[compactStyles.freshSectionTitle, compactStyles.centerText]}>Start a Solo adventure.</Text>
            <GuestSoloSummary bootstrap={bootstrap} onOpen={onOpenChallengeDetail} />
          </> : <SoloAccountPendingPanel authPending={soloMode === "pending-auth"} onRetry={onAccountUpdated} onOpenAccount={() => onSelectTab("account")} />}
          </View>
          <View style={[compactStyles.homeGuestPane, wideHome && compactStyles.homeDashboardPaneWide, wideHome && compactStyles.homeGuestActionsWide]}>
          <View style={compactStyles.guestBrowseActions}>
            <Pressable accessibilityRole="button" accessibilityLabel="Browse Solo Side Quests" style={compactStyles.secondaryAction} onPress={() => onSelectTab("sideQuests")}>
              <Text style={compactStyles.secondaryActionText}>Choose a Solo Side Quest</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Browse Multiplayer Side Quests" style={compactStyles.secondaryAction} onPress={() => onSelectTab("multiplayerSideQuests")}>
              <Text style={compactStyles.secondaryActionText}>Browse Multiplayer Side Quests</Text>
            </Pressable>
          </View>
          {soloMode === "guest" ? <Pressable accessibilityRole="button" accessibilityLabel="Sign in" style={[compactStyles.primaryAction, compactStyles.primaryActionCentered]} onPress={handleSignIn}>
            <Text style={compactStyles.primaryActionText}>Choose sign-in method</Text>
          </Pressable> : null}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={compactStyles.freshShell}>
      <View style={[compactStyles.freshHeader, compactStyles.freshHeaderMenuAligned]}>
        <View style={compactStyles.identityBlock}>
          <AccountIdentityLine
            name={signedIn.profile.displayName}
            lichessUsername={signedIn.chessAccounts.lichessUsername}
            chessComUsername={signedIn.chessAccounts.chessComUsername}
          />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Open account settings" style={compactStyles.accountDot} onPress={() => onSelectTab("account")}>
          {signedIn.profile.imageUrl ? (
            <Image source={{ uri: signedIn.profile.imageUrl }} style={compactStyles.accountAvatarImage} resizeMode="cover" />
          ) : (
            <Text style={compactStyles.accountDotText}>{signedIn.profile.displayName.slice(0, 1).toUpperCase()}</Text>
          )}
        </Pressable>
      </View>

      {latestGameNotice ? (
        <View testID="latest-game-visibility" style={styles.catalogStateBanner} accessibilityLiveRegion="polite">
          <Text accessibilityRole="header" style={styles.catalogStateTitle}>{latestGameNotice.title}</Text>
          <Text style={styles.catalogStateCopy}>{latestGameNotice.gameLine}</Text>
          <Text style={styles.catalogStateCopy}>{latestGameNotice.checkLine}</Text>
          {latestGameNotice.guidance ? <Text style={styles.catalogStateCopy}>{latestGameNotice.guidance}</Text> : null}
        </View>
      ) : null}

      {homeProofRefreshFeedback ? (
        <View
          testID="home-proof-refresh-feedback"
          style={[styles.catalogStateBanner, homeProofRefreshFeedback.kind === "error" ? styles.proofRefreshErrorBanner : styles.proofRefreshSuccessBanner]}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          accessibilityLabel={`${homeProofRefreshFeedback.kind === "error" ? "Proof refresh needs another try" : "Proof refreshed"}. ${homeProofRefreshFeedback.message}`}
          accessibilityHint={homeProofRefreshFeedback.kind === "error" ? "Pull down again to sync before retrying." : undefined}
        >
          <Text style={styles.catalogStateTitle}>{homeProofRefreshFeedback.kind === "error" ? "Proof refresh needs another try" : "Proof refreshed"}</Text>
          <Text style={styles.catalogStateCopy}>{homeProofRefreshFeedback.message}</Text>
        </View>
      ) : null}

      {!hasChessAccount ? (
        <View style={compactStyles.blockerPanel}>
          <Text accessibilityRole="header" style={compactStyles.blockerTitle}>Connect a chess username</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Open account settings to connect a chess username" onPress={() => onSelectTab("account")}>
            <Text style={compactStyles.blockerCopy}>Side Quest Chess needs Lichess or Chess.com before it can check real games.</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Keep the same mounted card and modal hierarchy when folding/unfolding;
          only the direction and pane sizing change. */}
      <View style={[compactStyles.homeDashboardColumns, wideHome && compactStyles.homeDashboardColumnsWide]}>
      <View style={[compactStyles.homeDashboardPane, wideHome && compactStyles.homeDashboardPaneWide]}>
      <Pressable accessibilityRole={signedIn.activeQuest ? "button" : undefined} accessibilityLabel={signedIn.activeQuest ? "Open active Solo Side Quest" : undefined} style={compactStyles.activeSoloSection} onPress={signedIn.activeQuest ? () => setCurrentDetailOpen(true) : undefined}>
        <View style={compactStyles.activeSoloRefreshRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Refresh active Solo Side Quest" accessibilityState={{ disabled: actionState.busy }} style={[compactStyles.headerIconButton, actionState.busy && compactStyles.disabledAction]} disabled={actionState.busy} onPress={(event) => { stopCardPress(event); void runActiveCheck(); }}>
            <SpinningRefreshIcon spinning={actionState.busy} />
          </Pressable>
        </View>
        {signedIn.activeQuest ? (
          <View>
          <View style={compactStyles.activeSoloSummary}>
            <View style={compactStyles.currentQuestHero}>
              <View style={compactStyles.coatHeroMarker}>
                {activeChallenge ? <Image source={getChallengeCoatGlowSource(activeChallenge.id)} style={[compactStyles.coatHeroGlowImage, { tintColor: getSafeBadgeColors(activeChallenge).glow }]} resizeMode="contain" /> : null}
                <Image source={activeCoatSource} style={compactStyles.coatHeroImage} resizeMode="contain" />
                {signedIn.activeQuest.completed || latestCheckPassed ? <Image source={SQC_COMPLETED_RED_SEAL_ASSET} style={compactStyles.coatHeroSeal} resizeMode="contain" /> : null}
              </View>
              <View style={compactStyles.activeSoloPill}>
                <Text style={compactStyles.activeSoloPillText}>Active Solo Side Quest</Text>
              </View>
              <Text accessibilityRole="header" style={compactStyles.currentQuestHeroTitle} numberOfLines={2}>{signedIn.activeQuest.title}</Text>
            </View>
            {actionState.message && !latestCheckFailed ? <Text style={compactStyles.inlineSuccess}>{actionState.message}</Text> : null}
            {actionState.error ? <Text style={compactStyles.inlineError}>{actionState.error}</Text> : null}
          </View>
          {canViewCurrentProof && activeQuestReceipt ? <ActiveQuestMiniProofBoard receipt={activeQuestReceipt} goal={activeQuestGoal} pickedLabel={activeQuestPickedLabel} latestCheckLabel={activeQuestLatestCheck} statusLabel="Completed" summaryWidth={homeLayout.paneWidth} /> : null}
          {!canViewCurrentProof && latestCheckFailed && activeQuestReceipt ? <ActiveQuestFailureSummary receipt={activeQuestReceipt} goal={activeQuestGoal} pickedLabel={activeQuestPickedLabel} latestCheckLabel={activeQuestLatestCheck} statusLabel="Not Completed" summaryWidth={homeLayout.paneWidth} /> : null}
          {!canViewCurrentProof && (!activeQuestReceipt || isPendingReceipt(activeQuestReceipt)) ? <ActiveQuestNoGameSummary goal={activeQuestGoal} pickedLabel={activeQuestPickedLabel} latestCheckLabel={activeQuestLatestCheck} statusLabel="Not Completed" summaryWidth={homeLayout.paneWidth} /> : null}
          <View style={compactStyles.activeSoloActions}>
            <Pressable accessibilityRole="button" accessibilityLabel={canViewCurrentProof ? "Pick your next Solo Side Quest" : "Explore More Solo Side Quests"} style={compactStyles.soloSecondaryAction} onPress={(event) => { stopCardPress(event); onSelectTab("sideQuests"); }}>
              <Text style={compactStyles.soloSecondaryActionText}>{canViewCurrentProof ? "Pick your next Solo Side Quest" : "Explore More Solo Side Quests"}</Text>
            </Pressable>
          </View>
          </View>
        ) : (
          <View style={compactStyles.emptyQuestPanel}>
            <View style={compactStyles.emptyQuestHeroRow}>
              <View style={compactStyles.emptyQuestCoatWrap}>
                <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.emptyQuestCoatGlow} resizeMode="contain" />
                <Image source={SQC_COAT_OF_ARMS_ASSET} style={compactStyles.emptyQuestCoat} resizeMode="contain" />
              </View>
              <View style={compactStyles.currentQuestText}>
                <Text accessibilityRole="header" style={compactStyles.currentQuestTitle}>Choose a Solo Side Quest</Text>
                <Text style={compactStyles.currentQuestMeta}>Choose a Side Quest, play on Lichess or Chess.com, then come back for automatic proof.</Text>
              </View>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Explore Solo Side Quests" style={compactStyles.primaryAction} onPress={() => onSelectTab("sideQuests")}>
              <Text style={compactStyles.primaryActionText}>Explore Solo Side Quests</Text>
            </Pressable>
          </View>
        )}
      </Pressable>

      <View style={compactStyles.pullRefreshHint}>
        <MaterialCommunityIcons name="arrow-down" size={13} color="rgba(199,189,169,.72)" />
        <Text style={compactStyles.pullRefreshHintText}>Pull down to refresh</Text>
      </View>

      <CurrentSideQuestDetailModal
        visible={currentDetailOpen}
        signedIn={signedIn}
        challenge={activeChallenge}
        activeCoatSource={activeCoatSource}
        activeQuestGoal={activeQuestGoal}
        pickedLabel={activeQuestPickedLabel}
        proofNeeded={activeQuestProofNeeded}
        latestCheckLabel={activeQuestLatestCheck}
        latestCheckPassed={latestCheckPassed}
        latestReceipt={activeQuestReceipt ?? null}
        canViewCurrentProof={canViewCurrentProof}
        actionState={actionState}
        likeSummary={activeCustomQuest?.likeSummary ?? (signedIn.activeQuest?.id ? getOfficialChallengeLikeSummary(account, signedIn.activeQuest.id) : undefined)}
        likeBusy={soloLikeBusyId === signedIn.activeQuest?.id}
        onToggleLike={toggleActiveSoloLike}
        onClose={() => setCurrentDetailOpen(false)}
        onRunCheck={runActiveCheck}
        onViewProof={openCurrentProof}
        onSwitchQuest={() => {
          setCurrentDetailOpen(false);
          onSelectTab("sideQuests");
        }}
        onSelectTab={(tab) => {
          setCurrentDetailOpen(false);
          onSelectTab(tab);
        }}
        onOpenMultiplayerCreate={() => {
          setCurrentDetailOpen(false);
          onOpenMultiplayerCreate();
        }}
        onOpenSupport={() => {
          setCurrentDetailOpen(false);
          onOpenSupport();
        }}
      />
      </View>

      <View style={[compactStyles.homeDashboardPane, wideHome && compactStyles.homeDashboardPaneWide, wideHome && compactStyles.homeDashboardSecondaryWide]}>
      <View style={compactStyles.activeMultiplayerSection}>
        <Pressable accessibilityRole="button" accessibilityLabel="Open active Multiplayer Side Quest details" style={compactStyles.activeMultiplayerSummary} onPress={() => activeMultiplayer[0] ? setJoinedMultiplayerId(activeMultiplayer[0].id) : onSelectTab("multiplayerSideQuests")}>
          <View style={compactStyles.multiplayerHeroMarker}>
            <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.multiplayerHeroGlow} resizeMode="contain" />
            <Image source={SQC_MULTIPLAYER_SEAL_ASSET} style={compactStyles.multiplayerHeroSeal} resizeMode="contain" />
          </View>
          <View style={compactStyles.activeSoloPill}>
            <Text style={compactStyles.activeSoloPillText}>Active Multiplayer Side Quests</Text>
          </View>
          <Text accessibilityRole="header" style={compactStyles.currentQuestHeroTitle} numberOfLines={2}>{activeMultiplayer.length ? `${activeMultiplayer.length} active Multiplayer Side Quest${activeMultiplayer.length === 1 ? "" : "s"}` : "No active Multiplayer Side Quests"}</Text>
        </Pressable>

        <View style={compactStyles.activeMultiplayerList}>
          {visibleActiveMultiplayer.length ? visibleActiveMultiplayer.map((quest) => (
            <AppRow key={quest.id} title={cleanMultiplayerTitle(quest.title)} meta={getJoinedMultiplayerListMeta(quest)} status={quest.isOwner ? "Host" : "Joined"} sourceBadge={quest.isOwner ? "Hosted" : "Joined"} imageSource={getMultiplayerQuestCoatSource(quest.title)} onPress={() => setJoinedMultiplayerId(quest.id)} />
          )) : (
            <AppRow title="No active Multiplayer Side Quests" meta="Join or host shared challenges with friends." status="Explore" imageSource={SQC_MULTIPLAYER_SEAL_ASSET} onPress={() => onSelectTab("multiplayerSideQuests")} />
          )}
          {activeMultiplayer.length > 5 ? (
            <AppRow title={showAllActiveMultiplayer ? "Show fewer Multiplayer Side Quests" : "Show all active Multiplayer Side Quests"} meta={showAllActiveMultiplayer ? "Collapse this list back to the top five." : `${activeMultiplayer.length - 5} more active Multiplayer Side Quest${activeMultiplayer.length - 5 === 1 ? "" : "s"}.`} status={showAllActiveMultiplayer ? "Collapse" : "Expand"} imageSource={SQC_MULTIPLAYER_SEAL_ASSET} onPress={() => setShowAllActiveMultiplayer((current) => !current)} />
          ) : null}
        </View>

        <View style={compactStyles.activeSoloActions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Explore More Multiplayer Side Quests" style={compactStyles.soloSecondaryAction} onPress={() => onSelectTab("multiplayerSideQuests")}>
            <Text style={compactStyles.soloSecondaryActionText}>Explore More Multiplayer Side Quests</Text>
          </Pressable>
        </View>
      </View>


      <JoinedMultiplayerQuestModal
        key={joinedMultiplayerQuest?.id ?? "joined"}
        visible={Boolean(joinedMultiplayerQuest)}
        quest={joinedMultiplayerQuest}
        challenges={bootstrap.challenges}
        customQuests={signedIn?.customSideQuests ?? []}
        mode="joined"
        busy={groupQuestActionState.busy && groupQuestActionState.questId === joinedMultiplayerQuest?.id}
        message={groupQuestActionState.questId === joinedMultiplayerQuest?.id ? groupQuestActionState.message : null}
        error={groupQuestActionState.questId === joinedMultiplayerQuest?.id ? groupQuestActionState.error : null}
        onClose={() => setJoinedMultiplayerId(null)}
        onRefresh={() => joinedMultiplayerQuest ? void runGroupQuestAction(joinedMultiplayerQuest.id, "refresh") : undefined}
        onLeave={() => joinedMultiplayerQuest ? void runGroupQuestAction(joinedMultiplayerQuest.id, "leave") : undefined}
        onJoin={undefined}
        onUpdate={(payload) => joinedMultiplayerQuest ? void runGroupQuestAction(joinedMultiplayerQuest.id, "update", payload) : undefined}
        onRemoveParticipant={(participantUserId) => joinedMultiplayerQuest ? void runGroupQuestAction(joinedMultiplayerQuest.id, "remove-participant", { participantUserId }) : undefined}
        account={signedIn}
        onSelectTab={(tab) => {
          setJoinedMultiplayerId(null);
          onSelectTab(tab);
        }}
        onOpenMultiplayerCreate={() => {
          setJoinedMultiplayerId(null);
          onOpenMultiplayerCreate();
        }}
        onOpenSupport={() => {
          setJoinedMultiplayerId(null);
          onOpenSupport();
        }}
      />

      <JoinedMultiplayerQuestModal
        key={officialMultiplayerQuest?.id ?? "official"}
        visible={Boolean(officialMultiplayerQuest)}
        quest={officialMultiplayerQuest ?? null}
        challenges={bootstrap.challenges}
        mode={officialMultiplayerQuest?.joinState === "Joined" ? "joined" : "public"}
        busy={groupQuestActionState.busy && groupQuestActionState.questId === officialMultiplayerQuest?.id}
        message={groupQuestActionState.questId === officialMultiplayerQuest?.id ? groupQuestActionState.message : null}
        error={groupQuestActionState.questId === officialMultiplayerQuest?.id ? groupQuestActionState.error : null}
        onClose={() => setOfficialMultiplayerId(null)}
        onRefresh={() => officialMultiplayerQuest ? void runGroupQuestAction(officialMultiplayerQuest.id, "refresh") : undefined}
        onLeave={() => officialMultiplayerQuest ? void runGroupQuestAction(officialMultiplayerQuest.id, "leave") : undefined}
        onJoin={() => officialMultiplayerQuest && officialMultiplayerQuest.status !== "Finished" ? void runGroupQuestAction(officialMultiplayerQuest.id, "join") : undefined}
        onUpdate={(payload) => officialMultiplayerQuest ? void runGroupQuestAction(officialMultiplayerQuest.id, "update", payload) : undefined}
        onRemoveParticipant={(participantUserId) => officialMultiplayerQuest ? void runGroupQuestAction(officialMultiplayerQuest.id, "remove-participant", { participantUserId }) : undefined}
        account={signedIn}
        onSelectTab={(tab) => {
          setOfficialMultiplayerId(null);
          onSelectTab(tab);
        }}
        onOpenMultiplayerCreate={() => {
          setOfficialMultiplayerId(null);
          onOpenMultiplayerCreate();
        }}
        onOpenSupport={() => {
          setOfficialMultiplayerId(null);
          onOpenSupport();
        }}
      />


      <View style={compactStyles.trophyCabinetSection}>
        <Pressable accessibilityRole="button" accessibilityLabel="Open Trophy Cabinet" style={compactStyles.activeMultiplayerSummary} onPress={() => onSelectTab("coatOfArms")}>
          <View style={compactStyles.trophyHeroMarker}>
            <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.trophyHeroGlow} resizeMode="contain" />
            <Image source={SQC_COAT_OF_ARMS_ASSET} style={compactStyles.trophyHeroCoat} resizeMode="contain" />
          </View>
          <View style={compactStyles.activeSoloPill}>
            <Text style={compactStyles.activeSoloPillText}>Trophy Cabinet</Text>
          </View>
        </Pressable>

        <View style={compactStyles.activeMultiplayerList}>
          {visibleTrophyCabinetItems.length ? visibleTrophyCabinetItems.map((item) => {
            if (item.kind === "multiplayer") {
              return (
                <AppRow
                  key={`multiplayer-${item.trophy.id}`}
                  title={item.trophy.title}
                  meta={`Multiplayer placement · ${item.trophy.rankLabel}`}
                  status={undefined}
                  statusImageSource={getMultiplayerTrophySealSource(item.trophy.placement)}
                  imageSource={SQC_COAT_OF_ARMS_ASSET}
                  onPress={() => onSelectTab("coatOfArms")}
                />
              );
            }
            const completedChallenge = bootstrap.challenges.find((challenge) => challenge.id === item.quest.id) ?? null;
            return (
              <AppRow
                key={`solo-${item.quest.id}`}
                title={cleanMultiplayerTitle(item.quest.title)}
                meta={`Unlocked ${item.quest.badgeName}`}
                status={undefined}
                statusImageSource={SQC_COMPLETED_RED_SEAL_ASSET}
                imageSource={completedChallenge ? getChallengeCoatImageSource(completedChallenge) : getRowImageSource(item.quest.badgeImageUrl)}
                glowSource={completedChallenge ? getChallengeCoatGlowSource(completedChallenge.id) : null}
                glowColor={getSafeBadgeColors(completedChallenge).glow}
                onPress={() => setCompletedProofId(item.quest.id)}
              />
            );
          }) : (
            <AppRow title="No Coat of Arms yet" meta="Complete a Side Quest to unlock your first trophy." status="Explore" imageSource={SQC_COAT_OF_ARMS_ASSET} onPress={() => onSelectTab("sideQuests")} />
          )}
          {trophyCabinetItems.length > 5 ? (
            <AppRow title={showAllTrophyCabinet ? "Show fewer Trophy Cabinet items" : "Show all Trophy Cabinet items"} meta={showAllTrophyCabinet ? "Collapse this list back to the top five." : `${trophyCabinetItems.length - 5} more unlocked item${trophyCabinetItems.length - 5 === 1 ? "" : "s"}.`} status={showAllTrophyCabinet ? "Collapse" : "Expand"} imageSource={SQC_COAT_OF_ARMS_ASSET} onPress={() => setShowAllTrophyCabinet((current) => !current)} />
          ) : null}
        </View>

        <View style={compactStyles.activeSoloActions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Open Trophy Cabinet" style={compactStyles.soloSecondaryAction} onPress={() => onSelectTab("coatOfArms")}>
            <Text style={compactStyles.soloSecondaryActionText}>Open Trophy Cabinet</Text>
          </Pressable>
        </View>
      </View>

      <View style={compactStyles.pullRefreshHint}>
        <MaterialCommunityIcons name="arrow-down" size={13} color="rgba(199,189,169,.72)" />
        <Text style={compactStyles.pullRefreshHintText}>Pull down to refresh</Text>
      </View>
      </View>
      </View>

      <Modal visible={Boolean(completedProofRecord && completedProofChallenge)} animationType="slide" presentationStyle="fullScreen" onShow={focusCompletedProofCloseButton} onRequestClose={closeCompletedProof}>
        <SafeAreaView style={compactStyles.detailScreen} accessibilityViewIsModal onAccessibilityEscape={closeCompletedProof}>
          <GradientBackdrop challenge={completedProofChallenge} />
          <View style={compactStyles.detailTopBar}>
            <Pressable ref={completedProofCloseButtonRef} accessibilityRole="button" accessibilityLabel="Close completed Side Quest proof" style={compactStyles.detailCloseButton} onPress={closeCompletedProof}>
              <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
            </Pressable>
          </View>
          <ScrollHintedScrollView contentContainerStyle={[compactStyles.detailContent, compactStyles.detailContentWithBottomSafe]} showsVerticalScrollIndicator={false}>
            {completedProofRecord && completedProofChallenge ? (
              <CompletedQuestProofCard
                challenge={completedProofChallenge}
                completedQuest={completedProofRecord}
                authBridge={authBridge}
                onAccountUpdated={onAccountUpdated}
              />
            ) : null}
          </ScrollHintedScrollView>
        </SafeAreaView>
      </Modal>

      <CompletionCelebrationOverlay
        unlock={celebrationUnlock}
        challenge={celebrationUnlock ? bootstrap.challenges.find((challenge) => challenge.id === celebrationUnlock.challengeId) ?? null : null}
        onClose={() => setCelebrationUnlock(null)}
      />

    </View>
  );
}

function focusModalCloseButton(target: PressableRef | null) {
  const nodeHandle = findNodeHandle(target);
  if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
}

function JoinedMultiplayerQuestModal({
  visible,
  quest,
  challenges = [],
  customQuests = [],
  mode = "joined",
  busy = false,
  message = null,
  error = null,
  onClose,
  onRefresh,
  onLeave,
  onJoin,
  onUpdate,
  onRemoveParticipant,
  onReport,
  onToggleLike,
  onViewHost,
  account = null,
  onSelectTab,
  onOpenMultiplayerCreate,
  onOpenSupport,
}: {
  visible: boolean;
  quest: MobileGroupQuestSummary | null;
  challenges?: MobileChallenge[];
  customQuests?: MobileCustomSideQuest[];
  mode?: "joined" | "public";
  busy?: boolean;
  message?: string | null;
  error?: string | null;
  onClose: () => void;
  onRefresh?: () => void;
  onLeave?: () => void;
  onJoin?: () => void;
  onUpdate?: (payload: Record<string, unknown>) => void;
  onRemoveParticipant?: (participantUserId: string) => void;
  onReport?: (quest: MobileGroupQuestSummary) => void;
  onToggleLike?: (quest: MobileGroupQuestSummary) => Promise<void> | void;
  onViewHost?: (quest: MobileGroupQuestSummary) => void;
  account?: MobileAccountResponse | null;
  onSelectTab?: (tab: AppTab) => void;
  onOpenMultiplayerCreate?: () => void;
  onOpenSupport?: () => void;
}) {
  const [proofMode, setProofMode] = useState(false);
  const [selectedRuleQuestTitle, setSelectedRuleQuestTitle] = useState<string | null>(null);
  const [adminName, setAdminName] = useState(quest?.title ?? "");
  const [adminInviteCopy, setAdminInviteCopy] = useState(cleanMultiplayerInviteCopy(quest?.inviteCopy));
  const [adminInviteMode, setAdminInviteMode] = useState<MobileMultiplayerInviteMode>(() => normalizeMobileInviteMode(quest?.inviteMode));
  const [adminProviderMode, setAdminProviderMode] = useState<"both" | "lichess" | "chesscom">(quest?.providerMode ?? "both");
  const [adminStartAt, setAdminStartAt] = useState(() => dateFromGroupQuestValue(quest?.startAt));
  const [adminEndAt, setAdminEndAt] = useState(() => dateFromGroupQuestValue(quest?.endAt, setGroupQuestDuration(dateFromGroupQuestValue(quest?.startAt), 7)));
  const [adminRules, setAdminRules] = useState<Record<string, string>>(quest?.rules ?? { timeControl: "Any time control", rated: "Any rated state", color: "Any color" });
  const [adminQuestIds, setAdminQuestIds] = useState<string[]>(quest?.questIds ?? []);
  const [likeBusy, setLikeBusy] = useState(false);
  const syncedQuestIdRef = useRef<string | null>(null);
  const closeButtonRef = useRef<PressableRef>(null);
  const selectedRuleQuestCloseButtonRef = useRef<PressableRef>(null);

  useEffect(() => {
    if (!quest) {
      syncedQuestIdRef.current = null;
      return;
    }
    if (syncedQuestIdRef.current === quest.id) return;
    syncedQuestIdRef.current = quest.id;
    setProofMode(false);
    setSelectedRuleQuestTitle(null);
    setAdminName(quest.title);
    setAdminInviteCopy(cleanMultiplayerInviteCopy(quest.inviteCopy));
    setAdminInviteMode(normalizeMobileInviteMode(quest.inviteMode));
    setAdminProviderMode(quest.providerMode ?? "both");
    setAdminStartAt(dateFromGroupQuestValue(quest.startAt));
    setAdminEndAt(dateFromGroupQuestValue(quest.endAt, setGroupQuestDuration(dateFromGroupQuestValue(quest.startAt), 7)));
    setAdminRules(quest.rules ?? { timeControl: "Any time control", rated: "Any rated state", color: "Any color" });
    setAdminQuestIds(quest.questIds ?? []);
  }, [quest]);


  if (!quest) return null;

  const activeQuest = quest;

  function closeModal() {
    setProofMode(false);
    setSelectedRuleQuestTitle(null);
    onClose();
  }

  function closeSelectedRuleQuest() {
    setSelectedRuleQuestTitle(null);
  }

  function focusCloseButton() {
    const nodeHandle = findNodeHandle(closeButtonRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  const selectedRuleQuestAccessibility = {
    dismiss: closeSelectedRuleQuest,
    focusInitial: () => focusModalCloseButton(selectedRuleQuestCloseButtonRef.current),
  };

  const metaParts = quest.copy.split(" · ");
  const joinClosed = quest.status === "Finished" || quest.timeLeftLabel === "Final" || metaParts.includes("Final");
  const players = quest.playersLabel ?? metaParts[0] ?? "Players pending";
  const timeLeft = quest.timeLeftLabel ?? metaParts[1] ?? "Window open";
  const position = quest.positionLabel ?? metaParts[2] ?? (mode === "joined" ? "Rank pending" : "Join to place");
  const verified = quest.verifiedLabel ?? "0 / 4";
  const questInputs = (quest.questIds?.length ? quest.questIds.map((questId, index) => ({ questId, title: quest.questTitles?.[index] ?? questId })) : (quest.questTitles ?? []).map((title) => ({ title })));
  const completedQuestTitles = new Set((quest.completedQuestTitles ?? []).map((title) => title.toLowerCase()));
  const ruleRows = [
    { label: "Starts", value: formatGroupQuestDate(quest.startAt) },
    { label: "Ends", value: formatGroupQuestDate(quest.endAt) },
    ...(quest.ruleRows ?? [
      { label: "Games allowed", value: "Lichess or Chess.com" },
      { label: "Variant", value: "Standard chess only" },
      { label: "Proof", value: "Fresh public games inside this window" },
      { label: "Winner", value: "First to complete all included Side Quests wins; otherwise best completion progress at the deadline wins." },
    ]),
  ];
  const leaderboardRows = quest.leaderboardRows ?? [];
  const questRows = questInputs.map((entry) => getMultiplayerQuestBrowseRow(entry, challenges, quest.customQuestSummaries));
  const finalRankNumber = parseRankNumber(position);
  const finalSealSource = getMultiplayerFinalSeal(finalRankNumber);
  const finalResultTitle = getMultiplayerFinalResultTitle(finalRankNumber);
  const finalModeLabel = getMultiplayerFinalModeLabel(leaderboardRows, questRows.length);
  const finalLeaderName = leaderboardRows[0]?.name ?? null;
  const finalParticipantRow = finalRankNumber ? leaderboardRows[finalRankNumber - 1] ?? null : null;
  const finalRewardCopy = finalSealSource
    ? "Podium seal earned. This reward appears in your Trophy Cabinet after account sync."
    : "Final proof recorded. Podium seals are awarded to the top three finishers.";
  const adminQuestChoices = getMultiplayerQuestChoices(
    challenges,
    customQuests,
    quest.customQuestSummaries,
    account?.authenticated ? account.communitySideQuests ?? [] : [],
  );
  const selectedRuleQuest = selectedRuleQuestTitle ? questRows.find((row) => row.title === selectedRuleQuestTitle) ?? null : null;

  function toggleAdminQuestId(questId: string) {
    setAdminQuestIds((current) => current.includes(questId) ? (current.length > 1 ? current.filter((id) => id !== questId) : current) : [...current, questId].slice(0, 8));
  }

  function saveAdminSettings() {
    onUpdate?.({
      name: adminName,
      inviteCopy: adminInviteCopy,
      inviteMode: adminInviteMode,
      questIds: adminQuestIds.length ? adminQuestIds : (quest?.questIds ?? []),
      providerMode: adminProviderMode,
      startAt: adminStartAt.toISOString(),
      endAt: adminEndAt.toISOString(),
      rules: adminRules,
    });
  }

  async function copyInviteKey() {
    const key = quest?.inviteKey?.trim();
    if (!key) {
      Alert.alert("Invite code not ready", "Refresh this Multiplayer Side Quest and try again.");
      return;
    }
    await Clipboard.setStringAsync(key);
    Alert.alert("Invite code copied", key);
  }

  async function copyInviteLink() {
    await Clipboard.setStringAsync(getMultiplayerInviteUrl(activeQuest));
    Alert.alert("Invite link copied", "Paste it into Telegram, WhatsApp, Discord, SMS, or anywhere else your players already are.");
  }

  async function shareInviteLink() {
    try {
      await Share.share({
        title: `Side Quest Chess: ${activeQuest.title}`,
        message: getMultiplayerInviteMessage(activeQuest),
        url: getMultiplayerInviteUrl(activeQuest),
      });
    } catch {
      Alert.alert("Could not open sharing", "Copy the invite link instead and send it from your chat app.");
    }
  }

  async function handleToggleLike() {
    if (!quest || !onToggleLike || likeBusy) return;
    setLikeBusy(true);
    try {
      await onToggleLike(quest);
    } finally {
      setLikeBusy(false);
    }
  }

  function removeParticipant(row: (typeof leaderboardRows)[number]) {
    if (!row.userId || !row.removable) return;
    Alert.alert("Remove player", `Remove ${row.name} from this Multiplayer Side Quest.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => onRemoveParticipant?.(row.userId as string) },
    ]);
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onShow={focusCloseButton} onRequestClose={closeModal}>
      <SafeAreaView style={compactStyles.detailScreen} accessibilityViewIsModal onAccessibilityEscape={closeModal}>
        <LinearGradient colors={["#352021", "#171011", colors.bg]} style={StyleSheet.absoluteFill} />
        <View style={compactStyles.detailTopBar}>
          <Pressable ref={closeButtonRef} accessibilityRole="button" accessibilityLabel="Close joined Multiplayer Side Quest" style={compactStyles.detailCloseButton} onPress={closeModal}>
            <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
          </Pressable>
        </View>
        {onSelectTab && onOpenMultiplayerCreate && onOpenSupport ? (
          <GlobalHamburgerMenu activeTab="multiplayerSideQuests" account={account} onSelectTab={(tab) => { closeModal(); onSelectTab(tab); }} onOpenMultiplayerCreate={() => { closeModal(); onOpenMultiplayerCreate(); }} onOpenCustomSideQuests={() => { closeModal(); onSelectTab("sideQuests"); }} onOpenSupport={() => { closeModal(); onOpenSupport(); }} />
        ) : null}
        <ScrollHintedScrollView
          contentContainerStyle={[compactStyles.detailContent, compactStyles.detailContentWithBottomSafe]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={busy} tintColor={colors.gold} onRefresh={() => {
            if (mode === "joined") {
              onRefresh?.();
              return;
            }
            setProofMode(true);
          }} />}
        >
          <View style={compactStyles.multiplayerDetailHero}>
            <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.multiplayerDetailSealGlow} resizeMode="contain" />
            <Image source={getMultiplayerQuestCoatSource(quest.title)} style={compactStyles.multiplayerDetailSeal} resizeMode="contain" />
            <Text style={compactStyles.multiplayerDetailKicker}>{quest.official || quest.id.startsWith("official-") ? "Official Multiplayer Side Quest" : quest.isOwner ? "Hosted by you" : "Community Multiplayer Side Quest"}</Text>
            <MobileInlineLikeTitle title={cleanMultiplayerTitle(quest.title)} textStyle={compactStyles.detailTitle} likeSummary={quest.likeSummary} label={cleanMultiplayerTitle(quest.title)} busy={likeBusy} onPress={onToggleLike ? () => void handleToggleLike() : undefined} />
            <Text style={compactStyles.detailGoal}>{cleanMultiplayerInviteCopy(quest.inviteCopy)}</Text>
            <Text style={compactStyles.detailLatestCheck}>{quest.status.toUpperCase()}</Text>
          </View>

          <View style={compactStyles.multiplayerScoreGrid}>
            <View style={compactStyles.multiplayerScoreTile}>
              <Text style={compactStyles.multiplayerScoreLabel}>Players</Text>
              <Text style={compactStyles.multiplayerScoreValue}>{players}</Text>
            </View>
            <View style={compactStyles.multiplayerScoreTile}>
              <Text style={compactStyles.multiplayerScoreLabel}>Time left</Text>
              <Text style={compactStyles.multiplayerScoreValue}>{timeLeft}</Text>
            </View>
            <View style={compactStyles.multiplayerScoreTile}>
              <Text style={compactStyles.multiplayerScoreLabel}>Your place</Text>
              <Text style={compactStyles.multiplayerScoreValue}>{position}</Text>
            </View>
          </View>

          {joinClosed ? (
            <View style={compactStyles.multiplayerNativeCard}>
              <Text style={compactStyles.multiplayerCardEyebrow}>Final result · {finalModeLabel}</Text>
              {finalSealSource ? (
                <View style={compactStyles.proofReadySealFrame}>
                  <Image source={finalSealSource} style={compactStyles.proofReadySealImage} resizeMode="contain" />
                </View>
              ) : null}
              <Text style={compactStyles.multiplayerCardTitle}>{mode === "joined" ? finalResultTitle : "Final leaderboard frozen."}</Text>
              <Text style={styles.microcopy}>
                {mode === "joined"
                  ? `${position} · ${verified}. Proof checks are closed, so this receipt is the final table.`
                  : `${finalLeaderName ? `Winner: ${finalLeaderName}. ` : ""}Proof checks are closed, so this leaderboard is final.`}
              </Text>
              {mode === "joined" ? (
                <View style={compactStyles.multiplayerFinalRewardCard} accessibilityLabel="Final Multiplayer reward proof">
                  {finalSealSource ? (
                    <Image source={finalSealSource} style={compactStyles.multiplayerFinalRewardSeal} resizeMode="contain" />
                  ) : (
                    <Image source={SQC_MULTIPLAYER_SEAL_ASSET} style={compactStyles.multiplayerFinalRewardSeal} resizeMode="contain" />
                  )}
                  <View style={compactStyles.multiplayerFinalRewardCopy}>
                    <Text style={compactStyles.multiplayerFinalRewardTitle}>{finalSealSource ? "Final reward sealed." : "Final proof saved."}</Text>
                    <Text style={compactStyles.multiplayerFinalRewardBody}>{finalRewardCopy}</Text>
                    <Text style={compactStyles.multiplayerFinalRewardMeta}>
                      {finalParticipantRow ? `${finalParticipantRow.progress} complete · ${finalParticipantRow.verified}` : `${verified} verified`}
                    </Text>
                    {finalParticipantRow?.lastProofSummary ? (
                      <Text style={compactStyles.multiplayerFinalRewardMeta} numberOfLines={2}>{finalParticipantRow.lastProofSummary}</Text>
                    ) : null}
                  </View>
                </View>
              ) : null}
              <View style={compactStyles.multiplayerFooterActions}>
                <Pressable accessibilityRole="button" accessibilityLabel="Share final Multiplayer Side Quest result" style={compactStyles.detailPrimaryButton} onPress={() => void shareInviteLink()}>
                  <Text style={compactStyles.detailPrimaryButtonText}>Share final result</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Copy final Multiplayer Side Quest result link" style={compactStyles.detailQuietButton} onPress={() => void copyInviteLink()}>
                  <Text style={compactStyles.detailQuietButtonText}>Copy final link</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          <View style={compactStyles.multiplayerNativeCard}>
            <Text style={compactStyles.multiplayerCardEyebrow}>{joinClosed ? "Receipts locked" : mode === "joined" ? "Next action" : "Join first"}</Text>
            <Text style={compactStyles.multiplayerCardTitle}>{joinClosed ? "Final standings are frozen." : mode === "joined" ? "Refresh proof after your next eligible game." : "Join this Multiplayer Side Quest before playing your proof game."}</Text>
            <Text style={styles.microcopy}>{joinClosed ? "The event window has ended, so Side Quest Chess keeps the leaderboard as the final proof record." : mode === "joined" ? "Side Quest Chess checks only fresh public games inside this Multiplayer window." : "You can inspect the quests and rules below before joining."}</Text>
            {mode === "joined" && !joinClosed ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Refresh Multiplayer Side Quest proof" accessibilityState={{ disabled: busy }} style={[compactStyles.detailPrimaryButton, busy ? compactStyles.disabledAction : null]} disabled={busy} onPress={() => onRefresh?.()}>
                <Text style={compactStyles.detailPrimaryButtonText}>{busy ? "Checking..." : "Check my latest game"}</Text>
              </Pressable>
            ) : joinClosed ? null : (
              <Pressable accessibilityRole="button" accessibilityLabel="Join Multiplayer Side Quest" accessibilityState={{ disabled: busy }} style={[compactStyles.detailPrimaryButton, busy ? compactStyles.disabledAction : null]} disabled={busy} onPress={() => onJoin?.()}>
                <Text style={compactStyles.detailPrimaryButtonText}>{busy ? "Joining..." : "Join Side Quest"}</Text>
              </Pressable>
            )}
          </View>

          <View style={compactStyles.multiplayerNativeCard}>
            <Text style={compactStyles.multiplayerCardEyebrow}>{quest.isOwner ? "Invite players" : "Share"}</Text>
            <Text style={compactStyles.multiplayerCardTitle}>{quest.isOwner ? "Send this Multiplayer Side Quest from any chat app." : "Send this Multiplayer Side Quest to another player."}</Text>
            <View style={compactStyles.multiplayerFooterActions}>
              <Pressable accessibilityRole="button" accessibilityLabel="Share Multiplayer Side Quest invite" style={compactStyles.detailPrimaryButton} onPress={() => void shareInviteLink()}>
                <Text style={compactStyles.detailPrimaryButtonText}>{quest.isOwner ? "Share invite" : "Share Side Quest"}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Copy Multiplayer Side Quest invite link" style={compactStyles.detailQuietButton} onPress={() => void copyInviteLink()}>
                <Text style={compactStyles.detailQuietButtonText}>Copy invite link</Text>
              </Pressable>
              {onViewHost && !quest.official && quest.hostName ? (
                <Pressable accessibilityRole="button" accessibilityLabel="View more by this Multiplayer host" style={compactStyles.detailQuietButton} onPress={() => onViewHost(quest)}>
                  <Text style={compactStyles.detailQuietButtonText}>More by host</Text>
                </Pressable>
              ) : null}
              {onReport && !quest.official && !quest.isOwner ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Report Multiplayer Side Quest" style={compactStyles.detailQuietButton} onPress={() => onReport(quest)}>
                  <Text style={compactStyles.detailQuietButtonText}>Report Side Quest</Text>
                </Pressable>
              ) : null}
            </View>
            {quest.inviteMode === "private-key" && quest.isOwner ? <Text style={styles.microcopy}>This private invite link includes the invite code. Only share it with players you want in.</Text> : null}
            {onReport && !quest.official && !quest.isOwner ? <Text style={styles.microcopy}>Reports help Side Quest Chess keep shared Side Quests useful and safe.</Text> : null}
          </View>

          {!quest.official && quest.hostName ? (
            <View style={compactStyles.multiplayerNativeCard}>
              <Text style={compactStyles.multiplayerCardEyebrow}>Created by</Text>
              <Text style={compactStyles.multiplayerCardTitle}>Hosted by {quest.hostName}</Text>
              <Text style={styles.microcopy}>See more public Side Quests from this host when they share them.</Text>
            </View>
          ) : null}

          {mode === "joined" && proofMode ? (
            <>
              <View style={compactStyles.multiplayerScoreGrid}>
                <View style={compactStyles.multiplayerScoreTile}>
                  <Text style={compactStyles.multiplayerScoreLabel}>Completed</Text>
                  <Text style={compactStyles.multiplayerScoreValue}>{verified.replace(" / ", "/")}</Text>
                </View>
                <View style={compactStyles.multiplayerScoreTile}>
                  <Text style={compactStyles.multiplayerScoreLabel}>Verified</Text>
                  <Text style={compactStyles.multiplayerScoreValue}>{verified}</Text>
                </View>
              </View>

              <View style={compactStyles.multiplayerNativeCard}>
                <Text style={compactStyles.multiplayerCardEyebrow}>Quests to complete</Text>
                <Text style={compactStyles.multiplayerCardTitle}>Finish these {questRows.length} Side Quests to win.</Text>
                <View style={compactStyles.appRows}>
                  {questRows.map((row) => (
                    <AppRow
                      key={row.title}
                      title={row.title}
                      meta={row.meta}
                      status={completedQuestTitles.has(row.title.toLowerCase()) ? "Completed" : row.status}
                      imageSource={row.imageSource}
                      glowSource={row.glowSource}
                      glowColor={row.glowColor}
                      overlaySeal={completedQuestTitles.has(row.title.toLowerCase())}
                      onPress={() => setSelectedRuleQuestTitle(row.title)}
                    />
                  ))}
                </View>
              </View>

              <View style={compactStyles.multiplayerNativeCard}>
                <Text style={compactStyles.multiplayerCardEyebrow}>Leaderboard</Text>
                <Text style={compactStyles.multiplayerCardTitle}>How you’re doing vs everyone else.</Text>
                <View style={compactStyles.appRows}>
                  {leaderboardRows.length ? leaderboardRows.map((row) => (
                    <MultiplayerLeaderboardRow key={`${row.rank}-${row.name}`} row={row} />
                  )) : (
                    <AppRow title="No leaderboard rows yet" meta="Join this Multiplayer Side Quest or refresh proof to pull live player standings from Side Quest Chess." status="Live data" imageSource={SQC_MULTIPLAYER_SEAL_ASSET} />
                  )}
                </View>
              </View>

              <View style={compactStyles.multiplayerNativeCard}>
                <Text style={compactStyles.multiplayerCardEyebrow}>Competition rules</Text>
                <Text style={compactStyles.multiplayerCardTitle}>Everyone plays under the same receipt.</Text>
                <View style={compactStyles.multiplayerListStack}>
                  {ruleRows.map((row) => (
                    <View key={row.label} style={compactStyles.multiplayerRuleRow}>
                      <Text style={compactStyles.multiplayerRuleLabel}>{formatMultiplayerRuleLabelForPlayers(row.label)}</Text>
                      <Text style={compactStyles.multiplayerRuleValue}>{formatMultiplayerRuleValueForPlayers(row.value)}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={compactStyles.multiplayerNativeCard}>
                <Text style={compactStyles.multiplayerCardEyebrow}>Quests in this Multiplayer Side Quest</Text>
                <Text style={compactStyles.multiplayerCardTitle}>{questRows.length} Side Quests to complete.</Text>
                <View style={compactStyles.appRows}>
                  {questRows.slice(0, 4).map((row) => (
                    <AppRow
                      key={row.title}
                      title={row.title}
                      meta={row.meta}
                      status={completedQuestTitles.has(row.title.toLowerCase()) ? "Completed" : row.status}
                      imageSource={row.imageSource}
                      glowSource={row.glowSource}
                      glowColor={row.glowColor}
                      overlaySeal={completedQuestTitles.has(row.title.toLowerCase())}
                      onPress={() => setSelectedRuleQuestTitle(row.title)}
                    />
                  ))}
                </View>
              </View>

              <View style={compactStyles.multiplayerNativeCard}>
                <Text style={compactStyles.multiplayerCardEyebrow}>Leaderboard</Text>
                <Text style={compactStyles.multiplayerCardTitle}>{mode === "joined" ? "Current Multiplayer Side Quest standings." : "Who is in so far."}</Text>
                <View style={compactStyles.appRows}>
                  {leaderboardRows.length ? leaderboardRows.map((row) => (
                    <MultiplayerLeaderboardRow key={`${row.rank}-${row.name}`} row={row} compact />
                  )) : (
                    <AppRow title="No leaderboard rows yet" meta="Side Quest Chess will show real joined players here after this Multiplayer Side Quest has live participant data." status="Live data" imageSource={SQC_MULTIPLAYER_SEAL_ASSET} />
                  )}
                </View>
              </View>

              <View style={compactStyles.multiplayerNativeCard}>
                <Text style={compactStyles.multiplayerCardEyebrow}>Rules and time</Text>
                <View style={compactStyles.multiplayerListStack}>
                  {ruleRows.slice(0, 4).map((row) => (
                    <View key={row.label} style={compactStyles.multiplayerRuleRow}>
                      <Text style={compactStyles.multiplayerRuleLabel}>{formatMultiplayerRuleLabelForPlayers(row.label)}</Text>
                      <Text style={compactStyles.multiplayerRuleValue}>{formatMultiplayerRuleValueForPlayers(row.value)}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </>
          )}

          {quest.isOwner ? joinClosed ? (
            <View style={compactStyles.multiplayerNativeCard}>
              <Text style={compactStyles.multiplayerCardEyebrow}>Owner archive</Text>
              <Text style={compactStyles.multiplayerCardTitle}>This finished table is locked.</Text>
              <Text style={styles.microcopy}>You can still share the final result and review player receipts, but settings and player removals are closed after the event window ends.</Text>
              {adminInviteMode === "private-key" ? (
                <View style={compactStyles.multiplayerRuleRow}>
                  <Text style={compactStyles.multiplayerRuleLabel}>Invite code</Text>
                  <View style={compactStyles.multiplayerInlineAction}>
                    <Text selectable style={compactStyles.multiplayerRuleValue}>{quest.inviteKey ?? "Key pending"}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Copy private invite code" style={compactStyles.detailQuietButton} onPress={copyInviteKey}>
                      <Text style={compactStyles.detailQuietButtonText}>Copy</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
          ) : (
            <View style={compactStyles.multiplayerNativeCard}>
              <Text style={compactStyles.multiplayerCardEyebrow}>Owner settings</Text>
              <Text style={compactStyles.multiplayerCardTitle}>Simple Multiplayer controls.</Text>
              <View style={compactStyles.multiplayerRuleRow}>
                <Text style={compactStyles.multiplayerRuleLabel}>Current window</Text>
                <Text style={compactStyles.multiplayerRuleValue}>{formatGroupQuestDate(quest.startAt)} → {formatGroupQuestDate(quest.endAt)}</Text>
              </View>
              {adminInviteMode === "private-key" ? (
                <View style={compactStyles.multiplayerRuleRow}>
                  <Text style={compactStyles.multiplayerRuleLabel}>Invite code</Text>
                  <View style={compactStyles.multiplayerInlineAction}>
                    <Text selectable style={compactStyles.multiplayerRuleValue}>{quest.inviteKey ?? "Key pending"}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Copy private invite code" style={compactStyles.detailQuietButton} onPress={copyInviteKey}>
                      <Text style={compactStyles.detailQuietButtonText}>Copy</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
              <Text style={styles.inputLabel}>Quest name</Text>
              <TextInput accessibilityLabel="Quest name" value={adminName} placeholder="Name this Multiplayer Side Quest" placeholderTextColor="rgba(255,247,232,.42)" style={styles.textInput} onChangeText={setAdminName} />
              <Text style={styles.inputLabel}>Intro text</Text>
              <TextInput accessibilityLabel="Intro text" value={adminInviteCopy} multiline placeholder="Explain what players are joining..." placeholderTextColor="rgba(255,247,232,.42)" style={[styles.textInput, styles.textAreaInput]} onChangeText={setAdminInviteCopy} />
              <Text style={styles.microcopy}>Shown to players before they join.</Text>
              <Text style={styles.inputLabel}>Visibility</Text>
              <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Multiplayer visibility">
                {(["public", "unlisted-link", "private-key"] as const).map((modeOption) => {
                  const selected = adminInviteMode === modeOption;
                  const copy = getInviteModeOptionCopy(modeOption);
                  return (
                    <Pressable key={modeOption} accessibilityRole="radio" accessibilityLabel={`Multiplayer visibility: ${copy.title}. ${copy.helper}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setAdminInviteMode(modeOption)}>
                      <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                      <View style={compactStyles.multiplayerOptionCopy}>
                        <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{copy.title}</Text>
                        <Text style={compactStyles.multiplayerOptionHelper}>{copy.helper}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.inputLabel}>Games allowed</Text>
              <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Allowed chess providers">
                {MULTIPLAYER_PROVIDER_MODES.map((modeOption) => {
                  const selected = adminProviderMode === modeOption.id;
                  const title = modeOption.id === "both" ? "Lichess or Chess.com" : modeOption.id === "lichess" ? "Lichess" : "Chess.com";
                  const helper = modeOption.id === "both" ? "Players can use Lichess or Chess.com" : modeOption.id === "lichess" ? "Only public Lichess games" : "Only public Chess.com games";
                  return (
                    <Pressable key={modeOption.id} accessibilityRole="radio" accessibilityLabel={`Allowed chess providers: ${title}. ${helper}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setAdminProviderMode(modeOption.id)}>
                      <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                      <View style={compactStyles.multiplayerOptionCopy}>
                        <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{title}</Text>
                        <Text style={compactStyles.multiplayerOptionHelper}>{helper}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <GroupQuestDateTimeControl label="Start" value={adminStartAt} onChange={setAdminStartAt} />
              <GroupQuestDateTimeControl label="End" value={adminEndAt} onChange={setAdminEndAt} />
              <Text style={styles.inputLabel}>Quick duration</Text>
              <GroupQuestDurationChips startAt={adminStartAt} onChangeEndAt={setAdminEndAt} />
              <Text style={styles.microcopy}>Dates save as your local time. Start defaults to shortly after creation; no typing needed.</Text>
              <Text style={styles.inputLabel}>Included Side Quests</Text>
              <View style={compactStyles.appRows}>
                {adminQuestChoices.map((choice) => (
                  <AppRow
                    key={choice.id}
                    title={choice.title}
                    meta={choice.meta}
                    status={adminQuestIds.includes(choice.id) ? "Included" : choice.status}
                    imageSource={choice.imageSource}
                    onPress={() => toggleAdminQuestId(choice.id)}
                  />
                ))}
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Save Multiplayer Side Quest settings" accessibilityState={{ disabled: busy }} style={[compactStyles.detailPrimaryButton, busy ? compactStyles.disabledAction : null]} disabled={busy} onPress={saveAdminSettings}>
                <Text style={compactStyles.detailPrimaryButtonText}>{busy ? "Saving..." : "Save settings"}</Text>
              </Pressable>
              <View style={compactStyles.multiplayerListStack}>
                <Text style={compactStyles.multiplayerRuleLabel}>Players</Text>
                {leaderboardRows.map((row) => (
                  <View key={`${row.rank}-${row.name}-admin`} style={compactStyles.multiplayerRuleRow}>
                    <Text style={compactStyles.multiplayerRuleValue}>{row.rank} · {row.name} · {row.verified}</Text>
                    {row.removable ? (
                      <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${row.name}`} accessibilityState={{ disabled: busy }} style={compactStyles.detailQuietButton} disabled={busy} onPress={() => removeParticipant(row)}>
                        <Text style={compactStyles.detailQuietButtonText}>Remove player</Text>
                      </Pressable>
                    ) : <Text style={styles.microcopy}>Owner / you</Text>}
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View style={compactStyles.multiplayerFooterActions}>
            {message ? <Text style={compactStyles.inlineSuccess}>{message}</Text> : null}
            {error ? <Text style={compactStyles.inlineError}>{error}</Text> : null}
            {mode === "joined" && !joinClosed ? (
              <>
                <View style={compactStyles.pullRefreshHintInline}>
                  <MaterialCommunityIcons name="arrow-down" size={14} color="rgba(199,189,169,.72)" />
                  <Text style={compactStyles.pullRefreshHintText}>Pull down to refresh</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Leave Multiplayer Side Quest" accessibilityState={{ disabled: busy }} style={[compactStyles.detailQuietButton, busy ? compactStyles.disabledAction : null]} disabled={busy} onPress={() => onLeave?.()}>
                  <Text style={compactStyles.detailQuietButtonText}>Leave Side Quest</Text>
                </Pressable>
              </>
            ) : mode === "joined" && joinClosed ? (
              <View style={compactStyles.detailQuietButton} accessibilityLabel="Final Multiplayer Side Quest standings">
                <Text style={compactStyles.detailQuietButtonText}>Final standings frozen</Text>
              </View>
            ) : joinClosed ? (
              <View style={compactStyles.detailQuietButton} accessibilityLabel="Multiplayer Side Quest ended">
                <Text style={compactStyles.detailQuietButtonText}>Ended — no longer open to join</Text>
              </View>
            ) : (
              <Pressable accessibilityRole="button" accessibilityLabel="Join Multiplayer Side Quest" accessibilityState={{ disabled: busy }} style={[compactStyles.detailPrimaryButton, busy ? compactStyles.disabledAction : null]} disabled={busy} onPress={() => onJoin?.()}>
                <Text style={compactStyles.detailPrimaryButtonText}>{busy ? "Joining..." : "Join Side Quest"}</Text>
              </Pressable>
            )}
          </View>
        </ScrollHintedScrollView>
        <Modal visible={Boolean(selectedRuleQuest)} animationType="slide" presentationStyle="fullScreen" onShow={selectedRuleQuestAccessibility.focusInitial} onRequestClose={selectedRuleQuestAccessibility.dismiss}>
          <SafeAreaView style={compactStyles.detailScreen} accessibilityViewIsModal onAccessibilityEscape={selectedRuleQuestAccessibility.dismiss}>
            <LinearGradient colors={["#352021", "#171011", colors.bg]} style={StyleSheet.absoluteFill} />
            <View style={compactStyles.detailTopBar}>
              <Pressable ref={selectedRuleQuestCloseButtonRef} accessibilityRole="button" accessibilityLabel="Close multiplayer quest rules" style={compactStyles.detailCloseButton} onPress={selectedRuleQuestAccessibility.dismiss}>
                <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
              </Pressable>
            </View>
            <ScrollHintedScrollView contentContainerStyle={[compactStyles.detailContent, compactStyles.detailContentWithBottomSafe]} showsVerticalScrollIndicator={false}>
              {selectedRuleQuest ? (
                <View style={compactStyles.completedProofScreen}>
                  <View style={compactStyles.multiplayerDetailHero}>
                    <View style={compactStyles.multiplayerRuleQuestCoatWrap}>
                      {selectedRuleQuest.glowSource ? <Image source={selectedRuleQuest.glowSource} style={[compactStyles.multiplayerRuleQuestCoatGlowImage, { tintColor: selectedRuleQuest.glowColor }]} resizeMode="contain" /> : <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.multiplayerRuleQuestCoatGlow} resizeMode="contain" />}
                      <Image source={selectedRuleQuest.imageSource} style={compactStyles.multiplayerRuleQuestCoat} resizeMode="contain" />
                    </View>
                    <Text style={compactStyles.multiplayerDetailKicker}>Multiplayer Side Quest rules</Text>
                    <Text accessibilityRole="header" style={compactStyles.detailTitle}>{selectedRuleQuest.title}</Text>
                    <Text style={compactStyles.detailGoal}>{selectedRuleQuest.meta}</Text>
                    <Text style={compactStyles.detailLatestCheck}>{selectedRuleQuest.status.toUpperCase()}</Text>
                  </View>

                  <View style={compactStyles.multiplayerNativeCard}>
                    <Text style={compactStyles.multiplayerCardEyebrow}>What counts</Text>
                    <Text style={compactStyles.multiplayerCardTitle}>Complete this within the Multiplayer Side Quest window.</Text>
                    <View style={compactStyles.multiplayerListStack}>
                      {selectedRuleQuest.ruleLines.map((line) => (
                        <View key={line} style={compactStyles.multiplayerRuleRow}>
                          <Text style={compactStyles.multiplayerRuleValue}>{line}</Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  <View style={compactStyles.multiplayerNativeCard}>
                    <Text style={compactStyles.multiplayerCardEyebrow}>Multiplayer proof</Text>
                    <View style={compactStyles.multiplayerListStack}>
                      <View style={compactStyles.multiplayerRuleRow}>
                        <Text style={compactStyles.multiplayerRuleLabel}>Proof</Text>
                        <Text style={compactStyles.multiplayerRuleValue}>Use a public game that starts after you joined this Multiplayer Side Quest.</Text>
                      </View>
                      <View style={compactStyles.multiplayerRuleRow}>
                        <Text style={compactStyles.multiplayerRuleLabel}>Solo Side Quest progress</Text>
                        <Text style={compactStyles.multiplayerRuleValue}>Solo Side Quest completions only count here if they were completed during this Multiplayer Side Quest.</Text>
                      </View>
                    </View>
                  </View>
                </View>
              ) : null}
            </ScrollHintedScrollView>
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
}

function MultiplayerLeaderboardRow({
  row,
  compact = false,
}: {
  row: {
    rank: string;
    name: string;
    provider: string;
    progress: string;
    verified: string;
    note: string;
  };
  compact?: boolean;
}) {
  const rankNumber = parseRankNumber(row.rank);
  const rankSeal = getMultiplayerFinalSeal(rankNumber);
  return (
    <View style={[compactStyles.appRow, compactStyles.multiplayerLeaderboardAppRow]}>
      <View style={compactStyles.multiplayerRankBadge}>
        {rankSeal ? (
          <Image source={rankSeal} style={compactStyles.multiplayerLeaderboardSeal} resizeMode="contain" />
        ) : (
          <Text style={compactStyles.multiplayerRankBadgeText}>{row.rank}</Text>
        )}
      </View>
      <View style={compactStyles.appRowText}>
        <View style={compactStyles.multiplayerLeaderboardTopLine}>
          <Text style={compactStyles.appRowTitle} numberOfLines={1}>{row.name}</Text>
          <Text style={compactStyles.multiplayerLeaderboardPoints}>{row.verified.replace(" verified", "")}</Text>
        </View>
        {!compact ? <Text style={compactStyles.appRowMeta} numberOfLines={1}>{row.provider}</Text> : null}
        <View style={compactStyles.multiplayerProgressTrack}>
          <View style={[compactStyles.multiplayerProgressFill, { width: `${getLeaderboardProgressPercent(row.verified)}%` }]} />
        </View>
        <Text style={compactStyles.appRowMeta} numberOfLines={1}>{row.note ? `${row.verified} · ${row.note}` : row.verified}</Text>
      </View>
    </View>
  );
}

function CurrentSideQuestDetailModal({
  visible,
  signedIn,
  challenge,
  activeCoatSource,
  activeQuestGoal,
  pickedLabel,
  proofNeeded,
  latestCheckLabel,
  latestCheckPassed,
  latestReceipt,
  canViewCurrentProof,
  actionState,
  likeSummary,
  likeBusy = false,
  onToggleLike,
  onClose: closeDetail,
  onRunCheck,
  onViewProof,
  onSwitchQuest,
  onSelectTab,
  onOpenMultiplayerCreate,
  onOpenSupport,
}: {
  visible: boolean;
  signedIn: MobileAccountState;
  challenge: MobileChallenge | null;
  activeCoatSource: ImageSourcePropType;
  activeQuestGoal: string;
  pickedLabel: string;
  proofNeeded: string;
  latestCheckLabel: string;
  latestCheckPassed: boolean;
  latestReceipt: MobileAccountState["latestReceipt"];
  canViewCurrentProof: boolean;
  actionState: { busy: boolean; message: string | null; error: string | null };
  likeSummary?: { count: number; likedByViewer: boolean };
  likeBusy?: boolean;
  onToggleLike?: () => void;
  onClose: () => void;
  onRunCheck: () => Promise<MobileHomeProofRefreshActionState | undefined>;
  onViewProof: () => void;
  onSwitchQuest: () => void;
  onSelectTab: (tab: AppTab) => void;
  onOpenMultiplayerCreate: () => void;
  onOpenSupport: () => void;
}) {
  const [coatExpanded, setCoatExpanded] = useState(false);
  const closeButtonRef = useRef<PressableRef>(null);
  const activeCoatLightboxCloseRef = useRef<PressableRef>(null);
  const activeQuest = signedIn.activeQuest;
  const proofFeedbackSession = useMemo(() => createModalProofFeedbackSession(), []);
  useLayoutEffect(() => {
    if (visible && activeQuest?.id) proofFeedbackSession.open();
    return () => proofFeedbackSession.close();
  }, [visible, activeQuest?.id, proofFeedbackSession]);
  if (!activeQuest) return null;

  function onClose() {
    proofFeedbackSession.close();
    closeDetail();
  }

  function leaveDetail(action: () => void) {
    proofFeedbackSession.close();
    action();
  }

  async function checkCurrentProof() {
    if (actionState.busy) return;
    const token = proofFeedbackSession.begin();
    if (!token) return;
    let feedback: MobileHomeProofRefreshActionState | undefined;
    try {
      feedback = await onRunCheck();
    } finally {
      const announcement = proofFeedbackSession.complete(token, Platform.OS, feedback);
      if (announcement) AccessibilityInfo.announceForAccessibilityWithOptions(announcement.message, announcement.options);
    }
  }

  function focusCloseButton() {
    const nodeHandle = findNodeHandle(closeButtonRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  function closeActiveCoatLightbox() {
    setCoatExpanded(false);
  }

  function focusActiveCoatLightboxCloseTarget() {
    const nodeHandle = findNodeHandle(activeCoatLightboxCloseRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  const completed = activeQuest.completed || latestCheckPassed;
  const latestCheckFailed = isFailedReceipt(latestReceipt);
  const conditionLines = challenge ? getOfficialChallengeConditions(challenge) : [proofNeeded].filter(Boolean);
  const conditionIntro = conditionLines.length === 1 ? "Complete this condition in one eligible public game." : "Complete every condition in one eligible public game.";
  const conditionTitleForIndex = challenge?.category === "Custom" ? getCustomConditionLabel : (index: number) => `Condition ${index + 1}`;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onShow={focusCloseButton} onRequestClose={onClose}>
      <SafeAreaView style={compactStyles.detailScreen} accessibilityViewIsModal onAccessibilityEscape={onClose}>
        <GradientBackdrop challenge={challenge} />
        <View style={compactStyles.detailTopBar}>
          <Pressable ref={closeButtonRef} accessibilityRole="button" accessibilityLabel="Close Current Active Side Quest" style={compactStyles.detailCloseButton} onPress={onClose}>
            <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
          </Pressable>
        </View>
        <GlobalHamburgerMenu activeTab="home" account={signedIn} onSelectTab={(tab) => leaveDetail(() => onSelectTab(tab))} onOpenMultiplayerCreate={() => leaveDetail(onOpenMultiplayerCreate)} onOpenCustomSideQuests={() => leaveDetail(() => onSelectTab("sideQuests"))} onOpenSupport={() => leaveDetail(onOpenSupport)} />
        <ScrollHintedScrollView
          contentContainerStyle={[compactStyles.detailContent, compactStyles.detailContentWithBottomSafe]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={actionState.busy} tintColor={colors.gold} onRefresh={() => void checkCurrentProof()} />}
        >
          <View style={compactStyles.detailHero}>
            <Pressable accessibilityRole="imagebutton" accessibilityLabel="Enlarge Coat of Arms" style={compactStyles.detailCoatFrame} onPress={() => setCoatExpanded(true)}>
              {challenge ? <Image source={getChallengeCoatGlowSource(challenge.id)} style={[compactStyles.detailCoatGlowImage, { tintColor: getSafeBadgeColors(challenge).glow }]} resizeMode="contain" /> : null}
              <Image source={activeCoatSource} style={compactStyles.detailCoatImage} resizeMode="contain" />
            </Pressable>
            <View style={compactStyles.activeSoloPill}>
              <Text style={compactStyles.activeSoloPillText}>{completed ? "Completed Solo Side Quest" : "Active Solo Side Quest"}</Text>
            </View>
            <MobileInlineLikeTitle title={activeQuest.title} textStyle={compactStyles.detailTitle} likeSummary={likeSummary} label={activeQuest.title} busy={likeBusy} onPress={onToggleLike} />
            <Text style={compactStyles.detailGoal}>{activeQuestGoal}</Text>
          </View>

          <View style={compactStyles.detailPanelStrong}>
            <Text style={compactStyles.detailPanelTitle}>{completed ? "Completed — proof accepted" : "Do this next"}</Text>
            <View style={compactStyles.proofStepList}>
              {completed ? (
                <>
                  <ProofStep number="1" text="Your latest eligible game completed this Side Quest." />
                  <ProofStep number="2" text="View the proof receipt or pick your next Solo Side Quest." />
                </>
              ) : (
                <>
                  <ProofStep number="1" text="Play a new public game on your connected chess account." />
                  <ProofStep number="2" text="Complete your Side Quest during that game." />
                  <ProofStep number="3" text="Come back here and tap Check my latest game." />
                </>
              )}
            </View>
          </View>

          {conditionLines.length ? (
            <View style={compactStyles.detailPanelStrong}>
              <Text style={compactStyles.detailPanelTitle}>Conditions</Text>
              <Text style={compactStyles.detailPanelCopy}>{conditionIntro}</Text>
              <View style={compactStyles.appRows}>
                {conditionLines.map((condition, index) => (
                  <View key={`${activeQuest.id}-active-condition-${index}`} style={compactStyles.conditionCompactRow}>
                    <View style={compactStyles.conditionCompactMainRow}>
                      <View style={compactStyles.conditionCompactIndexPill}>
                        <Text style={compactStyles.conditionCompactIndex}>{index + 1}</Text>
                      </View>
                      <View style={compactStyles.conditionCompactCopy}>
                        <Text style={compactStyles.conditionCompactTitle}>{conditionTitleForIndex(index)}</Text>
                        <Text style={compactStyles.conditionCompactMeta}>{condition}</Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {completed && latestReceipt ? <ActiveQuestMiniProofBoard receipt={latestReceipt} goal={activeQuestGoal} pickedLabel={pickedLabel} latestCheckLabel={latestCheckLabel} statusLabel="Completed" /> : null}
          {!completed && latestCheckFailed && latestReceipt ? <ActiveQuestFailureSummary receipt={latestReceipt} goal={activeQuestGoal} pickedLabel={pickedLabel} latestCheckLabel={latestCheckLabel} statusLabel="Not Completed" /> : null}
          {!completed && (!latestReceipt || isPendingReceipt(latestReceipt)) ? <ActiveQuestNoGameSummary goal={activeQuestGoal} pickedLabel={pickedLabel} latestCheckLabel={latestCheckLabel} statusLabel="Not Completed" /> : null}

          {latestCheckFailed ? <FailureDiagnosticBoard receipt={latestReceipt} /> : null}
          {completed ? <VictoryProofBoard proof={latestReceipt} /> : null}

          {canViewCurrentProof ? (
            <View style={compactStyles.detailPanelStrong}>
              <View style={compactStyles.proofReadyHeaderRow}>
                <View style={compactStyles.proofReadySealFrame}>
                  <Image source={SQC_COMPLETED_RED_SEAL_ASSET} style={compactStyles.proofReadySealImage} resizeMode="contain" />
                </View>
                <View style={compactStyles.proofReadyCopyBlock}>
                  <Text style={compactStyles.detailPanelTitle}>Proof ready</Text>
                  <Text style={compactStyles.detailPanelCopy}>Your latest eligible game completed this Side Quest.</Text>
                </View>
              </View>
              <Pressable accessibilityRole="button" style={compactStyles.detailPrimaryButton} onPress={onViewProof}>
                <Text style={compactStyles.detailPrimaryButtonText}>View victory proof</Text>
              </Pressable>
            </View>
          ) : (
            <View style={compactStyles.detailActionStack}>
              <Pressable accessibilityRole="button" accessibilityLabel="Check my latest game" accessibilityState={{ disabled: actionState.busy }} style={[compactStyles.detailPrimaryButton, actionState.busy && compactStyles.detailPrimaryButtonDisabled]} disabled={actionState.busy} onPress={() => void checkCurrentProof()}>
                <Text style={compactStyles.detailPrimaryButtonText}>{actionState.busy ? "Checking…" : "Check my latest game"}</Text>
              </Pressable>
              <View style={compactStyles.detailInlineRefresh}>
                <MaterialCommunityIcons name="arrow-down" size={13} color="rgba(199,189,169,.72)" />
                <Text style={compactStyles.detailInlineRefreshText}>Pull down to refresh</Text>
              </View>
            </View>
          )}
          {actionState.message ? (
            <View style={compactStyles.detailPanelStrong} accessibilityLabel="Latest proof check result">
              <Text style={compactStyles.detailPanelTitle}>{completed ? "Proof check passed" : latestCheckFailed ? "No completion yet" : "No qualifying game yet"}</Text>
              <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={latestCheckFailed ? compactStyles.inlineError : compactStyles.detailPanelCopy}>{actionState.message}</Text>
              {!completed ? <Text style={compactStyles.detailPanelCopy}>Next step: play a new public game on your connected chess account, then tap Check my latest game again.</Text> : null}
            </View>
          ) : null}
          {actionState.error ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={compactStyles.inlineError}>{actionState.error}</Text> : null}

          <Pressable accessibilityRole="button" style={compactStyles.detailQuietButton} onPress={() => leaveDetail(onSwitchQuest)}>
            <Text style={compactStyles.detailQuietButtonText}>Switch Side Quest</Text>
          </Pressable>

        </ScrollHintedScrollView>
        <Modal visible={coatExpanded} transparent animationType="fade" onShow={focusActiveCoatLightboxCloseTarget} onRequestClose={closeActiveCoatLightbox}>
          <Pressable ref={activeCoatLightboxCloseRef} accessibilityRole="button" accessibilityViewIsModal accessibilityLabel="Close enlarged Coat of Arms" onAccessibilityEscape={closeActiveCoatLightbox} style={compactStyles.coatLightbox} onPress={closeActiveCoatLightbox}>
            <View style={compactStyles.coatLightboxCard}>
              {challenge ? <Image source={getChallengeCoatGlowSource(challenge.id)} style={[compactStyles.coatLightboxGlow, { tintColor: getSafeBadgeColors(challenge).glow }]} resizeMode="contain" /> : null}
              <Image source={activeCoatSource} style={compactStyles.coatLightboxImage} resizeMode="contain" />
              <Text style={compactStyles.coatLightboxTitle}>{getSafeBadgeIdentity(challenge).name}</Text>
            </View>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
}

function DetailRow({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "good" }) {
  return (
    <View style={compactStyles.detailRow}>
      <Text style={compactStyles.detailRowLabel}>{label}</Text>
      <Text style={[compactStyles.detailRowValue, tone === "good" && compactStyles.detailRowValueGood]} numberOfLines={2}>{value}</Text>
    </View>
  );
}

function ProofStep({ number, text }: { number: string; text: string }) {
  return (
    <View style={compactStyles.proofStepRow}>
      <Text style={compactStyles.proofStepBadge}>{number}</Text>
      <Text style={compactStyles.proofStepText}>{text}</Text>
    </View>
  );
}


function CompletionCelebrationOverlay({
  unlock,
  challenge,
  onClose,
}: {
  unlock: CompletionCelebrationUnlock | null;
  challenge: MobileChallenge | null;
  onClose: () => void;
}) {
  const celebrationCloseButtonRef = useRef<PressableRef>(null);

  useEffect(() => {
    if (!unlock) return;
    Vibration.vibrate([0, 35, 170, 95]);
  }, [unlock]);

  function focusCelebrationCloseButton() {
    const nodeHandle = findNodeHandle(celebrationCloseButtonRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  if (!unlock) return null;

  const coatSource = challenge ? getChallengeCoatImageSource(challenge) : { uri: absoluteAssetUrl("/badges/v6/proof-loop-test-badge.png") };
  const glowSource = challenge ? getChallengeCoatGlowSource(challenge.id) : null;
  const headline = unlock.mode === "multiplayer" ? "Quest completed in Multiplayer" : "Quest completed";
  const subline = unlock.mode === "multiplayer" ? "Solo Side Quest completion recorded too." : "Coat of Arms unlocked.";

  return (
    <Modal visible transparent animationType="fade" onShow={focusCelebrationCloseButton} onRequestClose={onClose}>
      <View style={compactStyles.celebrationBackdrop} accessibilityViewIsModal onAccessibilityEscape={onClose}>
        <View style={[compactStyles.celebrationGlow, { backgroundColor: colorWithAlpha(unlock.accentColor, 0.18) }]} />
        <View style={compactStyles.celebrationCard} accessibilityLabel={`${headline}. ${unlock.challengeTitle}. ${subline}`}>
          <Text style={compactStyles.celebrationKicker}>{unlock.mode === "multiplayer" ? "Multiplayer proof accepted" : "Proof accepted"}</Text>
          <Text accessibilityRole="header" style={compactStyles.celebrationHeadline}>{headline}</Text>
          <Text style={compactStyles.celebrationSubline}>{subline}</Text>

          <View style={compactStyles.celebrationCoatFrame}>
            {glowSource ? <Image source={glowSource} style={[compactStyles.celebrationCoatGlow, { tintColor: getSafeBadgeColors(challenge).glow ?? unlock.accentColor }]} resizeMode="contain" /> : null}
            <CelebrationParticles accentColor={unlock.accentColor} family={unlock.family} />
            <Image source={coatSource} style={compactStyles.celebrationCoat} resizeMode="contain" />
            <Image source={SQC_COMPLETED_RED_SEAL_ASSET} style={compactStyles.celebrationSeal} resizeMode="contain" />
          </View>

          <Text style={compactStyles.celebrationTitle}>{unlock.challengeTitle}</Text>
          <Text style={compactStyles.celebrationBadge}>Coat of Arms: {unlock.badgeName}</Text>
          <Text style={compactStyles.celebrationFlavor}>{unlock.flavorLine}</Text>
          {unlock.extraCompletedCount ? <Text style={compactStyles.celebrationMeta}>+{unlock.extraCompletedCount} more Side Quest{unlock.extraCompletedCount === 1 ? "" : "s"} completed in this refresh.</Text> : null}


          <Pressable ref={celebrationCloseButtonRef} accessibilityRole="button" accessibilityLabel="Close celebration" style={compactStyles.celebrationCloseButton} onPress={onClose}>
            <MaterialCommunityIcons name="close" size={21} color={colors.paper} />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function CelebrationParticles({ accentColor, family }: { accentColor: string; family: CompletionCelebrationFamily }) {
  const particles = family === "dark" ? ["◆", "✦", "◆", "✧", "◆", "✦"] : family === "absurd" ? ["✹", "✦", "✺", "✧", "✹", "✦"] : ["✦", "✧", "✦", "✧", "✦", "✧"];
  return (
    <View pointerEvents="none" style={compactStyles.celebrationParticles}>
      {particles.map((particle, index) => (
        <Text key={`${particle}-${index}`} style={[compactStyles.celebrationParticle, celebrationParticlePositions[index] ?? celebrationParticlePositions[0], { color: colorWithAlpha(accentColor, index % 2 ? 0.72 : 0.95) }]}>{particle}</Text>
      ))}
    </View>
  );
}

function getCompletedQuestIdSet(account: MobileAccountState) {
  return new Set(account.completedQuests.map((quest) => quest.id));
}

function getCelebrationFamily(challenge: MobileChallenge | null): CompletionCelebrationFamily {
  const text = `${challenge?.id ?? ""} ${challenge?.category ?? ""} ${challenge?.difficulty ?? ""} ${challenge?.flavor ?? ""}`.toLowerCase();
  if (text.includes("absurd") || text.includes("blunder") || text.includes("goblin") || text.includes("picnic")) return "absurd";
  if (text.includes("brutal") || text.includes("king walk") || text.includes("dark")) return "dark";
  if (text.includes("precision") || text.includes("bishop") || text.includes("queen")) return "surgical";
  if (text.includes("mythic") || text.includes("legend")) return "mythic";
  return "triumphant";
}

function getCelebrationFlavorLine(challenge: MobileChallenge | null) {
  if (!challenge) return "The heralds have recorded this one.";
  if (getSafeBadgeIdentity(challenge).unlockCopy) return getSafeBadgeIdentity(challenge).unlockCopy;
  return challenge.flavor || challenge.proofCallout || "The heralds have recorded this one.";
}

const celebrationParticlePositions = [
   { top: 10, left: 22, transform: [{ rotate: "-18deg" }] },
  { top: 24, right: 28, transform: [{ rotate: "16deg" }] },
  { bottom: 32, left: 18, transform: [{ rotate: "12deg" }] },
  { bottom: 18, right: 24, transform: [{ rotate: "-14deg" }] },
  { top: 76, left: 2, transform: [{ rotate: "24deg" }] },
  { top: 82, right: 4, transform: [{ rotate: "-24deg" }] },
] as const;

function waitMs(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const ENGLISH_DATE_LOCALE = "en-US";

function formatRelativeDateTime(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  const today = new Date();
  const dateKey = date.toDateString();
  const todayKey = today.toDateString();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const prefix = dateKey === todayKey ? "Today" : dateKey === yesterday.toDateString() ? "Yesterday" : date.toLocaleDateString(ENGLISH_DATE_LOCALE, { month: "short", day: "numeric" });
  return `${prefix} · ${date.toLocaleTimeString(ENGLISH_DATE_LOCALE, { hour: "2-digit", minute: "2-digit", hour12: false })}`;
}

function formatLatestCheckTime(value: string | null | undefined): string {
  return formatRelativeDateTime(value, "not yet");
}

function formatAccountDate(value: string | null | undefined): string {
  if (!value) return "not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "not available";
  return date.toLocaleString(ENGLISH_DATE_LOCALE, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
}

function formatAccountRecentActivity(value: string | null | undefined): string {
  if (!value) return "recently";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "recently";
  const deltaMs = Date.now() - date.getTime();
  if (deltaMs < 0 || deltaMs < 10 * 60 * 1000) return "just now";
  if (deltaMs < 60 * 60 * 1000) return `${Math.max(1, Math.round(deltaMs / 60000))} min ago`;
  return formatAccountDate(value);
}

function formatRatingSnapshotDate(value: string | null | undefined): string {
  if (!value) return "after refresh";
  return formatAccountRecentActivity(value);
}

function formatQuestPickedDate(value: string | null | undefined): string {
  return formatRelativeDateTime(value, "not recorded");
}

function normalizeCheckHeadline(headline: string): string {
  return headline
    .replace(/^latest\s+/i, "")
    .replace(/^proof\s+/i, "")
    .trim()
    .toLowerCase();
}

function AccountIdentityLine({ name, lichessUsername, chessComUsername }: { name: string; lichessUsername: string | null; chessComUsername: string | null }) {
  return (
    <View style={compactStyles.identityLine} accessibilityLabel={`Signed in as ${name}`}>
      <Text style={compactStyles.identityName} numberOfLines={1}>{name}</Text>
      <View style={compactStyles.identityAccountsLine}>
        {lichessUsername ? (
          <View style={compactStyles.identityAccount}>
            <Text style={[compactStyles.identityPlatform, compactStyles.identityPlatformLichess]}>lichess</Text>
            <Text style={compactStyles.identityUsername} numberOfLines={1} ellipsizeMode="tail">{lichessUsername}</Text>
          </View>
        ) : null}
        {chessComUsername ? (
          <View style={compactStyles.identityAccount}>
            <Text style={[compactStyles.identityPlatform, compactStyles.identityPlatformChessCom]}>chess.com</Text>
            <Text style={compactStyles.identityUsername} numberOfLines={1} ellipsizeMode="tail">{chessComUsername}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function ReadinessChip({ label, value, onAdd }: { label: string; value: string | null; onAdd?: () => void }) {
  const missing = !value;
  const content = (
    <>
      <Text style={compactStyles.readinessLabel}>{label}</Text>
      <Text style={compactStyles.readinessValue} numberOfLines={1}>{value ?? "Add"}</Text>
    </>
  );

  if (missing && onAdd) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`Add ${label} username`} style={[compactStyles.readinessChip, compactStyles.readinessChipMissing]} onPress={onAdd}>
        {content}
      </Pressable>
    );
  }

  return (
    <View style={[compactStyles.readinessChip, missing && compactStyles.readinessChipMissing]}>
      {content}
    </View>
  );
}

function AppSection({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <View style={compactStyles.appSection}>
      <View style={compactStyles.panelHeaderRow}>
        <Text accessibilityRole="header" style={compactStyles.freshSectionTitle}>{title}</Text>
        {action && onAction ? (
          <Pressable accessibilityRole="button" onPress={onAction}>
            <Text style={compactStyles.sectionAction}>{action}</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={compactStyles.appRows}>{children}</View>
    </View>
  );
}

function HomeFeatureCard({
  imageSource,
  glowSource,
  glowColor,
  variant = "coat",
  eyebrow,
  title,
  copy,
  primaryMeta,
  secondaryMeta,
  onPress,
}: {
  imageSource: ImageSourcePropType | null;
  glowSource?: ImageSourcePropType | null;
  glowColor?: string;
  variant?: "coat" | "seal";
  eyebrow: string;
  title: string;
  copy: string;
  primaryMeta: string;
  secondaryMeta: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" style={compactStyles.homeFeatureCard} onPress={onPress}>
      {imageSource ? (
        <View style={compactStyles.homeFeatureImageFrame}>
          {glowSource ? <Image source={glowSource} style={[compactStyles.homeFeatureGlowImage, { tintColor: glowColor ?? colors.gold }]} resizeMode="contain" /> : null}
          <Image source={imageSource} style={variant === "seal" ? compactStyles.homeFeatureSealImage : compactStyles.homeFeatureCoatImage} resizeMode="contain" />
        </View>
      ) : null}
      <View style={compactStyles.homeFeatureCopy}>
        <Text style={compactStyles.homeFeatureEyebrow}>{eyebrow}</Text>
        <Text style={compactStyles.homeFeatureTitle}>{title}</Text>
        <Text style={compactStyles.homeFeatureBody}>{copy}</Text>
        <View style={compactStyles.homeFeatureMetaRow}>
          <Text style={compactStyles.homeFeatureMeta}>{primaryMeta}</Text>
          <Text style={compactStyles.homeFeatureMeta}>{secondaryMeta}</Text>
        </View>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={20} color="rgba(255,247,232,.52)" />
    </Pressable>
  );
}

function AccountHelpSupportSection({ onOpenHelp }: { onOpenHelp: () => void }) {
  return (
    <AppSection title="Help & Support" action="Open" onAction={onOpenHelp}>
      <AppRow title="How Side Quest Chess works" meta="Start here for Side Quests, proof, chess usernames, and Multiplayer." imageSource={SQC_COAT_OF_ARMS_ASSET} onPress={onOpenHelp} />
      <AppRow title="Report a problem" meta="Tell us what you tried, what happened, and where you got stuck." imageSource={SQC_COAT_OF_ARMS_ASSET} onPress={onOpenHelp} />
    </AppSection>
  );
}

const MOBILE_SUPPORT_NOTE_MAX_LENGTH = 900;
const MOBILE_APP_CONFIG = require("./app.json") as { expo?: MobileCandidateConfig };

function getMobileCandidateIdentity() {
  return resolveMobileCandidateIdentity({
    platform: Platform.OS,
    nativeApplicationVersion: Application.nativeApplicationVersion,
    nativeBuildVersion: Application.nativeBuildVersion,
    applicationId: Application.applicationId,
    config: MOBILE_APP_CONFIG.expo ?? {},
  });
}

function buildMobileSupportDiagnostics(signedIn: MobileAccountState | null) {
  const { appVersion, appBuild, applicationId, artifactLabel, releaseCandidate, releaseUrl } = getMobileCandidateIdentity();

  return [
    "Side Quest Chess mobile diagnostics",
    `App version: ${appVersion} (${appBuild})`,
    `Application ID: ${applicationId}`,
    `Release candidate: ${releaseCandidate} ${artifactLabel}`,
    `Release URL: ${releaseUrl ?? "unknown"}`,
    `Platform: ${Platform.OS} ${Platform.Version}`,
    `API base: ${getApiBaseUrl()}`,
    `Account: ${signedIn ? signedIn.profile.displayName ? `signed in as ${signedIn.profile.displayName}` : "signed in" : "not signed in"}`,
    `Lichess: ${signedIn?.chessAccounts.lichessUsername ?? "not connected"}`,
    `Chess.com: ${signedIn?.chessAccounts.chessComUsername ?? "not connected"}`,
    `Active solo quest: ${signedIn?.activeQuest?.title ?? "none"}`,
    `Active multiplayer quests: ${signedIn?.activeGroupQuests.length ?? 0}`,
    `Public hosted multiplayer quests: ${signedIn?.publicUserGroupQuests?.length ?? 0}`,
    `Recorded at: ${new Date().toISOString()}`,
  ].join("\n");
}

function HelpSupportModal({ visible, onClose, signedIn, authBridge, initialMessage = "" }: { visible: boolean; onClose: () => void; signedIn: MobileAccountState | null; authBridge: MobileAuthBridge; initialMessage?: string }) {
  const closeButtonRef = useRef<PressableRef>(null);
  const [supportDraft, setSupportDraft] = useState({ message: initialMessage, includeDiagnostics: false });
  const { message: supportMessage, includeDiagnostics } = supportDraft;
  const supportSubmitInFlight = useRef(false);
  const [localSupportMessages, setLocalSupportMessages] = useState<MobileSupportMessage[]>([]);
  const [submitState, setSubmitState] = useState<{ busy: boolean; message: string | null; error: string | null }>({ busy: false, message: null, error: null });
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const candidateIdentity = getMobileCandidateIdentity();
  const canComposeSupportMessage = canComposeMobileSupportMessage({ isSignedIn: authBridge.isSignedIn, hasSessionTokenGetter: typeof authBridge.getSessionToken === "function" });
  const supportThread = [...(signedIn?.supportMessages ?? []), ...localSupportMessages]
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));

  function focusCloseButton() {
    const nodeHandle = findNodeHandle(closeButtonRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  async function copySupportDetails() {
    await Clipboard.setStringAsync(buildMobileSupportDiagnostics(signedIn));
    Alert.alert("Support details copied", "Paste this into the support form and add what went wrong.");
  }

  async function openSupportEmail() {
    const url = buildMobileSupportEmailUrl();

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Could not open email", "Email sam@crowdler.com for Side Quest Chess support.");
    }
  }

  async function submitSupport() {
    if (supportSubmitInFlight.current) return;
    if (!canComposeSupportMessage) {
      setSubmitState({ busy: false, message: null, error: "Sign in first so the support note can attach to your account." });
      return;
    }

    const submittedDraft = supportDraft;
    const trimmed = submittedDraft.message.trim();
    if (trimmed.length < 3) {
      setSubmitState({ busy: false, message: null, error: "Write a little more so the note is useful." });
      return;
    }

    supportSubmitInFlight.current = true;
    setSubmitState({ busy: true, message: null, error: null });

    try {
      const sessionToken = await authBridge.getSessionToken();
      const message = buildMobileSupportMessage({
        message: trimmed,
        diagnostics: buildMobileSupportDiagnostics(signedIn),
        includeDiagnostics: submittedDraft.includeDiagnostics,
      });
      const result = await submitMobileSupportMessage({ sessionToken, message });
      const receipt = confirmedMobileSupportReceipt(result, message);
      if (!receipt) {
        setSubmitState({ busy: false, message: null, error: MOBILE_SUPPORT_UNCONFIRMED });
        return;
      }
      setLocalSupportMessages((current) => [...current, receipt]);
      setSupportDraft((current) => current.message !== submittedDraft.message ? current : {
        message: "",
        includeDiagnostics: current.includeDiagnostics === submittedDraft.includeDiagnostics ? false : current.includeDiagnostics,
      });
      setSubmitState({ busy: false, message: "Message sent. We’ll reply here in Help & Support if we need more details.", error: null });
    } catch (caught) {
      setSubmitState({ busy: false, message: null, error: caught instanceof MobileSupportRefusal ? caught.message : MOBILE_SUPPORT_UNCONFIRMED });
    } finally {
      supportSubmitInFlight.current = false;
    }
  }

  async function openLegalPage(path: "/privacy" | "/support" | "/terms", label: string) {
    const url = buildMobileUrl(path);

    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      Alert.alert(`Could not open ${label}`, `Open ${url} in your browser.`);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onShow={focusCloseButton} onRequestClose={onClose}>
      <SafeAreaView style={compactStyles.detailScreen} accessibilityViewIsModal onAccessibilityEscape={onClose}>
        <LinearGradient colors={["#352021", "#171011", colors.bg]} style={StyleSheet.absoluteFill} />
        <View style={compactStyles.detailTopBar}>
          <Pressable ref={closeButtonRef} accessibilityRole="button" accessibilityLabel="Close Help and Support" style={compactStyles.detailCloseButton} onPress={onClose}>
            <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
          </Pressable>
        </View>
        <ScrollHintedScrollView contentContainerStyle={[compactStyles.detailContent, compactStyles.detailContentWithBottomSafe]} showsVerticalScrollIndicator={false}>
          <View style={compactStyles.multiplayerDetailHero}>
            <View style={compactStyles.multiplayerRuleQuestCoatWrap}>
              <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.multiplayerRuleQuestCoatGlow} resizeMode="contain" />
              <Image source={SQC_COAT_OF_ARMS_ASSET} style={compactStyles.multiplayerRuleQuestCoat} resizeMode="contain" />
            </View>
            <Text style={compactStyles.multiplayerDetailKicker}>Help & Support</Text>
            <Text accessibilityRole="header" style={compactStyles.detailTitle}>How can we help?</Text>
            <Text style={compactStyles.detailGoal}>New to Side Quest Chess? Start here for Side Quests, proof, chess usernames, and Multiplayer.</Text>
          </View>

          <View style={compactStyles.detailPanelStrong}>
            <Text style={compactStyles.detailPanelTitle}>Quick answers</Text>
            <Text style={compactStyles.detailPanelCopy}>Side Quest Chess checks public Lichess or Chess.com games after you choose a Side Quest or join a Multiplayer Side Quest. If proof looks wrong, wait until the game is fully finished and refresh proof.</Text>
          </View>

          <View style={compactStyles.multiplayerNativeCard}>
            <Pressable accessibilityRole="button" accessibilityLabel={diagnosticsOpen ? "Hide app diagnostics" : "Show app diagnostics"} accessibilityState={{ expanded: diagnosticsOpen }} style={compactStyles.diagnosticsDisclosure} onPress={() => setDiagnosticsOpen((current) => !current)}>
              <View>
                <Text style={compactStyles.multiplayerCardEyebrow}>App diagnostics</Text>
                <Text style={compactStyles.detailPanelCopy}>Only needed if support asks for your build details.</Text>
              </View>
              <MaterialCommunityIcons name={diagnosticsOpen ? "chevron-up" : "chevron-down"} size={22} color={colors.gold} />
            </Pressable>
            {diagnosticsOpen ? (
              <View style={compactStyles.diagnosticsBody}>
                <Text style={compactStyles.detailPanelTitle}>{candidateIdentity.releaseCandidate}</Text>
                <Text style={compactStyles.detailPanelCopy}>App version {candidateIdentity.appVersion} ({candidateIdentity.appBuild}). Application ID {candidateIdentity.applicationId}. {candidateIdentity.artifactLabel}.</Text>
                {candidateIdentity.releaseUrl ? <Text style={compactStyles.detailPanelCopy}>{candidateIdentity.releaseUrl}</Text> : null}
              </View>
            ) : null}
          </View>

          <View style={compactStyles.appRows}>
            <HelpSupportRow title="How Side Quests work" body={HELP_TOPICS.solo.body} />
            <HelpSupportRow title="Why proof may not work yet" body={HELP_TOPICS.proof.body} />
            <HelpSupportRow title="Connecting a chess username" body={HELP_TOPICS.accounts.body} />
            <HelpSupportRow title="Multiplayer Side Quests" body={HELP_TOPICS.multiplayer.body} />
            <HelpSupportRow title="Coat of Arms" body={HELP_TOPICS.coat.body} />
          </View>

          <View style={compactStyles.multiplayerNativeCard}>
            <Text style={compactStyles.multiplayerCardEyebrow}>Legal & privacy</Text>
            <Text style={compactStyles.detailPanelCopy}>Read the Privacy Policy, support notes, or the Terms of Use. Side Quest Chess never asks for your Lichess or Chess.com password. The Privacy Policy explains the account and app data used to provide the service.</Text>
            <View style={styles.buttonRow}>
              <Pressable accessibilityRole="button" accessibilityLabel="Open Side Quest Chess Privacy Policy" style={compactStyles.detailQuietButton} onPress={() => void openLegalPage("/privacy", "Privacy Policy")}>
                <Text style={compactStyles.detailQuietButtonText}>Privacy Policy</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Open Side Quest Chess support and privacy" style={compactStyles.detailQuietButton} onPress={() => void openLegalPage("/support", "support and privacy")}>
                <Text style={compactStyles.detailQuietButtonText}>Support & privacy</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Open Side Quest Chess Terms of Use" style={compactStyles.detailQuietButton} onPress={() => void openLegalPage("/terms", "Terms of Use")}>
                <Text style={compactStyles.detailQuietButtonText}>Terms of Use</Text>
              </Pressable>
            </View>
          </View>

          <View style={compactStyles.multiplayerNativeCard}>
            <Text style={compactStyles.multiplayerCardEyebrow}>Report a problem</Text>
            {canComposeSupportMessage ? (<>
            <Text style={compactStyles.detailPanelCopy}>Something not working? Send a short note with what you tried and what happened. We can reply here if we need more details.</Text>
            <View style={compactStyles.helpSupportThread}>
              <Text style={compactStyles.appRowTitle}>Conversation</Text>
              {supportThread.length ? supportThread.map((entry) => (
                <View key={entry.id} style={[compactStyles.helpSupportMessageBubble, entry.source === "admin" ? compactStyles.helpSupportAdminBubble : null]}>
                  <Text style={compactStyles.helpSupportMessageMeta}>{entry.source === "admin" ? "Side Quest Chess support" : "You"} · {formatAccountDate(entry.at)}</Text>
                  <Text style={compactStyles.helpSupportBody}>{entry.message}</Text>
                </View>
              )) : (
                <Text style={compactStyles.helpSupportBody}>Your messages and replies from Side Quest Chess support will appear here.</Text>
              )}
            </View>
            <View style={styles.inputStack}>
              <Text style={styles.inputLabel}>Message</Text>
              <TextInput
                accessibilityLabel="Support message"
                value={supportMessage}
                multiline
                maxLength={MOBILE_SUPPORT_NOTE_MAX_LENGTH}
                placeholder="What happened"
                placeholderTextColor="rgba(255,247,232,.42)"
                style={[styles.textInput, styles.textAreaInput]}
                onChangeText={(message) => setSupportDraft((current) => ({ ...current, message }))}
              />
            </View>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: includeDiagnostics }}
              accessibilityLabel="Include app diagnostics with support message"
              style={compactStyles.diagnosticsDisclosure}
              onPress={() => setSupportDraft((current) => ({ ...current, includeDiagnostics: !current.includeDiagnostics }))}
            >
              <MaterialCommunityIcons
                name={includeDiagnostics ? "checkbox-marked" : "checkbox-blank-outline"}
                size={24}
                color={colors.gold}
              />
              <View style={{ flex: 1 }}>
                <Text style={compactStyles.appRowTitle}>Include app diagnostics</Text>
                <Text style={compactStyles.detailPanelCopy}>Optional: sends your build, device, connected chess usernames, active quest, and Multiplayer counts with this message.</Text>
              </View>
            </Pressable>
            {submitState.message ? <Text style={compactStyles.inlineSuccess}>{submitState.message}</Text> : null}
            {submitState.error ? <Text style={compactStyles.inlineError}>{submitState.error}</Text> : null}
            <Pressable accessibilityRole="button" accessibilityLabel="Send support message" accessibilityState={{ disabled: submitState.busy }} style={[compactStyles.detailPrimaryButton, submitState.busy ? compactStyles.disabledAction : null]} disabled={submitState.busy} onPress={() => void submitSupport()}>
              <Text style={compactStyles.detailPrimaryButtonText}>{submitState.busy ? "Sending..." : "Send support message"}</Text>
            </Pressable>
            </>) : (<>
              <Text style={compactStyles.detailPanelCopy}>Email Crowdler AB directly for help without signing in. Sign in to send an account-linked note and see replies in the app.</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Email Side Quest Chess support" style={compactStyles.detailPrimaryButton} onPress={() => void openSupportEmail()}>
                <Text style={compactStyles.detailPrimaryButtonText}>Email support</Text>
              </Pressable>
            </>)}
            <Pressable accessibilityRole="button" accessibilityLabel="Copy support details" style={compactStyles.detailPrimaryButton} onPress={() => void copySupportDetails()}>
              <Text style={compactStyles.detailPrimaryButtonText}>Copy support details</Text>
            </Pressable>
          </View>
        </ScrollHintedScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function CommunityMultiplayerReportModal({ visible, quest, authBridge, onClose, onBlocked }: { visible: boolean; quest: MobileGroupQuestSummary | null; authBridge: MobileAuthBridge; onClose: () => void; onBlocked: () => void | Promise<unknown> }) {
  const closeButtonRef = useRef<PressableRef>(null);
  const [reason, setReason] = useState("");
  const [submitState, setSubmitState] = useState<{ busy: boolean; message: string | null; error: string | null }>({ busy: false, message: null, error: null });
  const submitReportRequest = useRef(createMobileCommunityReportSubmitter()).current;
  const submitCreatorReportRequest = useRef(createMobileCommunityCreatorReportSubmitter()).current;
  const reportModalAccessibility = createModalAccessibilityController({
    dismiss: onClose,
    canDismiss: () => !submitState.busy,
    getInitialFocusTarget: () => null,
    findNodeHandle,
    setAccessibilityFocus: AccessibilityInfo.setAccessibilityFocus,
  });

  function focusCloseButton() {
    const nodeHandle = findNodeHandle(closeButtonRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  async function submitReport() {
    if (!quest || submitState.busy) return;
    if (!authBridge.isSignedIn) {
      setSubmitState({ busy: false, message: null, error: "Sign in before reporting Community content." });
      return;
    }

    setSubmitState({ busy: true, message: null, error: null });
    try {
      const submission = await submitReportRequest(async () => ({
        sessionToken: await authBridge.getSessionToken(),
        targetId: quest.id,
        reason,
        clientPlatform: Platform.OS === "ios" ? "ios" : "android",
      }));
      if (submission.kind === "busy") return;
      const result = submission.result;
      setReason("");
      setSubmitState({ busy: false, message: result.message, error: null });
    } catch (caught) {
      setSubmitState({ busy: false, message: null, error: caught instanceof Error ? caught.message : "Could not send the report. Try again." });
    }
  }

  async function reportCreator() {
    if (!quest || submitState.busy) return;
    if (!authBridge.isSignedIn) {
      setSubmitState({ busy: false, message: null, error: "Sign in before reporting a Community creator." });
      return;
    }
    setSubmitState({ busy: true, message: null, error: null });
    try {
      const submission = await submitCreatorReportRequest(async () => ({
        sessionToken: await authBridge.getSessionToken(),
        targetId: quest.id,
        reason,
        clientPlatform: Platform.OS === "ios" ? "ios" : "android",
      }));
      if (submission.kind === "busy") return;
      setReason("");
      setSubmitState({ busy: false, message: submission.result.message, error: null });
    } catch (caught) {
      setSubmitState({ busy: false, message: null, error: caught instanceof Error ? caught.message : "Could not send the creator report. Try again." });
    }
  }

  async function blockCreator() {
    if (!quest || submitState.busy) return;
    setSubmitState({ busy: true, message: null, error: null });
    try {
      const result = await blockMobileCommunityCreator({
        sessionToken: await authBridge.getSessionToken(),
        targetId: quest.id,
        clientPlatform: Platform.OS === "ios" ? "ios" : "android",
      });
      await onBlocked();
      setSubmitState({ busy: false, message: result.message, error: null });
      onClose();
    } catch (caught) {
      setSubmitState({ busy: false, message: null, error: caught instanceof Error ? caught.message : "Could not block this creator. Try again." });
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onShow={focusCloseButton} onRequestClose={reportModalAccessibility.dismiss}>
      <SafeAreaView style={compactStyles.detailScreen} accessibilityViewIsModal onAccessibilityEscape={reportModalAccessibility.dismiss}>
        <LinearGradient colors={["#352021", "#171011", colors.bg]} style={StyleSheet.absoluteFill} />
        <View style={compactStyles.detailTopBar}>
          <Pressable ref={closeButtonRef} accessibilityRole="button" accessibilityLabel="Close Community Multiplayer report" accessibilityState={{ disabled: submitState.busy }} disabled={submitState.busy} style={[compactStyles.detailCloseButton, submitState.busy ? compactStyles.disabledAction : null]} onPress={reportModalAccessibility.dismiss}>
            <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
          </Pressable>
        </View>
        <ScrollHintedScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[compactStyles.detailContent, compactStyles.detailContentWithBottomSafe]} showsVerticalScrollIndicator={false}>
          <View style={compactStyles.multiplayerDetailHero}>
            <Text style={compactStyles.multiplayerDetailKicker}>Community safety</Text>
            <Text accessibilityRole="header" style={compactStyles.detailTitle}>Report this Side Quest</Text>
            <Text style={compactStyles.detailGoal}>{quest ? cleanMultiplayerTitle(quest.title) : "Community Multiplayer Side Quest"}</Text>
          </View>
          <View style={compactStyles.multiplayerNativeCard}>
            <Text style={compactStyles.detailPanelCopy}>The exact Community Multiplayer Side Quest is attached automatically. Describe unsafe, misleading, or inappropriate content without adding private information.</Text>
            <View style={styles.inputStack}>
              <Text style={styles.inputLabel}>Reason</Text>
              <TextInput
                accessibilityLabel="Report reason"
                value={reason}
                multiline
                maxLength={500}
                placeholder="What should the moderation team review?"
                placeholderTextColor="rgba(255,247,232,.42)"
                style={[styles.textInput, styles.textAreaInput]}
                onChangeText={setReason}
              />
            </View>
            {submitState.message ? <Text accessibilityRole="alert" style={compactStyles.inlineSuccess}>{submitState.message}</Text> : null}
            {submitState.error ? <Text accessibilityRole="alert" style={compactStyles.inlineError}>{submitState.error}</Text> : null}
            <Pressable accessibilityRole="button" accessibilityLabel="Send Community Multiplayer report" accessibilityState={{ disabled: submitState.busy }} style={[compactStyles.detailPrimaryButton, submitState.busy ? compactStyles.disabledAction : null]} disabled={submitState.busy} onPress={() => void submitReport()}>
              <Text style={compactStyles.detailPrimaryButtonText}>{submitState.busy ? "Sending..." : "Send report"}</Text>
            </Pressable>
            <Text style={compactStyles.detailPanelCopy}>To report repeated or account-level behavior by the person who created this Side Quest, send a separate creator report. The exact creator is attached by Side Quest Chess.</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Report Community creator" accessibilityState={{ disabled: submitState.busy }} style={[compactStyles.detailSecondaryButton, submitState.busy ? compactStyles.disabledAction : null]} disabled={submitState.busy} onPress={() => void reportCreator()}>
              <Text style={compactStyles.detailSecondaryButtonText}>Report creator</Text>
            </Pressable>
            <Text style={compactStyles.detailPanelCopy}>Blocking hides this creator’s public Community content from your discovery lists. Your report reason is not sent when you block.</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Block Community creator" accessibilityState={{ disabled: submitState.busy }} style={[compactStyles.detailSecondaryButton, submitState.busy ? compactStyles.disabledAction : null]} disabled={submitState.busy} onPress={() => void blockCreator()}>
              <Text style={compactStyles.detailSecondaryButtonText}>Block creator</Text>
            </Pressable>
          </View>
        </ScrollHintedScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function HelpSupportRow({ title, body }: { title: string; body: string }) {
  return (
    <View style={compactStyles.helpSupportRow}>
      <Text style={compactStyles.appRowTitle}>{title}</Text>
      <Text style={compactStyles.helpSupportBody}>{body}</Text>
    </View>
  );
}

function AppRow({
  title,
  meta,
  titleAccessory,
  status,
  statusImageSource,
  sourceBadge,
  imageSource,
  glowSource,
  glowColor,
  variant = "coat",
  blurImage = false,
  dimImage = false,
  overlaySeal = false,
  selected,
  onPress,
}: {
  title: string;
  meta: string;
  titleAccessory?: ReactNode;
  status?: string;
  statusImageSource?: ImageSourcePropType | null;
  sourceBadge?: string | null;
  imageSource?: ImageSourcePropType | null;
  glowSource?: ImageSourcePropType | null;
  glowColor?: string;
  variant?: "coat" | "seal";
  blurImage?: boolean;
  dimImage?: boolean;
  overlaySeal?: boolean;
  selected?: boolean;
  onPress?: () => void;
}) {
  const visibleStatus = status && !["Open", "Proof", "-"].includes(status) ? status : null;
  const statusTone = visibleStatus ? getBrowseStatusTone(visibleStatus) : null;
  const interaction = getAppRowInteraction(onPress);
  const content = (
    <>
      {imageSource ? (
        <View style={compactStyles.rowCoatFrame}>
          {variant === "seal" ? <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.rowSealGlow} resizeMode="contain" /> : null}
          {variant === "coat" && !glowSource ? <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.rowCoatSoftGlow} resizeMode="contain" /> : null}
          {glowSource ? <Image source={glowSource} style={[compactStyles.rowCoatGlowImage, { tintColor: glowColor ?? colors.gold }]} resizeMode="contain" /> : null}
          {overlaySeal ? <View style={compactStyles.rowCompletedSealBackdrop} /> : null}
          <Image
            source={imageSource}
            style={[
              variant === "seal" ? compactStyles.rowSealImage : compactStyles.rowCoatImage,
              dimImage && compactStyles.rowCoatImageDim,
            ]}
            resizeMode="contain"
            blurRadius={blurImage ? 5 : 0}
          />
          {overlaySeal ? <Image source={SQC_COMPLETED_RED_SEAL_ASSET} style={compactStyles.rowCompletedSeal} resizeMode="contain" /> : null}
        </View>
      ) : null}
      <View style={compactStyles.appRowText}>
        {sourceBadge ? <Text style={compactStyles.sourceBadge} numberOfLines={1}>{sourceBadge}</Text> : null}
        <View style={compactStyles.appRowTitleLine}>
          <Text style={compactStyles.appRowTitle} numberOfLines={1}>{title}</Text>
          {titleAccessory}
        </View>
        <Text style={compactStyles.appRowMeta} numberOfLines={2}>{meta}</Text>
      </View>
      {statusImageSource ? <Image source={statusImageSource} style={compactStyles.rowStatusSealImage} resizeMode="contain" /> : visibleStatus ? <Text style={[
        compactStyles.appRowStatus,
        visibleStatus.toLowerCase() === "joined" && compactStyles.appRowStatusJoined,
        statusTone === "green" && compactStyles.appRowStatusGreen,
        statusTone === "gold" && compactStyles.appRowStatusGold,
        statusTone === "orange" && compactStyles.appRowStatusOrange,
        statusTone === "danger" && compactStyles.appRowStatusDanger,
        statusTone === "absurd" && compactStyles.appRowStatusAbsurd,
      ]} numberOfLines={1}>{visibleStatus}</Text> : null}
    </>
  );

  return interaction.interactive ? (
    <Pressable accessibilityRole={interaction.accessibilityRole} accessibilityState={selected === undefined ? undefined : { selected }} style={[compactStyles.appRow, selected && compactStyles.catalogRowSelected]} onPress={interaction.onPress}>
      {content}
    </Pressable>
  ) : (
    <View style={compactStyles.appRow}>{content}</View>
  );
}

function OfficialResultCard({
  quest,
  onPress,
}: {
  quest: MobileGroupQuestSummary;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open official result ${cleanMultiplayerTitle(quest.title)}`}
      style={compactStyles.officialResultCard}
      onPress={onPress}
    >
      <View style={compactStyles.officialResultHeader}>
        <View style={styles.activeMultiplayerSealFrame}>
          <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={styles.activeMultiplayerSealGlow} resizeMode="contain" />
          <Image source={SQC_MULTIPLAYER_SEAL_ASSET} style={styles.activeMultiplayerSeal} resizeMode="contain" />
        </View>
        <View style={compactStyles.officialResultHeaderCopy}>
          <Text style={compactStyles.officialResultTitle} numberOfLines={2}>{cleanMultiplayerTitle(quest.title)}</Text>
          <Text style={compactStyles.officialResultMeta} numberOfLines={2}>{getOfficialResultSummary(quest)}</Text>
        </View>
      </View>
      <View style={compactStyles.officialPodiumList}>
        {getOfficialResultPodiumRows(quest).map(({ placement, row }) => (
          <View key={placement} style={compactStyles.officialPodiumRow}>
            <Image source={getMultiplayerTrophySealSource(placement)} style={compactStyles.officialPodiumSeal} resizeMode="contain" />
            <View style={compactStyles.officialPodiumCopy}>
              <Text style={compactStyles.officialPodiumName} numberOfLines={1}>
                {row?.name ?? `${placement} pending`}
              </Text>
              <Text style={compactStyles.officialPodiumMeta} numberOfLines={1}>
                {row ? `${row.rank} · ${row.progress} · ${row.provider}` : "Waiting for verified finishers"}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

function getMultiplayerTrophySealSource(placement: "Gold" | "Silver" | "Bronze"): ImageSourcePropType {
  if (placement === "Gold") return SQC_GOLD_SEAL_ASSET;
  if (placement === "Silver") return SQC_SILVER_SEAL_ASSET;
  return SQC_BRONZE_SEAL_ASSET;
}

function getMultiplayerQuestCoatSource(_title: string): ImageSourcePropType {
  return SQC_MULTIPLAYER_SEAL_ASSET;
}

function getMultiplayerQuestBrowseRow(
  input: { questId?: string | null; title: string },
  challenges: MobileChallenge[],
  customQuestSummaries: MobileGroupQuestSummary["customQuestSummaries"] = [],
) {
  const lowerTitle = input.title.toLowerCase();
  const challenge = (input.questId ? challenges.find((item) => item.id === input.questId) : null)
    ?? challenges.find((item) => item.title.toLowerCase() === lowerTitle);

  if (challenge) {
    return {
      title: challenge.title,
      meta: challenge.objective,
      status: challenge.difficulty,
      imageSource: getChallengeCoatImageSource(challenge),
      glowSource: getChallengeCoatGlowSource(challenge.id),
      glowColor: getSafeBadgeColors(challenge).glow,
      ruleLines: getOfficialChallengeConditions(challenge),
    };
  }

  const customSummary = (input.questId ? customQuestSummaries?.find((summary) => summary.id === input.questId) : null)
    ?? customQuestSummaries?.find((summary) => summary.title.toLowerCase() === lowerTitle);

  if (customSummary) {
    return {
      title: customSummary.title,
      meta: cleanCustomRuleSummaryText(customSummary.summary),
      status: "Included",
      imageSource: getCustomQuestImageSource(customSummary.badgeImageUrl),
      glowSource: null,
      glowColor: colors.gold,
      ruleLines: [
        cleanCustomRuleSummaryText(customSummary.summary),
        "Complete it during the Multiplayer Side Quest time window.",
        "Use a fresh public Lichess or Chess.com game that satisfies the multiplayer rules.",
      ],
    };
  }

  return {
    title: input.title,
    meta: "This Multiplayer Side Quest includes a Side Quest that the app could not fully map yet.",
    status: "Included",
    imageSource: getMultiplayerQuestCoatSource(input.title),
    glowSource: null,
    glowColor: colors.gold,
    ruleLines: [
      "This Multiplayer Side Quest includes this exact Side Quest title.",
      "Complete it during the Multiplayer Side Quest time window.",
      "Use a fresh public Lichess or Chess.com game that satisfies the multiplayer rules.",
    ],
  };
}

function getOfficialChallengeConditions(challenge: MobileChallenge) {
  return challenge.conditions?.length
    ? challenge.conditions
    : challenge.rules.length
      ? challenge.rules
      : [challenge.instruction, challenge.proofCallout].filter(Boolean);
}

function getMultiplayerQuestChoices(
  challenges: MobileChallenge[],
  customQuests: MobileCustomSideQuest[],
  existingSummaries: MobileGroupQuestSummary["customQuestSummaries"] = [],
  communityQuests: MobileCustomSideQuest[] = [],
) {
  const customById = new Map(customQuests.filter(isCustomQuestPublished).map((quest) => [quest.id, quest]));
  for (const quest of communityQuests.filter(isCustomQuestPublished)) {
    if (!customById.has(quest.id)) {
      customById.set(quest.id, quest);
    }
  }
  for (const summary of existingSummaries ?? []) {
    if (!customById.has(summary.id)) {
      customById.set(summary.id, {
        id: summary.id,
        title: summary.title,
        summary: summary.summary,
        config: "",
        createdAt: "",
        updatedAt: "",
        visibility: "private",
        lifecycle: "published",
        badgeImageUrl: summary.badgeImageUrl ?? null,
      });
    }
  }

  return [
    ...challenges.map((challenge) => ({
      id: challenge.id,
      title: challenge.title,
      meta: challenge.objective,
      status: "Official",
      sourceBadge: "Official",
      source: "official" as MultiplayerQuestChoiceSource,
      imageSource: getChallengeCoatImageSource(challenge),
    })),
    ...Array.from(customById.values()).map((quest) => {
      const ownedByYou = quest.ownedByYou ?? customQuests.some((customQuest) => customQuest.id === quest.id);
      const creator = quest.creatorName && !ownedByYou ? ` by ${quest.creatorName}` : "";
      return {
        id: quest.id,
        title: quest.title,
        meta: `${ownedByYou ? "Custom" : "Community"}${creator} · ${getCustomVisibilityLabel(quest.visibility)} · ${cleanCustomRuleSummaryText(quest.summary)}`,
        status: ownedByYou ? "Custom" : "Community",
        sourceBadge: ownedByYou ? (quest.visibility === "public" ? "Your public" : "Private") : "Community",
        source: "community" as MultiplayerQuestChoiceSource,
        imageSource: getCustomQuestImageSource(quest.badgeImageUrl),
      };
    }),
  ];
}

function isCustomQuestPublished(quest: Pick<MobileCustomSideQuest, "lifecycle">) {
  return (quest.lifecycle ?? "published") === "published";
}

function getCustomVisibilityLabel(visibility?: "private" | "public") {
  return visibility === "public" ? "Public" : "Private to you";
}

function getCustomLifecycleStatus(quest: Pick<CustomLibraryQuest, "id" | "lifecycle">, activeId?: string | null, completed = false) {
  const lifecycle = quest.lifecycle ?? "published";
  if (lifecycle === "draft") return "Draft";
  if (lifecycle === "archived") return "Archived";
  if (quest.id === activeId) return "Active";
  return completed ? "Completed" : "Ready";
}

function getCustomLibraryMeta(quest: Pick<CustomLibraryQuest, "summary" | "visibility" | "lifecycle">) {
  return [quest.lifecycle === "draft" ? "Draft" : quest.lifecycle === "archived" ? "Archived" : "Saved", getCustomVisibilityLabel(quest.visibility), cleanCustomRuleSummaryText(quest.summary)].filter(Boolean).join(" · ");
}

function getCustomVisibilityTitle(visibility?: "private" | "public") {
  return visibility === "public" ? "Public Side Quest" : "Private Side Quest";
}

function getCustomVisibilityExplanation(visibility?: "private" | "public") {
  if (visibility === "public") {
    return "Other players can discover and play this Side Quest when it is shared.";
  }

  return "Only you can find and manage this Side Quest.";
}

function getCustomStateSavedMessage(name: string, next: { lifecycle?: "draft" | "published" | "archived"; visibility?: "private" | "public" }) {
  if (next.lifecycle === "archived") return `${name} is archived and no longer playable.`;
  if (next.visibility === "public") return `${name} is public/shareable. Other players may see its title, goal, and Coat of Arms when it is shared.`;
  if (next.visibility === "private") return `${name} is private. Only you can manage it, but you can still use it in Multiplayer Side Quests you host.`;
  return `${name} is published and ready to play.`;
}

const CUSTOM_SIDE_QUEST_SINGLE_CREST_PATH = "/badges/custom/community/community-coat-01.png";

function getCustomStatsLine(stats?: MobileCustomSideQuest["stats"]) {
  if (!stats) return "No plays yet.";
  const plays = stats.soloAttempts + stats.multiplayerLineups;
  const completions = stats.soloCompletions + stats.multiplayerFulfillments;
  if (!plays && !completions) return "No plays yet.";
  return `${plays} ${plays === 1 ? "play" : "plays"} · ${completions} ${completions === 1 ? "completion" : "completions"}`;
}

function getLikeSummaryLine(likeSummary?: { count: number; likedByViewer: boolean }) {
  const count = likeSummary?.count ?? 0;
  return `${likeSummary?.likedByViewer ? "Liked by you · " : ""}${count} like${count === 1 ? "" : "s"}`;
}

function getLikeCount(likeSummary?: { count: number; likedByViewer: boolean }) {
  return likeSummary?.count ?? 0;
}

function getOfficialChallengeLikeSummary(account: MobileAccountResponse | null, challengeId: string) {
  return isAuthenticatedAccount(account) ? account.officialSideQuestLikes?.[challengeId] ?? { count: 0, likedByViewer: false } : { count: 0, likedByViewer: false };
}

function MobileLikePill({ likeSummary, onPress, label, busy = false }: { likeSummary?: { count: number; likedByViewer: boolean }; onPress: () => void; label: string; busy?: boolean }) {
  const liked = Boolean(likeSummary?.likedByViewer);
  const count = getLikeCount(likeSummary);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${liked ? "Unlike" : "Like"} ${label}. ${count} like${count === 1 ? "" : "s"}.`} accessibilityState={{ selected: liked, disabled: busy }} disabled={busy} style={[compactStyles.likePill, liked && compactStyles.likePillLiked, busy && compactStyles.likePillBusy]} onPress={(event) => { event.stopPropagation(); onPress(); }} hitSlop={8}>
      <MaterialCommunityIcons name={liked ? "thumb-up" : "thumb-up-outline"} size={15} color={liked ? colors.green : "rgba(255,247,232,.78)"} />
      <Text style={[compactStyles.likePillCount, liked && compactStyles.likePillCountLiked]}>{count}</Text>
    </Pressable>
  );
}

function MobileInlineLikeTitle({
  title,
  textStyle,
  likeSummary,
  onPress,
  label,
  busy = false,
  iconSize = 17,
}: {
  title: string;
  textStyle: StyleProp<TextStyle>;
  likeSummary?: { count: number; likedByViewer: boolean };
  onPress?: () => void;
  label: string;
  busy?: boolean;
  iconSize?: number;
}) {
  const liked = Boolean(likeSummary?.likedByViewer);
  const count = getLikeCount(likeSummary);
  const disabled = busy || !onPress;
  const color = liked ? colors.green : "rgba(255,247,232,.78)";
  const countFontSize = Math.max(10, Math.round(iconSize * .68));
  const likeLineHeight = Math.max(13, iconSize + 2);

  return (
    <Text accessibilityRole="header" style={textStyle}>
      {title}
      <Text
        accessibilityRole="button"
        accessibilityLabel={`${liked ? "Unlike" : "Like"} ${label}. ${count} like${count === 1 ? "" : "s"}.`}
        accessibilityState={{ selected: liked, disabled }}
        suppressHighlighting
        style={[
          compactStyles.inlineLikeText,
          { color, fontSize: countFontSize, lineHeight: likeLineHeight },
          liked && compactStyles.inlineLikeTextLiked,
          busy && compactStyles.likePillBusy,
        ]}
        onPress={onPress ? (event) => {
          event.stopPropagation();
          if (!busy) onPress();
        } : undefined}
      >
        {"  "}
        <MaterialCommunityIcons name={liked ? "thumb-up" : "thumb-up-outline"} size={iconSize} color={color} />
        {` ${count}`}
      </Text>
    </Text>
  );
}

function getCustomQuestPopularity(stats?: MobileCustomSideQuest["stats"]) {
  if (!stats) return 0;
  return stats.soloSelections + stats.soloCompletions * 3 + stats.multiplayerLineups * 2 + stats.multiplayerFulfillments * 4;
}

function getCustomQuestUpdatedMs(quest: Pick<CustomLibraryQuest, "updatedAt" | "createdAt">) {
  const value = quest.updatedAt ?? quest.createdAt;
  const parsed = value ? Date.parse(value) : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

function customQuestMatchesSearch(quest: Pick<CustomLibraryQuest, "name" | "summary">, search: string) {
  const needle = search.trim().toLowerCase();
  if (!needle) return true;
  return `${quest.name} ${quest.summary}`.toLowerCase().includes(needle);
}

function multiplayerQuestMatchesSearch(quest: MobileGroupQuestSummary, search: string) {
  const needle = search.trim().toLowerCase();
  if (!needle) return true;
  return [quest.title, quest.hostName, quest.copy, quest.providerLabel, ...(quest.questTitles ?? []), ...(quest.customQuestSummaries?.map((item) => `${item.title} ${item.summary}`) ?? []), ...Object.values(quest.rules ?? {})]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(needle);
}

function getMultiplayerCommunitySortTime(quest: MobileGroupQuestSummary, sort: MultiplayerCommunitySort) {
  const raw = sort === "closing" ? quest.endAt : quest.startAt ?? quest.endAt;
  const parsed = raw ? Date.parse(raw) : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

function getCustomQuestImageSource(badgeImageUrl?: string | null): ImageSourcePropType {
  const badgePath = getSingleCustomQuestBadgePath(badgeImageUrl);
  return { uri: absoluteAssetUrl(badgePath) };
}

function getSingleCustomQuestBadgePath(badgeImageUrl?: string | null) {
  if (!badgeImageUrl) return CUSTOM_SIDE_QUEST_SINGLE_CREST_PATH;
  return badgeImageUrl;
}

function getActiveMultiplayerQuestsForAccount(account: MobileAccountState): MobileGroupQuestSummary[] {
  const activeAccountQuests = account.activeGroupQuests.filter((quest) => quest.status !== "Finished");
  const joinedPublicQuests = [
    ...(account.officialPublicGroupQuests ?? []),
    ...(account.publicUserGroupQuests ?? []),
  ].filter((quest) => (quest.joinState === "Joined" || quest.isOwner) && quest.status !== "Finished");

  return [...activeAccountQuests, ...joinedPublicQuests]
    .filter((quest, index, all) => all.findIndex((entry) => entry.id === quest.id) === index)
    .sort((a, b) => {
      const bTime = Date.parse(b.startAt ?? b.endAt ?? "");
      const aTime = Date.parse(a.startAt ?? a.endAt ?? "");
      return (Number.isFinite(bTime) ? bTime : 0) - (Number.isFinite(aTime) ? aTime : 0);
    });
}

function getJoinedMultiplayerListStatus(quest: MobileGroupQuestSummary) {
  return quest.isOwner ? "Hosting" : "Joined";
}

function getJoinedMultiplayerListMeta(quest: MobileGroupQuestSummary) {
  return quest.official
    ? [quest.isOwner ? "You host" : null, "Official", quest.copy].filter(Boolean).join(" · ")
    : [quest.isOwner ? "You host" : null, "Community public", quest.copy].filter(Boolean).join(" · ");
}

function getOfficialMultiplayerListStatus(
  quest: NonNullable<MobileAccountState["officialPublicGroupQuests"]>[number],
) {
  return quest.joinState === "Joined" ? "Joined" : "Not joined";
}

function getOfficialMultiplayerListMeta(
  quest: NonNullable<MobileAccountState["officialPublicGroupQuests"]>[number],
  signedOut = false,
) {
  const joined = quest.joinState === "Joined";
  const lane = quest.official || quest.id.startsWith("official-") ? "Official" : "Community public";
  return [lane, signedOut ? null : joined ? "You joined" : "Not joined", quest.copy].filter(Boolean).join(" · ");
}

const officialPodiumPlacements = ["Gold", "Silver", "Bronze"] as const;

function getOfficialResultSummary(quest: MobileGroupQuestSummary) {
  const winner = quest.leaderboardRows?.[0]?.name;
  return [
    "Final",
    quest.playersLabel ?? "Players pending",
    winner ? `Winner: ${winner}` : "Podium pending",
  ].join(" · ");
}

function getOfficialResultPodiumRows(quest: MobileGroupQuestSummary) {
  return officialPodiumPlacements.map((placement, index) => ({
    placement,
    row: quest.leaderboardRows?.[index] ?? null,
  }));
}

function parseRankNumber(value?: string | null) {
  const match = value?.match(/#?(\d+)/);
  return match ? Number(match[1]) : null;
}

function getMultiplayerFinalSeal(rank: number | null): ImageSourcePropType | null {
  if (rank === 1) return SQC_GOLD_SEAL_ASSET;
  if (rank === 2) return SQC_SILVER_SEAL_ASSET;
  if (rank === 3) return SQC_BRONZE_SEAL_ASSET;
  return null;
}

function getMultiplayerFinalResultTitle(rank: number | null) {
  if (rank === 1) return "Winner · gold heraldic seal.";
  if (rank === 2) return "Second place · silver heraldic seal.";
  if (rank === 3) return "Third place · bronze heraldic seal.";
  if (rank && rank > 3) return `Finished #${rank}.`;
  return "Final placement recorded.";
}

function getMultiplayerFinalModeLabel(rows: MobileGroupQuestParticipantRow[], questCount: number) {
  const total = Math.max(questCount, 1);
  const leaderProgress = rows[0]?.progress ?? "";
  return leaderProgress === `${total}/${total}` ? "first to complete" : "deadline points";
}

function formatGroupQuestDate(value?: string | null) {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function dateFromGroupQuestValue(value?: string | null, fallback: Date = new Date()) {
  if (!value) return new Date(fallback.getTime());
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date(fallback.getTime()) : date;
}

function addGroupQuestDays(value: Date, days: number) {
  const next = new Date(value.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

function addGroupQuestMinutes(value: Date, minutes: number) {
  return new Date(value.getTime() + minutes * 60 * 1000);
}

function setGroupQuestDuration(startAt: Date, days: number) {
  return addGroupQuestDays(startAt, days);
}

function formatGroupQuestControlDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(value);
}

function formatGroupQuestControlTime(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

function GroupQuestDateTimeControl({
  label,
  value,
  onChange,
  helper,
}: {
  label: string;
  value: Date;
  onChange: (next: Date) => void;
  helper?: string;
}) {
  const [pickerTarget, setPickerTarget] = useState<NativeDateTimePickerTarget>(null);
  const [pickerModalVisible, setPickerModalVisible] = useState(false);
  const [pickerModalSessionId, setPickerModalSessionId] = useState<number | null>(null);
  const dateButtonRef = useRef<PressableRef>(null);
  const timeButtonRef = useRef<PressableRef>(null);
  const pickerDoneButtonRef = useRef<PressableRef>(null);
  const [pickerModalSession] = useState(() =>
    createDateTimePickerModalSessionController<Exclude<NativeDateTimePickerTarget, null>, PressableRef | null>({
      show: (target, sessionId) => {
        setPickerTarget(target);
        setPickerModalSessionId(sessionId);
        setPickerModalVisible(true);
      },
      hide: () => setPickerModalVisible(false),
      clear: () => {
        setPickerTarget(null);
        setPickerModalSessionId(null);
      },
      focus: (trigger) => {
        const nodeHandle = findNodeHandle(trigger);
        if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
      },
    }),
  );

  function openNativePicker(target: Exclude<NativeDateTimePickerTarget, null>, trigger: PressableRef | null) {
    if (Platform.OS === "ios") {
      pickerModalSession.open(target, trigger);
      return;
    }
    setPickerTarget(target);
  }

  function focusNativePickerDoneButton() {
    const nodeHandle = findNodeHandle(pickerDoneButtonRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  function restoreNativePickerTriggerFocus(sessionId: number) {
    pickerModalSession.completeDismissal(sessionId);
  }

  function closeNativePicker(sessionId: number) {
    pickerModalSession.requestClose(sessionId);
  }

  const handleNativePickerChange = (sessionId: number | null, event: DateTimePickerEvent, selected?: Date) => {
    handleNativeDateTimePickerChange({
      platform: Platform.OS,
      eventType: event.type,
      selected,
      targetMode: pickerTarget?.mode ?? null,
      value,
      applySelection: applyNativeDateTimeSelection,
      onChange,
      closeIos: () => {
        if (sessionId !== null) closeNativePicker(sessionId);
      },
      clearNonIos: () => {
        setPickerModalVisible(false);
        setPickerTarget(null);
      },
      isIosSessionOpen: () => sessionId !== null && pickerModalSession.isOpen(sessionId),
    });
  };

  return (
    <View style={styles.dateTimeControl}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={styles.dateTimePanel}>
        <View style={styles.dateTimeNativeGrid}>
          <Pressable ref={dateButtonRef} accessibilityRole="button" accessibilityLabel={`Choose ${label} date`} style={styles.dateTimeNativeButton} onPress={() => openNativePicker({ label, mode: "date" }, dateButtonRef.current)}>
            <Text style={styles.dateTimeNativeKicker}>Date</Text>
            <Text style={styles.dateTimeNativeValue}>{formatGroupQuestControlDate(value)}</Text>
          </Pressable>
          <Pressable ref={timeButtonRef} accessibilityRole="button" accessibilityLabel={`Choose ${label} time`} style={styles.dateTimeNativeButton} onPress={() => openNativePicker({ label, mode: "time" }, timeButtonRef.current)}>
            <Text style={styles.dateTimeNativeKicker}>Time</Text>
            <Text style={styles.dateTimeNativeValue}>{formatGroupQuestControlTime(value)}</Text>
          </Pressable>
        </View>
        <Text style={styles.dateTimeNativeHint}>{helper ?? "Tap date or time to choose a value."}</Text>
      </View>
      {pickerTarget ? (
        Platform.OS === "ios" ? (
          pickerModalSessionId !== null ? (
            <Modal key={pickerModalSessionId} visible={pickerModalVisible} transparent animationType="fade" onShow={focusNativePickerDoneButton} onDismiss={() => restoreNativePickerTriggerFocus(pickerModalSessionId)} onRequestClose={() => closeNativePicker(pickerModalSessionId)}>
              <View style={styles.dateTimePickerBackdrop} accessibilityViewIsModal onAccessibilityEscape={() => closeNativePicker(pickerModalSessionId)}>
                <View style={styles.dateTimePickerSurface} accessibilityViewIsModal={Platform.OS === "ios"} onAccessibilityEscape={() => closeNativePicker(pickerModalSessionId)}>
                  <DateTimePicker
                    value={value}
                    mode={pickerTarget.mode}
                    display="spinner"
                    locale="en-US"
                    is24Hour={false}
                    onChange={(event, selected) => handleNativePickerChange(pickerModalSessionId, event, selected)}
                  />
                  <Pressable ref={pickerDoneButtonRef} accessibilityRole="button" accessibilityLabel={`Done choosing ${pickerTarget.label} ${pickerTarget.mode}`} style={styles.dateTimePickerDoneButton} onPress={() => closeNativePicker(pickerModalSessionId)}>
                    <Text style={styles.dateTimePickerDoneText}>Done</Text>
                  </Pressable>
                </View>
              </View>
            </Modal>
          ) : null
        ) : (
          <DateTimePicker
            value={value}
            mode={pickerTarget.mode}
            display="default"
            locale="en-US"
            is24Hour={false}
            onChange={(event, selected) => handleNativePickerChange(null, event, selected)}
          />
        )
      ) : null}
    </View>
  );
}


type NativeDateTimePickerTarget = {
  label: string;
  mode: "date" | "time";
} | null;

function applyNativeDateTimeSelection(current: Date, selected: Date, mode: "date" | "time") {
  const next = new Date(current.getTime());
  if (mode === "date") {
    next.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
  } else {
    next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
  }
  return next;
}

function GroupQuestDurationChips({
  startAt,
  onChangeEndAt,
}: {
  startAt: Date;
  onChangeEndAt: (next: Date) => void;
}) {
  return (
    <View style={styles.durationChipRow} accessibilityLabel="Quick Multiplayer Side Quest duration choices">
      {[
        { label: "24h", days: 1 },
        { label: "3 days", days: 3 },
        { label: "1 week", days: 7 },
        { label: "2 weeks", days: 14 },
      ].map((option) => (
        <Pressable key={option.label} accessibilityRole="button" accessibilityLabel={`Set duration to ${option.label}`} style={styles.dateTimeChip} onPress={() => onChangeEndAt(setGroupQuestDuration(startAt, option.days))}>
          <Text style={styles.dateTimeChipText}>{option.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function defaultGroupQuestEndAtIso(durationDays: number) {
  const end = new Date();
  end.setDate(end.getDate() + Math.max(1, Math.min(30, Math.round(durationDays))));
  end.setHours(23, 59, 0, 0);
  return end.toISOString();
}

function getLeaderboardProgressPercent(verified: string) {
  const match = verified.match(/(\d+)\s*\/\s*(\d+)/);
  if (!match) return 0;
  const done = Number(match[1]);
  const total = Number(match[2]);
  if (!total) return 0;
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
}

function getChallengeCoatGlowSource(challengeId: string): ImageSourcePropType {
  return CHALLENGE_COAT_GLOW_ASSETS[challengeId] ?? SQC_GENERIC_COAT_GLOW_ASSET;
}

function getBrowseStatusTone(status: string): "green" | "gold" | "orange" | "danger" | "absurd" | null {
  if (status === "Admin") return "gold";
  if (status === "Easy") return "green";
  if (status === "Medium") return "gold";
  if (status === "Hard") return "orange";
  if (status === "Brutal") return "danger";
  if (status === "Absurd") return "absurd";
  return null;
}

function getRowImageSource(url: string | null): ImageSourcePropType | null {
  if (!url) return null;
  const badgePath = getSingleCustomQuestBadgePath(url);
  return { uri: absoluteAssetUrl(badgePath) };
}

function FeedSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={compactStyles.feedSection}>
      <Text style={compactStyles.feedSectionTitle}>{title}</Text>
      <View style={compactStyles.feedRows}>{children}</View>
    </View>
  );
}

function FeedRow({ title, status, meta, onPress }: { title: string; status: string; meta: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" style={compactStyles.feedRow} onPress={onPress}>
      <View style={compactStyles.feedRowCopy}>
        <Text style={compactStyles.feedRowTitle} numberOfLines={1}>{title}</Text>
        <Text style={compactStyles.feedRowMeta} numberOfLines={1}>{meta}</Text>
      </View>
      <Text style={compactStyles.feedRowStatus} numberOfLines={1}>{status}</Text>
    </Pressable>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={compactStyles.miniStat}>
      <Text style={compactStyles.miniStatValue}>{value}</Text>
      <Text style={compactStyles.miniStatLabel}>{label}</Text>
    </View>
  );
}

function TableRow({ label, title, state, proof, onPress }: { label: string; title: string; state: string; proof: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" style={compactStyles.tableRow} onPress={onPress}>
      <View style={compactStyles.tableNameCell}>
        <Text style={compactStyles.tableRowLabel}>{label}</Text>
        <Text style={compactStyles.tableRowTitle} numberOfLines={1}>{title}</Text>
      </View>
      <Text style={compactStyles.tableCell} numberOfLines={1}>{state}</Text>
      <Text style={compactStyles.tableCell} numberOfLines={1}>{proof}</Text>
    </Pressable>
  );
}

// Text-input events already queued when the save starts must not edit the
// submitted form or its preserved draft while the pending view is displayed.
function useCustomBuilderField<T>(initial: T, phase: { current: "idle" | "pending" | "confirmed" }) {
  const [value, setValue] = useState(initial);
  return [value, (next: T | ((current: T) => T)) => {
    if (phase.current === "idle") setValue(next);
  }] as const;
}

// The overview is not another action form. Only Open details
// enters the established guest/account/custom/current/completed detail routes.
function QuestCatalogPreview({ title, imageSource, status, description, conditions, conditionLabel, creator, onOpen }: {
  title: string;
  imageSource: ImageSourcePropType;
  status: string;
  description: string;
  conditions: string[];
  conditionLabel: string;
  creator?: string | null;
  onOpen: () => void;
}) {
  return (
    <View style={compactStyles.catalogPreviewCard}>
      <View style={compactStyles.catalogPreviewHero}>
        <Image source={imageSource} style={compactStyles.catalogPreviewCoat} resizeMode="contain" />
        <Text style={compactStyles.sectionAction}>{status}</Text>
        <Text accessibilityRole="header" style={compactStyles.catalogPreviewTitle}>{title}</Text>
        {creator ? <Text style={compactStyles.communityEmptyCopy}>By {creator}</Text> : null}
      </View>
      <Text style={compactStyles.catalogPreviewDescription}>{description}</Text>
      <Text accessibilityRole="header" style={compactStyles.catalogPreviewHeading}>{conditionLabel}</Text>
      <View style={compactStyles.appRows}>
        {conditions.map((condition, index) => (
          <View key={index} style={compactStyles.conditionCompactRow}>
            <View style={compactStyles.conditionCompactMainRow}>
              <View style={compactStyles.conditionCompactIndexPill}>
                <Text style={compactStyles.conditionCompactIndex}>{index + 1}</Text>
              </View>
              <View style={compactStyles.conditionCompactCopy}>
                <Text style={compactStyles.conditionCompactMeta}>{condition}</Text>
              </View>
            </View>
          </View>
        ))}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Open details for ${title}`} style={compactStyles.detailPrimaryButton} onPress={onOpen}>
        <Text style={compactStyles.detailPrimaryButtonText}>Open details</Text>
      </Pressable>
    </View>
  );
}

function useFilteredPageLimit(pageSize: number, filters: readonly (string | boolean | null)[]) {
  const [previousFilters, setPreviousFilters] = useState(filters);
  const [limit, setLimit] = useState(pageSize);
  if (filters.length !== previousFilters.length || filters.some((value, index) => value !== previousFilters[index])) {
    setPreviousFilters(filters);
    setLimit(pageSize);
  }
  return [limit, setLimit] as const;
}

function QuestBoardDashboard({
  bootstrap,
  selectedChallenge,
  pendingSideQuestDetailId,
  pendingCompletedDetailId,
  pendingSideQuestCatalogIntent,
  onConsumePendingQuestOpen,
  account,
  authBridge,
  onSelectChallenge,
  onSelectTab,
  onAccountUpdated,
  onOpenChallengeDetail,
  onOpenMultiplayerCreate,
  onOpenSupport,
  scrollOffsetY,
}: {
  bootstrap: MobileBootstrap;
  selectedChallenge: MobileChallenge;
  pendingSideQuestDetailId: string | null;
  pendingCompletedDetailId: string | null;
  pendingSideQuestCatalogIntent: SideQuestCatalogIntent | null;
  onConsumePendingQuestOpen: () => void;
  account: MobileAccountResponse | null;
  authBridge: MobileAuthBridge;
  onSelectChallenge: (challengeId: string, nextTab?: AppTab) => void;
  onSelectTab: (tab: AppTab) => void;
  onAccountUpdated: AccountUpdatedCallback;
  onOpenChallengeDetail: (challengeId: string) => void;
  onOpenMultiplayerCreate: (questId?: string) => void;
  onOpenSupport: () => void;
  scrollOffsetY: number;
}) {
  const { width: windowWidth, fontScale } = useWindowDimensions();
  const catalogInsets = useSafeAreaInsets();
  const [catalogLayout, setCatalogLayout] = useState({ width: 0, y: 0 });
  const [catalogSplitLayout, setCatalogSplitLayout] = useState({ height: 0, y: 0 });
  const [catalogPreviewHeight, setCatalogPreviewHeight] = useState(0);
  // The actual catalog layout excludes the shell padding and safe area. Clamp
  // to the current window as well so a fold cannot briefly retain stale width.
  const catalogPaneLayout = getQuestCatalogLayout({ contentWidth: Math.min(catalogLayout.width, Math.max(0, windowWidth - catalogInsets.left - catalogInsets.right - MOBILE_CONTENT_HORIZONTAL_PADDING * 2)), fontScale });
  const splitCatalog = catalogPaneLayout.mode === "two-pane";
  const previewOffset = splitCatalog ? questCatalogPreviewOffset({ scrollY: scrollOffsetY, catalogTop: catalogLayout.y + catalogSplitLayout.y, splitHeight: catalogSplitLayout.height, previewHeight: catalogPreviewHeight }) : 0;
  const [catalogSelection, setCatalogSelection] = useState<QuestCatalogSelection | null>(null);
  const detailChallengeId = catalogDetailId(catalogSelection, "official-detail");
  const selectedQuestCloseButtonRef = useRef<PressableRef>(null);
  const completedDetailId = catalogDetailId(catalogSelection, "completed-detail");
  const completedQuestCloseButtonRef = useRef<PressableRef>(null);
  const customBuilderCloseButtonRef = useRef<PressableRef>(null);
  const soloMode = resolveMobileSoloMode({ ...authBridge, accountAuthenticated: isAuthenticatedAccount(account) });
  const signedIn = soloMode === "account" && isAuthenticatedAccount(account) ? account : null;
  const guest = useGuestSolo();
  const completedIds = new Set(signedIn?.progress.completedChallengeIds ?? (soloMode === "guest" ? Object.keys(guest.state.completed) : []));
  const activeId = signedIn ? signedIn.activeQuest && !signedIn.activeQuest.completed ? signedIn.activeQuest.id : null : soloMode === "guest" ? guest.state.active?.challengeId ?? null : null;
  const activeOfficialChallenge = signedIn?.activeQuest?.id ? bootstrap.challenges.find((challenge) => challenge.id === signedIn.activeQuest?.id) ?? null : null;
  const activeCustomQuest = signedIn?.activeQuest?.id ? [...(signedIn.customSideQuests ?? []), ...(signedIn.communitySideQuests ?? [])].find((quest) => quest.id === signedIn.activeQuest?.id) ?? null : null;
  const activeChallenge = activeOfficialChallenge ?? (signedIn?.activeQuest ? buildCustomActiveChallenge(signedIn.activeQuest, activeCustomQuest) : null);
  const activeCoatSource = activeChallenge
    ? getChallengeCoatImageSource(activeChallenge)
    : { uri: absoluteAssetUrl("/badges/v6/proof-loop-test-badge.png") };
  const activeQuestReceipt = signedIn && signedIn.latestReceipt?.challengeId === signedIn.activeQuest?.id ? signedIn.latestReceipt : null;
  const latestCheckText = activeQuestReceipt?.headline ? normalizeCheckHeadline(activeQuestReceipt.headline) : null;
  const latestCheckPassed = Boolean(latestCheckText?.toLowerCase().includes("passed"));
  const canViewCurrentProof = Boolean(signedIn?.activeQuest?.completed || latestCheckPassed);
  const activeQuestGoal = activeChallenge?.objective ?? activeChallenge?.proofCallout ?? "Choose one Side Quest to attempt in your next real chess game.";
  const activeQuestLatestCheck = formatLatestCheckTime(activeQuestReceipt?.checkedAt ?? signedIn?.activeQuest?.verifiedAt);
  const activeQuestPickedLabel = formatQuestPickedDate(signedIn?.activeQuest?.startedAt);
  const activeQuestProofNeeded = activeChallenge?.instruction ?? activeChallenge?.objective ?? activeChallenge?.proofCallout ?? "Play a new public game on your connected chess account that matches this Side Quest.";
  const browseQuests: BrowseQuest[] = [
    ...bootstrap.challenges.map((challenge) => ({ ...challenge, browseKind: "live" as const })),
    ...MOBILE_COMING_SOON_QUESTS.filter(() => false),
  ];
  const sortedQuests = [...browseQuests].sort((a, b) => {
    if (a.browseKind !== b.browseKind) return a.browseKind === "live" ? -1 : 1;

    const difficultyDelta = (DIFFICULTY_RANK[a.difficulty] ?? 99) - (DIFFICULTY_RANK[b.difficulty] ?? 99);
    if (difficultyDelta !== 0) return difficultyDelta;

    const rank = (challenge: BrowseQuest) => {
      if (challenge.browseKind === "coming-soon") return 3;
      if (challenge.id === activeId) return 0;
      if (completedIds.has(challenge.id)) return 2;
      return 1;
    };
    const rankDelta = rank(a) - rank(b);
    if (rankDelta !== 0) return rankDelta;

    if (a.browseKind === "coming-soon" && b.browseKind === "coming-soon") {
      const dateDelta = (a.releaseDate ?? "9999-99-99").localeCompare(b.releaseDate ?? "9999-99-99");
      if (dateDelta !== 0) return dateDelta;
    }
    if (a.reward !== b.reward) return a.reward - b.reward;
    return a.title.localeCompare(b.title);
  });
  const detailChallenge = detailChallengeId ? bootstrap.challenges.find((challenge) => challenge.id === detailChallengeId) ?? null : null;
  const completedQuestRecord = completedDetailId && signedIn ? signedIn.completedQuests.find((quest) => quest.id === completedDetailId) ?? null : null;
  const completedDetailOfficialChallenge = completedDetailId ? bootstrap.challenges.find((challenge) => challenge.id === completedDetailId) ?? null : null;
  const completedDetailCustomQuest = completedDetailId ? [...(signedIn?.customSideQuests ?? []), ...(signedIn?.communitySideQuests ?? [])].find((quest) => quest.id === completedDetailId) ?? null : null;
  const completedDetailChallenge = completedDetailOfficialChallenge ?? (completedQuestRecord ? buildCustomProofChallenge(completedQuestRecord, completedDetailCustomQuest) : null);
  const [customCreateOpen, setCustomCreateOpen] = useState(false);
  const [customSavePending, setCustomSavePending] = useState(false);
  const customSavePhase = useRef<"idle" | "pending" | "confirmed">("idle");
  const [customEditingQuestId, setCustomEditingQuestId] = useState<string | null>(null);
  const customDetailId = catalogDetailId(catalogSelection, "custom-detail");
  const [sideQuestCatalogTab, setSideQuestCatalogTab] = useState<"official" | "community">("official");
  const [communityView, setCommunityView] = useState<CommunityBrowseView>("discover");
  const [communitySearch, setCommunitySearch] = useState("");
  const [communityCreatorFilter, setCommunityCreatorFilter] = useState<string | null>(null);
  const [communityFilter, setCommunityFilter] = useState<CommunityBrowseFilter>("all");
  const [communitySort, setCommunitySort] = useState<CommunityBrowseSort>("popular");
  const [communityBrowseLimit, setCommunityBrowseLimit] = useFilteredPageLimit(10, [
    communitySearch, communityCreatorFilter, communityFilter, communitySort, sideQuestCatalogTab,
  ]);
  const [customLibraryFilter, setCustomLibraryFilter] = useState<CustomLibraryFilter>("all");
  const [customPublishVisibility, setCustomPublishVisibility] = useCustomBuilderField<"private" | "public">("private", customSavePhase);
  const [communityReportOpen, setCommunityReportOpen] = useState(false);
  const [communityReportMessage, setCommunityReportMessage] = useState("");
  const [soloLikeBusyId, setSoloLikeBusyId] = useState<string | null>(null);
  const currentDetailOpen = catalogDetailId(catalogSelection, "current-detail") !== null;
  const [actionState, setActionState] = useState<{ busy: boolean; message: string | null; error: string | null }>({ busy: false, message: null, error: null });
  const [customConditionEditorOpen, setCustomConditionEditorOpen] = useState(false);
  const [customQuestName, setCustomQuestName] = useCustomBuilderField("My custom Side Quest", customSavePhase);
  const [customRuleLogic, setCustomRuleLogic] = useCustomBuilderField<CustomRuleLogic>("all", customSavePhase);
  const [customRulePiece, setCustomRulePiece] = useCustomBuilderField<CustomRulePiece>("queen", customSavePhase);
  const [customRuleOwner, setCustomRuleOwner] = useCustomBuilderField<CustomRuleOwner>("my", customSavePhase);
  const [customRuleCondition, setCustomRuleCondition] = useCustomBuilderField<CustomRuleCondition>("game result", customSavePhase);
  const [customRuleTiming, setCustomRuleTiming] = useCustomBuilderField<CustomRuleTiming>("by move", customSavePhase);
  const [customRuleMoveNumber, setCustomRuleMoveNumber] = useCustomBuilderField("15", customSavePhase);
  const [customRuleQuantifier, setCustomRuleQuantifier] = useCustomBuilderField<CustomRuleQuantifier>("any one", customSavePhase);
  const [customRuleCount, setCustomRuleCount] = useCustomBuilderField(1, customSavePhase);
  const [customRuleIdentity, setCustomRuleIdentity] = useCustomBuilderField("original", customSavePhase);
  const [customRuleTargetSquare, setCustomRuleTargetSquare] = useCustomBuilderField("e4", customSavePhase);
  const [customRuleMoveSequence, setCustomRuleMoveSequence] = useCustomBuilderField("e4 e5 Nf3", customSavePhase);
  const [customRuleOpeningSequence, setCustomRuleOpeningSequence] = useCustomBuilderField("1.e4 e5 2.f4", customSavePhase);
  const [customRuleResult, setCustomRuleResult] = useCustomBuilderField<CustomRuleResult>("win", customSavePhase);
  const [customRuleNegated, setCustomRuleNegated] = useCustomBuilderField(false, customSavePhase);
  const [customRequirements, setCustomRequirements] = useState<CustomRuleRequirement[]>([]);
  const customRequirementIdCounter = useRef(0);
  const [customEditingRequirementId, setCustomEditingRequirementId] = useState<string | null>(null);
  const customConditionStateRef = useRef<CustomConditionState<CustomRuleRequirement>>({ conditions: [], editorOpen: false, editingId: null });
  const { message: customConditionFeedback, setMessage: setCustomConditionFeedback } = useAccessibleActionFeedback();
  const [customConditionFeedbackRevision, setCustomConditionFeedbackRevision] = useState(0);
  const [customDrafts, setCustomDrafts] = useState<CustomLibraryQuest[]>([]);
  const serverCustomDrafts: CustomLibraryQuest[] = isAuthenticatedAccount(account) ? (account.customSideQuests ?? []).map((quest) => ({ id: quest.id, name: quest.title, summary: quest.summary, config: quest.config, visibility: quest.visibility ?? "private", lifecycle: quest.lifecycle ?? "published", createdAt: quest.createdAt, updatedAt: quest.updatedAt, creatorName: quest.creatorName, ownedByYou: quest.ownedByYou, badgeImageUrl: quest.badgeImageUrl ?? null, stats: quest.stats, likeSummary: quest.likeSummary })) : [];
  const bootstrapCommunityQuests: CustomLibraryQuest[] = (bootstrap.communitySideQuests ?? []).map((quest) => ({ id: quest.id, name: quest.title, summary: quest.summary, config: quest.config, visibility: quest.visibility ?? "public", lifecycle: quest.lifecycle ?? "published", createdAt: quest.createdAt, updatedAt: quest.updatedAt, creatorName: quest.creatorName, ownedByYou: false, badgeImageUrl: quest.badgeImageUrl ?? null, stats: quest.stats, likeSummary: quest.likeSummary }));
  const serverCommunityQuests: CustomLibraryQuest[] = isAuthenticatedAccount(account)
    ? (account.communitySideQuests ?? []).map((quest) => ({ id: quest.id, name: quest.title, summary: quest.summary, config: quest.config, visibility: quest.visibility ?? "public", lifecycle: quest.lifecycle ?? "published", createdAt: quest.createdAt, updatedAt: quest.updatedAt, creatorName: quest.creatorName, ownedByYou: quest.ownedByYou, badgeImageUrl: quest.badgeImageUrl ?? null, stats: quest.stats, likeSummary: quest.likeSummary }))
    : bootstrapCommunityQuests;
  const visibleCustomDrafts = serverCustomDrafts.length ? serverCustomDrafts : customDrafts;
  const communityReferenceMs = Date.parse(signedIn?.generatedAt ?? bootstrap.generatedAt);
  const publicCommunityQuests = serverCommunityQuests.filter((quest) => quest.lifecycle === "published" && quest.visibility === "public");
  const communityBrowseQuests = publicCommunityQuests
    .filter((quest) => customQuestMatchesSearch(quest, communitySearch))
    .filter((quest) => !communityCreatorFilter || quest.creatorName === communityCreatorFilter)
    .filter((quest) => {
      if (communityFilter === "popular") return getCustomQuestPopularity(quest.stats) + getLikeCount(quest.likeSummary) * 5 > 0;
      if (communityFilter === "new") return Boolean(communityReferenceMs) && communityReferenceMs - getCustomQuestUpdatedMs(quest) < 1000 * 60 * 60 * 24 * 30;
      if (communityFilter === "completed") return Boolean(signedIn?.completedQuests.some((completedQuest) => completedQuest.id === quest.id));
      return true;
    })
    .sort((a, b) => {
      if (communitySort === "newest") return getCustomQuestUpdatedMs(b) - getCustomQuestUpdatedMs(a);
      if (communitySort === "az") return a.name.localeCompare(b.name);
      if (communitySort === "liked") return getLikeCount(b.likeSummary) - getLikeCount(a.likeSummary) || getCustomQuestUpdatedMs(b) - getCustomQuestUpdatedMs(a);
      const popularDelta = (getCustomQuestPopularity(b.stats) + getLikeCount(b.likeSummary) * 5) - (getCustomQuestPopularity(a.stats) + getLikeCount(a.likeSummary) * 5);
      if (popularDelta !== 0) return popularDelta;
      return getCustomQuestUpdatedMs(b) - getCustomQuestUpdatedMs(a);
    });
  const visibleCommunityBrowseQuests = communityBrowseQuests.slice(0, communityBrowseLimit);
  const hiddenCommunityBrowseCount = Math.max(0, communityBrowseQuests.length - visibleCommunityBrowseQuests.length);
  const filteredCustomDrafts = visibleCustomDrafts
    .filter((quest) => customQuestMatchesSearch(quest, communitySearch))
    .filter((quest) => {
      if (customLibraryFilter === "published") return quest.lifecycle === "published";
      if (customLibraryFilter === "drafts") return quest.lifecycle === "draft";
      if (customLibraryFilter === "public") return quest.visibility === "public";
      if (customLibraryFilter === "archived") return quest.lifecycle === "archived";
      return true;
    })
    .sort((a, b) => getCustomQuestUpdatedMs(b) - getCustomQuestUpdatedMs(a));
  const customDetailDraft = customDetailId ? [...visibleCustomDrafts, ...publicCommunityQuests].find((draft) => draft.id === customDetailId) ?? null : null;
  const customDetailCompletedQuest = customDetailDraft && signedIn ? signedIn.completedQuests.find((quest) => quest.id === customDetailDraft.id) ?? null : null;
  const customDetailLatestReceipt = customDetailDraft && signedIn?.latestReceipt?.challengeId === customDetailDraft.id ? signedIn.latestReceipt : null;
  const customDetailActive = Boolean(customDetailDraft && activeId === customDetailDraft.id);
  const customDetailOwned = Boolean(customDetailDraft && visibleCustomDrafts.some((draft) => draft.id === customDetailDraft.id));
  const currentCustomRequirement = {
    piece: customRulePiece,
    owner: customRuleOwner,
    condition: customRuleCondition,
    timing: customRuleTiming,
    moveNumber: normalizeCustomMoveNumber(customRuleMoveNumber),
    quantifier: customRuleQuantifier,
    count: normalizeCustomRuleCount(customRulePiece, customRuleCount),
    identity: normalizeCustomPieceIdentity(customRulePiece, customRuleIdentity),
    targetSquare: normalizeCustomSquare(customRuleTargetSquare),
    moveSequence: normalizeCustomMoveSequence(customRuleMoveSequence),
    openingSequence: normalizeCustomOpeningSequence(customRuleOpeningSequence),
    result: customRuleResult,
    negated: customRuleNegated,
  };
  const customRuleRequirements = customRequirements.map(({ id: _id, ...requirement }) => requirement);
  const customRuleSummary = customRuleRequirements.length ? buildCustomRuleSetSummary({ logic: customRuleLogic, requirements: customRuleRequirements }) : "Add at least one condition before this Side Quest can be scored.";
  const customRuleConfig = buildCustomPieceRuleConfig({ logic: customRuleLogic, requirements: customRuleRequirements });
  const customBadgePreviewUrl = getCustomCoatPreviewUrl(customRuleRequirements, customQuestName);
  const canPublishCustomQuest = customRequirements.length > 0 || customConditionEditorOpen;
  const customConditionSlotCount = getCustomConditionSlotCount(customRequirements.length, customConditionEditorOpen, customEditingRequirementId);

  // Exactly one chosen item and presentation own all details. Existing modal
  // routes remain independent of width, including when a user folds mid-form.
  function setDetailChallengeId(id: string | null) {
    setCatalogSelection((current) => transitionCatalogDetail(current, "official-detail", id));
  }

  function setCompletedDetailId(id: string | null) {
    setCatalogSelection((current) => transitionCatalogDetail(current, "completed-detail", id));
  }

  function setCustomDetailId(id: string | null) {
    setCatalogSelection((current) => transitionCatalogDetail(current, "custom-detail", id));
  }

  function setCurrentDetailOpen(open: boolean) {
    setCatalogSelection((current) => transitionCatalogDetail(current, "current-detail", open ? activeId : null));
  }

  function applyCustomConditionState(next: CustomConditionState<CustomRuleRequirement>) {
    if (customSavePhase.current !== "idle") return;
    customConditionStateRef.current = next;
    setCustomRequirements([...next.conditions]);
    setCustomConditionEditorOpen(next.editorOpen);
    setCustomEditingRequirementId(next.editingId);
  }

  function closeSelectedQuestDetail() {
    setDetailChallengeId(null);
  }

  function closeCompletedQuestDetail() {
    setCompletedDetailId(null);
  }

  function focusCompletedQuestCloseButton() {
    const nodeHandle = findNodeHandle(completedQuestCloseButtonRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  function focusSelectedQuestCloseButton() {
    const nodeHandle = findNodeHandle(selectedQuestCloseButtonRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  function openCustomEditor(quest?: CustomLibraryQuest | null) {
    if (customSavePhase.current === "pending") return;
    customSavePhase.current = "idle";
    setCustomConditionFeedback(null);
    let nextRequirements: CustomRuleRequirement[] = [];
    if (quest) {
      const parsedRules = parseCustomRuleRequirements(quest.config);
      setCustomEditingQuestId(quest.id);
      setCustomQuestName(quest.name);
      setCustomPublishVisibility(quest.visibility ?? "private");
      setCustomRuleLogic(parsedRules?.logic ?? "all");
      nextRequirements = parsedRules?.requirements ?? [];
    } else {
      setCustomEditingQuestId(null);
      setCustomQuestName("My custom Side Quest");
      setCustomPublishVisibility("private");
      setCustomRuleLogic("all");
    }
    const nextConditionState = { conditions: nextRequirements, editorOpen: false, editingId: null };
    customConditionStateRef.current = nextConditionState;
    setCustomRequirements(nextRequirements);
    setCustomConditionEditorOpen(false);
    setCustomEditingRequirementId(null);
    setCustomCreateOpen(true);
  }

  function loadCustomRequirement(requirement: CustomRuleRequirement) {
    setCustomRulePiece(requirement.piece);
    setCustomRuleOwner(requirement.owner);
    setCustomRuleCondition(requirement.condition);
    setCustomRuleTiming(requirement.timing);
    setCustomRuleMoveNumber(String(requirement.moveNumber));
    setCustomRuleQuantifier(requirement.quantifier);
    setCustomRuleCount(requirement.count);
    setCustomRuleIdentity(requirement.identity);
    setCustomRuleTargetSquare(requirement.targetSquare);
    setCustomRuleMoveSequence(requirement.moveSequence || "e4 e5 Nf3");
    setCustomRuleOpeningSequence(requirement.openingSequence || "1.e4 e5 2.f4");
    setCustomRuleResult(requirement.result || "win");
    setCustomRuleNegated(requirement.negated);
  }

  function openNewCustomRequirement() {
    if (customSavePhase.current !== "idle") return;
    const transition = transitionCustomConditionState(customConditionStateRef.current, { type: "open-new" });
    if (transition.accepted) applyCustomConditionState(transition.state);
  }

  function applyCustomQuestTemplate(template: (typeof CUSTOM_QUEST_TEMPLATES)[number]) {
    if (customSavePhase.current !== "idle") return;
    customRequirementIdCounter.current += 1;
    setCustomQuestName(template.title);
    setCustomRuleCondition(template.condition);
    setCustomRuleResult(template.result);
    setCustomRulePiece(template.piece);
    setCustomRuleOwner("my");
    setCustomRuleNegated(false);
    applyCustomConditionState({ conditions: [{ id: `template-condition-${customRequirementIdCounter.current}`, piece: template.piece, owner: "my", condition: template.condition, timing: "by move", moveNumber: 15, quantifier: "any one", count: 1, identity: "original", targetSquare: "e4", moveSequence: "e4 e5 Nf3", openingSequence: "1.e4 e5 2.f4", result: template.result, negated: false }], editorOpen: false, editingId: null });
  }

  function hasUnsavedCustomBuilderWork() {
    return customQuestName.trim() !== "My custom Side Quest" || customRequirements.length > 0 || customConditionEditorOpen;
  }

  function dismissCustomBuilder() {
    if (customSavePhase.current !== "idle") return;
    setCustomCreateOpen(false);
    setCustomEditingQuestId(null);
    applyCustomConditionState({ ...customConditionStateRef.current, editorOpen: false, editingId: null });
  }

  function closeCustomBuilder() {
    if (customSavePhase.current !== "idle") return;
    const hasUnsavedWork = hasUnsavedCustomBuilderWork();
    if (!hasUnsavedWork) {
      dismissCustomBuilder();
      return;
    }
    Alert.alert("Discard custom Side Quest?", "You have unsaved custom Side Quest changes.", [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: dismissCustomBuilder },
    ]);
  }

  const customBuilderModalAccessibility = {
    dismiss: closeCustomBuilder,
    focusInitial: () => focusModalCloseButton(customBuilderCloseButtonRef.current),
  };

  function leaveCustomBuilder(next: () => void) {
    if (customSavePhase.current !== "idle") return;
    const runNext = () => {
      if (customSavePhase.current !== "idle") return;
      dismissCustomBuilder();
      setTimeout(next, 0);
    };

    if (!hasUnsavedCustomBuilderWork()) {
      runNext();
      return;
    }

    Alert.alert("Discard custom Side Quest?", "You have unsaved custom Side Quest changes.", [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: runNext },
    ]);
  }

  function openCustomLibraryFromBuilder() {
    leaveCustomBuilder(() => {
      setSideQuestCatalogTab("community");
      setCommunityView("mine");
      setCommunitySearch("");
      setCommunityCreatorFilter(null);
      setCustomLibraryFilter("all");
    });
  }

  function openNewCustomBuilderFromMenu() {
    leaveCustomBuilder(() => openCustomEditor(null));
  }

  function editCustomRequirement(requirement: CustomRuleRequirement) {
    loadCustomRequirement(requirement);
    applyCustomConditionState({ ...customConditionStateRef.current, editorOpen: true, editingId: requirement.id });
  }

  function saveCustomRequirement() {
    if (customSavePhase.current !== "idle") return false;
    const currentState = customConditionStateRef.current;
    const validationError = getCustomRequirementValidation(currentCustomRequirement);
    if (validationError) {
      Alert.alert("Condition needs one fix", validationError);
      return false;
    }

    const nextRequirements = getCustomRequirementsIncludingOpenCondition(false);
    if (!nextRequirements) return false;
    const savedConditionFeedback = getCustomConditionSaveFeedback(currentState, nextRequirements);
    if (!savedConditionFeedback) return false;
    applyCustomConditionState({ conditions: nextRequirements, editorOpen: false, editingId: null });
    setCustomConditionFeedback(savedConditionFeedback);
    setCustomConditionFeedbackRevision(getNextCustomConditionFeedbackRevision);
    return true;
  }

  function getCustomRequirementsIncludingOpenCondition(allowInvalidDraft: boolean) {
    const currentState = customConditionStateRef.current;
    if (!currentState.editorOpen) {
      return [...currentState.conditions];
    }

    const validationError = getCustomRequirementValidation(currentCustomRequirement);
    if (validationError && !allowInvalidDraft) {
      Alert.alert("Condition needs one fix", validationError);
      return null;
    }

    const transition = transitionCustomConditionState(customConditionStateRef.current, { type: "save", condition: { id: currentState.editingId ?? `draft-condition-${customRequirementIdCounter.current + 1}`, ...currentCustomRequirement } });
    if (!transition.accepted) {
      Alert.alert("Condition limit reached", "Delete one saved condition before adding another.");
      return null;
    }
    if (!currentState.editingId) customRequirementIdCounter.current += 1;
    return [...transition.state.conditions];
  }

  function duplicateCustomRequirement(requirement: CustomRuleRequirement) {
    if (customSavePhase.current !== "idle") return;
    const currentState = customConditionStateRef.current;
    const duplicatedIndex = currentState.conditions.findIndex((candidate) => candidate.id === requirement.id);
    if (duplicatedIndex < 0) return;
    const duplicate = { ...requirement, id: `draft-condition-${customRequirementIdCounter.current + 1}` };
    const transition = transitionCustomConditionState(customConditionStateRef.current, { type: "duplicate", condition: duplicate });
    if (!transition.accepted) return;
    customRequirementIdCounter.current += 1;
    applyCustomConditionState(transition.state);
    setCustomConditionFeedback(getCustomConditionMutationFeedback("duplicated", duplicatedIndex, transition.state.conditions.length));
    setCustomConditionFeedbackRevision(getNextCustomConditionFeedbackRevision);
  }

  function removeCustomRequirement(requirementId: string) {
    if (customSavePhase.current !== "idle") return;
    const currentState = customConditionStateRef.current;
    const removedIndex = currentState.conditions.findIndex((requirement) => requirement.id === requirementId);
    if (removedIndex < 0) return;
    const nextConditions = currentState.conditions.filter((requirement) => requirement.id !== requirementId);
    applyCustomConditionState({
      conditions: nextConditions,
      editorOpen: currentState.editingId === requirementId ? false : currentState.editorOpen,
      editingId: currentState.editingId === requirementId ? null : currentState.editingId,
    });
    setCustomConditionFeedback(getCustomConditionMutationFeedback("deleted", removedIndex, nextConditions.length));
    setCustomConditionFeedbackRevision(getNextCustomConditionFeedbackRevision);
  }

  async function saveCustomDraft(lifecycle: "draft" | "published" = "published") {
    if (customSavePhase.current !== "idle") return;
    const requirementsForSave = getCustomRequirementsIncludingOpenCondition(lifecycle === "draft");
    if (!requirementsForSave) {
      return;
    }
    if (lifecycle === "published" && !requirementsForSave.length) {
      Alert.alert("Add a condition first", "A custom Side Quest needs at least one saved condition before it can be published.");
      return;
    }
    const name = customQuestName.trim() || "Custom Side Quest";
    const summary = requirementsForSave.length ? buildCustomRuleSetSummary({ logic: customRuleLogic, requirements: requirementsForSave.map(({ id: _id, ...requirement }) => requirement) }) : "Add at least one condition before this Side Quest can be scored.";
    const config = buildCustomPieceRuleConfig({ logic: customRuleLogic, requirements: requirementsForSave.map(({ id: _id, ...requirement }) => requirement) });
    const badgePreviewUrl = getCustomCoatPreviewUrl(requirementsForSave, name);
    if (!authBridge.isSignedIn) {
      customSavePhase.current = "confirmed";
      setCustomDrafts((current) => {
        const now = new Date().toISOString();
        const editingLocalId = customEditingQuestId?.startsWith("local-custom-") ? customEditingQuestId : null;
        const draft: CustomLibraryQuest = { id: editingLocalId ?? `local-custom-${customRequirementIdCounter.current + 1}`, name, summary, config, visibility: lifecycle === "published" ? customPublishVisibility : "private", lifecycle, createdAt: now, updatedAt: now, badgeImageUrl: badgePreviewUrl };
        if (!editingLocalId) customRequirementIdCounter.current += 1;
        if (editingLocalId) return current.map((entry) => entry.id === editingLocalId ? { ...entry, ...draft, createdAt: entry.createdAt ?? now } : entry);
        return [draft, ...current].slice(0, 6);
      });
      Alert.alert(customEditingQuestId ? "Local Side Quest updated" : lifecycle === "draft" ? "Draft saved locally" : "Sign in to launch this Side Quest", customEditingQuestId ? `${name} has the latest rules on this device.` : lifecycle === "draft" ? `${name} is saved as a local draft.` : `${name} is saved locally for now. Sign in to make it pickable and verifiable.`);
      setCustomCreateOpen(false);
      setCustomEditingQuestId(null);
      return;
    }
    customSavePhase.current = "pending";
    setCustomSavePending(true);
    try {
      const sessionToken = await authBridge.getSessionToken();
      const visibility = lifecycle === "published" ? customPublishVisibility : "private";
      const acknowledgement = await saveMobileCustomSideQuest({ sessionToken, id: customEditingQuestId ?? undefined, title: name, summary, config, lifecycle, visibility });
      const savedId = confirmedMobileCustomBuilderSave(acknowledgement, { id: customEditingQuestId, title: name, config, lifecycle, visibility });
      if (!savedId) throw new Error(MOBILE_CUSTOM_BUILDER_UNCONFIRMED);

      // An acknowledged save is not undone by a later account read failure.
      let librarySynced = false;
      try {
        const refreshed = await Promise.resolve(onAccountUpdated());
        librarySynced = Boolean(refreshed?.authenticated && refreshed.customSideQuests?.some((quest) => quest.id === savedId && quest.config === config && quest.lifecycle === lifecycle && quest.visibility === visibility && quest.title === acknowledgement.customQuest?.title));
      } catch { /* The exact save is confirmed; only the account read failed. */ }
      customSavePhase.current = "confirmed";
      setCustomCreateOpen(false);
      setCustomEditingQuestId(null);
      const savedMessage = customEditingQuestId ? `${name} now has the latest name, rules, and visibility.` : lifecycle === "draft" ? `${name} is saved as a private draft. Publish it when the rules are ready.` : visibility === "public" ? `${name} is now public in Community Discover.` : `${name} is ready in your private Side Quest Library.`;
      Alert.alert(customEditingQuestId ? "Custom Side Quest updated" : lifecycle === "draft" ? "Custom Side Quest draft saved" : visibility === "public" ? "Community Side Quest published" : "Custom Side Quest saved", librarySynced ? savedMessage : `${savedMessage} Your library may need another refresh.`);
    } catch (caught) {
      customSavePhase.current = "idle";
      const detail = caught instanceof Error && caught.message !== MOBILE_CUSTOM_BUILDER_UNCONFIRMED ? `${caught.message}\n\n` : "";
      Alert.alert("Save not confirmed", `${detail}${MOBILE_CUSTOM_BUILDER_UNCONFIRMED}`);
    } finally {
      setCustomSavePending(false);
    }
  }

  function openCommunityCreatorShelf(quest: CustomLibraryQuest) {
    if (!quest.creatorName) return;
    setCommunityCreatorFilter(quest.creatorName);
    setCommunityView("discover");
    setSideQuestCatalogTab("community");
    setCustomDetailId(null);
  }

  function showCommunityDiscover() {
    setSideQuestCatalogTab("community");
    if (communityView === "mine") {
      // The private library shares this input but its search does not belong to public discovery.
      setCommunitySearch("");
      setCommunityCreatorFilter(null);
    }
    setCommunityView("discover");
  }

  function openCommunityReport(quest: CustomLibraryQuest) {
    const creatorLine = quest.creatorName ? `Creator: ${quest.creatorName}` : "Creator: unknown";
    setCommunityReportMessage([
      "Report Community Solo Side Quest",
      `Quest: ${quest.name}`,
      `Quest ID: ${quest.id}`,
      creatorLine,
      "Issue: ",
    ].join("\n"));
    setCommunityReportOpen(true);
  }

  async function toggleCommunitySoloLike(quest: CustomLibraryQuest) {
    if (!authBridge.isSignedIn) {
      Alert.alert("Sign in to like Community Side Quests", "Likes are saved to your Side Quest Chess account so each player can like a Side Quest once and unlike it later.");
      return;
    }
    if (soloLikeBusyId === quest.id) return;
    setSoloLikeBusyId(quest.id);
    try {
      const sessionToken = await authBridge.getSessionToken();
      await runMobileCommunityLikeAction({ sessionToken, targetType: "solo", targetId: quest.id, intent: quest.likeSummary?.likedByViewer ? "unlike" : "like" });
      await Promise.resolve(onAccountUpdated());
    } catch (caught) {
      Alert.alert("Could not update like", caught instanceof Error ? caught.message : "Try again in a moment.");
    } finally {
      setSoloLikeBusyId(null);
    }
  }

  async function toggleOfficialSoloLike(challenge: MobileChallenge) {
    if (!authBridge.isSignedIn) {
      Alert.alert("Sign in to like Side Quests", "Likes are saved to your Side Quest Chess account so each player can like a Side Quest once and unlike it later.");
      return;
    }
    if (soloLikeBusyId === challenge.id) return;
    setSoloLikeBusyId(challenge.id);
    try {
      const sessionToken = await authBridge.getSessionToken();
      const likeSummary = getOfficialChallengeLikeSummary(account, challenge.id);
      await runMobileCommunityLikeAction({ sessionToken, targetType: "solo", targetId: challenge.id, intent: likeSummary.likedByViewer ? "unlike" : "like" });
      await Promise.resolve(onAccountUpdated());
    } catch (caught) {
      Alert.alert("Could not update like", caught instanceof Error ? caught.message : "Try again in a moment.");
    } finally {
      setSoloLikeBusyId(null);
    }
  }

  async function runActiveCheck() {
    if (!signedIn?.activeQuest?.id || signedIn.activeQuest.completed) return;
    if (!authBridge.isSignedIn) {
      await Promise.resolve(onAccountUpdated());
      const feedback = { busy: false, message: "Updated account state.", error: null };
      setActionState(feedback);
      return feedback;
    }

    setActionState({ busy: true, message: null, error: null });
    try {
      const sessionToken = await authBridge.getSessionToken();
      const challengeId = signedIn.activeQuest.id;
      const result = await runMobileQuestAction({ sessionToken, action: "check", challengeId });
      const message = await resolveMobileSoloProofFeedback({ acknowledgement: result, challengeId, action: "check", previousReceipt: signedIn.latestReceipt, refreshAccount: onAccountUpdated, formatReceipt: getCheckActionMessage });
      const feedback = { busy: false, message, error: null };
      setActionState(feedback);
      return feedback;
    } catch (caught) {
      const feedback = { busy: false, message: null, error: caught instanceof Error ? caught.message : "Could not check this Side Quest." };
      setActionState(feedback);
      return feedback;
    }
  }

  function openCurrentProof() {
    const completedId = signedIn?.activeQuest?.id;
    if (completedId && signedIn?.completedQuests.some((quest) => quest.id === completedId)) {
      setCurrentDetailOpen(false);
      setCompletedDetailId(completedId);
      return;
    }
    showNativeOnlyNotice("This result is saved. Open it from the completed Side Quest card once account sync finishes.");
  }

  async function startCustomSideQuest(questId: string) {
    if (!authBridge.isSignedIn) {
      Alert.alert("Sign in to start custom Side Quests", "Saved Side Quests can be picked after sign-in.");
      return;
    }
    try {
      const sessionToken = await authBridge.getSessionToken();
      await runMobileQuestAction({ sessionToken, action: "start", challengeId: questId });
      await Promise.resolve(onAccountUpdated());
      onSelectTab("home");
    } catch (caught) {
      Alert.alert("Could not start custom Side Quest", caught instanceof Error ? caught.message : "Try again in a moment.");
    }
  }

  useEffect(() => {
    if (!pendingSideQuestCatalogIntent) return;

    const frame = requestAnimationFrame(() => {
      if (pendingSideQuestCatalogIntent === "my-custom") {
        setSideQuestCatalogTab("community");
        setCommunityView("mine");
        setCommunitySearch("");
        setCommunityCreatorFilter(null);
        setCustomLibraryFilter("all");
      } else if (pendingSideQuestCatalogIntent === "create-custom") {
        setSideQuestCatalogTab("community");
        setCommunityView("mine");
        setCommunitySearch("");
        setCommunityCreatorFilter(null);
        setCustomLibraryFilter("all");
        openCustomEditor(null);
      } else if (pendingSideQuestCatalogIntent === "community-discover") {
        setSideQuestCatalogTab("community");
        setCommunityView("discover");
      } else {
        setSideQuestCatalogTab("official");
      }
      onConsumePendingQuestOpen();
    });

    return () => cancelAnimationFrame(frame);
  }, [onConsumePendingQuestOpen, pendingSideQuestCatalogIntent]);

  useEffect(() => {
    if (!pendingCompletedDetailId && !pendingSideQuestDetailId) return;

    const timer = setTimeout(() => {
      if (pendingCompletedDetailId) {
        setCompletedDetailId(pendingCompletedDetailId);
        setDetailChallengeId(null);
        onConsumePendingQuestOpen();
        return;
      }

      if (pendingSideQuestDetailId) {
        if (signedIn && pendingSideQuestDetailId === activeId) {
          setCurrentDetailOpen(true);
          setDetailChallengeId(null);
          setCompletedDetailId(null);
          onConsumePendingQuestOpen();
          return;
        }
        setDetailChallengeId(pendingSideQuestDetailId);
        setCompletedDetailId(null);
        onConsumePendingQuestOpen();
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [activeId, onConsumePendingQuestOpen, pendingCompletedDetailId, pendingSideQuestDetailId, signedIn]);

  function openOfficialCatalogQuest(challenge: BrowseQuest) {
    if (challenge.browseKind === "coming-soon") {
      Alert.alert(challenge.title, `Coming ${(challenge.releaseDate ? formatComingSoonDate(challenge.releaseDate) : null) ?? "soon"}.`);
      return;
    }
    if (!signedIn) {
      setDetailChallengeId(challenge.id);
      return;
    }
    if (completedIds.has(challenge.id)) {
      setCompletedDetailId(challenge.id);
      return;
    }
    if (challenge.id === activeId) {
      setCurrentDetailOpen(true);
      return;
    }
    onSelectChallenge(challenge.id, "sideQuests");
    setDetailChallengeId(challenge.id);
  }

  function selectOfficialCatalogQuest(challenge: BrowseQuest) {
    if (splitCatalog && challenge.browseKind === "live") {
      setCatalogSelection(previewCatalogQuest("official", challenge.id));
      return;
    }
    openOfficialCatalogQuest(challenge);
  }

  function selectCustomCatalogQuest(source: "community" | "library", quest: CustomLibraryQuest) {
    if (splitCatalog) {
      setCatalogSelection(previewCatalogQuest(source, quest.id));
      return;
    }
    setCustomDetailId(quest.id);
  }

  const previewSource = sideQuestCatalogTab === "official" ? "official" : communityView === "discover" ? "community" : "library";
  const visiblePreviewCustomQuests = previewSource === "community" ? visibleCommunityBrowseQuests : previewSource === "library" ? filteredCustomDrafts : [];
  const previewOfficialId = previewSource === "official" ? catalogPreviewId(catalogSelection, "official", sortedQuests.filter((quest) => quest.browseKind === "live").map((quest) => quest.id)) : null;
  const previewCustomId = previewSource !== "official" ? catalogPreviewId(catalogSelection, previewSource, visiblePreviewCustomQuests.map((quest) => quest.id)) : null;
  const previewOfficial = sortedQuests.find((quest) => quest.id === previewOfficialId) ?? null;
  const previewCustom = visiblePreviewCustomQuests.find((quest) => quest.id === previewCustomId) ?? null;
  const previewCustomRules = previewCustom ? getCustomRuleDetailLines(previewCustom.config, previewCustom.summary) : null;
  const compactPreviewVisible = shouldShowCompactCatalogPreview(splitCatalog, catalogSelection, previewOfficial?.id ?? previewCustom?.id ?? null);

  return (
    <View style={compactStyles.stack} onLayout={(event) => {
      const { width, y } = event.nativeEvent.layout;
      setCatalogLayout((current) => current.width === width && current.y === y ? current : { width, y });
    }}>
      <View style={compactStyles.sideQuestListEmblemWrap}>
        <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.sideQuestListEmblemGlow} resizeMode="contain" />
        <Image source={SQC_COAT_OF_ARMS_ASSET} style={compactStyles.sideQuestListEmblem} resizeMode="contain" />
      </View>
      {soloMode === "pending-auth" || soloMode === "account-unavailable" ? <SoloAccountPendingPanel authPending={soloMode === "pending-auth"} onRetry={onAccountUpdated} onOpenAccount={() => onSelectTab("account")} /> : null}
      <View style={compactStyles.sideQuestBrandTabs} accessibilityRole="radiogroup" accessibilityLabel="Solo Side Quest catalogs">
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: sideQuestCatalogTab === "official" }}
          accessibilityLabel="Show Official Side Quests"
          style={[
            compactStyles.sideQuestBrandTab,
            compactStyles.sideQuestBrandTabOfficial,
            sideQuestCatalogTab === "official" && compactStyles.sideQuestBrandTabOfficialActive,
          ]}
          onPress={() => setSideQuestCatalogTab("official")}
        >
          <Text style={[compactStyles.sideQuestBrandTabText, sideQuestCatalogTab === "official" && compactStyles.sideQuestBrandTabOfficialTextActive]} numberOfLines={2}>Official Side Quests</Text>
        </Pressable>
        <Pressable
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          accessibilityRole="button"
          accessibilityLabel={sideQuestCatalogTab === "official" ? "Switch to Community Side Quests" : "Switch to Official Side Quests"}
          hitSlop={10}
          style={compactStyles.sideQuestBrandTabSwitchButton}
          onPress={() => sideQuestCatalogTab === "official" ? showCommunityDiscover() : setSideQuestCatalogTab("official")}
        >
          <MaterialCommunityIcons name="swap-horizontal-bold" size={19} color="rgba(255,247,232,.82)" />
        </Pressable>
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: sideQuestCatalogTab === "community" }}
          accessibilityLabel="Show Community Side Quests"
          style={[
            compactStyles.sideQuestBrandTab,
            compactStyles.sideQuestBrandTabCommunity,
            sideQuestCatalogTab === "community" && compactStyles.sideQuestBrandTabCommunityActive,
          ]}
          onPress={showCommunityDiscover}
        >
          <Text style={[compactStyles.sideQuestBrandTabText, sideQuestCatalogTab === "community" && compactStyles.sideQuestBrandTabCommunityTextActive]} numberOfLines={2}>Community Side Quests</Text>
        </Pressable>
      </View>

      {sideQuestCatalogTab === "community" ? (
        <View style={compactStyles.communityEmptyPanel}>
          <Text accessibilityRole="header" style={compactStyles.communityEmptyTitle}>Community Side Quests</Text>
          <Text style={compactStyles.communityEmptyCopy}>These are Side Quests created by the Side Quest Chess community.</Text>
        </View>
      ) : null}

      <View style={splitCatalog ? compactStyles.catalogSplit : undefined} onLayout={(event) => {
        const { height, y } = event.nativeEvent.layout;
        setCatalogSplitLayout((current) => current.height === height && current.y === y ? current : { height, y });
      }}>
      <View
        style={[splitCatalog ? [compactStyles.catalogListColumn, { width: catalogPaneLayout.listWidth }] : undefined, compactPreviewVisible && compactStyles.catalogListHidden]}
        accessibilityElementsHidden={compactPreviewVisible}
        importantForAccessibility={compactPreviewVisible ? "no-hide-descendants" : "auto"}
      >
      {sideQuestCatalogTab === "official" ? (
        <View style={compactStyles.appSection}>
          <View style={compactStyles.panelHeaderRow}>
            <Text accessibilityRole="header" style={compactStyles.freshSectionTitle}>Official Side Quests</Text>
            <Text style={compactStyles.sectionAction}>{sortedQuests.length} official</Text>
          </View>
          <View style={compactStyles.sideQuestCatalogRows}>
            {sortedQuests.map((challenge) => {
            const comingSoon = challenge.browseKind === "coming-soon";
            const active = challenge.id === activeId;
            const completed = !comingSoon && completedIds.has(challenge.id);
            const comingSoonDate = challenge.releaseDate ? formatComingSoonDate(challenge.releaseDate) : null;
            return (
              <AppRow
                key={challenge.id}
                title={challenge.title}
                titleAccessory={!comingSoon ? <MobileLikePill likeSummary={getOfficialChallengeLikeSummary(account, challenge.id)} label={challenge.title} busy={soloLikeBusyId === challenge.id} onPress={() => void toggleOfficialSoloLike(challenge)} /> : undefined}
                meta={comingSoon ? `Coming ${comingSoonDate ?? "soon"} · ${challenge.objective}` : challenge.objective}
                status={comingSoon ? `Coming ${comingSoonDate ?? "soon"}` : active ? "Active" : completed ? "Completed" : challenge.difficulty}
                imageSource={getChallengeCoatImageSource(challenge)}
                glowSource={getChallengeCoatGlowSource(challenge.id)}
                glowColor={getSafeBadgeColors(challenge).glow}
                blurImage={comingSoon}
                dimImage={comingSoon}
                overlaySeal={completed}
                selected={splitCatalog ? previewOfficialId === challenge.id : undefined}
                onPress={() => selectOfficialCatalogQuest(challenge)}
              />
            );
            })}
          </View>
        </View>
      ) : (
        <>
          {communityView === "discover" ? (
            <View style={compactStyles.appSection}>
              <View style={compactStyles.panelHeaderRow}>
                <Text accessibilityRole="header" style={compactStyles.freshSectionTitle}>Community Side Quests</Text>
                <Text style={compactStyles.sectionAction}>{publicCommunityQuests.length ? `${communityBrowseQuests.length}/${publicCommunityQuests.length}` : "0 public"}</Text>
              </View>
              {publicCommunityQuests.length || communitySearch || communityCreatorFilter ? (
                <View style={compactStyles.communityBrowsePanel}>
                  {communityCreatorFilter ? (
                    <View style={compactStyles.communityEmptyPanel}>
                      <Text accessibilityRole="header" style={compactStyles.communityEmptyTitle}>Creator shelf: {communityCreatorFilter}</Text>
                      <Text style={compactStyles.communityEmptyCopy}>Showing public Community Side Quests from this creator.</Text>
                      <Pressable accessibilityRole="button" accessibilityLabel="Show all Community Side Quest creators" style={compactStyles.secondaryAction} onPress={() => setCommunityCreatorFilter(null)}>
                        <Text style={compactStyles.secondaryActionText}>Show all creators</Text>
                      </Pressable>
                    </View>
                  ) : null}
                  <View style={compactStyles.communitySearchBox}>
                    <MaterialCommunityIcons name="magnify" size={18} color="rgba(255,247,232,.52)" />
                    <TextInput
                      accessibilityLabel="Search Community Solo Side Quests"
                      value={communitySearch}
                      placeholder={communityCreatorFilter ? "Search this creator shelf" : "Search by name or rule"}
                      placeholderTextColor="rgba(255,247,232,.42)"
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={compactStyles.communitySearchInput}
                      onChangeText={setCommunitySearch}
                    />
                    {communitySearch || communityCreatorFilter ? (
                      <Pressable accessibilityRole="button" accessibilityLabel="Clear community search" onPress={() => { setCommunitySearch(""); setCommunityCreatorFilter(null); }}>
                        <MaterialCommunityIcons name="close-circle" size={18} color="rgba(255,247,232,.5)" />
                      </Pressable>
                    ) : null}
                  </View>
                  <View style={compactStyles.communityControlsRow}>
                    <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={compactStyles.communityChipRow} accessibilityRole="radiogroup" accessibilityLabel="Community Side Quest filters">
                      {(["all", "popular", "new", "completed"] as CommunityBrowseFilter[]).map((filter) => {
                        const selected = communityFilter === filter;
                        const label = filter === "all" ? "All" : filter === "popular" ? "Popular" : filter === "new" ? "New" : "Completed";
                        return (
                          <Pressable key={filter} accessibilityRole="radio" accessibilityLabel={`Community Side Quest filter: ${label}`} accessibilityState={{ checked: selected }} style={[compactStyles.communityChip, selected && compactStyles.communityChipActive]} onPress={() => setCommunityFilter(filter)}>
                            <Text style={[compactStyles.communityChipText, selected && compactStyles.communityChipTextActive]}>{label}</Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                    <Pressable accessibilityRole="button" accessibilityLabel="Change community sort" style={compactStyles.communitySortCompact} onPress={() => setCommunitySort(communitySort === "popular" ? "liked" : communitySort === "liked" ? "newest" : communitySort === "newest" ? "az" : "popular")}>
                      <Text style={compactStyles.communitySortCompactText}>{communitySort === "popular" ? "Sort: Top" : communitySort === "liked" ? "Sort: Liked" : communitySort === "newest" ? "Sort: New" : "Sort: A–Z"}</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
              {communityBrowseQuests.length ? (
                <View style={compactStyles.sideQuestCatalogRows}>
                  {visibleCommunityBrowseQuests.map((quest) => (
                    <AppRow key={quest.id} title={quest.name} titleAccessory={<MobileLikePill likeSummary={quest.likeSummary} label={quest.name} busy={soloLikeBusyId === quest.id} onPress={() => void toggleCommunitySoloLike(quest)} />} meta={`${quest.creatorName ? `By ${quest.creatorName} · ` : ""}${cleanCustomRuleSummaryText(quest.summary)} · ${getCustomStatsLine(quest.stats)}`} status={getCustomLifecycleStatus(quest, activeId, Boolean(signedIn?.completedQuests.some((completedQuest) => completedQuest.id === quest.id)))} sourceBadge={quest.ownedByYou ? "Yours" : "Community"} imageSource={getCustomQuestImageSource(quest.badgeImageUrl)} variant="seal" selected={splitCatalog ? previewCustomId === quest.id : undefined} onPress={() => selectCustomCatalogQuest("community", quest)} />
                  ))}
                  {hiddenCommunityBrowseCount ? (
                    <Pressable accessibilityRole="button" accessibilityLabel="Load more Community Side Quests" style={compactStyles.secondaryAction} onPress={() => setCommunityBrowseLimit((current) => current + 10)}>
                      <Text style={compactStyles.secondaryActionText}>Load more</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : (
                <View style={compactStyles.communityEmptyPanel}>
                  <Text style={compactStyles.communityEmptyTitle}>{publicCommunityQuests.length ? communityCreatorFilter ? "That creator shelf is empty." : "No matches yet." : "No public Community Side Quests yet."}</Text>
                  <Text style={compactStyles.communityEmptyCopy}>{publicCommunityQuests.length ? communityCreatorFilter ? "Try clearing the creator filter, search text, or category." : "Try a broader search or switch the filter back to All." : signedIn ? "Create the first public Side Quest from My Custom Side Quests. Public quests will appear here as the catalog grows." : "Public player-made Side Quests will appear here as the catalog grows."}</Text>
                  {signedIn ? (
                    <View style={compactStyles.actionRowTight}>
                      <Pressable accessibilityRole="button" accessibilityLabel="Add or create a New Side Quest" style={compactStyles.primaryAction} onPress={() => openCustomEditor()}>
                        <Text style={compactStyles.primaryActionText}>Add/Create a New Side Quest</Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              )}
            </View>
          ) : (
            <View style={compactStyles.appSection}>
              <View style={compactStyles.panelHeaderRow}>
                <Text accessibilityRole="header" style={compactStyles.freshSectionTitle}>My Custom Side Quests</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Create custom Side Quest" onPress={() => openCustomEditor()}>
                  <Text style={compactStyles.sectionAction}>+ Create</Text>
                </Pressable>
              </View>
              {visibleCustomDrafts.length ? null : (
                <Pressable accessibilityRole="button" accessibilityLabel="Create custom Side Quest" style={compactStyles.freshPanel} onPress={() => openCustomEditor()}>
                  <View style={compactStyles.currentQuestRow}>
                    <View style={compactStyles.coatMarker}>
                      <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.coatMarkerSoftGlow} resizeMode="contain" />
                      <Image source={SQC_COAT_OF_ARMS_ASSET} style={compactStyles.coatMarkerImage} resizeMode="contain" />
                    </View>
                    <View style={compactStyles.currentQuestText}>
                      <Text style={compactStyles.currentQuestTitle}>Build your own Side Quest</Text>
                      <Text style={compactStyles.currentQuestMeta}>Create rules, keep drafts private, publish when ready, and use them solo or in Multiplayer Side Quests you host.</Text>
                    </View>
                  </View>
                  <View style={compactStyles.actionRowTight}>
                    <View style={compactStyles.primaryAction}>
                      <Text style={compactStyles.primaryActionText}>Build a Side Quest</Text>
                    </View>
                  </View>
                </Pressable>
              )}
              <View style={compactStyles.communitySearchBox}>
                <MaterialCommunityIcons name="magnify" size={18} color="rgba(255,247,232,.52)" />
                <TextInput
                  accessibilityLabel="Search My Custom Side Quests"
                  value={communitySearch}
                  placeholder="Search my custom Side Quests"
                  placeholderTextColor="rgba(255,247,232,.42)"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={compactStyles.communitySearchInput}
                  onChangeText={setCommunitySearch}
                />
                {communitySearch ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Clear library search" onPress={() => setCommunitySearch("")}>
                    <MaterialCommunityIcons name="close-circle" size={18} color="rgba(255,247,232,.5)" />
                  </Pressable>
                ) : null}
              </View>
              <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={compactStyles.communityChipRow} accessibilityRole="radiogroup" accessibilityLabel="My Custom Side Quest filters">
                {(["all", "published", "drafts", "public", "archived"] as CustomLibraryFilter[]).map((filter) => {
                  const selected = customLibraryFilter === filter;
                  const label = filter === "all" ? "All" : filter === "drafts" ? "Drafts" : filter === "public" ? "Public" : filter === "archived" ? "Archived" : "Published";
                  return (
                    <Pressable key={filter} accessibilityRole="radio" accessibilityLabel={`My Custom Side Quest filter: ${label}`} accessibilityState={{ checked: selected }} style={[compactStyles.communityChip, selected && compactStyles.communityChipActive]} onPress={() => setCustomLibraryFilter(filter)}>
                      <Text style={[compactStyles.communityChipText, selected && compactStyles.communityChipTextActive]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              {filteredCustomDrafts.length ? (
                <View style={compactStyles.sideQuestCatalogRows}>
                  {filteredCustomDrafts.map((draft) => (
                    <AppRow key={draft.id} title={draft.name} meta={`${getCustomLibraryMeta(draft)} · ${getCustomStatsLine(draft.stats)}`} status={getCustomLifecycleStatus(draft, activeId, Boolean(signedIn?.completedQuests.some((quest) => quest.id === draft.id)))} sourceBadge={draft.lifecycle === "draft" ? "Draft" : draft.visibility === "public" ? "Community" : "Private"} imageSource={getCustomQuestImageSource(draft.badgeImageUrl)} variant="seal" selected={splitCatalog ? previewCustomId === draft.id : undefined} onPress={() => selectCustomCatalogQuest("library", draft)} />
                  ))}
                </View>
              ) : (
                <View style={compactStyles.communityEmptyPanel}>
                  <Text style={compactStyles.communityEmptyTitle}>{visibleCustomDrafts.length ? "No custom Side Quest matches." : "Your custom Side Quests are empty."}</Text>
                  <Text style={compactStyles.communityEmptyCopy}>{visibleCustomDrafts.length ? "Change the filter or search text to find another saved custom Side Quest." : "Create a draft first, then publish it when the rule feels ready."}</Text>
                </View>
              )}
            </View>
          )}
        </>
      )}
      </View>
      {splitCatalog || compactPreviewVisible ? (
        <View style={splitCatalog ? [compactStyles.catalogPreviewColumn, { width: catalogPaneLayout.previewWidth, transform: [{ translateY: previewOffset }] }] : compactStyles.catalogPreviewCompact} onLayout={(event) => setCatalogPreviewHeight(event.nativeEvent.layout.height)}>
          {compactPreviewVisible ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back to catalog" style={compactStyles.secondaryAction} onPress={() => setCatalogSelection(dismissCatalogPreview)}>
              <Text style={compactStyles.secondaryActionText}>Back to catalog</Text>
            </Pressable>
          ) : null}
          {previewOfficial ? (
            <QuestCatalogPreview title={previewOfficial.title} imageSource={getChallengeCoatImageSource(previewOfficial)} status={activeId === previewOfficial.id ? "Active" : completedIds.has(previewOfficial.id) ? "Completed" : previewOfficial.difficulty} description={previewOfficial.objective} conditions={getOfficialChallengeConditions(previewOfficial)} conditionLabel="Complete every condition" onOpen={() => openOfficialCatalogQuest(previewOfficial)} />
          ) : previewCustom && previewCustomRules ? (
            <QuestCatalogPreview title={previewCustom.name} imageSource={getCustomQuestImageSource(previewCustom.badgeImageUrl)} status={getCustomLifecycleStatus(previewCustom, activeId, Boolean(signedIn?.completedQuests.some((quest) => quest.id === previewCustom.id)))} description={cleanCustomRuleSummaryText(previewCustom.summary)} conditions={previewCustomRules.lines} conditionLabel={previewCustomRules.logicLabel} creator={previewCustom.creatorName} onOpen={() => setCustomDetailId(previewCustom.id)} />
          ) : (
            <View style={compactStyles.catalogPreviewCard}>
              <Text accessibilityRole="header" style={compactStyles.catalogPreviewHeading}>Side Quest details</Text>
              <Text style={compactStyles.communityEmptyCopy}>Select a Side Quest from the catalog to see its rules and status here.</Text>
            </View>
          )}
        </View>
      ) : null}
      </View>

      <CustomSideQuestDetailModal
        quest={customDetailDraft}
        visible={Boolean(customDetailDraft)}
        active={customDetailActive}
        accountActiveQuest={signedIn?.activeQuest ?? null}
        isSessionCurrent={authBridge.isSessionCurrent}
        completed={Boolean(customDetailCompletedQuest)}
        completedAt={customDetailCompletedQuest?.completedAt ?? null}
        latestReceipt={customDetailLatestReceipt}
        signedIn={Boolean(signedIn)}
        onSignIn={() => onSelectTab("account")}
        onClose={() => setCustomDetailId(null)}
        onStart={async (questId) => {
          await startCustomSideQuest(questId);
          setCustomDetailId(null);
        }}
        onEdit={customDetailOwned ? (quest) => {
          openCustomEditor(quest);
          setCustomDetailId(null);
        } : undefined}
        onDuplicate={async (quest) => {
          if (!authBridge.isSignedIn) return Alert.alert("Sign in required", "Sign in to duplicate saved custom Side Quests.");
          const sessionToken = await authBridge.getSessionToken();
          await saveMobileCustomSideQuest({ sessionToken, title: `${quest.name} Copy`, summary: quest.summary, config: quest.config, lifecycle: "published", visibility: quest.visibility ?? "private" });
          await Promise.resolve(onAccountUpdated());
          Alert.alert("Custom Side Quest duplicated", `${quest.name} Copy is now in My Custom Side Quests.`);
        }}
        onDelete={customDetailOwned ? async (questId) => {
          if (!authBridge.isSignedIn) {
            setCustomDrafts((current) => current.filter((draft) => draft.id !== questId));
          } else {
            const sessionToken = await authBridge.getSessionToken();
            await deleteMobileCustomSideQuest({ sessionToken, id: questId });
            await Promise.resolve(onAccountUpdated());
          }
          setCustomDetailId(null);
        } : undefined}
        onCheck={async (questId, gameId) => {
          if (!authBridge.isSignedIn) throw new Error("Sign in first to check custom Side Quest proof.");
          const sessionToken = await authBridge.getSessionToken();
          const action = gameId ? "submit" : "check";
          const result = await runMobileQuestAction({ sessionToken, action, challengeId: questId, gameId });
          return resolveMobileSoloProofFeedback({ acknowledgement: result, challengeId: questId, action, previousReceipt: signedIn?.latestReceipt ?? null, refreshAccount: onAccountUpdated, formatReceipt: getCheckActionMessage });
        }}
        onReset={async (questId) => {
          if (!authBridge.isSignedIn) throw new Error("Sign in first to deactivate this custom Side Quest.");
          const sessionToken = await authBridge.getSessionToken();
          const result = await runMobileQuestAction({ sessionToken, action: "deactivate", challengeId: questId });
          await Promise.resolve(onAccountUpdated());
          return result.message;
        }}
        onSaveState={customDetailOwned ? async (quest, next) => {
          if (!authBridge.isSignedIn) {
            setCustomDrafts((current) => current.map((draft) => draft.id === quest.id ? { ...draft, lifecycle: next.lifecycle ?? draft.lifecycle, visibility: next.visibility ?? draft.visibility } : draft));
            return;
          }
          const sessionToken = await authBridge.getSessionToken();
          await saveMobileCustomSideQuest({ sessionToken, id: quest.id, title: quest.name, summary: quest.summary, config: quest.config, lifecycle: next.lifecycle ?? quest.lifecycle ?? "published", visibility: next.visibility ?? quest.visibility ?? "private" });
          await Promise.resolve(onAccountUpdated());
          Alert.alert("Custom Side Quest updated", getCustomStateSavedMessage(quest.name, next));
        } : undefined}
        onViewResult={customDetailCompletedQuest ? () => {
          setCompletedDetailId(customDetailCompletedQuest.id);
          setCustomDetailId(null);
        } : undefined}
        onReport={!customDetailOwned && customDetailDraft?.visibility === "public" ? openCommunityReport : undefined}
        onToggleLike={customDetailDraft?.visibility === "public" ? toggleCommunitySoloLike : undefined}
        onViewCreator={customDetailDraft?.visibility === "public" ? openCommunityCreatorShelf : undefined}
        onUseInMultiplayer={customDetailDraft && (customDetailDraft.lifecycle ?? "published") === "published" ? (quest) => {
          setCustomDetailId(null);
          onOpenMultiplayerCreate(quest.id);
        } : undefined}
      />

      <HelpSupportModal key={communityReportMessage || "community-report"} visible={communityReportOpen} onClose={() => setCommunityReportOpen(false)} signedIn={signedIn} authBridge={authBridge} initialMessage={communityReportMessage} />

      <Modal visible={customCreateOpen} animationType="slide" presentationStyle="fullScreen" onShow={customBuilderModalAccessibility.focusInitial} onRequestClose={customBuilderModalAccessibility.dismiss}>
        <SafeAreaView style={compactStyles.detailScreen} accessibilityViewIsModal onAccessibilityEscape={customBuilderModalAccessibility.dismiss}>
          <LinearGradient colors={["#352021", "#171011", colors.bg]} style={StyleSheet.absoluteFill} />
          {signedIn && !customSavePending ? (
            <GlobalHamburgerMenu
              activeTab="sideQuests"
              account={signedIn}
              onSelectTab={(tab) => leaveCustomBuilder(() => onSelectTab(tab))}
              onOpenMultiplayerCreate={() => leaveCustomBuilder(() => onOpenMultiplayerCreate())}
              onOpenCustomSideQuests={openCustomLibraryFromBuilder}
              onOpenCustomSideQuestCreate={openNewCustomBuilderFromMenu}
              onOpenSupport={() => leaveCustomBuilder(onOpenSupport)}
            />
          ) : null}
          <View style={compactStyles.detailTopBar}>
            <Pressable ref={customBuilderCloseButtonRef} accessibilityRole="button" accessibilityLabel="Close custom Side Quest builder" disabled={customSavePending} accessibilityState={{ disabled: customSavePending }} style={compactStyles.detailCloseButton} onPress={customBuilderModalAccessibility.dismiss}>
              <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
            </Pressable>
          </View>
          {customSavePending ? (
            <View style={compactStyles.detailContent} accessibilityState={{ busy: true }}>
              <ActivityIndicator color={colors.paper} />
              <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={compactStyles.detailGoal}>Saving Side Quest… Your draft is kept while the save is confirmed.</Text>
            </View>
          ) : <ScrollHintedScrollView contentContainerStyle={[compactStyles.detailContent, compactStyles.detailContentWithBottomSafe]} showsVerticalScrollIndicator={false}>
            <View style={compactStyles.multiplayerDetailHero}>
              <Image source={getCustomQuestImageSource(null)} style={compactStyles.multiplayerDetailSeal} resizeMode="contain" />
              <Text style={compactStyles.multiplayerDetailKicker}>Custom Side Quest</Text>
              <Text accessibilityRole="header" style={compactStyles.detailTitle}>{customEditingQuestId ? "Edit your Side Quest." : "Build your Side Quest."}</Text>
              <Text style={compactStyles.detailGoal}>{customEditingQuestId ? "Update the name, rules, and publish state without rebuilding from scratch." : "Choose what should happen in a real game. Side Quest Chess will check it after you play."}</Text>
            </View>
            <View style={compactStyles.multiplayerNativeCard}>
              <Text style={compactStyles.multiplayerCardEyebrow}>Start from a template</Text>
              <View style={compactStyles.multiplayerOptionGrid}>
                {CUSTOM_QUEST_TEMPLATES.map((template) => (
                  <Pressable key={template.title} accessibilityRole="button" accessibilityLabel={`Use ${template.title} custom Side Quest template`} style={compactStyles.multiplayerOptionCard} onPress={() => applyCustomQuestTemplate(template)}>
                    <View style={compactStyles.multiplayerOptionCopy}>
                      <Text style={compactStyles.multiplayerOptionTitle}>{template.title}</Text>
                      <Text style={compactStyles.multiplayerOptionHelper}>{template.helper}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.inputLabel}>Side Quest name</Text>
              <TextInput accessibilityLabel="Side Quest name" value={customQuestName} placeholder="Name this custom Side Quest" placeholderTextColor="rgba(255,247,232,.42)" style={styles.textInput} onChangeText={setCustomQuestName} />
              <Text style={styles.microcopy}>Saved Side Quests appear in My Custom Side Quests and can be used as Solo Side Quests or Multiplayer Side Quests.</Text>
              <View style={compactStyles.customCoatPreviewRow}>
                <Image source={{ uri: absoluteAssetUrl(getSingleCustomQuestBadgePath(customBadgePreviewUrl)) }} style={compactStyles.customCoatPreviewImage} resizeMode="contain" />
                <View style={compactStyles.customCoatPreviewCopy}>
                  <Text style={compactStyles.multiplayerRuleLabel}>Side Quest Coat of Arms</Text>
                  <Text style={styles.microcopy}>This is the Coat of Arms players unlock when this Side Quest is completed.</Text>
                </View>
              </View>
              <Text style={compactStyles.multiplayerCardEyebrow}>How to complete it</Text>
              <Text style={compactStyles.multiplayerCardTitle}>What must happen?</Text>
              <Text style={styles.microcopy}>Add one or more conditions. Side Quest Chess checks them against your next public game. Public means the game is visible on your connected chess account.</Text>
              <Text style={compactStyles.multiplayerRuleLabel}>If you add several conditions, how should they count?</Text>
              <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="How custom Side Quest conditions count">
                {CUSTOM_RULE_LOGICS.map((logic) => {
                  const selected = customRuleLogic === logic;
                  const title = logic === "all" ? "Complete every condition" : "Complete any one condition";
                  const helper = logic === "all" ? "All selected conditions must happen. You can change this later." : "One selected condition is enough. You can change this later.";
                  return (
                    <Pressable key={logic} accessibilityRole="radio" accessibilityLabel={`How custom Side Quest conditions count: ${title}. ${helper}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setCustomRuleLogic(logic)}>
                      <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                      <View style={compactStyles.multiplayerOptionCopy}>
                        <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{title}</Text>
                        <Text style={compactStyles.multiplayerOptionHelper}>{helper}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <View style={compactStyles.multiplayerRuleRow}>
                <Text style={compactStyles.multiplayerRuleLabel}>Your conditions</Text>
                <Text style={compactStyles.multiplayerRuleValue}>{customRequirements.length ? `${customRequirements.length} saved. They can happen in any order.${customConditionSlotCount >= MAX_CUSTOM_CONDITIONS ? " Maximum of six conditions reached." : ""}` : "No conditions yet. Add the first thing players must do."}</Text>
                {!customRequirements.length && !customConditionEditorOpen ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Add first custom Side Quest condition" style={compactStyles.detailPrimaryButton} onPress={openNewCustomRequirement}>
                    <Text style={compactStyles.detailPrimaryButtonText}>Add Condition</Text>
                  </Pressable>
                ) : null}
              </View>
              {customConditionFeedback ? <Text key={customConditionFeedbackRevision} accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.microcopy}>{customConditionFeedback}</Text> : null}
              {customRequirements.length ? (
                <View style={compactStyles.appRows}>
                  {customRequirements.map((requirement, index) => (
                    <View key={requirement.id} style={compactStyles.conditionCompactRow}>
                      <View style={compactStyles.conditionCompactMainRow}>
                        <View style={compactStyles.conditionCompactIndexPill}>
                          <Text style={compactStyles.conditionCompactIndex}>{index + 1}</Text>
                        </View>
                        <View style={compactStyles.conditionCompactCopy}>
                          <Text style={compactStyles.conditionCompactTitle}>{getCustomConditionLabel(index)}</Text>
                          <Text style={compactStyles.conditionCompactMeta}>{buildCustomPieceRuleSummary(requirement)}</Text>
                        </View>
                      </View>
                      <View style={compactStyles.conditionCompactActions}>
                        <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${getCustomConditionLabel(index)}`} style={compactStyles.conditionCompactAction} onPress={() => editCustomRequirement(requirement)}>
                          <Text style={compactStyles.conditionCompactActionText}>Edit</Text>
                        </Pressable>
                        <Pressable accessibilityRole="button" accessibilityLabel={`Duplicate ${getCustomConditionLabel(index)}`} accessibilityState={{ disabled: customConditionSlotCount >= MAX_CUSTOM_CONDITIONS }} disabled={customConditionSlotCount >= MAX_CUSTOM_CONDITIONS} style={[compactStyles.conditionCompactAction, customConditionSlotCount >= MAX_CUSTOM_CONDITIONS && compactStyles.disabledAction]} onPress={() => duplicateCustomRequirement(requirement)}>
                          <Text style={compactStyles.conditionCompactActionText}>Duplicate</Text>
                        </Pressable>
                        <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${getCustomConditionLabel(index)}`} style={compactStyles.conditionCompactAction} onPress={() => removeCustomRequirement(requirement.id)}>
                          <Text style={compactStyles.conditionCompactActionText}>Delete</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}
              {!customConditionEditorOpen && customRequirements.length && customRequirements.length < MAX_CUSTOM_CONDITIONS ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Add custom Side Quest condition" style={compactStyles.detailSecondaryButton} onPress={openNewCustomRequirement}>
                  <Text style={compactStyles.detailSecondaryButtonText}>Add Another Condition</Text>
                </Pressable>
              ) : customConditionEditorOpen ? (
                <View>
                  <Text style={compactStyles.multiplayerCardEyebrow}>Condition editor</Text>
                  <Text style={compactStyles.multiplayerCardTitle}>{customEditingRequirementId ? "Edit condition" : "New condition"}</Text>
                  <Text style={styles.microcopy}>You can tap Save Condition, or publish/save the Side Quest directly and Side Quest Chess will include this open condition if it is valid.</Text>
                  <Text style={compactStyles.multiplayerRuleLabel}>Condition type</Text>
                  <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Condition type">
                    {CUSTOM_RULE_CONDITIONS.map((condition) => {
                      const selected = customRuleCondition === condition;
                      const copy = getCustomConditionTypeCopy(condition);
                      return (
                        <Pressable key={condition} accessibilityRole="radio" accessibilityLabel={`Condition type: ${copy.title}. ${copy.helper}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => { setCustomRuleCondition(condition); if (condition === "on square") setCustomRuleTiming("at move"); if (condition === "game result") setCustomRuleResult("win"); }}>
                          <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                          <View style={compactStyles.multiplayerOptionCopy}>
                            <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{copy.title}</Text>
                            <Text style={compactStyles.multiplayerOptionHelper}>{copy.helper}</Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                  {customConditionUsesPiece(customRuleCondition) ? (
                    <View>
                      <Text style={compactStyles.multiplayerRuleLabel}>Piece</Text>
                      <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Piece">
                    {CUSTOM_RULE_PIECES.map((piece) => {
                      const selected = customRulePiece === piece;
                      const identityChoices = getCustomPieceIdentityChoices(piece);
                      return (
                        <View key={piece} style={selected ? compactStyles.customPieceChoiceGroupSelected : compactStyles.customPieceChoiceGroup}>
                          <Pressable accessibilityRole="radio" accessibilityLabel={`Piece: ${titleCaseRuleValue(piece)}${piece === "king" || piece === "queen" ? ". Only one exists, so there is no which one choice." : ""}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => { setCustomRulePiece(piece); setCustomRuleCount((current) => normalizeCustomRuleCount(piece, current)); setCustomRuleIdentity((current) => normalizeCustomPieceIdentity(piece, current)); if (getCustomPieceMaxCount(piece) === 1) setCustomRuleQuantifier("any one"); }}>
                            <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                            <View style={compactStyles.multiplayerOptionCopy}>
                              <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{titleCaseRuleValue(piece)}</Text>
                              {piece === "king" || piece === "queen" ? <Text style={compactStyles.multiplayerOptionHelper}>Only one exists, so there is no “which one” choice.</Text> : null}
                            </View>
                          </Pressable>
                          {selected && identityChoices.length ? (
                            <View style={compactStyles.customPieceSubchoicePanel}>
                              <Text style={compactStyles.customPieceSubchoiceLabel}>Which {piece}</Text>
                              <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel={`Which ${piece}`}>
                                {identityChoices.map((choice) => {
                                  const choiceSelected = isCustomPieceIdentityChoiceSelected(piece, customRuleIdentity, customRuleQuantifier, choice);
                                  return (
                                    <Pressable key={choice.id} accessibilityRole="radio" accessibilityLabel={`Which ${piece}: ${choice.label}. ${choice.helper}`} accessibilityState={{ checked: choiceSelected }} style={[compactStyles.multiplayerOptionCard, choiceSelected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => { setCustomRuleIdentity(choice.identity); setCustomRuleCount((current) => normalizeCustomRuleCount(piece, current)); if (choice.quantifier) setCustomRuleQuantifier(choice.quantifier); else if (choice.id === "any") setCustomRuleQuantifier("any one"); }}>
                                      <View style={[compactStyles.multiplayerOptionDot, choiceSelected ? compactStyles.multiplayerOptionDotSelected : null]} />
                                      <View style={compactStyles.multiplayerOptionCopy}>
                                        <Text style={choiceSelected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{choice.label}</Text>
                                        <Text style={compactStyles.multiplayerOptionHelper}>{choice.helper}</Text>
                                      </View>
                                    </Pressable>
                                  );
                                })}
                              </View>
                            </View>
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                  {customPieceNeedsIdentityChoice(customRulePiece) && normalizeCustomPieceIdentity(customRulePiece, customRuleIdentity) !== "any" ? (
                    <Text style={styles.microcopy}>A specific starting piece is selected, so quantity is fixed to that one piece.</Text>
                  ) : null}
                  <Text style={compactStyles.multiplayerRuleLabel}>Whose piece</Text>
                  <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Whose piece">
                    {CUSTOM_RULE_OWNERS.map((owner) => {
                      const selected = customRuleOwner === owner;
                      return (
                        <Pressable key={owner} accessibilityRole="radio" accessibilityLabel={`Whose piece: ${owner === "my" ? "Mine" : "Opponent's"}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setCustomRuleOwner(owner)}>
                          <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                          <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{owner === "my" ? "Mine" : "Opponent's"}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                    </View>
                  ) : (
                    <Text style={styles.microcopy}>This condition applies to the move list, not to a specific piece.</Text>
                  )}
                  {customRuleCondition === "on square" ? (
                    <View>
                      <Text style={compactStyles.multiplayerRuleLabel}>Square</Text>
                      <TextInput accessibilityLabel="Square" value={customRuleTargetSquare} placeholder="e4" placeholderTextColor="rgba(255,247,232,.42)" autoCapitalize="none" maxLength={2} style={styles.textInput} onChangeText={setCustomRuleTargetSquare} />
                      <Text style={styles.microcopy}>Use algebraic board squares like e4, h8, or a1.</Text>
                    </View>
                  ) : null}
                  {customRuleCondition === "move sequence" ? (
                    <View>
                      <Text style={compactStyles.multiplayerRuleLabel}>Move sequence</Text>
                      <TextInput accessibilityLabel="Move sequence" value={customRuleMoveSequence} placeholder="e4 e5 Nf3 Nc6" placeholderTextColor="rgba(255,247,232,.42)" autoCapitalize="none" multiline style={[styles.textInput, styles.textAreaInput]} onChangeText={(value) => setCustomRuleMoveSequence(normalizeCustomMoveSequence(value))} />
                      <Text style={styles.microcopy}>Enter algebraic moves in order, for example e4 e5 Nf3 Nc6. Timing decides when the sequence must be complete or appear.</Text>
                    </View>
                  ) : null}
                  {customRuleCondition === "opening sequence" ? (
                    <View>
                      <Text style={compactStyles.multiplayerRuleLabel}>Opening sequence</Text>
                      <TextInput accessibilityLabel="Opening sequence" value={customRuleOpeningSequence} placeholder="1.e4 e5 2.f4" placeholderTextColor="rgba(255,247,232,.42)" autoCapitalize="none" multiline style={[styles.textInput, styles.textAreaInput]} onChangeText={(value) => setCustomRuleOpeningSequence(value.slice(0, 260))} onEndEditing={() => setCustomRuleOpeningSequence((current) => normalizeCustomOpeningSequence(current) || "1.e4 e5 2.f4")} />
                      <Text style={styles.microcopy}>Paste opening notation with move numbers. Side Quest Chess cleans it into: {getCustomOpeningPreview(customRuleOpeningSequence)}</Text>
                    </View>
                  ) : null}
                  {customRuleCondition === "game result" ? (
                    <View>
                      <Text style={compactStyles.multiplayerRuleLabel}>Result</Text>
                      <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Game result">
                        {CUSTOM_RULE_RESULTS.map((result) => {
                          const selected = customRuleResult === result;
                          return (
                            <Pressable key={result} accessibilityRole="radio" accessibilityLabel={`Game result: ${titleCaseRuleValue(result)}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setCustomRuleResult(result)}>
                              <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                              <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{titleCaseRuleValue(result)}</Text>
                            </Pressable>
                          );
                        })}
                      </View>
                      <Text style={styles.microcopy}>Result is checked from your linked chess account’s perspective.</Text>
                    </View>
                  ) : null}
                  {customRuleCondition !== "opening sequence" && customRuleCondition !== "game result" ? (
                    <View>
                      <Text style={compactStyles.multiplayerRuleLabel}>Timing</Text>
                      <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Timing">
                        {CUSTOM_RULE_TIMINGS.map((timing) => {
                          const selected = customRuleTiming === timing;
                          const needsMoveNumber = selected && (timing === "by move" || timing === "at move");
                          return (
                            <View key={timing} style={[compactStyles.multiplayerOptionCard, compactStyles.customTimingChoiceCard, selected ? compactStyles.multiplayerOptionCardSelected : null]}>
                              <Pressable accessibilityRole="radio" accessibilityLabel={`Timing: ${titleCaseRuleValue(timing)}`} accessibilityState={{ checked: selected }} style={compactStyles.customTimingChoiceHeader} onPress={() => setCustomRuleTiming(timing)}>
                                <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                                <View style={compactStyles.multiplayerOptionCopy}>
                                  <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{titleCaseRuleValue(timing)}</Text>
                                  {needsMoveNumber ? <Text style={compactStyles.multiplayerOptionHelper}>Choose the move number for this timing.</Text> : null}
                                </View>
                              </Pressable>
                              {needsMoveNumber ? (
                                <View style={compactStyles.customTimingNestedInput}>
                                  <Text style={compactStyles.customPieceSubchoiceLabel}>Move number</Text>
                                  <TextInput accessibilityLabel="Move number" value={customRuleMoveNumber} placeholder="15" placeholderTextColor="rgba(255,247,232,.42)" keyboardType="number-pad" inputMode="numeric" maxLength={3} style={styles.textInput} onChangeText={(value) => setCustomRuleMoveNumber(formatCustomMoveNumberInput(value))} onEndEditing={() => setCustomRuleMoveNumber((current) => current || "1")} />
                                </View>
                              ) : null}
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  ) : (
                    <Text style={styles.microcopy}>{customRuleCondition === "game result" ? "Game result is checked at the end, so no timing is needed." : "Opening sequence is always checked from move 1, so no timing is needed."}</Text>
                  )}
                  <Text style={compactStyles.multiplayerRuleLabel}>Pass when this condition is</Text>
                  <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Pass condition">
                    <Pressable accessibilityRole="radio" accessibilityLabel="Pass condition: True. Use for my rook must be on e4." accessibilityState={{ checked: !customRuleNegated }} style={[compactStyles.multiplayerOptionCard, !customRuleNegated ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setCustomRuleNegated(false)}>
                      <View style={[compactStyles.multiplayerOptionDot, !customRuleNegated ? compactStyles.multiplayerOptionDotSelected : null]} />
                      <View style={compactStyles.multiplayerOptionCopy}>
                        <Text style={!customRuleNegated ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>True</Text>
                        <Text style={compactStyles.multiplayerOptionHelper}>Use for “my rook must be on e4”.</Text>
                      </View>
                    </Pressable>
                    <Pressable accessibilityRole="radio" accessibilityLabel="Pass condition: False, must not happen. Use for my rook must not be on e4." accessibilityState={{ checked: customRuleNegated }} style={[compactStyles.multiplayerOptionCard, customRuleNegated ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setCustomRuleNegated(true)}>
                      <View style={[compactStyles.multiplayerOptionDot, customRuleNegated ? compactStyles.multiplayerOptionDotSelected : null]} />
                      <View style={compactStyles.multiplayerOptionCopy}>
                        <Text style={customRuleNegated ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>False / must not happen</Text>
                        <Text style={compactStyles.multiplayerOptionHelper}>Use for “my rook must not be on e4”.</Text>
                      </View>
                    </Pressable>
                  </View>
                  <View style={compactStyles.multiplayerRuleRow}>
                    <Text style={compactStyles.multiplayerRuleLabel}>Condition preview</Text>
                    <Text style={compactStyles.multiplayerRuleValue}>{buildCustomPieceRuleSummary(currentCustomRequirement)}</Text>
                  </View>
                  <View style={compactStyles.multiplayerFooterActions}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Save current condition" style={compactStyles.detailSecondaryButton} onPress={saveCustomRequirement}>
                      <Text style={compactStyles.detailSecondaryButtonText}>{customEditingRequirementId ? "Update Condition" : "Save Condition"}</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel="Cancel condition editing" style={compactStyles.detailQuietButton} onPress={() => applyCustomConditionState({ ...customConditionStateRef.current, editorOpen: false, editingId: null })}>
                      <Text style={compactStyles.detailQuietButtonText}>Cancel</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
              <View style={compactStyles.multiplayerRuleRow}>
                <Text style={compactStyles.multiplayerRuleLabel}>Rule preview</Text>
                <Text style={compactStyles.multiplayerRuleValue}>{customRuleSummary}</Text>
              </View>
              <Text style={compactStyles.multiplayerRuleLabel}>Publish visibility</Text>
              <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Publish visibility">
                {(["private", "public"] as const).map((visibility) => {
                  const selected = customPublishVisibility === visibility;
                  const title = visibility === "public" ? "Public Community" : "Private Library";
                  const helper = visibility === "public" ? "Appears in Community Discover and can be picked by other players." : "Only you can pick it or use it in hosted Multiplayer Side Quests.";
                  return (
                    <Pressable key={visibility} accessibilityRole="radio" accessibilityLabel={`Publish visibility: ${title}. ${helper}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setCustomPublishVisibility(visibility)}>
                      <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                      <View style={compactStyles.multiplayerOptionCopy}>
                        <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{title}</Text>
                        <Text style={compactStyles.multiplayerOptionHelper}>{helper}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Save custom Side Quest" accessibilityState={{ disabled: !canPublishCustomQuest }} style={[compactStyles.detailPrimaryButton, !canPublishCustomQuest && compactStyles.detailPrimaryButtonDisabled]} disabled={!canPublishCustomQuest} onPress={() => void saveCustomDraft("published")}>
                <Text style={compactStyles.detailPrimaryButtonText}>{canPublishCustomQuest ? customEditingQuestId ? "Save Side Quest Updates" : (customPublishVisibility === "public" ? "Publish to Community" : "Publish Private Side Quest") : "Add Condition to Publish"}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Save custom Side Quest draft" style={compactStyles.detailSecondaryButton} onPress={() => void saveCustomDraft("draft")}>
                <Text style={compactStyles.detailSecondaryButtonText}>{customEditingQuestId ? "Save as Draft" : "Save Draft"}</Text>
              </Pressable>
            </View>
          </ScrollHintedScrollView>}
        </SafeAreaView>
      </Modal>

      <Modal visible={Boolean(detailChallenge)} animationType="slide" presentationStyle="fullScreen" onShow={focusSelectedQuestCloseButton} onRequestClose={closeSelectedQuestDetail}>
        <SafeAreaView style={compactStyles.detailScreen} accessibilityViewIsModal onAccessibilityEscape={closeSelectedQuestDetail}>
          <GradientBackdrop challenge={detailChallenge} />
          <View style={compactStyles.detailTopBar}>
            <Pressable ref={selectedQuestCloseButtonRef} accessibilityRole="button" accessibilityLabel="Close Side Quest details" style={compactStyles.detailCloseButton} onPress={closeSelectedQuestDetail}>
              <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
            </Pressable>
          </View>
          <ScrollHintedScrollView contentContainerStyle={[compactStyles.detailContent, compactStyles.detailContentWithBottomSafe]} showsVerticalScrollIndicator={false}>
            {detailChallenge ? <SelectedQuestDetailCard challenge={detailChallenge} account={account} authBridge={authBridge} onSelectTab={onSelectTab} onAccountUpdated={onAccountUpdated} /> : null}
          </ScrollHintedScrollView>
        </SafeAreaView>
      </Modal>

      {signedIn ? (
        <CurrentSideQuestDetailModal
          visible={currentDetailOpen}
          signedIn={signedIn}
          challenge={activeChallenge}
          activeCoatSource={activeCoatSource}
          activeQuestGoal={activeQuestGoal}
          pickedLabel={activeQuestPickedLabel}
          proofNeeded={activeQuestProofNeeded}
          latestCheckLabel={activeQuestLatestCheck}
          latestCheckPassed={latestCheckPassed}
          latestReceipt={activeQuestReceipt ?? null}
          canViewCurrentProof={canViewCurrentProof}
          actionState={actionState}
          onClose={() => setCurrentDetailOpen(false)}
          onRunCheck={runActiveCheck}
          onViewProof={openCurrentProof}
          onSwitchQuest={() => setCurrentDetailOpen(false)}
          onSelectTab={(tab) => {
            setCurrentDetailOpen(false);
            onSelectTab(tab);
          }}
          onOpenMultiplayerCreate={() => {
            setCurrentDetailOpen(false);
            onOpenMultiplayerCreate();
          }}
          onOpenSupport={() => {
            setCurrentDetailOpen(false);
            onOpenSupport();
          }}
        />
      ) : null}

      <Modal visible={Boolean(completedQuestRecord && completedDetailChallenge)} animationType="slide" presentationStyle="fullScreen" onShow={focusCompletedQuestCloseButton} onRequestClose={closeCompletedQuestDetail}>
        <SafeAreaView style={compactStyles.detailScreen} accessibilityViewIsModal onAccessibilityEscape={closeCompletedQuestDetail}>
          <GradientBackdrop challenge={completedDetailChallenge} />
          <View style={compactStyles.detailTopBar}>
            <Pressable ref={completedQuestCloseButtonRef} accessibilityRole="button" accessibilityLabel="Close completed Side Quest proof" style={compactStyles.detailCloseButton} onPress={closeCompletedQuestDetail}>
              <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
            </Pressable>
          </View>
          <ScrollHintedScrollView contentContainerStyle={[compactStyles.detailContent, compactStyles.detailContentWithBottomSafe]} showsVerticalScrollIndicator={false}>
            {completedQuestRecord && completedDetailChallenge ? (
              <CompletedQuestProofCard
                challenge={completedDetailChallenge}
                completedQuest={completedQuestRecord}
                authBridge={authBridge}
                onAccountUpdated={onAccountUpdated}
              />
            ) : null}
          </ScrollHintedScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

function CoatBoardDashboard({ bootstrap, account, authBridge, onOpenChallengeDetail, onOpenCompletedQuestDetail, onClose, onAccountUpdated, onSelectTab }: { bootstrap: MobileBootstrap; account: MobileAccountResponse | null; authBridge: MobileAuthBridge; onOpenChallengeDetail: (challengeId: string) => void; onOpenCompletedQuestDetail: (challengeId: string) => void; onClose: () => void; onAccountUpdated: AccountUpdatedCallback; onSelectTab: (tab: AppTab) => void }) {
  const soloMode = resolveMobileSoloMode({ ...authBridge, accountAuthenticated: isAuthenticatedAccount(account) });
  const signedIn = soloMode === "account" && isAuthenticatedAccount(account) ? account : null;
  const guest = useGuestSolo();
  const guestCatalogueProgress = projectGuestSoloCatalogueProgress(guest.state, bootstrap.challenges);
  const officialChallengeById = new Map(bootstrap.challenges.map((challenge) => [challenge.id, challenge]));
  const completedQuests = signedIn?.completedQuests ?? [];
  const multiplayerTrophies = signedIn?.multiplayerTrophies ?? [];
  const officialMultiplayerTrophies = multiplayerTrophies.filter((trophy) => trophy.source === "official");
  const communityMultiplayerTrophies = multiplayerTrophies.filter((trophy) => trophy.source !== "official");
  const officialCompleted = completedQuests.filter((quest) => officialChallengeById.has(quest.id));
  const customCompleted = completedQuests.filter((quest) => !officialChallengeById.has(quest.id));
  const earnedIds = new Set(signedIn ? completedQuests.map((quest) => quest.id) : soloMode === "guest" ? Object.keys(guest.state.completed) : []);
  const unlockedCount = completedQuests.length + multiplayerTrophies.length;
  const unlockedSummary = signedIn
    ? `${unlockedCount} unlocked: ${officialCompleted.length} Official Solo Side Quest${officialCompleted.length === 1 ? "" : "s"} · ${officialMultiplayerTrophies.length} Official Multiplayer Side Quest${officialMultiplayerTrophies.length === 1 ? "" : "s"} · ${customCompleted.length + communityMultiplayerTrophies.length} community/custom reward${customCompleted.length + communityMultiplayerTrophies.length === 1 ? "" : "s"}`
    : `${earnedIds.size} local Coats of Arms on this device. Separate from account rewards; no automatic cloud transfer.`;

  if (soloMode === "pending-auth" || soloMode === "account-unavailable") {
    return <SoloAccountPendingPanel authPending={soloMode === "pending-auth"} onRetry={onAccountUpdated} onOpenAccount={() => onSelectTab("account")} />;
  }

  return (
    <View style={compactStyles.stack}>
      <View style={compactStyles.coatBoardHeroEmblemWrap}>
        <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.coatBoardHeroEmblemGlow} resizeMode="contain" />
        <Image source={SQC_COAT_OF_ARMS_ASSET} style={compactStyles.coatBoardHeroEmblem} resizeMode="contain" />
      </View>
      <View style={compactStyles.multiplayerNativeCard} accessibilityLabel="Trophy Cabinet summary">
        <Text accessibilityRole="header" style={compactStyles.multiplayerCardEyebrow}>Trophy Cabinet</Text>
        <Text style={compactStyles.multiplayerCardTitle}>{unlockedSummary}</Text>
        <Text style={styles.microcopy}>This is your unified Side Quest Chess reward shelf. Official Solo Coats of Arms and Official Multiplayer podiums are highlighted first; community and custom rewards still belong here.</Text>
      </View>

      {signedIn && unlockedCount === 0 ? (
        <AppRow title="No unlocked trophies yet" meta="Complete any Official Solo Side Quest, Custom Solo Side Quest, or Multiplayer Side Quest and it will appear on this shelf." status="Explore" imageSource={SQC_COAT_OF_ARMS_ASSET} onPress={() => onClose()} />
      ) : null}

      <View style={compactStyles.multiplayerNativeCard} accessibilityLabel="Official Multiplayer Side Quest trophies">
        <Text accessibilityRole="header" style={compactStyles.multiplayerCardEyebrow}>Official Multiplayer trophies</Text>
        <Text style={compactStyles.multiplayerCardTitle}>{officialMultiplayerTrophies.length} Official Multiplayer Side Quest podium{officialMultiplayerTrophies.length === 1 ? "" : "s"}.</Text>
        {officialMultiplayerTrophies.length ? (
          <View style={compactStyles.appRows}>
            {officialMultiplayerTrophies.map((trophy) => (
              <AppRow
                key={trophy.id}
                title={trophy.title}
                meta={`Official Multiplayer Side Quest · ${trophy.rankLabel}${trophy.completedAt ? ` · ${formatAccountDate(trophy.completedAt)}` : ""}`}
                sourceBadge="Official Multiplayer"
                status={trophy.placement}
                imageSource={SQC_MULTIPLAYER_SEAL_ASSET}
                statusImageSource={getMultiplayerTrophySealSource(trophy.placement)}
                onPress={() => Alert.alert("Official Multiplayer trophy", `${trophy.title}\n${trophy.rankLabel}\n\nOpen Multiplayer Side Quests to inspect the full leaderboard and receipt context.`)}
              />
            ))}
          </View>
        ) : (
          <Text style={styles.microcopy}>Place on the podium in an official Multiplayer Side Quest to earn one here.</Text>
        )}
      </View>

      {completedQuests.length ? (
        <View style={compactStyles.multiplayerNativeCard} accessibilityLabel="Unlocked Solo Side Quest rewards">
          <Text accessibilityRole="header" style={compactStyles.multiplayerCardEyebrow}>Unlocked Solo Side Quest rewards</Text>
          <Text style={compactStyles.multiplayerCardTitle}>Official and Custom Solo Side Quest Coats of Arms</Text>
          <View style={compactStyles.appRows}>
            {completedQuests.map((quest) => {
              const officialChallenge = officialChallengeById.get(quest.id) ?? null;
              const imageSource = officialChallenge ? getChallengeCoatImageSource(officialChallenge) : getRowImageSource(quest.badgeImageUrl) ?? getCustomQuestImageSource(null);
              return (
                <AppRow
                  key={`solo-unlocked-${quest.id}`}
                  title={cleanMultiplayerTitle(quest.title)}
                  meta={`${officialChallenge ? "Official Solo Side Quest" : "Custom Solo Side Quest"} · ${quest.badgeName}${quest.completedAt ? ` · ${formatAccountDate(quest.completedAt)}` : ""}`}
                  sourceBadge={officialChallenge ? "Official Solo Side Quest" : "Custom Solo Side Quest"}
                  status="Unlocked"
                  imageSource={imageSource}
                  glowSource={officialChallenge ? getChallengeCoatGlowSource(officialChallenge.id) : null}
                  glowColor={officialChallenge ? getSafeBadgeColors(officialChallenge).glow : colors.gold}
                  overlaySeal
                  onPress={() => onOpenCompletedQuestDetail(quest.id)}
                />
              );
            })}
          </View>
        </View>
      ) : null}

      {communityMultiplayerTrophies.length ? (
        <View style={compactStyles.multiplayerNativeCard} accessibilityLabel="Community Multiplayer Side Quest trophies">
          <Text accessibilityRole="header" style={compactStyles.multiplayerCardEyebrow}>Community Multiplayer trophies</Text>
          <Text style={compactStyles.multiplayerCardTitle}>Community Multiplayer podiums.</Text>
          <View style={compactStyles.appRows}>
            {communityMultiplayerTrophies.map((trophy) => (
              <AppRow
                key={trophy.id}
                title={trophy.title}
                meta={`Community Multiplayer Side Quest · ${trophy.rankLabel}${trophy.completedAt ? ` · ${formatAccountDate(trophy.completedAt)}` : ""}`}
                sourceBadge="Community Multiplayer"
                status={trophy.placement}
                imageSource={SQC_COAT_OF_ARMS_ASSET}
                statusImageSource={getMultiplayerTrophySealSource(trophy.placement)}
                onPress={() => Alert.alert("Community Multiplayer trophy", `${trophy.title}\n${trophy.rankLabel}\n\nCommunity trophies are listed here, but official Multiplayer trophies stay more prominent.`)}
              />
            ))}
          </View>
          <Text style={styles.microcopy}>Community Multiplayer wins can be easier to organize, so they are kept visible but secondary to official podiums.</Text>
        </View>
      ) : null}

      <View style={compactStyles.multiplayerNativeCard} accessibilityLabel="Official Solo Side Quest collection">
        <Text accessibilityRole="header" style={compactStyles.multiplayerCardEyebrow}>Official Solo Side Quest collection</Text>
        <Text style={compactStyles.multiplayerCardTitle}>{signedIn ? officialCompleted.length : guestCatalogueProgress.unlocked.length} of {bootstrap.challenges.length} official Side Quest Coats of Arms unlocked{signedIn ? "." : " locally in this catalogue."}</Text>
        {!signedIn && guestCatalogueProgress.unavailableCompletedCount > 0 ? <Text style={styles.microcopy}>{guestCatalogueProgress.unavailableCompletedCount} of your saved Coats of Arms cannot be displayed in the current quest catalogue. Pull down to refresh when connected. Your progress stays on this device.</Text> : null}
        <Text style={styles.microcopy}>Locked official Coats of Arms are previews. Custom Solo Side Quest and community Multiplayer rewards appear above when earned.</Text>
      </View>
      <View style={compactStyles.coatGrid}>
        {bootstrap.challenges.map((challenge) => (
          <Pressable key={challenge.id} accessibilityRole="button" style={compactStyles.coatTile} onPress={() => onOpenChallengeDetail(challenge.id)}>
            <Image source={{ uri: getChallengeCoatImageUrl(challenge) ?? absoluteAssetUrl("/badges/v6/proof-loop-test-badge.png") }} style={[compactStyles.coatTileImage, !earnedIds.has(challenge.id) && compactStyles.coatTileLocked]} resizeMode="contain" />
            <Text style={compactStyles.coatTileTitle} numberOfLines={2}>{challenge.title}</Text>
            {earnedIds.has(challenge.id) ? <Text style={compactStyles.earnedText}>Unlocked</Text> : <Text style={compactStyles.earnedText}>Locked preview</Text>}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function SocialSignInButtonContent({ provider, label, textStyle }: { provider: "google" | "facebook"; label: string; textStyle: StyleProp<TextStyle> }) {
  const iconName: keyof typeof MaterialCommunityIcons.glyphMap = provider === "google" ? "google" : "facebook";
  const iconColor = provider === "google" ? "#4285f4" : "#1877f2";

  return (
    <View style={styles.socialButtonContent}>
      <View style={styles.socialButtonIconBadge}>
        <MaterialCommunityIcons name={iconName} size={18} color={iconColor} />
      </View>
      <Text style={textStyle}>{label}</Text>
    </View>
  );
}

function NativeAppleSignInButton({ onPress }: { onPress: StartAppleSignIn }) {
  const [offerBrowser, setOfferBrowser] = useState(false);
  return (
    <>
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE_OUTLINE}
        cornerRadius={24}
        style={styles.appleAuthenticationButton}
        onPress={() => void onPress({ onCredentialUnavailable: () => setOfferBrowser(true) })}
      />
      {offerBrowser ? (
        <View style={styles.authLightweightCopy}>
          <Text accessibilityLiveRegion="polite" style={compactStyles.accountInfoText}>
            Sign in to your Apple Account in Settings, or use Apple in your browser.
          </Text>
          <Pressable accessibilityRole="button" style={styles.secondaryButtonWide} onPress={() => void onPress({ browserOnly: true })}>
            <Text style={styles.secondaryButtonText}>Continue with Apple in browser</Text>
          </Pressable>
        </View>
      ) : null}
    </>
  );
}

function AccountTrackerDashboard({ bootstrap, account, authBridge, onSelectTab, onSelectChallenge, onOpenCompletedQuestDetail, onAccountUpdated, onScrollToY }: { bootstrap: MobileBootstrap; account: MobileAccountResponse | null; authBridge: MobileAuthBridge; onSelectTab: (tab: AppTab) => void; onSelectChallenge: (challengeId: string, nextTab?: AppTab) => void; onOpenChallengeDetail: (challengeId: string) => void; onOpenCompletedQuestDetail: (challengeId: string) => void; onAccountUpdated: AccountUpdatedCallback; onScrollToY: (y: number, animated?: boolean) => void }) {
  const signedIn = isAuthenticatedAccount(account) ? account : null;
  const [helpOpen, setHelpOpen] = useState(false);
  const [usernameEditorY, setUsernameEditorY] = useState(0);
  const [usernameFocusRequest, setUsernameFocusRequest] = useState<{ provider: ChessAccountProvider; token: number } | null>(null);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  if (!signedIn && authBridge.isSignedIn) {
    return (
      <View style={compactStyles.stack}>
        <View style={compactStyles.heroPanel}>
          <View style={compactStyles.topLine}>
            <Text accessibilityRole="header" style={compactStyles.kicker}>My Account</Text>
          </View>
          <Text style={compactStyles.heroTitle}>Account details are unavailable.</Text>
          <Text style={compactStyles.heroCopy}>You are still signed in. Retry loading your account details, or use the account controls below.</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Retry account details" style={styles.secondaryButtonWide} onPress={() => void onAccountUpdated()}>
            <Text style={styles.secondaryButtonText}>Retry account details</Text>
          </Pressable>
        </View>
        <AccountHelpSupportSection onOpenHelp={() => setHelpOpen(true)} />
        <HelpSupportModal visible={helpOpen} onClose={() => setHelpOpen(false)} signedIn={null} authBridge={authBridge} />
        <View style={compactStyles.heroPanel}>
          <Text accessibilityRole="header" style={compactStyles.kicker}>Danger zone</Text>
          <Text style={compactStyles.heroCopy}>You can still delete your account while account details are unavailable.</Text>
          {showDeleteAccount ? (
            <View style={styles.inputStack}>
              <Text style={styles.inputLabel}>Type DELETE MY ACCOUNT to confirm</Text>
              <TextInput
                accessibilityLabel="Account deletion confirmation"
                value={deleteConfirmation}
                autoCapitalize="characters"
                autoCorrect={false}
                placeholder="DELETE MY ACCOUNT"
                placeholderTextColor="rgba(255,247,232,.42)"
                style={styles.textInput}
                onChangeText={setDeleteConfirmation}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Permanently delete account"
                accessibilityState={{ disabled: deleteConfirmation !== "DELETE MY ACCOUNT" || deletingAccount }}
                disabled={deleteConfirmation !== "DELETE MY ACCOUNT" || deletingAccount}
                style={[compactStyles.logoutButton, (deleteConfirmation !== "DELETE MY ACCOUNT" || deletingAccount) && { opacity: 0.45 }]}
                onPress={() => void handleDeleteAccount()}
              >
                <Text style={compactStyles.logoutButtonText}>{deletingAccount ? "Deleting…" : "Permanently delete account"}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => { setShowDeleteAccount(false); setDeleteConfirmation(""); }}>
                <Text style={compactStyles.accountInfoText}>Cancel</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel="Delete account" style={compactStyles.logoutButton} onPress={() => setShowDeleteAccount(true)}>
              <Text style={compactStyles.logoutButtonText}>Delete account</Text>
            </Pressable>
          )}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Log out" style={compactStyles.logoutButton} onPress={() => void handleLogOut()}>
          <Text style={compactStyles.logoutButtonText}>Log out</Text>
        </Pressable>
      </View>
    );
  }
  if (!signedIn) {
    return (
      <View style={compactStyles.stack}>
        <View style={compactStyles.heroPanel}>
          <View style={compactStyles.topLine}>
            <Text accessibilityRole="header" style={compactStyles.kicker}>My Account</Text>
          </View>
          <Text style={compactStyles.heroTitle}>Sign in to sync your board.</Text>
          <Text style={compactStyles.heroCopy}>Sign in to save Side Quest progress, latest proof, Coat of Arms unlocks, and connected chess usernames.</Text>
          {authBridge.startAppleSignIn ? <NativeAppleSignInButton onPress={authBridge.startAppleSignIn} /> : null}
          <Pressable accessibilityRole="button" accessibilityLabel="Continue with Google" style={styles.secondaryButtonWide} onPress={() => authBridge.startGoogleSignIn ? void authBridge.startGoogleSignIn() : showNativeOnlyNotice("Sign-in is unavailable right now.")}>
            <SocialSignInButtonContent provider="google" label="Continue with Google" textStyle={styles.secondaryButtonText} />
          </Pressable>
          {authBridge.startFacebookSignIn ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Continue with Facebook" style={styles.secondaryButtonWide} onPress={() => void authBridge.startFacebookSignIn?.()}>
              <SocialSignInButtonContent provider="facebook" label="Continue with Facebook" textStyle={styles.secondaryButtonText} />
            </Pressable>
          ) : null}
          <PasswordAuthPanel authBridge={authBridge} onAccountUpdated={onAccountUpdated} />
        </View>
        <AccountHelpSupportSection onOpenHelp={() => setHelpOpen(true)} />
        <HelpSupportModal visible={helpOpen} onClose={() => setHelpOpen(false)} signedIn={null} authBridge={authBridge} />
      </View>
    );
  }

  const accountState = signedIn;

  function openUsernameEditor(provider: ChessAccountProvider) {
    setUsernameFocusRequest({ provider, token: Date.now() });
    const targetY = Math.max(usernameEditorY - 16, 0);
    onScrollToY(targetY, true);
    requestAnimationFrame(() => onScrollToY(targetY, true));
  }

  async function handleLogOut() {
    if (!authBridge.signOut) {
      Alert.alert("Log out", "Log out is unavailable right now.");
      return;
    }

    try {
      await authBridge.signOut();
      onSelectTab("home");
    } catch (caught) {
      Alert.alert("Log out", caught instanceof Error ? caught.message : "Please try again.");
    }
  }

  async function handleDeleteAccount() {
    if (deleteConfirmation !== "DELETE MY ACCOUNT" || deletingAccount) return;
    setDeletingAccount(true);
    try {
      const sessionToken = await authBridge.getSessionToken();
      const { signedOut } = await finalizeMobileAccountDeletion({
        deleteAccount: async () => {
          await deleteMobileAccount({ sessionToken, confirmation: deleteConfirmation });
        },
        signOut: authBridge.signOut,
      });
      setDeleteConfirmation("");
      setShowDeleteAccount(false);
      const accountDeletedMessage = signedOut
        ? "Your account was deleted and you have been signed out."
        : "Your account was deleted. Sign-out cleanup did not finish; close and reopen the app.";
      // The deletion endpoint removes the SQC/Clerk account, but does not
      // revoke Apple's separate authorization. Provider is not needed here.
      const appleRevocationHelp = "https://support.apple.com/en-us/102571";
      Alert.alert(
        "Account deleted",
        `${accountDeletedMessage}\n\nIf you used Sign in with Apple, we did not automatically revoke Apple’s separate app authorization. To remove it, open Apple Account settings (Settings → your name on iPhone or iPad), select Sign in with Apple, choose Side Quest Chess, and stop using Sign in with Apple for this app. This is separate from account deletion.`,
        [
          { text: "Apple’s instructions", onPress: () => void Linking.openURL(appleRevocationHelp).catch(() => {
            Alert.alert("Apple’s instructions", `Open this Apple Support page in your browser: ${appleRevocationHelp}`);
          }) },
          { text: "OK" },
        ],
      );
      onSelectTab("home");
    } catch (caught) {
      Alert.alert("Account deletion not confirmed", caught instanceof Error ? caught.message : "Please try again.");
    } finally {
      setDeletingAccount(false);
    }
  }

  return (
    <View style={compactStyles.stack}>
      <View style={compactStyles.heroPanel}>
        <View style={compactStyles.topLine}>
          <Text accessibilityRole="header" style={compactStyles.kicker}>My Account</Text>
        </View>
        <View style={compactStyles.accountIdentityCard}>
          <View style={compactStyles.accountIdentityAvatar}>
            {accountState.profile.imageUrl ? (
              <Image source={{ uri: accountState.profile.imageUrl }} style={compactStyles.accountIdentityAvatarImage} resizeMode="cover" />
            ) : (
              <Text style={compactStyles.accountIdentityAvatarText}>{accountState.profile.displayName.slice(0, 1).toUpperCase()}</Text>
            )}
          </View>
          <View style={compactStyles.accountIdentityCopy}>
            <View style={compactStyles.accountNameRow}>
              <Text style={[compactStyles.heroTitle, compactStyles.accountNameTitle]} numberOfLines={1}>{accountState.profile.displayName}</Text>
              <Text style={compactStyles.livePill}>Synced</Text>
            </View>
            {accountState.profile.email ? <Text style={compactStyles.accountInfoText}>{accountState.profile.email}</Text> : null}
            <Text style={compactStyles.accountInfoText}>Recently active: {formatAccountRecentActivity(accountState.profile.lastSignInAt)}</Text>
          </View>
        </View>
        <Text style={compactStyles.heroCopy}>{accountState.chessAccounts.hasAny ? "Proof checks ready. Side Quest Chess can check your public Lichess and Chess.com games." : "Add a public chess username before checking Side Quest proof."}</Text>
        <View style={compactStyles.readinessRow}>
          <ReadinessChip label="Lichess" value={accountState.chessAccounts.lichessUsername} onAdd={() => openUsernameEditor("lichess")} />
          <ReadinessChip label="Chess.com" value={accountState.chessAccounts.chessComUsername} onAdd={() => openUsernameEditor("chesscom")} />
        </View>
      </View>
      <AccountSoloSideQuestSection account={accountState} bootstrap={bootstrap} onSelectTab={onSelectTab} onSelectChallenge={onSelectChallenge} />
      <AccountProgressStatsSection account={accountState} onSelectTab={onSelectTab} />
      <ChessStrengthCard account={accountState} />
      <AccountTrophyList account={accountState} onSelectTab={onSelectTab} onOpenCompletedQuestDetail={onOpenCompletedQuestDetail} />
      <ChessUsernameEditor account={accountState} authBridge={authBridge} onSaved={onAccountUpdated} focusRequest={usernameFocusRequest} onLayout={(event) => setUsernameEditorY(event.nativeEvent.layout.y)} />
      <AccountHelpSupportSection onOpenHelp={() => setHelpOpen(true)} />
      <HelpSupportModal visible={helpOpen} onClose={() => setHelpOpen(false)} signedIn={accountState} authBridge={authBridge} />
      <View style={compactStyles.heroPanel}>
        <Text accessibilityRole="header" style={compactStyles.kicker}>Danger zone</Text>
        <Text style={compactStyles.heroCopy}>Permanently delete your Side Quest Chess account, Clerk sign-in, account profile, and saved progress. Previously shared public proof links are not revoked, and public game records remain at Lichess or Chess.com. This cannot be undone.</Text>
        {showDeleteAccount ? (
          <View style={styles.inputStack}>
            <Text style={styles.inputLabel}>Type DELETE MY ACCOUNT to confirm</Text>
            <TextInput
              accessibilityLabel="Account deletion confirmation"
              value={deleteConfirmation}
              autoCapitalize="characters"
              autoCorrect={false}
              placeholder="DELETE MY ACCOUNT"
              placeholderTextColor="rgba(255,247,232,.42)"
              style={styles.textInput}
              onChangeText={setDeleteConfirmation}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Permanently delete account"
              accessibilityState={{ disabled: deleteConfirmation !== "DELETE MY ACCOUNT" || deletingAccount }}
              disabled={deleteConfirmation !== "DELETE MY ACCOUNT" || deletingAccount}
              style={[compactStyles.logoutButton, (deleteConfirmation !== "DELETE MY ACCOUNT" || deletingAccount) && { opacity: 0.45 }]}
              onPress={() => void handleDeleteAccount()}
            >
              <Text style={compactStyles.logoutButtonText}>{deletingAccount ? "Deleting…" : "Permanently delete account"}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => { setShowDeleteAccount(false); setDeleteConfirmation(""); }}>
              <Text style={compactStyles.accountInfoText}>Cancel</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel="Delete account" style={compactStyles.logoutButton} onPress={() => setShowDeleteAccount(true)}>
            <Text style={compactStyles.logoutButtonText}>Delete account</Text>
          </Pressable>
        )}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Log out" style={compactStyles.logoutButton} onPress={() => void handleLogOut()}>
        <Text style={compactStyles.logoutButtonText}>Log out</Text>
      </Pressable>
    </View>
  );
}

function AccountSoloSideQuestSection({
  account,
  bootstrap,
  onSelectTab,
  onSelectChallenge,
}: {
  account: Extract<MobileAccountResponse, { authenticated: true }>;
  bootstrap: MobileBootstrap;
  onSelectTab: (tab: AppTab) => void;
  onSelectChallenge: (challengeId: string, nextTab?: AppTab) => void;
}) {
  const activeOfficialChallenge = account.activeQuest?.id ? bootstrap.challenges.find((challenge) => challenge.id === account.activeQuest?.id) ?? null : null;
  const activeCustomQuest = account.activeQuest?.id ? [...(account.customSideQuests ?? []), ...(account.communitySideQuests ?? [])].find((quest) => quest.id === account.activeQuest?.id) ?? null : null;
  const activeChallenge = activeOfficialChallenge ?? (account.activeQuest ? buildCustomActiveChallenge(account.activeQuest, activeCustomQuest) : null);
  const activeQuestReceipt = account.latestReceipt?.challengeId === account.activeQuest?.id ? account.latestReceipt : null;
  const latestCheckText = activeQuestReceipt?.headline ? normalizeCheckHeadline(activeQuestReceipt.headline) : null;
  const latestCheckPassed = Boolean(latestCheckText?.toLowerCase().includes("passed"));
  const soloStatus = account.activeQuest?.completed || latestCheckPassed ? "Completed" : account.activeQuest ? "Active" : "None";
  const soloTitle = account.activeQuest?.title ?? "Choose a Solo Side Quest";
  const soloMeta = account.activeQuest
    ? `${activeChallenge?.objective ?? activeChallenge?.proofCallout ?? "Waiting for your next public game."} · ${getProofCheckDisplay(formatLatestCheckTime(activeQuestReceipt?.checkedAt ?? account.activeQuest.verifiedAt), activeQuestReceipt)}`
    : "Pick one Side Quest to judge against your next public game.";
  const activeMultiplayer = getActiveMultiplayerQuestsForAccount(account);
  const hostedMultiplayer = activeMultiplayer.filter((quest) => quest.isOwner).length;
  const joinedMultiplayer = activeMultiplayer.length - hostedMultiplayer;
  const firstActiveMultiplayer = activeMultiplayer[0];
  const multiplayerStatus = activeMultiplayer.length ? `${activeMultiplayer.length} active` : "Open";
  const multiplayerMeta = activeMultiplayer.length
    ? `${hostedMultiplayer} hosted · ${joinedMultiplayer} joined · ${cleanMultiplayerTitle(firstActiveMultiplayer?.title ?? "Open Multiplayer Side Quest")}`
    : "Join an official table, join a community table, or create one for friends.";
  const customQuests = account.customSideQuests ?? [];
  const publishedCustom = customQuests.filter((quest) => quest.lifecycle !== "archived" && quest.lifecycle !== "draft").length;
  const draftCustom = customQuests.filter((quest) => quest.lifecycle === "draft").length;
  const customMeta = customQuests.length
    ? `${publishedCustom} playable · ${draftCustom} draft${draftCustom === 1 ? "" : "s"} · private by default`
    : "Build a private custom Side Quest for solo or multiplayer use.";
  const visibleCustomPreview = customQuests
    .filter((quest) => quest.lifecycle !== "archived")
    .slice(0, 2);

  return (
    <AppSection title="Your Side Quests" action="Browse Solo" onAction={() => onSelectTab("sideQuests")}>
      <AppRow
        title={`Solo Side Quest: ${soloTitle}`}
        meta={soloMeta}
        status={soloStatus}
        imageSource={activeChallenge ? getChallengeCoatImageSource(activeChallenge) : SQC_COAT_OF_ARMS_ASSET}
        glowSource={activeChallenge ? getChallengeCoatGlowSource(activeChallenge.id) : null}
        glowColor={getSafeBadgeColors(activeChallenge).glow}
        overlaySeal={account.activeQuest?.completed || latestCheckPassed}
        onPress={() => account.activeQuest?.id ? onSelectChallenge(account.activeQuest.id, "sideQuests") : onSelectTab("sideQuests")}
      />
      <AppRow
        title={activeMultiplayer.length ? "Active Multiplayer Side Quests" : "Multiplayer Side Quests"}
        meta={multiplayerMeta}
        status={multiplayerStatus}
        imageSource={SQC_MULTIPLAYER_SEAL_ASSET}
        onPress={() => onSelectTab("multiplayerSideQuests")}
      />
      <AppRow
        title="Your Custom Side Quests"
        meta={customMeta}
        status={customQuests.length ? `${customQuests.length} made` : "Create"}
        imageSource={getCustomQuestImageSource(null)}
        variant="seal"
        onPress={() => onSelectTab("sideQuests")}
      />
      {visibleCustomPreview.map((quest) => (
        <AppRow
          key={quest.id}
          title={`Created: ${cleanMultiplayerTitle(quest.title)}`}
          meta={quest.summary?.trim() || "Player-made Side Quest rule."}
          status={quest.lifecycle === "draft" ? "Draft" : quest.visibility === "public" ? "Public" : "Private"}
          imageSource={getCustomQuestImageSource(quest.badgeImageUrl)}
          variant="seal"
          onPress={() => onSelectTab("sideQuests")}
        />
      ))}
    </AppSection>
  );
}

function AccountProgressStatsSection({ account, onSelectTab }: { account: Extract<MobileAccountResponse, { authenticated: true }>; onSelectTab: (tab: AppTab) => void }) {
  const completedCount = account.completedQuests.length;
  const multiplayerTrophyCount = account.multiplayerTrophies?.length ?? 0;
  const customQuests = account.customSideQuests ?? [];
  const customTries = customQuests.reduce((sum, quest) => sum + (quest.stats?.soloAttempts ?? 0) + (quest.stats?.multiplayerAttempts ?? 0), 0);
  const customWins = customQuests.reduce((sum, quest) => sum + (quest.stats?.soloCompletions ?? 0) + (quest.stats?.multiplayerFulfillments ?? 0), 0);
  const proofCount = account.progress.proofReceiptCount;

  return (
    <AppSection title="Progress & Stats" action="Details" onAction={() => onSelectTab("coatOfArms")}>
      <View style={compactStyles.statsPanel}>
        <View style={compactStyles.metricGrid}>
          <CompactMetric label="Completed" value={`${completedCount}`} />
          <CompactMetric label="Proofs" value={`${proofCount}`} />
          <CompactMetric label="Coats of Arms" value={`${completedCount + multiplayerTrophyCount}`} />
          <CompactMetric label="Podiums" value={`${multiplayerTrophyCount}`} />
        </View>
        <Text style={compactStyles.micro}>Custom Side Quests: {customQuests.length} made · {customTries} tries · {customWins} wins</Text>
        <Text style={compactStyles.micro}>Multiplayer trophies: {multiplayerTrophyCount} podium{multiplayerTrophyCount === 1 ? "" : "s"}</Text>
      </View>
    </AppSection>
  );
}

function AccountTrophyList({ account, onSelectTab, onOpenCompletedQuestDetail }: { account: Extract<MobileAccountResponse, { authenticated: true }>; onSelectTab: (tab: AppTab) => void; onOpenCompletedQuestDetail: (challengeId: string) => void }) {
  const trophies = account.multiplayerTrophies ?? [];
  const officialTrophies = trophies.filter((trophy) => trophy.source === "official");
  const communityTrophies = trophies.filter((trophy) => trophy.source !== "official");
  const completedQuests = account.completedQuests ?? [];
  const hasAnyTrophies = trophies.length > 0 || completedQuests.length > 0;
  const previewTrophies = [...officialTrophies, ...communityTrophies].slice(0, 4);

  return (
    <AppSection title="Trophy Cabinet" action="Open Trophy Cabinet" onAction={() => onSelectTab("coatOfArms")}>
      {previewTrophies.map((trophy) => (
        <AppRow
          key={`multiplayer-${trophy.id}`}
          title={trophy.title}
          meta={`${trophy.source === "official" ? "Official Multiplayer trophy" : "Community Multiplayer trophy"} · ${trophy.rankLabel}`}
          sourceBadge={trophy.source === "official" ? "Official Multiplayer" : "Community Multiplayer"}
          status={undefined}
          statusImageSource={getMultiplayerTrophySealSource(trophy.placement)}
          imageSource={trophy.source === "official" ? SQC_MULTIPLAYER_SEAL_ASSET : SQC_COAT_OF_ARMS_ASSET}
          onPress={() => Alert.alert("Multiplayer trophy", `${trophy.title}\n${trophy.rankLabel}\n\nThis trophy stays in the app.`)}
        />
      ))}
      {completedQuests.slice(0, 5).map((quest) => (
        <AppRow
          key={`solo-${quest.id}`}
          title={cleanMultiplayerTitle(quest.title)}
          meta={`Coat of Arms: ${quest.badgeName}`}
          status={undefined}
          statusImageSource={SQC_COMPLETED_RED_SEAL_ASSET}
          imageSource={getRowImageSource(quest.badgeImageUrl)}
          onPress={() => onOpenCompletedQuestDetail(quest.id)}
        />
      ))}
      {!hasAnyTrophies ? (
        <AppRow title="No trophies yet" meta="Complete a Side Quest to unlock your first Coat of Arms." onPress={() => onSelectTab("sideQuests")} />
      ) : null}
    </AppSection>
  );
}

function CompactMetric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <View style={compactStyles.metricBox}>
      {typeof value === "string" ? <Text style={compactStyles.metricValue}>{value}</Text> : value}
      <Text style={compactStyles.metricLabel} numberOfLines={2}>{label}</Text>
    </View>
  );
}

function CompactStatusRow({ label, title, meta, onPress }: { label: string; title: string; meta: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" style={compactStyles.statusRow} onPress={onPress}>
      <Text style={compactStyles.rowLabel}>{label}</Text>
      <View style={compactStyles.rowCopy}>
        <Text style={compactStyles.rowTitle} numberOfLines={1}>{title}</Text>
        <Text style={compactStyles.rowMeta} numberOfLines={1}>{meta}</Text>
      </View>
      <Text style={compactStyles.chevron}>›</Text>
    </Pressable>
  );
}

function CompactQuestRow({ challenge, active, completed, onPress }: { challenge: MobileChallenge; active: boolean; completed: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" style={compactStyles.questRow} onPress={onPress}>
      <Image source={{ uri: getChallengeCoatImageUrl(challenge) ?? absoluteAssetUrl("/badges/v6/proof-loop-test-badge.png") }} style={compactStyles.questIcon} resizeMode="contain" />
      <View style={compactStyles.rowCopy}>
        <Text style={compactStyles.rowTitle} numberOfLines={1}>{challenge.title}</Text>
        <Text style={compactStyles.rowMeta} numberOfLines={1}>{challenge.objective}</Text>
      </View>
      <View style={compactStyles.questPill}>
        <Text style={compactStyles.questPillText}>{completed ? "Done" : active ? "Now" : "Coat of Arms"}</Text>
      </View>
    </Pressable>
  );
}
function HomeScreen({
  bootstrap,
  account,
  onSelectTab,
  onSelectChallenge,
}: {
  bootstrap: MobileBootstrap;
  account: MobileAccountResponse | null;
  onSelectTab: (tab: AppTab) => void;
  onSelectChallenge: (challengeId: string, nextTab?: AppTab) => void;
}) {
  const signedInAccount = isAuthenticatedAccount(account) ? account : null;
  const isSignedIn = Boolean(signedInAccount);
  const completedChallengeIds = new Set(signedInAccount?.progress.completedChallengeIds ?? []);
  const backendRandomIds = bootstrap.discovery?.randomPoolIds ?? [];
  const backendRandomIdSet = new Set(backendRandomIds);
  const backendRandomPool = backendRandomIds.length ? bootstrap.challenges.filter((challenge) => backendRandomIdSet.has(challenge.id)) : bootstrap.challenges;
  const randomChallengePool = backendRandomPool.filter((challenge) => challenge.id !== signedInAccount?.activeQuest?.id && !completedChallengeIds.has(challenge.id));
  const randomFallbackPool = randomChallengePool.length > 0 ? randomChallengePool : backendRandomPool;
  const handleRandomSoloQuest = () => {
    if (randomFallbackPool.length === 0) return;

    const challenge = randomFallbackPool[Math.floor(Math.random() * randomFallbackPool.length)];
    onSelectChallenge(challenge.id, "sideQuests");
  };
  const fallbackSuggestedPath = [
    {
      id: "cautiously-heroic",
      label: "Cautiously heroic",
      copy: "I want chaos, but survivable.",
      cta: "Start with Knights Before Coffee",
      challengeId: "knights-before-coffee",
    },
    {
      id: "recklessly-meaningful",
      label: "Recklessly meaningful",
      copy: "I can handle one objectively bad idea.",
      cta: "Try No Castle Club",
      challengeId: "no-castle-club",
    },
    {
      id: "historically-unwise",
      label: "Historically unwise",
      copy: "I am here to become a cautionary tale.",
      cta: "Lose the queen, win anyway",
      challengeId: "queen-never-heard-of-her",
    },
  ];
  const suggestedPath = bootstrap.discovery?.suggestedPath?.length ? bootstrap.discovery.suggestedPath : fallbackSuggestedPath;
  const heroismChoices = suggestedPath
    .map((option) => {
      const challenge = bootstrap.challenges.find((candidate) => candidate.id === option.challengeId);
      return challenge ? { ...option, challenge } : null;
    })
    .filter((entry): entry is { id: string; label: string; copy: string; cta: string; challengeId: string; challenge: MobileChallenge } => Boolean(entry));

  return (
    <View style={styles.screenStack}>
      <View style={styles.homeHeroCard}>
        <CardGradientGlows />
        <Text accessibilityRole="header" style={styles.homeHeroTitle}>Chess, but with stupidly hard side quests.</Text>
        <Text style={styles.homeHeroBody}>
          {isSignedIn
            ? "Pick a Solo Side Quest or join a Multiplayer Side Quest, play a real Lichess or Chess.com game, then come back for automatic proof."
            : "Sign in, connect your public chess usernames, choose one ridiculous Solo Side Quest or Multiplayer Side Quest, play on Lichess or Chess.com and let Side Quest Chess check your latest public games."}
        </Text>
        <View style={styles.homeHeroActions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Go on a Solo Side Quest" testID="home-go-solo-side-quest" style={styles.primaryButtonWide} onPress={() => onSelectTab("sideQuests")}>
            <Text style={styles.primaryButtonText}>Go on a Solo Side Quest</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Join a Multiplayer Side Quest" testID="home-join-multiplayer-side-quest" style={styles.secondaryButtonWide} onPress={() => onSelectTab("multiplayerSideQuests")}>
            <Text style={styles.secondaryButtonText}>Join a Multiplayer Side Quest</Text>
          </Pressable>
        </View>
        <View style={styles.homeRitualStrip} accessibilityLabel="Side Quest Chess workflow">
          <Text style={styles.homeRitualStep}>Pick</Text>
          <Text style={styles.homeRitualArrow}>→</Text>
          <Text style={styles.homeRitualStep}>Play</Text>
          <Text style={styles.homeRitualArrow}>→</Text>
          <Text style={styles.homeRitualStep}>Prove</Text>
          <Text style={styles.homeRitualArrow}>→</Text>
          <Text style={styles.homeRitualStep}>Collect Coat of Arms</Text>
        </View>
      </View>

      <View style={styles.whereBeginCard}>
        <Text style={styles.eyebrow}>Where to begin</Text>
      <Text accessibilityRole="header" style={styles.sectionTitle}>How heroic are you feeling today?</Text>
        <Text style={styles.sectionBody}>Pick a starting quest based on your current tolerance for terrible chess decisions.</Text>
        <View style={styles.heroismChoiceList}>
          {heroismChoices.map(({ label, copy, cta, challenge }) => (
            <HeroismChoiceCard key={challenge.id} label={label} copy={copy} cta={cta} challenge={challenge} onPress={() => onSelectChallenge(challenge.id, "sideQuests")} />
          ))}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Surprise me with a random Solo Side Quest" testID="home-random-solo-side-quest" style={styles.secondaryButtonWide} onPress={handleRandomSoloQuest}>
          <Text style={styles.secondaryButtonText}>Surprise me with a random Solo Side Quest</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Find your own path" testID="home-find-own-path" onPress={() => onSelectTab("sideQuests")}>
          <Text style={styles.heroismCustomPath}>Or go find your own path.</Text>
        </Pressable>
      </View>

      {!isSignedIn ? <AppRitualCard /> : null}

      {!isSignedIn ? (
        <View style={styles.multiplayerCalloutCard}>
          <Text style={styles.eyebrow}>Multiplayer Side Quests</Text>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Same nonsense, now with witnesses.</Text>
          <Text style={styles.sectionBody}>Join public Multiplayer Side Quests, inspect the rules before committing, or sign in when you want to create one and invite friends.</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Join Multiplayer Side Quests" testID="home-join-multiplayer-callout" style={styles.secondaryButtonWide} onPress={() => onSelectTab("multiplayerSideQuests")}>
            <Text style={styles.secondaryButtonText}>Join Multiplayer Side Quests</Text>
          </Pressable>
        </View>
      ) : null}

      {isSignedIn ? (
        <View style={styles.homeStatusCard}>
          <Text style={styles.eyebrow}>Active Solo Side Quest</Text>
          <Text accessibilityRole="header" style={styles.sectionTitle}>{signedInAccount?.activeQuest ? signedInAccount.activeQuest.title : "No active Solo Side Quest yet."}</Text>
          <Text style={styles.sectionBody}>{signedInAccount?.activeQuest ? "Open the active Side Quest page for rules, badge details, and the next weird chess Side Quest." : "Choose one Solo Side Quest first so My Side Quests knows which weird rule to judge after your next public game."}</Text>
          <View style={styles.scoreboardRow}>
            <BigScore label="Completed" value={`${signedInAccount?.progress.totalCompletedChallenges ?? 0}`} />
            <BigScore label="Coat of Arms" value={`${signedInAccount?.progress.totalCompletedChallenges ?? 0}`} />
            <BigScore label="Proofs" value={`${signedInAccount?.progress.proofReceiptCount ?? 0}`} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function GradientBackdrop({ challenge }: { challenge?: MobileChallenge | null }) {
  const primary = getSafeBadgeColors(challenge).primary;
  const secondary = getSafeBadgeColors(challenge).secondary;
  const glow = getSafeBadgeColors(challenge).glow ?? primary;

  return (
    <View pointerEvents="none" style={styles.appGradientFrame}>
      <LinearGradient
        colors={[colorWithAlpha(glow, 0.52), colorWithAlpha(primary, 0.22), "rgba(6,5,7,.98)", "#020204"]}
        locations={[0, 0.28, 0.68, 1]}
        start={{ x: 0.34, y: 0 }}
        end={{ x: 0.78, y: 1 }}
        style={styles.appGradientLayer}
      />
      <LinearGradient
        colors={[colorWithAlpha(secondary, 0.30), colorWithAlpha(secondary, 0.09), "rgba(0,0,0,0)"]}
        locations={[0, 0.44, 1]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.12, y: 0.74 }}
        style={styles.appGradientLayer}
      />
      <LinearGradient
        colors={["rgba(255,247,232,.08)", "rgba(245,200,106,.06)", "rgba(0,0,0,0)"]}
        locations={[0, 0.36, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.72, y: 0.5 }}
        style={styles.appGradientLayer}
      />
    </View>
  );
}

function CardGradientGlows() {
  return (
    <View pointerEvents="none" style={styles.cardGradientFrame}>
      <LinearGradient colors={["rgba(245,200,106,.34)", "rgba(255,247,232,.10)", "rgba(23,17,25,.10)"]} locations={[0, 0.48, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cardGradientLayer} />
      <LinearGradient colors={["rgba(255,95,159,.38)", "rgba(255,95,159,.12)", "rgba(255,95,159,0)"]} locations={[0, 0.45, 1]} start={{ x: 1, y: 0 }} end={{ x: 0.18, y: 0.72 }} style={styles.cardGradientLayer} />
      <LinearGradient colors={["rgba(118,169,255,0)", "rgba(118,169,255,.18)"]} locations={[0.2, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.85, y: 1 }} style={styles.cardGradientLayer} />
    </View>
  );
}

function HeroismChoiceCard({ label, copy, cta, challenge, onPress }: { label: string; copy: string; cta: string; challenge: MobileChallenge; onPress: () => void }) {
  const badgeSource = getChallengeCoatImageSource(challenge);
  const glowSource = getChallengeCoatGlowSource(challenge.id);
  const glowColor = getSafeBadgeColors(challenge).glow;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={cta} testID={`home-heroism-${challenge.id}`} style={styles.heroismChoiceCard} onPress={onPress}>
      <View style={styles.heroismBadgeFrame}>
        <Image source={glowSource} style={[styles.heroismBadgeGlowImage, { tintColor: glowColor }]} resizeMode="contain" />
        <Image source={badgeSource} style={styles.heroismBadgeImage} resizeMode="contain" />
      </View>
      <View style={styles.heroismChoiceCopy}>
        <Text style={styles.heroismChoiceLabel}>{label}</Text>
        <Text style={styles.heroismChoiceSmall}>{copy}</Text>
        <Text style={styles.heroismChoiceCta}>{cta}</Text>
      </View>
    </Pressable>
  );
}

function AppRitualCard({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.appRitualCard}>
      <Text style={styles.eyebrow}>WHAT HAPPENS AFTER SIGN-IN</Text>
      <Text accessibilityRole="header" style={styles.sectionTitle}>A tiny ritual, not another chess dashboard.</Text>
      {!compact ? <Text style={styles.sectionBody}>The whole Side Quest Chess loop now stays inside this app.</Text> : null}
      <View style={styles.appRitualSteps}>
        <FlowStep done title="Choose solo or multiplayer" body="Start one Side Quest for yourself, or join a Multiplayer Side Quest when the bad idea deserves witnesses." />
        <FlowStep title="Play where you already play" body="Use a normal public Lichess or Chess.com game. Side Quest Chess never asks for chess-site passwords." />
        <FlowStep title="Get the receipt" body="Side Quest Chess checks your latest public game and updates your proof, progress, and leaderboard results." />
      </View>
    </View>
  );
}
function BottomNav({ activeTab, account, bottomInset, onSelectTab }: { activeTab: AppTab; account: MobileAccountResponse | null; bottomInset: number; onSelectTab: (tab: AppTab) => void }) {
  const authenticated = isAuthenticatedAccount(account);

  return (
    <View style={[styles.bottomNavBar, { paddingBottom: Math.max(bottomInset, 0) }]} accessibilityRole="tablist" accessibilityLabel="Primary app navigation">
      {TABS.map((tab) => (
        <Pressable
          key={tab.id}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === tab.id }}
          accessibilityLabel={`Open ${tab.label}`}
          testID={`mobile-bottom-nav-${tab.id}`}
          style={[styles.bottomNavItem, activeTab === tab.id && styles.bottomNavItemActive]}
          onPress={() => onSelectTab(tab.id)}
        >
          <View style={[styles.bottomNavIconFrame, activeTab === tab.id && styles.bottomNavIconFrameActive]}>
            {tab.iconKind === "image" ? (
              <Image source={{ uri: absoluteAssetUrl(tab.imagePath) }} style={tab.id === "coatOfArms" ? styles.bottomNavCoatImage : tab.id === "sideQuests" ? styles.bottomNavSideQuestImage : styles.bottomNavLogoImage} resizeMode="contain" />
            ) : tab.id === "account" && authenticated ? (
              <View style={[styles.bottomNavLoggedInBadge, activeTab === tab.id && styles.bottomNavLoggedInBadgeActive]}>
                <MaterialCommunityIcons name="shield-check" size={21} color={activeTab === tab.id ? "#17120c" : colors.green} />
              </View>
            ) : (
              <MaterialCommunityIcons name={tab.iconName} size={24} color={activeTab === tab.id ? colors.gold : colors.muted} />
            )}
          </View>
          <Text style={[styles.bottomNavText, activeTab === tab.id && styles.bottomNavTextActive]} numberOfLines={1}>{tab.label}</Text>
          {activeTab === tab.id ? <View style={styles.bottomNavActiveDot} /> : null}
        </Pressable>
      ))}
    </View>
  );
}
function ActiveScreen({
  activeTab,
  bootstrap,
  catalogMode,
  selectedChallenge,
  account,
  soloAccount,
  authBridge,
  onSelectChallenge,
  pendingSideQuestDetailId,
  pendingCompletedDetailId,
  pendingSideQuestCatalogIntent,
  onOpenChallengeDetail,
  onOpenCompletedQuestDetail,
  onConsumePendingQuestOpen,
  onSelectTab,
  onOpenMultiplayerCreate,
  onOpenSupport,
  pendingMultiplayerCreateOpenToken,
  pendingMultiplayerCreateQuestId,
  onConsumePendingMultiplayerCreate,
  onRefreshActiveProof,
  homeProofRefreshFeedback,
  onAccountUpdated,
  scrollOffsetY,
  onScrollToY,
}: {
  activeTab: AppTab;
  bootstrap: MobileBootstrap;
  catalogMode: "live" | "offline";
  selectedChallenge: MobileChallenge;
  account: MobileAccountResponse | null;
  soloAccount: MobileAccountResponse | null;
  authBridge: MobileAuthBridge;
  onSelectChallenge: (challengeId: string, nextTab?: AppTab) => void;
  pendingSideQuestDetailId: string | null;
  pendingCompletedDetailId: string | null;
  pendingSideQuestCatalogIntent: SideQuestCatalogIntent | null;
  onOpenChallengeDetail: (challengeId: string) => void;
  onOpenCompletedQuestDetail: (challengeId: string) => void;
  onConsumePendingQuestOpen: () => void;
  onSelectTab: (tab: AppTab) => void;
  onOpenMultiplayerCreate: (questId?: string) => void;
  onOpenSupport: () => void;
  pendingMultiplayerCreateOpenToken: number;
  pendingMultiplayerCreateQuestId: string | null;
  onConsumePendingMultiplayerCreate: () => void;
  onRefreshActiveProof: (challengeId: string) => Promise<MobileHomeProofRefreshFeedback | null>;
  homeProofRefreshFeedback: MobileHomeProofRefreshFeedback | null;
  onAccountUpdated: AccountUpdatedCallback;
  scrollOffsetY: number;
  onScrollToY: (y: number, animated?: boolean) => void;
}) {
  switch (activeTab) {
    case "home":
      return <TodayDashboard bootstrap={bootstrap} account={soloAccount} authBridge={authBridge} onSelectTab={onSelectTab} onOpenMultiplayerCreate={onOpenMultiplayerCreate} onOpenSupport={onOpenSupport} onSelectChallenge={onSelectChallenge} onOpenChallengeDetail={onOpenChallengeDetail} onRefreshActiveProof={onRefreshActiveProof} homeProofRefreshFeedback={homeProofRefreshFeedback} onAccountUpdated={onAccountUpdated} />;
    case "sideQuests":
      return <QuestBoardDashboard bootstrap={bootstrap} selectedChallenge={selectedChallenge} pendingSideQuestDetailId={pendingSideQuestDetailId} pendingCompletedDetailId={pendingCompletedDetailId} pendingSideQuestCatalogIntent={pendingSideQuestCatalogIntent} onConsumePendingQuestOpen={onConsumePendingQuestOpen} account={soloAccount} authBridge={authBridge} onSelectChallenge={onSelectChallenge} onSelectTab={onSelectTab} onAccountUpdated={onAccountUpdated} onOpenChallengeDetail={onOpenChallengeDetail} onOpenMultiplayerCreate={onOpenMultiplayerCreate} onOpenSupport={onOpenSupport} scrollOffsetY={scrollOffsetY} />;
    case "multiplayerSideQuests":
      return <MultiplayerSideQuestsScreen bootstrap={bootstrap} account={account} authBridge={authBridge} onSelectTab={onSelectTab} pendingCreateOpenToken={pendingMultiplayerCreateOpenToken} pendingCreateQuestId={pendingMultiplayerCreateQuestId} onConsumePendingCreateOpen={onConsumePendingMultiplayerCreate} onAccountUpdated={onAccountUpdated} />;
    case "officialLeaderboards":
      return <OfficialMultiplayerLeaderboardsScreen bootstrap={bootstrap} account={account} authBridge={authBridge} onSelectTab={onSelectTab} onAccountUpdated={onAccountUpdated} />;
    case "coatOfArms":
      return <CoatBoardDashboard bootstrap={bootstrap} account={soloAccount} authBridge={authBridge} onOpenChallengeDetail={onOpenChallengeDetail} onOpenCompletedQuestDetail={onOpenCompletedQuestDetail} onClose={() => onSelectTab("home")} onAccountUpdated={onAccountUpdated} onSelectTab={onSelectTab} />;
    case "account":
      return <AccountTrackerDashboard bootstrap={bootstrap} account={account} authBridge={authBridge} onSelectTab={onSelectTab} onSelectChallenge={onSelectChallenge} onOpenChallengeDetail={onOpenChallengeDetail} onOpenCompletedQuestDetail={onOpenCompletedQuestDetail} onAccountUpdated={onAccountUpdated} onScrollToY={onScrollToY} />;
  }
}

function SideQuestsScreen({
  bootstrap,
  selectedChallenge,
  account,
  authBridge,
  onSelectChallenge,
  onSelectTab,
  onAccountUpdated,
  onOpenChallengeDetail,
}: {
  bootstrap: MobileBootstrap;
  catalogMode: "live" | "offline";
  selectedChallenge: MobileChallenge;
  account: MobileAccountResponse | null;
  authBridge: MobileAuthBridge;
  onSelectChallenge: (challengeId: string, nextTab?: AppTab) => void;
  onSelectTab: (tab: AppTab) => void;
  onAccountUpdated: AccountUpdatedCallback;
  onOpenChallengeDetail: (challengeId: string) => void;
}) {
  const soloMode = resolveMobileSoloMode({ ...authBridge, accountAuthenticated: isAuthenticatedAccount(account) });
  const signedInAccount = soloMode === "account" && isAuthenticatedAccount(account) ? account : null;
  const completedIds = new Set(signedInAccount ? signedInAccount.completedQuests.map((quest) => quest.id) : []);
  const activeQuestId = signedInAccount?.activeQuest && !signedInAccount.activeQuest.completed ? signedInAccount.activeQuest.id : null;
  const availableCount = bootstrap.challenges.length;
  const completedCount = completedIds.size;
  const questHubGroups = bootstrap.discovery?.questHubGroups ?? [];
  const [customCreateOpen, setCustomCreateOpen] = useState(false);
  const customBuilderCloseButtonRef = useRef<PressableRef>(null);
  const [customDetailId, setCustomDetailId] = useState<string | null>(null);
  const [sideQuestCatalogTab, setSideQuestCatalogTab] = useState<"official" | "community">("official");
  const [customConditionEditorOpen, setCustomConditionEditorOpen] = useState(false);
  const [customQuestName, setCustomQuestName] = useState("My custom Side Quest");
  const [customRuleLogic, setCustomRuleLogic] = useState<CustomRuleLogic>("all");
  const [customRulePiece, setCustomRulePiece] = useState<CustomRulePiece>("queen");
  const [customRuleOwner, setCustomRuleOwner] = useState<CustomRuleOwner>("my");
  const [customRuleCondition, setCustomRuleCondition] = useState<CustomRuleCondition>("game result");
  const [customRuleTiming, setCustomRuleTiming] = useState<CustomRuleTiming>("by move");
  const [customRuleMoveNumber, setCustomRuleMoveNumber] = useState("15");
  const [customRuleQuantifier, setCustomRuleQuantifier] = useState<CustomRuleQuantifier>("any one");
  const [customRuleCount, setCustomRuleCount] = useState(1);
  const [customRuleIdentity, setCustomRuleIdentity] = useState("original");
  const [customRuleTargetSquare, setCustomRuleTargetSquare] = useState("e4");
  const [customRuleMoveSequence, setCustomRuleMoveSequence] = useState("e4 e5 Nf3");
  const [customRuleOpeningSequence, setCustomRuleOpeningSequence] = useState("1.e4 e5 2.f4");
  const [customRuleResult, setCustomRuleResult] = useState<CustomRuleResult>("win");
  const [customRuleNegated, setCustomRuleNegated] = useState(false);
  const [customRequirements, setCustomRequirements] = useState<CustomRuleRequirement[]>([]);
  const customRequirementIdCounter = useRef(0);
  const [customEditingRequirementId, setCustomEditingRequirementId] = useState<string | null>(null);
  const customConditionStateRef = useRef<CustomConditionState<CustomRuleRequirement>>({ conditions: [], editorOpen: false, editingId: null });
  const { message: customConditionFeedback, setMessage: setCustomConditionFeedback } = useAccessibleActionFeedback();
  const [customConditionFeedbackRevision, setCustomConditionFeedbackRevision] = useState(0);
  const [customDrafts, setCustomDrafts] = useState<CustomLibraryQuest[]>([]);
  const serverCustomDrafts: CustomLibraryQuest[] = isAuthenticatedAccount(account) ? (account.customSideQuests ?? []).map((quest) => ({ id: quest.id, name: quest.title, summary: quest.summary, config: quest.config, visibility: quest.visibility ?? "private", lifecycle: quest.lifecycle ?? "published", badgeImageUrl: quest.badgeImageUrl ?? null, stats: quest.stats })) : [];
  const visibleCustomDrafts = serverCustomDrafts.length ? serverCustomDrafts : customDrafts;
  const customDetailDraft = customDetailId ? visibleCustomDrafts.find((draft) => draft.id === customDetailId) ?? null : null;
  const customDetailCompletedQuest = customDetailDraft && signedInAccount ? signedInAccount.completedQuests.find((quest) => quest.id === customDetailDraft.id) ?? null : null;
  const customDetailLatestReceipt = customDetailDraft && signedInAccount?.latestReceipt?.challengeId === customDetailDraft.id ? signedInAccount.latestReceipt : null;
  const customDetailActive = Boolean(customDetailDraft && activeQuestId === customDetailDraft.id);
  const currentCustomRequirement = {
    piece: customRulePiece,
    owner: customRuleOwner,
    condition: customRuleCondition,
    timing: customRuleTiming,
    moveNumber: normalizeCustomMoveNumber(customRuleMoveNumber),
    quantifier: customRuleQuantifier,
    count: normalizeCustomRuleCount(customRulePiece, customRuleCount),
    identity: normalizeCustomPieceIdentity(customRulePiece, customRuleIdentity),
    targetSquare: normalizeCustomSquare(customRuleTargetSquare),
    moveSequence: normalizeCustomMoveSequence(customRuleMoveSequence),
    openingSequence: normalizeCustomOpeningSequence(customRuleOpeningSequence),
    result: customRuleResult,
    negated: customRuleNegated,
  };
  const customRuleRequirements = customRequirements.map(({ id: _id, ...requirement }) => requirement);
  const customRuleSummary = customRuleRequirements.length ? buildCustomRuleSetSummary({ logic: customRuleLogic, requirements: customRuleRequirements }) : "Add at least one condition before this Side Quest can be scored.";
  const customRuleConfig = buildCustomPieceRuleConfig({ logic: customRuleLogic, requirements: customRuleRequirements });
  const customBadgePreviewUrl = getCustomCoatPreviewUrl(customRuleRequirements, customQuestName);
  const canPublishCustomQuest = customRequirements.length > 0 || customConditionEditorOpen;
  const customConditionSlotCount = getCustomConditionSlotCount(customRequirements.length, customConditionEditorOpen, customEditingRequirementId);

  function applyCustomConditionState(next: CustomConditionState<CustomRuleRequirement>) {
    customConditionStateRef.current = next;
    setCustomRequirements([...next.conditions]);
    setCustomConditionEditorOpen(next.editorOpen);
    setCustomEditingRequirementId(next.editingId);
  }

  function openCustomBuilder() {
    setCustomConditionFeedback(null);
    setCustomCreateOpen(true);
  }

  function loadCustomRequirement(requirement: CustomRuleRequirement) {
    setCustomRulePiece(requirement.piece);
    setCustomRuleOwner(requirement.owner);
    setCustomRuleCondition(requirement.condition);
    setCustomRuleTiming(requirement.timing);
    setCustomRuleMoveNumber(String(requirement.moveNumber));
    setCustomRuleQuantifier(requirement.quantifier);
    setCustomRuleCount(requirement.count);
    setCustomRuleIdentity(requirement.identity);
    setCustomRuleTargetSquare(requirement.targetSquare);
    setCustomRuleMoveSequence(requirement.moveSequence || "e4 e5 Nf3");
    setCustomRuleOpeningSequence(requirement.openingSequence || "1.e4 e5 2.f4");
    setCustomRuleResult(requirement.result || "win");
    setCustomRuleNegated(requirement.negated);
  }

  function openNewCustomRequirement() {
    const transition = transitionCustomConditionState(customConditionStateRef.current, { type: "open-new" });
    if (transition.accepted) applyCustomConditionState(transition.state);
  }

  function applyCustomQuestTemplate(template: (typeof CUSTOM_QUEST_TEMPLATES)[number]) {
    customRequirementIdCounter.current += 1;
    setCustomQuestName(template.title);
    setCustomRuleCondition(template.condition);
    setCustomRuleResult(template.result);
    setCustomRulePiece(template.piece);
    setCustomRuleOwner("my");
    setCustomRuleNegated(false);
    applyCustomConditionState({ conditions: [{ id: `template-condition-${customRequirementIdCounter.current}`, piece: template.piece, owner: "my", condition: template.condition, timing: "by move", moveNumber: 15, quantifier: "any one", count: 1, identity: "original", targetSquare: "e4", moveSequence: "e4 e5 Nf3", openingSequence: "1.e4 e5 2.f4", result: template.result, negated: false }], editorOpen: false, editingId: null });
  }

  function closeCustomBuilder() {
    const hasUnsavedWork = customQuestName.trim() !== "My custom Side Quest" || customRequirements.length > 0 || customConditionEditorOpen;
    if (!hasUnsavedWork) {
      setCustomCreateOpen(false);
      return;
    }
    Alert.alert("Discard custom Side Quest?", "You have unsaved custom Side Quest changes.", [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: () => setCustomCreateOpen(false) },
    ]);
  }

  function focusCustomBuilderCloseButton() {
    const nodeHandle = findNodeHandle(customBuilderCloseButtonRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  function editCustomRequirement(requirement: CustomRuleRequirement) {
    loadCustomRequirement(requirement);
    applyCustomConditionState({ ...customConditionStateRef.current, editorOpen: true, editingId: requirement.id });
  }

  function saveCustomRequirement() {
    const currentState = customConditionStateRef.current;
    const validationError = getCustomRequirementValidation(currentCustomRequirement);
    if (validationError) {
      Alert.alert("Condition needs one fix", validationError);
      return false;
    }

    const nextRequirements = getCustomRequirementsIncludingOpenCondition(false);
    if (!nextRequirements) return false;
    const savedConditionFeedback = getCustomConditionSaveFeedback(currentState, nextRequirements);
    if (!savedConditionFeedback) return false;
    applyCustomConditionState({ conditions: nextRequirements, editorOpen: false, editingId: null });
    setCustomConditionFeedback(savedConditionFeedback);
    setCustomConditionFeedbackRevision(getNextCustomConditionFeedbackRevision);
    return true;
  }

  function getCustomRequirementsIncludingOpenCondition(allowInvalidDraft: boolean) {
    const currentState = customConditionStateRef.current;
    if (!currentState.editorOpen) {
      return [...currentState.conditions];
    }

    const validationError = getCustomRequirementValidation(currentCustomRequirement);
    if (validationError && !allowInvalidDraft) {
      Alert.alert("Condition needs one fix", validationError);
      return null;
    }

    const transition = transitionCustomConditionState(customConditionStateRef.current, { type: "save", condition: { id: currentState.editingId ?? `draft-condition-${customRequirementIdCounter.current + 1}`, ...currentCustomRequirement } });
    if (!transition.accepted) {
      Alert.alert("Condition limit reached", "Delete one saved condition before adding another.");
      return null;
    }
    if (!currentState.editingId) customRequirementIdCounter.current += 1;
    return [...transition.state.conditions];
  }

  function duplicateCustomRequirement(requirement: CustomRuleRequirement) {
    const currentState = customConditionStateRef.current;
    const duplicatedIndex = currentState.conditions.findIndex((candidate) => candidate.id === requirement.id);
    if (duplicatedIndex < 0) return;
    const duplicate = { ...requirement, id: `draft-condition-${customRequirementIdCounter.current + 1}` };
    const transition = transitionCustomConditionState(customConditionStateRef.current, { type: "duplicate", condition: duplicate });
    if (!transition.accepted) return;
    customRequirementIdCounter.current += 1;
    applyCustomConditionState(transition.state);
    setCustomConditionFeedback(getCustomConditionMutationFeedback("duplicated", duplicatedIndex, transition.state.conditions.length));
    setCustomConditionFeedbackRevision(getNextCustomConditionFeedbackRevision);
  }

  function removeCustomRequirement(requirementId: string) {
    const currentState = customConditionStateRef.current;
    const removedIndex = currentState.conditions.findIndex((requirement) => requirement.id === requirementId);
    if (removedIndex < 0) return;
    const nextConditions = currentState.conditions.filter((requirement) => requirement.id !== requirementId);
    applyCustomConditionState({
      conditions: nextConditions,
      editorOpen: currentState.editingId === requirementId ? false : currentState.editorOpen,
      editingId: currentState.editingId === requirementId ? null : currentState.editingId,
    });
    setCustomConditionFeedback(getCustomConditionMutationFeedback("deleted", removedIndex, nextConditions.length));
    setCustomConditionFeedbackRevision(getNextCustomConditionFeedbackRevision);
  }

  async function saveCustomDraft(lifecycle: "draft" | "published" = "published") {
    const requirementsForSave = getCustomRequirementsIncludingOpenCondition(lifecycle === "draft");
    if (!requirementsForSave) {
      return;
    }
    if (lifecycle === "published" && !requirementsForSave.length) {
      Alert.alert("Add a condition first", "A custom Side Quest needs at least one saved condition before it can be published.");
      return;
    }
    const name = customQuestName.trim() || "Custom Side Quest";
    const summary = requirementsForSave.length ? buildCustomRuleSetSummary({ logic: customRuleLogic, requirements: requirementsForSave.map(({ id: _id, ...requirement }) => requirement) }) : "Add at least one condition before this Side Quest can be scored.";
    const config = buildCustomPieceRuleConfig({ logic: customRuleLogic, requirements: requirementsForSave.map(({ id: _id, ...requirement }) => requirement) });
    const badgePreviewUrl = getCustomCoatPreviewUrl(requirementsForSave, name);
    if (!authBridge.isSignedIn) {
      setCustomDrafts((current) => {
        customRequirementIdCounter.current += 1;
        const draft: CustomLibraryQuest = { id: `local-custom-${customRequirementIdCounter.current}`, name, summary, config, visibility: "private", lifecycle, badgeImageUrl: badgePreviewUrl };
        return [draft, ...current].slice(0, 6);
      });
      Alert.alert(lifecycle === "draft" ? "Draft saved locally" : "Sign in to launch this Side Quest", lifecycle === "draft" ? `${name} is saved as a local draft.` : `${name} is saved locally for now. Sign in to make it pickable and verifiable.`);
      setCustomCreateOpen(false);
      return;
    }
    try {
      const sessionToken = await authBridge.getSessionToken();
      await saveMobileCustomSideQuest({ sessionToken, title: name, summary, config, lifecycle, visibility: "private" });
      await Promise.resolve(onAccountUpdated());
      Alert.alert(lifecycle === "draft" ? "Custom Side Quest draft saved" : "Custom Side Quest saved", lifecycle === "draft" ? `${name} is saved as a private draft. Publish it when the rules are ready.` : `${name} is ready in your Side Quest Library.`);
      setCustomCreateOpen(false);
    } catch (caught) {
      Alert.alert(lifecycle === "published" ? "Could not publish Side Quest" : "Could not save draft", caught instanceof Error ? caught.message : "Try again in a moment.");
    }
  }

  async function startCustomSideQuest(questId: string) {
    if (!authBridge.isSignedIn) {
      Alert.alert("Sign in to start custom Side Quests", "Saved Side Quests can be picked after sign-in.");
      return;
    }
    try {
      const sessionToken = await authBridge.getSessionToken();
      await runMobileQuestAction({ sessionToken, action: "start", challengeId: questId });
      await Promise.resolve(onAccountUpdated());
      onSelectTab("home");
    } catch (caught) {
      Alert.alert("Could not start custom Side Quest", caught instanceof Error ? caught.message : "Try again in a moment.");
    }
  }

  return (
    <View style={styles.screenStack}>
      <View style={styles.soloBrowseHero}>
        <CardGradientGlows />
        <View style={styles.soloBrowseHeroRow}>
          <View style={styles.soloBrowseHeroCopy}>
            <Text style={styles.eyebrow}>Solo Side Quests</Text>
            <Text accessibilityRole="header" style={styles.soloBrowseHeroTitle}>Choose your next Side Quest</Text>
            <Text style={styles.soloBrowseHeroText}>Pick one Side Quest, play on Lichess or Chess.com, then come back for automatic proof.</Text>
          </View>
          <View style={styles.soloBrowseHeroCoatWrap}>
            <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={styles.soloBrowseHeroCoatGlow} resizeMode="contain" />
            <Image source={SQC_COAT_OF_ARMS_ASSET} style={styles.soloBrowseHeroCoat} resizeMode="contain" />
          </View>
        </View>
        <View style={styles.soloBrowseStatsRow}>
          <Text style={styles.soloBrowseStat}>{availableCount} available</Text>
          <Text style={styles.soloBrowseStat}>{completedCount} completed</Text>
          <Text style={styles.soloBrowseStat}>{activeQuestId ? "1 active" : "none active"}</Text>
        </View>
        <View style={styles.homeHeroActions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Create custom Side Quest" style={styles.primaryButtonWide} onPress={openCustomBuilder}>
            <Text style={styles.primaryButtonText}>Build a Side Quest</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Browse community Side Quests" style={styles.secondaryButtonWide} onPress={() => undefined}>
            <Text style={styles.secondaryButtonText}>Browse Community Side Quests</Text>
          </Pressable>
        </View>
      </View>

      <View style={compactStyles.multiplayerNativeCard}>
        <Text style={compactStyles.multiplayerCardEyebrow}>Side Quest Library</Text>
        <Text accessibilityRole="header" style={compactStyles.multiplayerCardTitle}>Your custom Side Quest library.</Text>
        <Text style={styles.sectionBody}>Create your own chess challenges, then use them as Solo Side Quests or Multiplayer Side Quests.</Text>
        <View style={compactStyles.appRows}>
          {visibleCustomDrafts.length ? visibleCustomDrafts.map((draft) => (
            <AppRow key={draft.id} title={draft.name} meta={`${getCustomLibraryMeta(draft)} · ${getCustomStatsLine(draft.stats)}`} status={getCustomLifecycleStatus(draft, activeQuestId, Boolean(signedInAccount?.completedQuests.some((quest) => quest.id === draft.id)))} imageSource={getCustomQuestImageSource(draft.badgeImageUrl)} variant="seal" onPress={() => setCustomDetailId(draft.id)} />
          )) : <AppRow title="No custom Side Quests yet" meta="Create your own chess challenge and give it a Coat of Arms." status="Create" imageSource={getCustomQuestImageSource(null)} variant="seal" onPress={openCustomBuilder} />}
        </View>
      </View>

      <SelectedQuestDetailCard challenge={selectedChallenge} account={account} authBridge={authBridge} onSelectTab={onSelectTab} onAccountUpdated={onAccountUpdated} />

      <View style={styles.soloDeckHeader}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Solo Side Quest deck</Text>
        <Text style={styles.sectionBody}>Tap a Coat of Arms to review the rule, then start the Side Quest you want Side Quest Chess to judge next.</Text>
      </View>

      {questHubGroups.length ? (
        <View style={compactStyles.multiplayerNativeCard}>
          <Text style={compactStyles.multiplayerCardEyebrow}>Quest Hub context</Text>
          <Text style={compactStyles.multiplayerCardTitle}>Browse by path, lane, or proof loop.</Text>
          <Text style={styles.sectionBody}>These mobile lanes come from the quest service, so the app can follow website-equivalent Quest Hub grouping without a native update.</Text>
          <View style={compactStyles.appRows}>
            {questHubGroups.map((group) => {
              const firstChallenge = bootstrap.challenges.find((challenge) => challenge.id === group.challengeIds[0]);
              if (!firstChallenge) return null;

              return (
                <AppRow
                  key={group.id}
                  title={group.title}
                  meta={`${group.copy} · ${group.challengeIds.length} quest${group.challengeIds.length === 1 ? "" : "s"}`}
                  status="Open"
                  imageSource={getChallengeCoatImageSource(firstChallenge)}
                  onPress={() => onSelectChallenge(firstChallenge.id, "sideQuests")}
                />
              );
            })}
          </View>
        </View>
      ) : null}

      <AvailableQuestGrid challenges={bootstrap.challenges} completedIds={completedIds} activeQuestId={activeQuestId} onSelectChallenge={onSelectChallenge} />

      <CustomSideQuestDetailModal
        quest={customDetailDraft}
        visible={Boolean(customDetailDraft)}
        active={customDetailActive}
        accountActiveQuest={signedInAccount?.activeQuest ?? null}
        isSessionCurrent={authBridge.isSessionCurrent}
        completed={Boolean(customDetailCompletedQuest)}
        completedAt={customDetailCompletedQuest?.completedAt ?? null}
        latestReceipt={customDetailLatestReceipt}
        signedIn={Boolean(signedInAccount)}
        onSignIn={() => onSelectTab("account")}
        onClose={() => setCustomDetailId(null)}
        onStart={async (questId) => {
          await startCustomSideQuest(questId);
          setCustomDetailId(null);
        }}
        onCheck={async (questId, gameId) => {
          if (!authBridge.isSignedIn) throw new Error("Sign in first to check custom Side Quest proof.");
          const sessionToken = await authBridge.getSessionToken();
          const action = gameId ? "submit" : "check";
          const result = await runMobileQuestAction({ sessionToken, action, challengeId: questId, gameId });
          return resolveMobileSoloProofFeedback({ acknowledgement: result, challengeId: questId, action, previousReceipt: signedInAccount?.latestReceipt ?? null, refreshAccount: onAccountUpdated, formatReceipt: getCheckActionMessage });
        }}
        onReset={async (questId) => {
          if (!authBridge.isSignedIn) throw new Error("Sign in first to deactivate this custom Side Quest.");
          const sessionToken = await authBridge.getSessionToken();
          const result = await runMobileQuestAction({ sessionToken, action: "deactivate", challengeId: questId });
          await Promise.resolve(onAccountUpdated());
          return result.message;
        }}
        onDuplicate={async (quest) => {
          if (!authBridge.isSignedIn) return Alert.alert("Sign in required", "Sign in to duplicate saved custom Side Quests.");
          const sessionToken = await authBridge.getSessionToken();
          await saveMobileCustomSideQuest({ sessionToken, title: `${quest.name} Copy`, summary: quest.summary, config: quest.config, lifecycle: "published", visibility: quest.visibility ?? "private" });
          await Promise.resolve(onAccountUpdated());
          Alert.alert("Custom Side Quest duplicated", `${quest.name} Copy is now in My Custom Side Quests.`);
        }}
        onDelete={async (questId) => {
          if (!authBridge.isSignedIn) {
            setCustomDrafts((current) => current.filter((draft) => draft.id !== questId));
          } else {
            const sessionToken = await authBridge.getSessionToken();
            await deleteMobileCustomSideQuest({ sessionToken, id: questId });
            await Promise.resolve(onAccountUpdated());
          }
          setCustomDetailId(null);
        }}
        onSaveState={async (quest, next) => {
          if (!authBridge.isSignedIn) {
            setCustomDrafts((current) => current.map((draft) => draft.id === quest.id ? { ...draft, lifecycle: next.lifecycle ?? draft.lifecycle, visibility: next.visibility ?? draft.visibility } : draft));
            return;
          }
          const sessionToken = await authBridge.getSessionToken();
          await saveMobileCustomSideQuest({ sessionToken, id: quest.id, title: quest.name, summary: quest.summary, config: quest.config, lifecycle: next.lifecycle ?? quest.lifecycle ?? "published", visibility: next.visibility ?? quest.visibility ?? "private" });
          await Promise.resolve(onAccountUpdated());
          Alert.alert("Custom Side Quest updated", getCustomStateSavedMessage(quest.name, next));
        }}
      />

      <Modal visible={customCreateOpen} animationType="slide" presentationStyle="fullScreen" onShow={focusCustomBuilderCloseButton} onRequestClose={closeCustomBuilder}>
        <SafeAreaView style={compactStyles.detailScreen} accessibilityViewIsModal onAccessibilityEscape={closeCustomBuilder}>
          <LinearGradient colors={["#352021", "#171011", colors.bg]} style={StyleSheet.absoluteFill} />
          <View style={compactStyles.detailTopBar}>
            <Pressable ref={customBuilderCloseButtonRef} accessibilityRole="button" accessibilityLabel="Close custom Side Quest builder" style={compactStyles.detailCloseButton} onPress={closeCustomBuilder}>
              <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
            </Pressable>
          </View>
          <ScrollHintedScrollView contentContainerStyle={[compactStyles.detailContent, compactStyles.detailContentWithBottomSafe]} showsVerticalScrollIndicator={false}>
            <View style={compactStyles.multiplayerDetailHero}>
              <Image source={getCustomQuestImageSource(null)} style={compactStyles.multiplayerDetailSeal} resizeMode="contain" />
              <Text style={compactStyles.multiplayerDetailKicker}>Custom Side Quest</Text>
              <Text style={compactStyles.detailTitle}>Build your Side Quest.</Text>
              <Text style={compactStyles.detailGoal}>Choose what should happen in a real game. Side Quest Chess will check it after you play.</Text>
            </View>
            <View style={compactStyles.multiplayerNativeCard}>
              <Text style={compactStyles.multiplayerCardEyebrow}>Start from a template</Text>
              <View style={compactStyles.multiplayerOptionGrid}>
                {CUSTOM_QUEST_TEMPLATES.map((template) => (
                  <Pressable key={template.title} accessibilityRole="button" accessibilityLabel={`Use ${template.title} custom Side Quest template`} style={compactStyles.multiplayerOptionCard} onPress={() => applyCustomQuestTemplate(template)}>
                    <View style={compactStyles.multiplayerOptionCopy}>
                      <Text style={compactStyles.multiplayerOptionTitle}>{template.title}</Text>
                      <Text style={compactStyles.multiplayerOptionHelper}>{template.helper}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.inputLabel}>Side Quest name</Text>
              <TextInput accessibilityLabel="Side Quest name" value={customQuestName} placeholder="Name this custom Side Quest" placeholderTextColor="rgba(255,247,232,.42)" style={styles.textInput} onChangeText={setCustomQuestName} />
              <Text style={styles.microcopy}>Saved Side Quests appear in My Custom Side Quests and can be used as Solo Side Quests or Multiplayer Side Quests.</Text>
              <View style={compactStyles.customCoatPreviewRow}>
                <Image source={{ uri: absoluteAssetUrl(getSingleCustomQuestBadgePath(customBadgePreviewUrl)) }} style={compactStyles.customCoatPreviewImage} resizeMode="contain" />
                <View style={compactStyles.customCoatPreviewCopy}>
                  <Text style={compactStyles.multiplayerRuleLabel}>Side Quest Coat of Arms</Text>
                  <Text style={styles.microcopy}>This is the Coat of Arms players unlock when this Side Quest is completed.</Text>
                </View>
              </View>
              <Text style={compactStyles.multiplayerCardEyebrow}>How to complete it</Text>
              <Text style={compactStyles.multiplayerCardTitle}>What must happen?</Text>
              <Text style={styles.microcopy}>Add one or more conditions. Side Quest Chess checks them against your next public game. Public means the game is visible on your connected chess account.</Text>
              <Text style={compactStyles.multiplayerRuleLabel}>If you add several conditions, how should they count?</Text>
              <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="How custom Side Quest conditions count">
                {CUSTOM_RULE_LOGICS.map((logic) => {
                  const selected = customRuleLogic === logic;
                  const title = logic === "all" ? "Complete every condition" : "Complete any one condition";
                  const helper = logic === "all" ? "All selected conditions must happen. You can change this later." : "One selected condition is enough. You can change this later.";
                  return (
                    <Pressable key={logic} accessibilityRole="radio" accessibilityLabel={`How custom Side Quest conditions count: ${title}. ${helper}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setCustomRuleLogic(logic)}>
                      <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                      <View style={compactStyles.multiplayerOptionCopy}>
                        <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{title}</Text>
                        <Text style={compactStyles.multiplayerOptionHelper}>{helper}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <View style={compactStyles.multiplayerRuleRow}>
                <Text style={compactStyles.multiplayerRuleLabel}>Your conditions</Text>
                <Text style={compactStyles.multiplayerRuleValue}>{customRequirements.length ? `${customRequirements.length} saved. They can happen in any order.${customConditionSlotCount >= MAX_CUSTOM_CONDITIONS ? " Maximum of six conditions reached." : ""}` : "No conditions yet. Add the first thing players must do."}</Text>
                {!customRequirements.length && !customConditionEditorOpen ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Add first custom Side Quest condition" style={compactStyles.detailPrimaryButton} onPress={openNewCustomRequirement}>
                    <Text style={compactStyles.detailPrimaryButtonText}>Add Condition</Text>
                  </Pressable>
                ) : null}
              </View>
              {customConditionFeedback ? <Text key={customConditionFeedbackRevision} accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.microcopy}>{customConditionFeedback}</Text> : null}
              {customRequirements.length ? (
                <View style={compactStyles.appRows}>
                  {customRequirements.map((requirement, index) => (
                    <View key={requirement.id} style={compactStyles.conditionCompactRow}>
                      <View style={compactStyles.conditionCompactMainRow}>
                        <View style={compactStyles.conditionCompactIndexPill}>
                          <Text style={compactStyles.conditionCompactIndex}>{index + 1}</Text>
                        </View>
                        <View style={compactStyles.conditionCompactCopy}>
                          <Text style={compactStyles.conditionCompactTitle}>{getCustomConditionLabel(index)}</Text>
                          <Text style={compactStyles.conditionCompactMeta}>{buildCustomPieceRuleSummary(requirement)}</Text>
                        </View>
                      </View>
                      <View style={compactStyles.conditionCompactActions}>
                        <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${getCustomConditionLabel(index)}`} style={compactStyles.conditionCompactAction} onPress={() => editCustomRequirement(requirement)}>
                          <Text style={compactStyles.conditionCompactActionText}>Edit</Text>
                        </Pressable>
                        <Pressable accessibilityRole="button" accessibilityLabel={`Duplicate ${getCustomConditionLabel(index)}`} accessibilityState={{ disabled: customConditionSlotCount >= MAX_CUSTOM_CONDITIONS }} disabled={customConditionSlotCount >= MAX_CUSTOM_CONDITIONS} style={[compactStyles.conditionCompactAction, customConditionSlotCount >= MAX_CUSTOM_CONDITIONS && compactStyles.disabledAction]} onPress={() => duplicateCustomRequirement(requirement)}>
                          <Text style={compactStyles.conditionCompactActionText}>Duplicate</Text>
                        </Pressable>
                        <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${getCustomConditionLabel(index)}`} style={compactStyles.conditionCompactAction} onPress={() => removeCustomRequirement(requirement.id)}>
                          <Text style={compactStyles.conditionCompactActionText}>Delete</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}
              {!customConditionEditorOpen && customRequirements.length && customRequirements.length < MAX_CUSTOM_CONDITIONS ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Add custom Side Quest condition" style={compactStyles.detailSecondaryButton} onPress={openNewCustomRequirement}>
                  <Text style={compactStyles.detailSecondaryButtonText}>Add Another Condition</Text>
                </Pressable>
              ) : customConditionEditorOpen ? (
                <View>
                  <Text style={compactStyles.multiplayerCardEyebrow}>Condition editor</Text>
                  <Text style={compactStyles.multiplayerCardTitle}>{customEditingRequirementId ? "Edit condition" : "New condition"}</Text>
                  <Text style={styles.microcopy}>You can tap Save Condition, or publish/save the Side Quest directly and Side Quest Chess will include this open condition if it is valid.</Text>
                  <Text style={compactStyles.multiplayerRuleLabel}>Condition type</Text>
                  <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Condition type">
                    {CUSTOM_RULE_CONDITIONS.map((condition) => {
                      const selected = customRuleCondition === condition;
                      const copy = getCustomConditionTypeCopy(condition);
                      return (
                        <Pressable key={condition} accessibilityRole="radio" accessibilityLabel={`Condition type: ${copy.title}. ${copy.helper}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => { setCustomRuleCondition(condition); if (condition === "on square") setCustomRuleTiming("at move"); if (condition === "game result") setCustomRuleResult("win"); }}>
                          <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                          <View style={compactStyles.multiplayerOptionCopy}>
                            <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{copy.title}</Text>
                            <Text style={compactStyles.multiplayerOptionHelper}>{copy.helper}</Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                  {customConditionUsesPiece(customRuleCondition) ? (
                    <View>
                      <Text style={compactStyles.multiplayerRuleLabel}>Piece</Text>
                      <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Piece">
                    {CUSTOM_RULE_PIECES.map((piece) => {
                      const selected = customRulePiece === piece;
                      const identityChoices = getCustomPieceIdentityChoices(piece);
                      return (
                        <View key={piece} style={selected ? compactStyles.customPieceChoiceGroupSelected : compactStyles.customPieceChoiceGroup}>
                          <Pressable accessibilityRole="radio" accessibilityLabel={`Piece: ${titleCaseRuleValue(piece)}${piece === "king" || piece === "queen" ? ". Only one exists, so there is no which one choice." : ""}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => { setCustomRulePiece(piece); setCustomRuleCount((current) => normalizeCustomRuleCount(piece, current)); setCustomRuleIdentity((current) => normalizeCustomPieceIdentity(piece, current)); if (getCustomPieceMaxCount(piece) === 1) setCustomRuleQuantifier("any one"); }}>
                            <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                            <View style={compactStyles.multiplayerOptionCopy}>
                              <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{titleCaseRuleValue(piece)}</Text>
                              {piece === "king" || piece === "queen" ? <Text style={compactStyles.multiplayerOptionHelper}>Only one exists, so there is no “which one” choice.</Text> : null}
                            </View>
                          </Pressable>
                          {selected && identityChoices.length ? (
                            <View style={compactStyles.customPieceSubchoicePanel}>
                              <Text style={compactStyles.customPieceSubchoiceLabel}>Which {piece}</Text>
                              <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel={`Which ${piece}`}>
                                {identityChoices.map((choice) => {
                                  const choiceSelected = isCustomPieceIdentityChoiceSelected(piece, customRuleIdentity, customRuleQuantifier, choice);
                                  return (
                                    <Pressable key={choice.id} accessibilityRole="radio" accessibilityLabel={`Which ${piece}: ${choice.label}. ${choice.helper}`} accessibilityState={{ checked: choiceSelected }} style={[compactStyles.multiplayerOptionCard, choiceSelected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => { setCustomRuleIdentity(choice.identity); setCustomRuleCount((current) => normalizeCustomRuleCount(piece, current)); if (choice.quantifier) setCustomRuleQuantifier(choice.quantifier); else if (choice.id === "any") setCustomRuleQuantifier("any one"); }}>
                                      <View style={[compactStyles.multiplayerOptionDot, choiceSelected ? compactStyles.multiplayerOptionDotSelected : null]} />
                                      <View style={compactStyles.multiplayerOptionCopy}>
                                        <Text style={choiceSelected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{choice.label}</Text>
                                        <Text style={compactStyles.multiplayerOptionHelper}>{choice.helper}</Text>
                                      </View>
                                    </Pressable>
                                  );
                                })}
                              </View>
                            </View>
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                  {customPieceNeedsIdentityChoice(customRulePiece) && normalizeCustomPieceIdentity(customRulePiece, customRuleIdentity) !== "any" ? (
                    <Text style={styles.microcopy}>A specific starting piece is selected, so quantity is fixed to that one piece.</Text>
                  ) : null}
                  <Text style={compactStyles.multiplayerRuleLabel}>Whose piece</Text>
                  <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Whose piece">
                    {CUSTOM_RULE_OWNERS.map((owner) => {
                      const selected = customRuleOwner === owner;
                      return (
                        <Pressable key={owner} accessibilityRole="radio" accessibilityLabel={`Whose piece: ${owner === "my" ? "Mine" : "Opponent's"}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setCustomRuleOwner(owner)}>
                          <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                          <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{owner === "my" ? "Mine" : "Opponent's"}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                    </View>
                  ) : (
                    <Text style={styles.microcopy}>This condition applies to the move list, not to a specific piece.</Text>
                  )}
                  {customRuleCondition === "on square" ? (
                    <View>
                      <Text style={compactStyles.multiplayerRuleLabel}>Square</Text>
                      <TextInput accessibilityLabel="Square" value={customRuleTargetSquare} placeholder="e4" placeholderTextColor="rgba(255,247,232,.42)" autoCapitalize="none" maxLength={2} style={styles.textInput} onChangeText={setCustomRuleTargetSquare} />
                      <Text style={styles.microcopy}>Use algebraic board squares like e4, h8, or a1.</Text>
                    </View>
                  ) : null}
                  {customRuleCondition === "move sequence" ? (
                    <View>
                      <Text style={compactStyles.multiplayerRuleLabel}>Move sequence</Text>
                      <TextInput accessibilityLabel="Move sequence" value={customRuleMoveSequence} placeholder="e4 e5 Nf3 Nc6" placeholderTextColor="rgba(255,247,232,.42)" autoCapitalize="none" multiline style={[styles.textInput, styles.textAreaInput]} onChangeText={(value) => setCustomRuleMoveSequence(normalizeCustomMoveSequence(value))} />
                      <Text style={styles.microcopy}>Enter algebraic moves in order, for example e4 e5 Nf3 Nc6. Timing decides when the sequence must be complete or appear.</Text>
                    </View>
                  ) : null}
                  {customRuleCondition === "opening sequence" ? (
                    <View>
                      <Text style={compactStyles.multiplayerRuleLabel}>Opening sequence</Text>
                      <TextInput accessibilityLabel="Opening sequence" value={customRuleOpeningSequence} placeholder="1.e4 e5 2.f4" placeholderTextColor="rgba(255,247,232,.42)" autoCapitalize="none" multiline style={[styles.textInput, styles.textAreaInput]} onChangeText={(value) => setCustomRuleOpeningSequence(value.slice(0, 260))} onEndEditing={() => setCustomRuleOpeningSequence((current) => normalizeCustomOpeningSequence(current) || "1.e4 e5 2.f4")} />
                      <Text style={styles.microcopy}>Paste opening notation with move numbers. Side Quest Chess cleans it into: {getCustomOpeningPreview(customRuleOpeningSequence)}</Text>
                    </View>
                  ) : null}
                  {customRuleCondition === "game result" ? (
                    <View>
                      <Text style={compactStyles.multiplayerRuleLabel}>Result</Text>
                      <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Game result">
                        {CUSTOM_RULE_RESULTS.map((result) => {
                          const selected = customRuleResult === result;
                          return (
                            <Pressable key={result} accessibilityRole="radio" accessibilityLabel={`Game result: ${titleCaseRuleValue(result)}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setCustomRuleResult(result)}>
                              <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                              <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{titleCaseRuleValue(result)}</Text>
                            </Pressable>
                          );
                        })}
                      </View>
                      <Text style={styles.microcopy}>Result is checked from your linked chess account’s perspective.</Text>
                    </View>
                  ) : null}
                  {customRuleCondition !== "opening sequence" && customRuleCondition !== "game result" ? (
                    <View>
                      <Text style={compactStyles.multiplayerRuleLabel}>Timing</Text>
                      <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Timing">
                        {CUSTOM_RULE_TIMINGS.map((timing) => {
                          const selected = customRuleTiming === timing;
                          const needsMoveNumber = selected && (timing === "by move" || timing === "at move");
                          return (
                            <View key={timing} style={[compactStyles.multiplayerOptionCard, compactStyles.customTimingChoiceCard, selected ? compactStyles.multiplayerOptionCardSelected : null]}>
                              <Pressable accessibilityRole="radio" accessibilityLabel={`Timing: ${titleCaseRuleValue(timing)}`} accessibilityState={{ checked: selected }} style={compactStyles.customTimingChoiceHeader} onPress={() => setCustomRuleTiming(timing)}>
                                <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                                <View style={compactStyles.multiplayerOptionCopy}>
                                  <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{titleCaseRuleValue(timing)}</Text>
                                  {needsMoveNumber ? <Text style={compactStyles.multiplayerOptionHelper}>Choose the move number for this timing.</Text> : null}
                                </View>
                              </Pressable>
                              {needsMoveNumber ? (
                                <View style={compactStyles.customTimingNestedInput}>
                                  <Text style={compactStyles.customPieceSubchoiceLabel}>Move number</Text>
                                  <TextInput accessibilityLabel="Move number" value={customRuleMoveNumber} placeholder="15" placeholderTextColor="rgba(255,247,232,.42)" keyboardType="number-pad" inputMode="numeric" maxLength={3} style={styles.textInput} onChangeText={(value) => setCustomRuleMoveNumber(formatCustomMoveNumberInput(value))} onEndEditing={() => setCustomRuleMoveNumber((current) => current || "1")} />
                                </View>
                              ) : null}
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  ) : (
                    <Text style={styles.microcopy}>{customRuleCondition === "game result" ? "Game result is checked at the end, so no timing is needed." : "Opening sequence is always checked from move 1, so no timing is needed."}</Text>
                  )}
                  <Text style={compactStyles.multiplayerRuleLabel}>Pass when this condition is</Text>
                  <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Pass condition">
                    <Pressable accessibilityRole="radio" accessibilityLabel="Pass condition: True. Use for my rook must be on e4." accessibilityState={{ checked: !customRuleNegated }} style={[compactStyles.multiplayerOptionCard, !customRuleNegated ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setCustomRuleNegated(false)}>
                      <View style={[compactStyles.multiplayerOptionDot, !customRuleNegated ? compactStyles.multiplayerOptionDotSelected : null]} />
                      <View style={compactStyles.multiplayerOptionCopy}>
                        <Text style={!customRuleNegated ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>True</Text>
                        <Text style={compactStyles.multiplayerOptionHelper}>Use for “my rook must be on e4”.</Text>
                      </View>
                    </Pressable>
                    <Pressable accessibilityRole="radio" accessibilityLabel="Pass condition: False, must not happen. Use for my rook must not be on e4." accessibilityState={{ checked: customRuleNegated }} style={[compactStyles.multiplayerOptionCard, customRuleNegated ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setCustomRuleNegated(true)}>
                      <View style={[compactStyles.multiplayerOptionDot, customRuleNegated ? compactStyles.multiplayerOptionDotSelected : null]} />
                      <View style={compactStyles.multiplayerOptionCopy}>
                        <Text style={customRuleNegated ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>False / must not happen</Text>
                        <Text style={compactStyles.multiplayerOptionHelper}>Use for “my rook must not be on e4”.</Text>
                      </View>
                    </Pressable>
                  </View>
                  <View style={compactStyles.multiplayerRuleRow}>
                    <Text style={compactStyles.multiplayerRuleLabel}>Condition preview</Text>
                    <Text style={compactStyles.multiplayerRuleValue}>{buildCustomPieceRuleSummary(currentCustomRequirement)}</Text>
                  </View>
                  <View style={compactStyles.multiplayerFooterActions}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Save current condition" style={compactStyles.detailSecondaryButton} onPress={saveCustomRequirement}>
                      <Text style={compactStyles.detailSecondaryButtonText}>{customEditingRequirementId ? "Update Condition" : "Save Condition"}</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel="Cancel condition editing" style={compactStyles.detailQuietButton} onPress={() => applyCustomConditionState({ ...customConditionStateRef.current, editorOpen: false, editingId: null })}>
                      <Text style={compactStyles.detailQuietButtonText}>Cancel</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
              <View style={compactStyles.multiplayerRuleRow}>
                <Text style={compactStyles.multiplayerRuleLabel}>Rule preview</Text>
                <Text style={compactStyles.multiplayerRuleValue}>{customRuleSummary}</Text>
              </View>
              <Text style={styles.microcopy}>New custom Side Quests start private. After saving, open it from My Custom Side Quests if you want to make the safe title, goal, and Coat of Arms public/shareable.</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Save custom Side Quest" accessibilityState={{ disabled: !canPublishCustomQuest }} style={[compactStyles.detailPrimaryButton, !canPublishCustomQuest && compactStyles.detailPrimaryButtonDisabled]} disabled={!canPublishCustomQuest} onPress={() => void saveCustomDraft("published")}>
                <Text style={compactStyles.detailPrimaryButtonText}>{canPublishCustomQuest ? "Publish Private Side Quest" : "Add Condition to Publish"}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Save custom Side Quest draft" style={compactStyles.detailSecondaryButton} onPress={() => void saveCustomDraft("draft")}>
                <Text style={compactStyles.detailSecondaryButtonText}>Save Draft</Text>
              </Pressable>
            </View>
          </ScrollHintedScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

function MultiplayerSideQuestsScreen({ bootstrap, account, authBridge, onSelectTab, pendingCreateOpenToken, pendingCreateQuestId, onConsumePendingCreateOpen, onAccountUpdated }: { bootstrap: MobileBootstrap; account: MobileAccountResponse | null; authBridge: MobileAuthBridge; onSelectTab: (tab: AppTab) => void; pendingCreateOpenToken?: number; pendingCreateQuestId?: string | null; onConsumePendingCreateOpen?: () => void; onAccountUpdated: AccountUpdatedCallback }) {
  const signedInAccount = isAuthenticatedAccount(account) ? account : null;
  const isSignedOutBrowse = !authBridge.isSignedIn;
  const publicMultiplayerCatalog = getSignedOutPublicMultiplayerCatalog(bootstrap);
  const officialPublicGroupQuests = (signedInAccount?.officialPublicGroupQuests ?? publicMultiplayerCatalog.official).filter((quest) => quest.official || quest.id.startsWith("official-"));
  const previousOfficialGroupQuests = (signedInAccount?.previousOfficialGroupQuests ?? []).filter((quest) => quest.official || quest.id.startsWith("official-"));
  const officialGroupQuestWeeks = signedInAccount?.officialGroupQuestWeeks ?? [];
  const latestOfficialWeekId = officialGroupQuestWeeks[0]?.id ?? null;
  const earlierOfficialWeeks = officialGroupQuestWeeks.filter((week) => week.id !== latestOfficialWeekId);
  const officialPublicGroupQuestIds = new Set(officialPublicGroupQuests.map((quest) => quest.id));
  const activeGroupQuests = (signedInAccount?.activeGroupQuests ?? []).filter((quest) => !officialPublicGroupQuestIds.has(quest.id) && !quest.id.startsWith("official-"));
  const publicUserGroupQuests = (signedInAccount?.publicUserGroupQuests ?? publicMultiplayerCatalog.community).filter((quest) => !quest.official && !quest.id.startsWith("official-"));
  const [groupQuestActionState, setGroupQuestActionState] = useState<{ busy: boolean; questId: string | null; message: string | null; error: string | null; confirmedInviteQuestId?: string }>({ busy: false, questId: null, message: null, error: null });
  const confirmedInviteQuestId = groupQuestActionState.confirmedInviteQuestId;
  const [joinedMultiplayerId, setJoinedMultiplayerId] = useState<string | null>(null);
  const closedGroupQuests = (signedInAccount?.closedGroupQuests ?? []).filter((quest) => !officialPublicGroupQuestIds.has(quest.id) && !quest.id.startsWith("official-"));
  const closedPublicUserGroupQuests = (signedInAccount?.closedPublicUserGroupQuests ?? []).filter((quest) => !quest.official && !quest.id.startsWith("official-"));
  const closedUserGroupQuests = [...closedGroupQuests, ...closedPublicUserGroupQuests].filter((quest, index, all) => all.findIndex((entry) => entry.id === quest.id) === index);
  const joinedMultiplayerQuest = joinedMultiplayerId ? [...activeGroupQuests, ...closedUserGroupQuests].find((quest) => quest.id === joinedMultiplayerId && (quest.id !== confirmedInviteQuestId || quest.joinState === "Joined")) ?? null : null;
  const [officialMultiplayerId, setOfficialMultiplayerId] = useState<string | null>(null);
  const allOfficialGroupQuests = [
    ...officialPublicGroupQuests,
    ...previousOfficialGroupQuests,
    ...officialGroupQuestWeeks.flatMap((week) => week.quests),
  ].filter((quest, index, all) => all.findIndex((entry) => entry.id === quest.id) === index);
  const officialMultiplayerQuest = signedInAccount
    ? (officialMultiplayerId ? allOfficialGroupQuests.find((quest) => quest.id === officialMultiplayerId && (quest.id !== confirmedInviteQuestId || quest.joinState === "Joined")) ?? null : null)
    : officialMultiplayerId === confirmedInviteQuestId ? null : findSignedOutPublicMultiplayerQuest(officialPublicGroupQuests, officialMultiplayerId);
  const inviteJoinSynced = Boolean(confirmedInviteQuestId && [...activeGroupQuests, ...closedGroupQuests, ...allOfficialGroupQuests].some((quest) => quest.id === confirmedInviteQuestId && quest.joinState === "Joined"));
  const [officialWeekId, setOfficialWeekId] = useState<string | null>(null);
  const officialWeekCloseButtonRef = useRef<PressableRef>(null);
  const officialWeek = officialWeekId ? officialGroupQuestWeeks.find((week) => week.id === officialWeekId) ?? null : null;

  function closeOfficialWeek() {
    setOfficialWeekId(null);
  }

  const officialWeekModalAccessibility = {
    dismiss: closeOfficialWeek,
    focusInitial: () => focusModalCloseButton(officialWeekCloseButtonRef.current),
  };

  const [publicMultiplayerId, setPublicMultiplayerId] = useState<string | null>(null);
  const publicMultiplayerQuest = signedInAccount
    ? (publicMultiplayerId ? [...publicUserGroupQuests, ...closedPublicUserGroupQuests].find((quest) => quest.id === publicMultiplayerId) ?? null : null)
    : findSignedOutPublicMultiplayerQuest(publicUserGroupQuests, publicMultiplayerId);
  const [multiplayerCatalogTab, setMultiplayerCatalogTab] = useState<MultiplayerCatalogTab>("official");
  const [multiplayerCommunitySearch, setMultiplayerCommunitySearch] = useState("");
  const [multiplayerHostFilter, setMultiplayerHostFilter] = useState<string | null>(null);
  const [multiplayerCommunityFilter, setMultiplayerCommunityFilter] = useState<MultiplayerCommunityFilter>("open");
  const [multiplayerCommunitySort, setMultiplayerCommunitySort] = useState<MultiplayerCommunitySort>("closing");
  const [createOpen, setCreateOpen] = useState(false);
  const [inviteKey, setInviteKey] = useState("");
  const [multiplayerReportQuest, setMultiplayerReportQuest] = useState<MobileGroupQuestSummary | null>(null);
  const [multiplayerLikeBusyId, setMultiplayerLikeBusyId] = useState<string | null>(null);
  const [mineListLimit, setMineListLimit] = useState(4);
  const [availableListLimit, setAvailableListLimit] = useState(4);
  const [historyListLimit, setHistoryListLimit] = useState(3);
  const [createName, setCreateName] = useState("");
  const [createInviteCopy, setCreateInviteCopy] = useState(MULTIPLAYER_DEFAULT_INVITE_COPY);
  const [createInviteMode, setCreateInviteMode] = useState<MobileMultiplayerInviteMode>("public");
  const [createProviderMode, setCreateProviderMode] = useState<"both" | "lichess" | "chesscom">("both");
  const [createStartAt, setCreateStartAt] = useState(() => addGroupQuestMinutes(new Date(), 5));
  const [createEndAt, setCreateEndAt] = useState(() => dateFromGroupQuestValue(defaultGroupQuestEndAtIso(7)));
  const [createRules, setCreateRules] = useState<Record<string, string>>({ result: "Any result", timeControl: "Any time control", rated: "Any rated state", color: "Any color" });
  const [createAdvancedOpen, setCreateAdvancedOpen] = useState(false);
  const [multiplayerLearningOpen, setMultiplayerLearningOpen] = useState(false);
  const defaultCreateQuestIds = useMemo(() => bootstrap.challenges.slice(0, 3).map((challenge) => challenge.id), [bootstrap.challenges]);
  const [createQuestIds, setCreateQuestIds] = useState<string[]>(() => defaultCreateQuestIds);
  const [createQuestSourceTab, setCreateQuestSourceTab] = useState<MultiplayerQuestChoiceSource>("official");
  const [createQuestSearch, setCreateQuestSearch] = useState("");
  const [createShowSelectedOnly, setCreateShowSelectedOnly] = useState(false);
  const [createQuestListLimit, setCreateQuestListLimit] = useFilteredPageLimit(MULTIPLAYER_CREATE_LIST_PAGE_SIZE, [
    createQuestSearch, createQuestSourceTab, createShowSelectedOnly,
  ]);
  const [createQuestSelectionError, setCreateQuestSelectionError] = useState<string | null>(null);
  const lastHandledPendingCreateTokenRef = useRef(0);
  const createBuilderCloseButtonRef = useRef<PressableRef>(null);
  const multiplayerCustomQuestCatalog = useMemo(() => {
    const byId = new Map<string, MobileCustomSideQuest>();
    for (const quest of [...(signedInAccount?.customSideQuests ?? []), ...(signedInAccount?.communitySideQuests ?? [])]) {
      if (!byId.has(quest.id)) byId.set(quest.id, quest);
    }
    return Array.from(byId.values());
  }, [signedInAccount?.communitySideQuests, signedInAccount?.customSideQuests]);
  const createQuestChoices = useMemo(
    () => getMultiplayerQuestChoices(bootstrap.challenges, signedInAccount?.customSideQuests ?? [], [], signedInAccount?.communitySideQuests ?? []),
    [bootstrap.challenges, signedInAccount?.communitySideQuests, signedInAccount?.customSideQuests],
  );
  const selectedCreateQuestChoices = createQuestIds
    .map((questId) => createQuestChoices.find((choice) => choice.id === questId))
    .filter((choice): choice is NonNullable<typeof choice> => Boolean(choice));
  const normalizedCreateQuestSearch = createQuestSearch.trim().toLowerCase();
  const visibleCreateQuestChoices = createQuestChoices
    .filter((choice) => choice.source === createQuestSourceTab)
    .filter((choice) => !createShowSelectedOnly || createQuestIds.includes(choice.id))
    .filter((choice) => !normalizedCreateQuestSearch || `${choice.title} ${choice.meta} ${choice.sourceBadge ?? ""}`.toLowerCase().includes(normalizedCreateQuestSearch));
  const visibleCreateQuestChoicePage = visibleCreateQuestChoices.slice(0, createQuestListLimit);
  const hiddenCreateQuestChoiceCount = Math.max(visibleCreateQuestChoices.length - visibleCreateQuestChoicePage.length, 0);
  const officialCreateQuestChoiceCount = createQuestChoices.filter((choice) => choice.source === "official").length;
  const communityCreateQuestChoiceCount = createQuestChoices.filter((choice) => choice.source === "community").length;
  const createQuestDraftIsDirty = createName.trim().length > 0
    || createInviteCopy !== MULTIPLAYER_DEFAULT_INVITE_COPY
    || createInviteMode !== "public"
    || createProviderMode !== "both"
    || createAdvancedOpen
    || createQuestSearch.trim().length > 0
    || createShowSelectedOnly
    || createQuestSourceTab !== "official"
    || createQuestIds.join("|") !== defaultCreateQuestIds.join("|");

  useEffect(() => {
    if (!pendingCreateOpenToken) return;
    if (lastHandledPendingCreateTokenRef.current === pendingCreateOpenToken) return;
    return scheduleMultiplayerCreateOpen({
      pendingToken: pendingCreateOpenToken ?? 0,
      handledToken: lastHandledPendingCreateTokenRef.current,
      delayMs: Platform.OS === "android" ? 50 : 0,
      onOpen: (token) => {
        setMultiplayerCatalogTab("community");
        const selectedQuest = pendingCreateQuestId && createQuestChoices.find((choice) => choice.id === pendingCreateQuestId);
        if (selectedQuest) {
          setCreateQuestIds((current) => [selectedQuest.id, ...current.filter((id) => id !== selectedQuest.id)].slice(0, 4));
          setCreateQuestSourceTab(selectedQuest.source);
          setCreateName((current) => current.trim() ? current : `Multiplayer: ${selectedQuest.title}`.slice(0, 80));
        }
        lastHandledPendingCreateTokenRef.current = token;
        setCreateOpen(true);
      },
    });
  }, [createQuestChoices, pendingCreateOpenToken, pendingCreateQuestId]);

  const overviewSteps = [
    {
      title: "Create",
      copy: "Pick one or more Side Quests, set the proof window, choose invite rules, and lock the Multiplayer Side Quest constraints.",
      href: "/groupquests/create",
    },
    {
      title: "Invite",
      copy: "Share the invite link so players can inspect the Side Quests, proof window, and join conditions before committing.",
    },
    {
      title: "Play",
      copy: "Everyone plays real games elsewhere. Side Quest Chess only counts proof that matches the Multiplayer Side Quest rules.",
    },
    {
      title: "Prove",
      copy: "Each Multiplayer Side Quest gets its own leaderboard, event feed, and proof that stays separate from solo progress.",
    },
  ];
  async function runGroupQuestAction(groupQuestId: string, action: "join" | "leave" | "refresh" | "update" | "remove-participant", payload?: Record<string, unknown>) {
    if (!authBridge.isSignedIn) {
      showNativeOnlyNotice("Sign in to manage Multiplayer Side Quests in the app.");
      return;
    }

    setGroupQuestActionState({ busy: true, questId: groupQuestId, message: null, error: null });
    try {
      const sessionToken = await authBridge.getSessionToken();
      const result = await runMobileGroupQuestAction({ sessionToken, groupQuestId, action, payload });
      if (groupQuestId === "invite" && action === "join") {
        const joinedQuestId = result?.apiVersion === 1 && result.authenticated === true && result.ok === true && result.action === "join"
          && typeof result.groupQuestId === "string" && result.groupQuestId.trim() === result.groupQuestId
          && result.groupQuestId.length > 0 && result.groupQuestId !== "invite" && result.groupQuestId !== "new"
          ? result.groupQuestId : null;
        if (!joinedQuestId) {
          setGroupQuestActionState({ busy: false, questId: "invite", message: null, error: "Could not confirm the invite join. Check My Multiplayer before trying again." });
          return;
        }

        // The join is acknowledged independently of the subsequent account reads.
        try {
          await Promise.resolve(onAccountUpdated());
          await waitMs(450);
          await Promise.resolve(onAccountUpdated());
        } catch { /* Keep the confirmed join even when the account cannot refresh yet. */ }

        setGroupQuestActionState({ busy: false, questId: "invite", message: typeof result.message === "string" && result.message.trim() ? result.message : "Joined Multiplayer Side Quest.", error: null, confirmedInviteQuestId: joinedQuestId });
        setInviteKey((current) => current.trim() === payload?.inviteKey ? "" : current);
        setJoinedMultiplayerId(joinedQuestId.startsWith("official-") ? null : joinedQuestId);
        setOfficialMultiplayerId(joinedQuestId.startsWith("official-") ? joinedQuestId : null);
        setPublicMultiplayerId(null);
        return;
      }
      await Promise.resolve(onAccountUpdated());
      if (action === "join" || action === "leave" || action === "update" || action === "remove-participant") {
        await waitMs(450);
        await Promise.resolve(onAccountUpdated());
      }
      setGroupQuestActionState({ busy: false, questId: groupQuestId, message: result.message, error: null });

      if (action === "join") {
        setOfficialMultiplayerId(groupQuestId);
        setPublicMultiplayerId(groupQuestId);
        setJoinedMultiplayerId(null);
      }

      if (action === "leave") {
        setJoinedMultiplayerId((current) => current === groupQuestId ? null : current);
        setOfficialMultiplayerId((current) => current === groupQuestId ? null : current);
        setPublicMultiplayerId((current) => current === groupQuestId ? null : current);
      }
    } catch (caught) {
      setGroupQuestActionState({
        busy: false,
        questId: groupQuestId,
        message: null,
        error: caught instanceof Error ? caught.message : "Could not update this Multiplayer Side Quest.",
      });
    }
  }

  async function createGroupQuest() {
    if (!authBridge.isSignedIn) {
      showNativeOnlyNotice("Sign in to create Multiplayer Side Quests in the app.");
      return;
    }

    const trimmedName = createName.trim();
    if (!trimmedName) {
      setGroupQuestActionState({ busy: false, questId: "new", message: null, error: "Add a Multiplayer Side Quest name before creating." });
      return;
    }

    setGroupQuestActionState({ busy: true, questId: "new", message: null, error: null });
    try {
      const sessionToken = await authBridge.getSessionToken();
      const result = await runMobileGroupQuestAction({
        sessionToken,
        groupQuestId: "new",
        action: "create",
        payload: {
          name: trimmedName,
          inviteCopy: createInviteCopy,
          inviteMode: createInviteMode,
          questIds: createQuestIds.length ? createQuestIds : [bootstrap.challenges[0]?.id].filter(Boolean),
          providerMode: createProviderMode,
          startAt: createStartAt.toISOString(),
          endAt: createEndAt.toISOString(),
          rules: createRules,
        },
      });
      const createdGroupQuestId = result.groupQuestId ?? "new";
      await completeMultiplayerCreateTransition({
        createdGroupQuestId,
        message: result.message,
        closeCreate: () => setCreateOpen(false),
        consumeIntent: () => onConsumePendingCreateOpen?.(),
        resetDraft: resetCreateDraft,
        refreshAccount: onAccountUpdated,
        waitForRefresh: () => waitMs(450),
        publishSuccess: (questId, message) => setGroupQuestActionState({ busy: false, questId, message, error: null }),
        openCreatedQuest: (questId) => {
          if (!result.groupQuestId) return;
          setJoinedMultiplayerId(questId);
          setOfficialMultiplayerId(null);
          setPublicMultiplayerId(null);
        },
      });
    } catch (caught) {
      setGroupQuestActionState({ busy: false, questId: "new", message: null, error: caught instanceof Error ? caught.message : "Could not create Multiplayer Side Quest." });
    }
  }

  async function joinByInviteKey() {
    const key = inviteKey.trim();
    if (!key) {
      setGroupQuestActionState({ busy: false, questId: "invite", message: null, error: "Paste a private invite code first." });
      return;
    }
    await runGroupQuestAction("invite", "join", { inviteKey: key });
  }

  function resetCreateDraft() {
    setCreateName("");
    setCreateInviteCopy(MULTIPLAYER_DEFAULT_INVITE_COPY);
    setCreateInviteMode("public");
    setCreateProviderMode("both");
    setCreateStartAt(addGroupQuestMinutes(new Date(), 5));
    setCreateEndAt(dateFromGroupQuestValue(defaultGroupQuestEndAtIso(7)));
    setCreateRules({ result: "Any result", timeControl: "Any time control", rated: "Any rated state", color: "Any color" });
    setCreateAdvancedOpen(false);
    setCreateQuestIds(defaultCreateQuestIds);
    setCreateQuestSourceTab("official");
    setCreateQuestSearch("");
    setCreateShowSelectedOnly(false);
    setCreateQuestListLimit(MULTIPLAYER_CREATE_LIST_PAGE_SIZE);
    setCreateQuestSelectionError(null);
  }

  function closeCreateBuilder() {
    if (!createQuestDraftIsDirty) {
      setCreateOpen(false);
      onConsumePendingCreateOpen?.();
      return;
    }

    Alert.alert("Discard Multiplayer Side Quest?", "You have unsaved create settings.", [
      { text: "Keep editing", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: () => {
          resetCreateDraft();
          setCreateOpen(false);
          onConsumePendingCreateOpen?.();
        },
      },
    ]);
  }

  const createBuilderModalAccessibility = {
    dismiss: closeCreateBuilder,
    focusInitial: () => focusModalCloseButton(createBuilderCloseButtonRef.current),
  };

  function toggleCreateQuestId(questId: string) {
    if (createQuestIds.includes(questId)) {
      setCreateQuestIds((current) => current.filter((id) => id !== questId));
      setCreateQuestSelectionError(null);
      return;
    }

    if (createQuestIds.length >= MULTIPLAYER_CREATE_MAX_QUESTS) {
      const message = `Choose up to ${MULTIPLAYER_CREATE_MAX_QUESTS} Side Quests. Remove one before adding another.`;
      setCreateQuestSelectionError(message);
      Alert.alert("Four Side Quests max", message);
      return;
    }

    setCreateQuestIds((current) => [...current, questId]);
    setCreateQuestSelectionError(null);
  }

  const allCommunityMultiplayerQuests = [...publicUserGroupQuests, ...closedPublicUserGroupQuests]
    .filter((quest, index, all) => all.findIndex((entry) => entry.id === quest.id) === index);
  const joinablePublicUserGroupQuests = publicUserGroupQuests.filter((quest) => quest.joinState !== "Joined" && quest.status !== "Finished");
  const joinedActiveGroupQuests = activeGroupQuests.filter((quest) => !quest.isOwner && quest.status !== "Finished");
  const hostedActiveGroupQuests = activeGroupQuests.filter((quest) => Boolean(quest.isOwner) && quest.status !== "Finished");
  const joinedPublicUserGroupQuests = publicUserGroupQuests.filter((quest) => quest.joinState === "Joined" && !quest.isOwner && quest.status !== "Finished" && !activeGroupQuests.some((activeQuest) => activeQuest.id === quest.id));
  const hostedPublicUserGroupQuests = publicUserGroupQuests.filter((quest) => Boolean(quest.isOwner) && quest.status !== "Finished" && !activeGroupQuests.some((activeQuest) => activeQuest.id === quest.id));
  const finishedPublicUserGroupQuests = closedPublicUserGroupQuests;
  const joinedBrowseGroupQuests = [...joinedActiveGroupQuests, ...hostedActiveGroupQuests, ...joinedPublicUserGroupQuests, ...hostedPublicUserGroupQuests].filter((quest, index, all) => all.findIndex((entry) => entry.id === quest.id) === index);
  const sortLobbyGroupQuests = <T extends { startAt?: string | null; endAt?: string | null }>(quests: T[]) => [...quests].sort((a, b) => Date.parse(b.startAt ?? b.endAt ?? "") - Date.parse(a.startAt ?? a.endAt ?? ""));
  const activeMineGroupQuests = sortLobbyGroupQuests(joinedBrowseGroupQuests);
  const availableGroupQuests = allCommunityMultiplayerQuests
    .filter((quest) => multiplayerQuestMatchesSearch(quest, multiplayerCommunitySearch))
    .filter((quest) => !multiplayerHostFilter || quest.hostName === multiplayerHostFilter)
    .filter((quest) => {
      if (multiplayerCommunityFilter === "open") return quest.status !== "Finished";
      if (multiplayerCommunityFilter === "joined") return quest.joinState === "Joined" && !quest.isOwner;
      if (multiplayerCommunityFilter === "hosted") return Boolean(quest.isOwner);
      if (multiplayerCommunityFilter === "finished") return quest.status === "Finished";
      return true;
    })
    .sort((a, b) => {
      if (multiplayerCommunitySort === "players") return Number.parseInt(b.playersLabel ?? "0", 10) - Number.parseInt(a.playersLabel ?? "0", 10);
      if (multiplayerCommunitySort === "liked") return getLikeCount(b.likeSummary) - getLikeCount(a.likeSummary) || Date.parse(b.startAt ?? b.endAt ?? "") - Date.parse(a.startAt ?? a.endAt ?? "");
      const aTime = getMultiplayerCommunitySortTime(a, multiplayerCommunitySort);
      const bTime = getMultiplayerCommunitySortTime(b, multiplayerCommunitySort);
      return multiplayerCommunitySort === "closing" ? aTime - bTime : bTime - aTime;
    });
  const historyGroupQuests = sortLobbyGroupQuests(closedUserGroupQuests);
  const visibleMineGroupQuests = activeMineGroupQuests.slice(0, mineListLimit);
  const visibleAvailableGroupQuests = availableGroupQuests.slice(0, availableListLimit);
  const visibleHistoryGroupQuests = historyGroupQuests.slice(0, historyListLimit);
  const hiddenMineCount = Math.max(0, activeMineGroupQuests.length - visibleMineGroupQuests.length);
  const hiddenAvailableCount = Math.max(0, availableGroupQuests.length - visibleAvailableGroupQuests.length);
  const hiddenHistoryCount = Math.max(0, historyGroupQuests.length - visibleHistoryGroupQuests.length);

  function openBrowseGroupQuest(groupQuestId: string) {
    if ([...activeGroupQuests, ...closedUserGroupQuests].some((quest) => quest.id === groupQuestId)) {
      setJoinedMultiplayerId(groupQuestId);
      return;
    }
    setPublicMultiplayerId(groupQuestId);
  }

  function openMultiplayerHostShelf(quest: MobileGroupQuestSummary) {
    if (!quest.hostName) return;
    setMultiplayerCatalogTab("community");
    setMultiplayerHostFilter(quest.hostName);
    setMultiplayerCommunityFilter("all");
    setPublicMultiplayerId(null);
    setJoinedMultiplayerId(null);
  }

  function openMultiplayerReport(quest: MobileGroupQuestSummary) {
    setMultiplayerReportQuest(quest);
  }

  async function toggleCommunityMultiplayerLike(quest: MobileGroupQuestSummary) {
    if (!authBridge.isSignedIn) {
      Alert.alert("Sign in to like Community Multiplayer Side Quests", "Likes are saved to your Side Quest Chess account so each player can like a Multiplayer Side Quest once and unlike it later.");
      return;
    }
    if (multiplayerLikeBusyId === quest.id) return;
    setMultiplayerLikeBusyId(quest.id);
    try {
      const sessionToken = await authBridge.getSessionToken();
      await runMobileCommunityLikeAction({ sessionToken, targetType: "multiplayer", targetId: quest.id, intent: quest.likeSummary?.likedByViewer ? "unlike" : "like" });
      await Promise.resolve(onAccountUpdated());
    } catch (caught) {
      Alert.alert("Could not update like", caught instanceof Error ? caught.message : "Try again in a moment.");
    } finally {
      setMultiplayerLikeBusyId(null);
    }
  }

  return (
    <View style={styles.screenStack}>
      <View style={compactStyles.sideQuestListEmblemWrap}>
        <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.sideQuestListEmblemGlow} resizeMode="contain" />
        <Image source={SQC_MULTIPLAYER_SEAL_ASSET} style={compactStyles.sideQuestListEmblem} resizeMode="contain" />
      </View>
      <View style={compactStyles.sideQuestBrandTabs} accessibilityRole="radiogroup" accessibilityLabel="Multiplayer Side Quest catalogs">
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: multiplayerCatalogTab === "official" }}
          accessibilityLabel="Show Official Multiplayer Side Quests"
          style={[
            compactStyles.sideQuestBrandTab,
            compactStyles.sideQuestBrandTabOfficial,
            multiplayerCatalogTab === "official" && compactStyles.sideQuestBrandTabOfficialActive,
          ]}
          onPress={() => setMultiplayerCatalogTab("official")}
        >
          <Text style={[compactStyles.sideQuestBrandTabText, multiplayerCatalogTab === "official" && compactStyles.sideQuestBrandTabOfficialTextActive]} numberOfLines={2}>Official Side Quests</Text>
        </Pressable>
        <Pressable
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          accessibilityRole="button"
          accessibilityLabel={multiplayerCatalogTab === "official" ? "Switch to Community Multiplayer Side Quests" : "Switch to Official Multiplayer Side Quests"}
          hitSlop={10}
          style={compactStyles.sideQuestBrandTabSwitchButton}
          onPress={() => setMultiplayerCatalogTab((current) => current === "official" ? "community" : "official")}
        >
          <MaterialCommunityIcons name="swap-horizontal-bold" size={19} color="rgba(255,247,232,.82)" />
        </Pressable>
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: multiplayerCatalogTab === "community" }}
          accessibilityLabel="Show Community Multiplayer Side Quests"
          style={[
            compactStyles.sideQuestBrandTab,
            compactStyles.sideQuestBrandTabCommunity,
            multiplayerCatalogTab === "community" && compactStyles.sideQuestBrandTabCommunityActive,
          ]}
          onPress={() => setMultiplayerCatalogTab("community")}
        >
          <Text style={[compactStyles.sideQuestBrandTabText, multiplayerCatalogTab === "community" && compactStyles.sideQuestBrandTabCommunityTextActive]} numberOfLines={2}>Community Side Quests</Text>
        </Pressable>
      </View>


      <JoinedMultiplayerQuestModal
        key={joinedMultiplayerQuest?.id ?? "joined"}
        visible={Boolean(joinedMultiplayerQuest)}
        quest={joinedMultiplayerQuest}
        challenges={bootstrap.challenges}
        customQuests={multiplayerCustomQuestCatalog}
        mode="joined"
        busy={groupQuestActionState.busy && groupQuestActionState.questId === joinedMultiplayerQuest?.id}
        message={groupQuestActionState.questId === joinedMultiplayerQuest?.id || (confirmedInviteQuestId && confirmedInviteQuestId === joinedMultiplayerQuest?.id) ? groupQuestActionState.message : null}
        error={groupQuestActionState.questId === joinedMultiplayerQuest?.id ? groupQuestActionState.error : null}
        onClose={() => setJoinedMultiplayerId(null)}
        onRefresh={() => joinedMultiplayerQuest ? void runGroupQuestAction(joinedMultiplayerQuest.id, "refresh") : undefined}
        onLeave={() => joinedMultiplayerQuest ? void runGroupQuestAction(joinedMultiplayerQuest.id, "leave") : undefined}
        onUpdate={(payload) => joinedMultiplayerQuest ? void runGroupQuestAction(joinedMultiplayerQuest.id, "update", payload) : undefined}
        onRemoveParticipant={(participantUserId) => joinedMultiplayerQuest ? void runGroupQuestAction(joinedMultiplayerQuest.id, "remove-participant", { participantUserId }) : undefined}
        onReport={canReportCommunityMultiplayerQuest(joinedMultiplayerQuest, authBridge.isSignedIn) ? openMultiplayerReport : undefined}
        onToggleLike={toggleCommunityMultiplayerLike}
        onViewHost={openMultiplayerHostShelf}
        account={signedInAccount}
      />

      <JoinedMultiplayerQuestModal
        key={officialMultiplayerQuest?.id ?? "official"}
        visible={Boolean(officialMultiplayerQuest)}
        quest={officialMultiplayerQuest}
        challenges={bootstrap.challenges}
        customQuests={multiplayerCustomQuestCatalog}
        mode={officialMultiplayerQuest?.joinState === "Joined" ? "joined" : "public"}
        busy={groupQuestActionState.busy && groupQuestActionState.questId === officialMultiplayerQuest?.id}
        message={groupQuestActionState.questId === officialMultiplayerQuest?.id || (confirmedInviteQuestId && confirmedInviteQuestId === officialMultiplayerQuest?.id) ? groupQuestActionState.message : null}
        error={groupQuestActionState.questId === officialMultiplayerQuest?.id ? groupQuestActionState.error : null}
        onClose={() => setOfficialMultiplayerId(null)}
        onRefresh={() => officialMultiplayerQuest ? void runGroupQuestAction(officialMultiplayerQuest.id, "refresh") : undefined}
        onLeave={() => officialMultiplayerQuest ? void runGroupQuestAction(officialMultiplayerQuest.id, "leave") : undefined}
        onJoin={() => officialMultiplayerQuest && officialMultiplayerQuest.status !== "Finished" ? void runGroupQuestAction(officialMultiplayerQuest.id, "join") : undefined}
        onUpdate={(payload) => officialMultiplayerQuest ? void runGroupQuestAction(officialMultiplayerQuest.id, "update", payload) : undefined}
        onRemoveParticipant={(participantUserId) => officialMultiplayerQuest ? void runGroupQuestAction(officialMultiplayerQuest.id, "remove-participant", { participantUserId }) : undefined}
        onReport={undefined}
        onToggleLike={toggleCommunityMultiplayerLike}
      />

      <Modal visible={Boolean(officialWeek)} animationType="slide" presentationStyle="fullScreen" onShow={officialWeekModalAccessibility.focusInitial} onRequestClose={closeOfficialWeek}>
        <SafeAreaView style={compactStyles.detailScreen} accessibilityViewIsModal onAccessibilityEscape={closeOfficialWeek}>
          <LinearGradient colors={["#173f43", "#121b20", colors.bg]} style={StyleSheet.absoluteFill} />
          <View style={compactStyles.detailTopBar}>
            <Pressable ref={officialWeekCloseButtonRef} accessibilityRole="button" accessibilityLabel="Close earlier official results" style={compactStyles.detailCloseButton} onPress={closeOfficialWeek}>
              <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
            </Pressable>
          </View>
          <ScrollHintedScrollView contentContainerStyle={[compactStyles.detailContent, compactStyles.detailContentWithBottomSafe]} showsVerticalScrollIndicator={false}>
            <View style={compactStyles.multiplayerDetailHero}>
              <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.multiplayerDetailSealGlow} resizeMode="contain" />
              <Image source={SQC_MULTIPLAYER_SEAL_ASSET} style={compactStyles.multiplayerDetailSeal} resizeMode="contain" />
              <Text style={compactStyles.multiplayerDetailKicker}>Earlier official results</Text>
              <Text accessibilityRole="header" style={compactStyles.detailTitle}>{officialWeek?.label}</Text>
              <Text style={compactStyles.detailGoal}>{officialWeek?.rangeLabel}</Text>
            </View>
            <View style={compactStyles.officialResultsStack}>
              {officialWeek?.quests.map((quest) => (
                <OfficialResultCard
                  key={quest.id}
                  quest={quest}
                  onPress={() => {
                    setOfficialWeekId(null);
                    setOfficialMultiplayerId(quest.id);
                  }}
                />
              ))}
            </View>
          </ScrollHintedScrollView>
        </SafeAreaView>
      </Modal>

      <JoinedMultiplayerQuestModal
        key={publicMultiplayerQuest?.id ?? "public"}
        visible={Boolean(publicMultiplayerQuest)}
        quest={publicMultiplayerQuest}
        challenges={bootstrap.challenges}
        customQuests={multiplayerCustomQuestCatalog}
        mode={publicMultiplayerQuest?.joinState === "Joined" ? "joined" : "public"}
        busy={groupQuestActionState.busy && groupQuestActionState.questId === publicMultiplayerQuest?.id}
        message={groupQuestActionState.questId === publicMultiplayerQuest?.id ? groupQuestActionState.message : null}
        error={groupQuestActionState.questId === publicMultiplayerQuest?.id ? groupQuestActionState.error : null}
        onClose={() => setPublicMultiplayerId(null)}
        onRefresh={() => publicMultiplayerQuest ? void runGroupQuestAction(publicMultiplayerQuest.id, "refresh") : undefined}
        onLeave={() => publicMultiplayerQuest ? void runGroupQuestAction(publicMultiplayerQuest.id, "leave") : undefined}
        onJoin={() => publicMultiplayerQuest && publicMultiplayerQuest.status !== "Finished" ? void runGroupQuestAction(publicMultiplayerQuest.id, "join") : undefined}
        onUpdate={(payload) => publicMultiplayerQuest ? void runGroupQuestAction(publicMultiplayerQuest.id, "update", payload) : undefined}
        onRemoveParticipant={(participantUserId) => publicMultiplayerQuest ? void runGroupQuestAction(publicMultiplayerQuest.id, "remove-participant", { participantUserId }) : undefined}
        onReport={canReportCommunityMultiplayerQuest(publicMultiplayerQuest, authBridge.isSignedIn) ? openMultiplayerReport : undefined}
        onToggleLike={toggleCommunityMultiplayerLike}
        onViewHost={openMultiplayerHostShelf}
      />

      <CommunityMultiplayerReportModal key={multiplayerReportQuest?.id ?? "multiplayer-report"} visible={Boolean(multiplayerReportQuest)} quest={multiplayerReportQuest} authBridge={authBridge} onClose={() => setMultiplayerReportQuest(null)} onBlocked={async () => {
        await Promise.resolve(onAccountUpdated());
        setJoinedMultiplayerId(null);
        setPublicMultiplayerId(null);
      }} />

      {multiplayerCatalogTab === "official" ? (
        <>
          <View style={compactStyles.appSection} accessibilityLabel="Official Multiplayer Side Quests">
            <View style={compactStyles.panelHeaderRow}>
              <Text accessibilityRole="header" style={compactStyles.freshSectionTitle}>Official Multiplayer Side Quests</Text>
              <Text style={compactStyles.sectionAction}>{officialPublicGroupQuests.length} official</Text>
            </View>
            {officialPublicGroupQuests.length ? (
              <View style={compactStyles.sideQuestCatalogRows}>
                {officialPublicGroupQuests.map((quest) => (
                  <AppRow key={quest.id} title={cleanMultiplayerTitle(quest.title)} titleAccessory={<MobileLikePill likeSummary={quest.likeSummary} label={cleanMultiplayerTitle(quest.title)} busy={multiplayerLikeBusyId === quest.id} onPress={() => void toggleCommunityMultiplayerLike(quest)} />} meta={getOfficialMultiplayerListMeta(quest, isSignedOutBrowse)} status={isSignedOutBrowse ? "Sign in" : getOfficialMultiplayerListStatus(quest)} sourceBadge="Official" imageSource={getMultiplayerQuestCoatSource(quest.title)} onPress={() => setOfficialMultiplayerId(quest.id)} />
                ))}
              </View>
            ) : (
              <View style={compactStyles.communityEmptyPanel}>
                <Text accessibilityRole="header" style={compactStyles.communityEmptyTitle}>Official Multiplayer Side Quests</Text>
                <Text style={compactStyles.communityEmptyCopy}>{isSignedOutBrowse && publicMultiplayerCatalog.status === "unavailable" ? "Public Multiplayer Side Quests could not be loaded. Check your connection and try again." : "No official Multiplayer Side Quests are open right now."}</Text>
              </View>
            )}
          </View>

          {isSignedOutBrowse ? null : <View style={styles.groupquestsActiveCard} accessibilityLabel="Latest finished official Multiplayer Side Quest results">
            <Text style={styles.eyebrow}>Latest finished official set</Text>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Gold, silver, bronze.</Text>
            <Text style={styles.sectionBody}>The latest completed official weekly set appears here after the leaderboard closes.</Text>
            {previousOfficialGroupQuests.length ? (
              <View style={compactStyles.officialResultsStack}>
                {previousOfficialGroupQuests.map((quest) => (
                  <OfficialResultCard key={quest.id} quest={quest} onPress={() => setOfficialMultiplayerId(quest.id)} />
                ))}
              </View>
            ) : (
              <Text style={styles.sectionBody}>Results will appear here after the first official weekly set finishes.</Text>
            )}
          </View>}

          {isSignedOutBrowse ? null : <View style={styles.groupquestsActiveCard} accessibilityLabel="Browse earlier official Multiplayer Side Quest results">
            <Text style={styles.eyebrow}>Earlier official weeks</Text>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Browse weekly results.</Text>
            <Text style={styles.sectionBody}>Finished official Multiplayer Side Quest sets are grouped by week so we can keep running this weekly.</Text>
            {earlierOfficialWeeks.length ? (
              <View style={compactStyles.appRows}>
                {earlierOfficialWeeks.map((week) => (
                  <AppRow
                    key={week.id}
                    title={week.label}
                    meta={`${week.rangeLabel} · ${week.quests.length} official result${week.quests.length === 1 ? "" : "s"}`}
                    status="Results"
                    sourceBadge="Archive"
                    imageSource={SQC_MULTIPLAYER_SEAL_ASSET}
                    variant="seal"
                    onPress={() => setOfficialWeekId(week.id)}
                  />
                ))}
              </View>
            ) : (
              <Text style={styles.sectionBody}>Earlier weekly result sets will appear here after the next official cycle closes.</Text>
            )}
          </View>}
        </>
      ) : (
        <>
      <View style={compactStyles.communityEmptyPanel}>
        <Text accessibilityRole="header" style={compactStyles.communityEmptyTitle}>Community Multiplayer Side Quests</Text>
        <Text style={compactStyles.communityEmptyCopy}>{isSignedOutBrowse ? "Browse public Multiplayer Side Quests from the Side Quest Chess community. Sign in when you want to join one." : "These are Multiplayer Side Quests created, joined, hosted, or finished by the Side Quest Chess community."}</Text>
      </View>

      {isSignedOutBrowse ? null : <View style={styles.groupquestsActiveCard} accessibilityLabel="Your Multiplayer Side Quests">
        <Text style={styles.eyebrow}>Active · joined and hosted</Text>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Your active Multiplayer Side Quests.</Text>
        <Text style={styles.sectionBody}>Joined and hosted Multiplayer Side Quests come first so your current tables are easy to resume.</Text>
        {visibleMineGroupQuests.length ? (
          <View style={compactStyles.appRows}>
            {visibleMineGroupQuests.map((quest) => (
              <AppRow key={quest.id} title={cleanMultiplayerTitle(quest.title)} titleAccessory={<MobileLikePill likeSummary={quest.likeSummary} label={cleanMultiplayerTitle(quest.title)} busy={multiplayerLikeBusyId === quest.id} onPress={() => void toggleCommunityMultiplayerLike(quest)} />} meta={getJoinedMultiplayerListMeta(quest)} status={quest.isOwner ? "Hosting" : getJoinedMultiplayerListStatus(quest)} sourceBadge={quest.isOwner ? "Hosted by you" : "Joined"} imageSource={getMultiplayerQuestCoatSource(quest.title)} onPress={() => openBrowseGroupQuest(quest.id)} />
            ))}
          </View>
        ) : (
          <View style={styles.multiplayerLobbyEmptyCard}>
            <Text accessibilityRole="header" style={styles.sideQuestModeTitle}>No active Multiplayer Side Quests yet.</Text>
            <Text style={styles.sideQuestModeCopy}>Join an open Multiplayer Side Quest, paste an invite code, or create your own.</Text>
          </View>
        )}
        {hiddenMineCount ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Show more of my Multiplayer Side Quests" style={styles.secondaryButtonWide} onPress={() => setMineListLimit((current) => current + 4)}>
            <Text style={styles.secondaryButtonText}>More my quests ({hiddenMineCount})</Text>
          </Pressable>
        ) : null}
      </View>}

      {isSignedOutBrowse ? null : <View style={styles.groupquestsActiveCard} accessibilityLabel="Finished Multiplayer Side Quests">
        <Text style={styles.eyebrow}>Recently finished · {historyGroupQuests.length}</Text>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Recently finished Multiplayer Side Quests.</Text>
        {visibleHistoryGroupQuests.length ? (
          <View style={compactStyles.appRows}>
            {visibleHistoryGroupQuests.map((quest) => (
              <AppRow key={quest.id} title={cleanMultiplayerTitle(quest.title)} meta={getOfficialMultiplayerListMeta(quest)} status={getOfficialMultiplayerListStatus(quest)} imageSource={getMultiplayerQuestCoatSource(quest.title)} onPress={() => openBrowseGroupQuest(quest.id)} />
            ))}
          </View>
        ) : <Text style={styles.sectionBody}>No finished Multiplayer Side Quests yet.</Text>}
        {hiddenHistoryCount ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Show more finished Multiplayer Side Quests" style={styles.secondaryButtonWide} onPress={() => setHistoryListLimit((current) => current + 3)}>
            <Text style={styles.secondaryButtonText}>More history ({hiddenHistoryCount})</Text>
          </Pressable>
        ) : null}
      </View>}

      <View style={styles.groupquestsActiveCard} accessibilityLabel="Community Multiplayer Side Quests">
        <Text style={styles.eyebrow}>Available to join · community</Text>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Community Multiplayer Side Quests.</Text>
        <Text style={styles.sectionBody}>{isSignedOutBrowse ? "Public player-hosted Multiplayer Side Quests you can inspect before signing in." : "Public player-hosted Multiplayer Side Quests appear after your active and recently finished tables."}</Text>
        <View style={compactStyles.communityBrowsePanel}>
          {multiplayerHostFilter ? (
            <View style={compactStyles.communityEmptyPanel}>
              <Text accessibilityRole="header" style={compactStyles.communityEmptyTitle}>Host shelf: {multiplayerHostFilter}</Text>
              <Text style={compactStyles.communityEmptyCopy}>Showing public Community Multiplayer Side Quests from this host.</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Show all Multiplayer hosts" style={compactStyles.secondaryAction} onPress={() => setMultiplayerHostFilter(null)}>
                <Text style={compactStyles.secondaryActionText}>Show all hosts</Text>
              </Pressable>
            </View>
          ) : null}
          <View style={compactStyles.communitySearchBox}>
            <MaterialCommunityIcons name="magnify" size={18} color="rgba(255,247,232,.52)" />
            <TextInput
              accessibilityLabel="Search Community Multiplayer Side Quests"
              value={multiplayerCommunitySearch}
              placeholder={multiplayerHostFilter ? "Search this host shelf" : "Search multiplayer community"}
              placeholderTextColor="rgba(255,247,232,.42)"
              autoCapitalize="none"
              autoCorrect={false}
              style={compactStyles.communitySearchInput}
              onChangeText={setMultiplayerCommunitySearch}
            />
            {multiplayerCommunitySearch || multiplayerHostFilter ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Clear multiplayer community search" onPress={() => { setMultiplayerCommunitySearch(""); setMultiplayerHostFilter(null); }}>
                <MaterialCommunityIcons name="close-circle" size={18} color="rgba(255,247,232,.5)" />
              </Pressable>
            ) : null}
          </View>
          <View style={compactStyles.communityControlsStack}>
            <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={compactStyles.communityChipRow} accessibilityRole="radiogroup" accessibilityLabel="Community Multiplayer Side Quest filters">
              {(isSignedOutBrowse ? (["open", "all"] as MultiplayerCommunityFilter[]) : (["open", "all", "joined", "hosted", "finished"] as MultiplayerCommunityFilter[])).map((filter) => {
                const selected = multiplayerCommunityFilter === filter;
                const label = filter === "all" ? "All" : filter === "open" ? "Open" : filter === "joined" ? "Joined" : filter === "hosted" ? "Hosted" : "Finished";
                return (
                  <Pressable key={filter} accessibilityRole="radio" accessibilityLabel={`Community Multiplayer Side Quest filter: ${label}`} accessibilityState={{ checked: selected }} style={[compactStyles.communityChip, selected && compactStyles.communityChipActive]} onPress={() => setMultiplayerCommunityFilter(filter)}>
                    <Text style={[compactStyles.communityChipText, selected && compactStyles.communityChipTextActive]}>{label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable accessibilityRole="button" accessibilityLabel="Change multiplayer community sort" style={compactStyles.communitySortCompact} onPress={() => setMultiplayerCommunitySort(multiplayerCommunitySort === "closing" ? "liked" : multiplayerCommunitySort === "liked" ? "newest" : multiplayerCommunitySort === "newest" ? "players" : "closing")}>
              <Text style={compactStyles.communitySortCompactText}>{multiplayerCommunitySort === "closing" ? "Sort: Closing" : multiplayerCommunitySort === "liked" ? "Sort: Liked" : multiplayerCommunitySort === "newest" ? "Sort: New" : "Sort: Players"}</Text>
            </Pressable>
          </View>
        </View>
        {visibleAvailableGroupQuests.length ? (
          <View style={compactStyles.appRows}>
            {visibleAvailableGroupQuests.map((quest) => (
              <AppRow key={quest.id} title={cleanMultiplayerTitle(quest.title)} titleAccessory={<MobileLikePill likeSummary={quest.likeSummary} label={cleanMultiplayerTitle(quest.title)} busy={multiplayerLikeBusyId === quest.id} onPress={() => void toggleCommunityMultiplayerLike(quest)} />} meta={getOfficialMultiplayerListMeta(quest, isSignedOutBrowse)} status={isSignedOutBrowse ? "Sign in" : getOfficialMultiplayerListStatus(quest)} sourceBadge="Community" imageSource={getMultiplayerQuestCoatSource(quest.title)} onPress={() => openBrowseGroupQuest(quest.id)} />
            ))}
          </View>
        ) : <Text style={styles.sectionBody}>{allCommunityMultiplayerQuests.length ? multiplayerHostFilter ? "No public Community Multiplayer Side Quests match this host shelf/search. Nothing private is shown from guessed host context." : "No community Multiplayer Side Quests match this search/filter." : isSignedOutBrowse && publicMultiplayerCatalog.status === "unavailable" ? "Public Multiplayer Side Quests could not be loaded. Check your connection and try again." : "No public community Multiplayer Side Quests right now."}</Text>}
        {hiddenAvailableCount ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Show more open Multiplayer Side Quests" style={styles.secondaryButtonWide} onPress={() => setAvailableListLimit((current) => current + 4)}>
            <Text style={styles.secondaryButtonText}>More community Side Quests ({hiddenAvailableCount})</Text>
          </Pressable>
        ) : null}
      </View>

      {isSignedOutBrowse ? null : <View style={styles.groupquestsActionCard} accessibilityLabel="Create Multiplayer Side Quest fast action">
        <Text style={styles.eyebrow}>Create</Text>
        <Text style={styles.sideQuestModeTitle}>Create a Community Multiplayer Side Quest.</Text>
        <Text style={styles.sideQuestModeCopy}>Pick up to four Side Quests, set the time window, then share the table with players.</Text>
        <Pressable accessibilityRole="button" style={styles.centeredPrimaryButton} accessibilityLabel="Create Multiplayer Side Quest" accessibilityState={{ disabled: !authBridge.isSignedIn }} disabled={!authBridge.isSignedIn} onPress={() => { setMultiplayerCatalogTab("community"); setCreateOpen(true); }}>
          <Text style={styles.primaryButtonText}>Create Multiplayer Side Quest</Text>
        </Pressable>
      </View>}

      {isSignedOutBrowse ? null : <View style={styles.groupquestsActionCard} accessibilityLabel="Join private Multiplayer Side Quest">
        <Text style={styles.eyebrow}>Invite Code</Text>
        <Text style={styles.sideQuestModeTitle}>Join private Multiplayer Side Quest.</Text>
        <Text style={styles.sideQuestModeCopy}>Paste an invite code from the host to join a private Multiplayer Side Quest.</Text>
        <View style={styles.inputStack}>
          <Text style={styles.inputLabel}>Invite code</Text>
          <TextInput accessibilityLabel="Invite code" autoCapitalize="none" autoCorrect={false} value={inviteKey} placeholder="e.g. nocastle-ab12cd" placeholderTextColor="rgba(255,247,232,.42)" style={styles.textInput} onChangeText={setInviteKey} />
        </View>
        <Pressable accessibilityRole="button" style={styles.secondaryButtonWide} accessibilityLabel="Join private Multiplayer Side Quest" accessibilityState={{ disabled: groupQuestActionState.busy && groupQuestActionState.questId === "invite" }} disabled={groupQuestActionState.busy && groupQuestActionState.questId === "invite"} onPress={() => void joinByInviteKey()}>
          <Text style={styles.secondaryButtonText}>{groupQuestActionState.busy && groupQuestActionState.questId === "invite" ? "Joining..." : "Join with code"}</Text>
        </Pressable>
        {groupQuestActionState.questId === "invite" && groupQuestActionState.error ? <Text style={styles.errorCopy}>{groupQuestActionState.error}</Text> : null}
        {groupQuestActionState.questId === "invite" && groupQuestActionState.message ? <Text style={styles.successCopy} accessibilityLiveRegion="polite">{groupQuestActionState.message}{confirmedInviteQuestId && !inviteJoinSynced ? " Your join is saved, but the table has not synced to your account yet. Refresh the app to load it rather than joining again." : ""}</Text> : null}
      </View>}

      <Modal visible={createOpen} animationType="slide" presentationStyle="fullScreen" onShow={createBuilderModalAccessibility.focusInitial} onRequestClose={createBuilderModalAccessibility.dismiss}>
        <SafeAreaView style={compactStyles.detailScreen} accessibilityViewIsModal onAccessibilityEscape={createBuilderModalAccessibility.dismiss}>
          <LinearGradient colors={["#352021", "#171011", colors.bg]} style={StyleSheet.absoluteFill} />
          <View style={compactStyles.detailTopBar}>
            <Pressable ref={createBuilderCloseButtonRef} accessibilityRole="button" accessibilityLabel="Close create Multiplayer Side Quest" style={compactStyles.detailCloseButton} onPress={createBuilderModalAccessibility.dismiss}>
              <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
            </Pressable>
          </View>
          <ScrollHintedScrollView contentContainerStyle={[compactStyles.detailContent, compactStyles.detailContentWithBottomSafe, compactStyles.detailContentWithCreateFooter]} showsVerticalScrollIndicator={false}>
            <View style={compactStyles.multiplayerDetailHero}>
              <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.multiplayerDetailSealGlow} resizeMode="contain" />
              <Image source={SQC_MULTIPLAYER_SEAL_ASSET} style={compactStyles.multiplayerDetailSeal} resizeMode="contain" />
              <Text style={compactStyles.multiplayerDetailKicker}>Create Multiplayer Side Quest</Text>
              <Text accessibilityRole="header" style={compactStyles.detailTitle}>Start a shared Multiplayer Side Quest.</Text>
              <Text style={compactStyles.detailGoal}>Choose the rules, create the Multiplayer Side Quest, then share the invite with players.</Text>
            </View>
            <View style={compactStyles.multiplayerNativeCard}>
              <Text style={styles.inputLabel}>Quest name</Text>
              <TextInput accessibilityLabel="Quest name" value={createName} placeholder="Name this Multiplayer Side Quest" placeholderTextColor="rgba(255,247,232,.42)" style={styles.textInput} onChangeText={setCreateName} />
              <Text style={styles.microcopy}>Required. Make it clear enough that players know what they are joining.</Text>
              <Text style={styles.inputLabel}>Intro text</Text>
              <TextInput accessibilityLabel="Intro text" value={createInviteCopy} multiline placeholder="Explain what players are joining..." placeholderTextColor="rgba(255,247,232,.42)" style={[styles.textInput, styles.textAreaInput]} onChangeText={setCreateInviteCopy} />
              <Text style={styles.microcopy}>Shown to players before they join.</Text>
              <Text style={styles.inputLabel}>Access</Text>
              <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Multiplayer access">
                {(["public", "unlisted-link", "private-key"] as const).map((mode) => {
                  const selected = createInviteMode === mode;
                  const copy = getInviteModeOptionCopy(mode);
                  return (
                    <Pressable key={mode} accessibilityRole="radio" accessibilityLabel={`Multiplayer access: ${copy.title}. ${copy.helper}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setCreateInviteMode(mode)}>
                      <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                      <View style={compactStyles.multiplayerOptionCopy}>
                        <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{copy.title}</Text>
                        <Text style={compactStyles.multiplayerOptionHelper}>{copy.helper}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.inputLabel}>Games allowed</Text>
              <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel="Allowed chess providers">
                {MULTIPLAYER_PROVIDER_MODES.map((mode) => {
                  const selected = createProviderMode === mode.id;
                  const title = mode.id === "both" ? "Lichess or Chess.com" : mode.id === "lichess" ? "Lichess" : "Chess.com";
                  const helper = mode.id === "both" ? "Players can use Lichess or Chess.com" : mode.id === "lichess" ? "Only public Lichess games" : "Only public Chess.com games";
                  return (
                    <Pressable key={mode.id} accessibilityRole="radio" accessibilityLabel={`Allowed chess providers: ${title}. ${helper}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setCreateProviderMode(mode.id)}>
                      <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                      <View style={compactStyles.multiplayerOptionCopy}>
                        <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{title}</Text>
                        <Text style={compactStyles.multiplayerOptionHelper}>{helper}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <GroupQuestDateTimeControl label="Start" value={createStartAt} onChange={setCreateStartAt} helper="Defaults to a few minutes from now so players can join before games count." />
              <GroupQuestDateTimeControl label="End" value={createEndAt} onChange={setCreateEndAt} />
              <Text style={styles.inputLabel}>Quick duration</Text>
              <GroupQuestDurationChips startAt={createStartAt} onChangeEndAt={setCreateEndAt} />
              <Text style={styles.microcopy}>Dates save as your local time. Start defaults to shortly after creation; no typing needed.</Text>
              {createAdvancedOpen ? Object.entries(MULTIPLAYER_RULE_OPTIONS).map(([ruleId, options]) => {
                const groupLabel = ruleId === "timeControl" ? "Multiplayer time control" : ruleId === "rated" ? "Multiplayer rated setting" : "Multiplayer player color";
                return (
                  <View key={ruleId} style={compactStyles.multiplayerListStack}>
                    <Text style={compactStyles.multiplayerRuleLabel}>{ruleId === "timeControl" ? "Time control" : ruleId === "rated" ? "Rated setting" : "Player color"}</Text>
                    <View style={compactStyles.multiplayerOptionGrid} accessibilityRole="radiogroup" accessibilityLabel={groupLabel}>
                      {options.map((option) => {
                        const selected = createRules[ruleId] === option;
                        const copy = getMultiplayerRuleOptionCopy(ruleId, option);
                        return (
                          <Pressable key={option} accessibilityRole="radio" accessibilityLabel={`${groupLabel}: ${copy.title}. ${copy.helper}`} accessibilityState={{ checked: selected }} style={[compactStyles.multiplayerOptionCard, selected ? compactStyles.multiplayerOptionCardSelected : null]} onPress={() => setCreateRules((current) => ({ ...current, [ruleId]: option }))}>
                            <View style={[compactStyles.multiplayerOptionDot, selected ? compactStyles.multiplayerOptionDotSelected : null]} />
                            <View style={compactStyles.multiplayerOptionCopy}>
                              <Text style={selected ? compactStyles.multiplayerOptionTitleSelected : compactStyles.multiplayerOptionTitle}>{copy.title}</Text>
                              <Text style={compactStyles.multiplayerOptionHelper}>{copy.helper}</Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                );
              }) : null}
              <Pressable accessibilityRole="button" accessibilityLabel="Toggle advanced Multiplayer game settings" accessibilityState={{ expanded: createAdvancedOpen }} style={compactStyles.detailQuietButton} onPress={() => setCreateAdvancedOpen((current) => !current)}>
                <Text style={compactStyles.detailQuietButtonText}>{createAdvancedOpen ? "Hide advanced settings" : "Advanced: time, rated, color"}</Text>
              </Pressable>
            </View>
            <View style={compactStyles.multiplayerNativeCard}>
              <Text style={compactStyles.multiplayerCardEyebrow}>Included Side Quests</Text>
              <View style={compactStyles.createSelectionHeader}>
                <View style={compactStyles.createSelectionHeaderCopy}>
                  <Text style={compactStyles.multiplayerCardTitle}>Your Multiplayer draft</Text>
                  <Text style={compactStyles.createSelectionMeta}>{createQuestIds.length}/{MULTIPLAYER_CREATE_MAX_QUESTS} Side Quests selected</Text>
                </View>
                {createQuestIds.length ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Clear selected Side Quests" style={compactStyles.createClearSelectionButton} onPress={() => { setCreateQuestIds([]); setCreateQuestSelectionError(null); }}>
                    <Text style={compactStyles.createClearSelectionText}>Clear</Text>
                  </Pressable>
                ) : null}
              </View>
              <View style={compactStyles.createSelectedTray}>
                {selectedCreateQuestChoices.length ? selectedCreateQuestChoices.map((choice, index) => (
                  <Pressable key={choice.id} accessibilityRole="button" accessibilityLabel={`Remove ${choice.title} from Multiplayer Side Quest`} style={compactStyles.createSelectedRow} onPress={() => toggleCreateQuestId(choice.id)}>
                    <Text style={compactStyles.createSelectedIndex}>{index + 1}</Text>
                    <View style={compactStyles.createSelectedCopy}>
                      <Text style={compactStyles.createSelectedTitle} numberOfLines={1}>{choice.title}</Text>
                      <Text style={compactStyles.createSelectedMeta} numberOfLines={1}>{choice.sourceBadge ?? choice.status}</Text>
                    </View>
                    <View style={compactStyles.createSelectedRemoveIcon}>
                      <MaterialCommunityIcons name="close" size={14} color="rgba(255,247,232,.72)" />
                    </View>
                  </Pressable>
                )) : (
                  <View style={compactStyles.createSelectionEmptyPanel}>
                    <Text style={compactStyles.createSelectionEmptyTitle}>No Side Quests selected yet.</Text>
                    <Text style={compactStyles.createSelectionEmpty}>Search or browse below, then tap rows to add them here.</Text>
                  </View>
                )}
              </View>
              {createQuestSelectionError ? <Text style={compactStyles.inlineError}>{createQuestSelectionError}</Text> : null}
            </View>
            <View style={compactStyles.multiplayerNativeCard}>
              <Text style={compactStyles.multiplayerCardEyebrow}>Add from catalog</Text>
              <Text style={compactStyles.multiplayerCardTitle}>Browse like Community Side Quests.</Text>
              <View style={compactStyles.createSearchShell}>
                <MaterialCommunityIcons name="magnify" size={18} color="rgba(255,247,232,.58)" />
                <TextInput
                  accessibilityLabel="Search Side Quests to add"
                  value={createQuestSearch}
                  placeholder="Search Side Quests"
                  placeholderTextColor="rgba(255,247,232,.42)"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={compactStyles.createSearchInput}
                  onChangeText={setCreateQuestSearch}
                />
                {createQuestSearch ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Clear Side Quest search" onPress={() => setCreateQuestSearch("")}>
                    <MaterialCommunityIcons name="close-circle" size={18} color="rgba(255,247,232,.5)" />
                  </Pressable>
                ) : null}
              </View>
              <View style={compactStyles.createFilterRow} accessibilityRole="radiogroup" accessibilityLabel="Multiplayer creator catalog view">
                <Pressable accessibilityRole="radio" accessibilityLabel="Multiplayer creator catalog view: Browse" accessibilityState={{ checked: !createShowSelectedOnly }} style={[compactStyles.createFilterChip, !createShowSelectedOnly ? compactStyles.createFilterChipActive : null]} onPress={() => setCreateShowSelectedOnly(false)}>
                  <Text style={[compactStyles.createFilterChipText, !createShowSelectedOnly ? compactStyles.createFilterChipTextActive : null]}>Browse</Text>
                </Pressable>
                <Pressable accessibilityRole="radio" accessibilityLabel={`Multiplayer creator catalog view: Selected (${createQuestIds.length})`} accessibilityState={{ checked: createShowSelectedOnly }} style={[compactStyles.createFilterChip, createShowSelectedOnly ? compactStyles.createFilterChipActive : null]} onPress={() => setCreateShowSelectedOnly(true)}>
                  <Text style={[compactStyles.createFilterChipText, createShowSelectedOnly ? compactStyles.createFilterChipTextActive : null]}>Selected ({createQuestIds.length})</Text>
                </Pressable>
              </View>
              <View style={compactStyles.sideQuestBrandTabs} accessibilityRole="radiogroup" accessibilityLabel="Multiplayer creator Side Quest sources">
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: createQuestSourceTab === "official" }}
                  accessibilityLabel="Choose from Official Side Quests"
                  style={[
                    compactStyles.sideQuestBrandTab,
                    compactStyles.sideQuestBrandTabOfficial,
                    createQuestSourceTab === "official" && compactStyles.sideQuestBrandTabOfficialActive,
                  ]}
                  onPress={() => setCreateQuestSourceTab("official")}
                >
                  <Text style={[compactStyles.sideQuestBrandTabText, createQuestSourceTab === "official" && compactStyles.sideQuestBrandTabOfficialTextActive]} numberOfLines={2}>Official ({officialCreateQuestChoiceCount})</Text>
                </Pressable>
                <Pressable
                  accessible={false}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  accessibilityRole="button"
                  accessibilityLabel={createQuestSourceTab === "official" ? "Switch to Community Side Quests" : "Switch to Official Side Quests"}
                  hitSlop={10}
                  style={compactStyles.sideQuestBrandTabSwitchButton}
                  onPress={() => setCreateQuestSourceTab((current) => current === "official" ? "community" : "official")}
                >
                  <MaterialCommunityIcons name="swap-horizontal-bold" size={19} color="rgba(255,247,232,.82)" />
                </Pressable>
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: createQuestSourceTab === "community" }}
                  accessibilityLabel="Choose from Community Side Quests"
                  style={[
                    compactStyles.sideQuestBrandTab,
                    compactStyles.sideQuestBrandTabCommunity,
                    createQuestSourceTab === "community" && compactStyles.sideQuestBrandTabCommunityActive,
                  ]}
                  onPress={() => setCreateQuestSourceTab("community")}
                >
                  <Text style={[compactStyles.sideQuestBrandTabText, createQuestSourceTab === "community" && compactStyles.sideQuestBrandTabCommunityTextActive]} numberOfLines={2}>Community ({communityCreateQuestChoiceCount})</Text>
                </Pressable>
              </View>
              {visibleCreateQuestChoices.length ? (
                <>
                  <View style={compactStyles.appRows}>
                    {visibleCreateQuestChoicePage.map((choice) => {
                      const included = createQuestIds.includes(choice.id);
                      const maxed = !included && createQuestIds.length >= MULTIPLAYER_CREATE_MAX_QUESTS;
                      return (
                        <AppRow
                          key={choice.id}
                          title={choice.title}
                          meta={choice.meta}
                          status={included ? "Remove" : maxed ? "Max 4" : "Add"}
                          sourceBadge={choice.sourceBadge}
                          imageSource={choice.imageSource}
                          onPress={() => toggleCreateQuestId(choice.id)}
                        />
                      );
                    })}
                  </View>
                  {hiddenCreateQuestChoiceCount ? (
                    <Pressable accessibilityRole="button" accessibilityLabel="Show more Side Quests to include" style={compactStyles.detailSecondaryButton} onPress={() => setCreateQuestListLimit((current) => current + MULTIPLAYER_CREATE_LIST_PAGE_SIZE)}>
                      <Text style={compactStyles.detailSecondaryButtonText}>Show more ({hiddenCreateQuestChoiceCount})</Text>
                    </Pressable>
                  ) : null}
                </>
              ) : (
                <View style={compactStyles.communityEmptyPanel}>
                  <Text accessibilityRole="header" style={compactStyles.communityEmptyTitle}>{createQuestSearch || createShowSelectedOnly ? "No matching Side Quests" : createQuestSourceTab === "official" ? "No official Side Quests" : "No community-created Side Quests"}</Text>
                  <Text style={compactStyles.communityEmptyCopy}>{createQuestSearch || createShowSelectedOnly ? "Adjust search, switch source, or turn off Selected to browse the catalog." : createQuestSourceTab === "official" ? "Official Side Quests will appear here when the catalog loads." : "Public community-created Side Quests and your published custom Side Quests will appear here."}</Text>
                </View>
              )}
            </View>
            {groupQuestActionState.questId === "new" && groupQuestActionState.error ? <Text style={compactStyles.inlineError}>{groupQuestActionState.error}</Text> : null}
          </ScrollHintedScrollView>
          <View style={compactStyles.createFooterBar}>
            <View style={compactStyles.createFooterCopy}>
              <Text style={compactStyles.createFooterTitle}>{createQuestIds.length ? `${createQuestIds.length}/${MULTIPLAYER_CREATE_MAX_QUESTS} selected` : "Choose at least one Side Quest"}</Text>
              <Text style={compactStyles.createFooterMeta} numberOfLines={1}>{createName.trim() || "Name the Multiplayer Side Quest before creating."}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Create Multiplayer Side Quest now" accessibilityState={{ disabled: groupQuestActionState.busy && groupQuestActionState.questId === "new" }} style={[compactStyles.createFooterButton, groupQuestActionState.busy && groupQuestActionState.questId === "new" ? compactStyles.disabledAction : null]} disabled={groupQuestActionState.busy && groupQuestActionState.questId === "new"} onPress={() => void createGroupQuest()}>
              <Text style={compactStyles.createFooterButtonText}>{groupQuestActionState.busy && groupQuestActionState.questId === "new" ? "Creating..." : "Create"}</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </Modal>

      <Pressable accessibilityRole="button" accessibilityLabel="Toggle Multiplayer Side Quest explainer" accessibilityState={{ expanded: multiplayerLearningOpen }} style={styles.groupquestsRulesCard} onPress={() => setMultiplayerLearningOpen((current) => !current)}>
        <Text style={styles.eyebrow}>Learn</Text>
        <Text style={styles.sectionTitle}>{multiplayerLearningOpen ? "Hide Multiplayer explainer" : "What Multiplayer Side Quests are"}</Text>
        <Text style={styles.sectionBody}>Tap to {multiplayerLearningOpen ? "collapse" : "expand"} the educational overview.</Text>
      </Pressable>
      {multiplayerLearningOpen ? <>
      <View style={styles.groupquestsStoryCard} accessibilityLabel="What Multiplayer Side Quests are">
        <View style={styles.groupquestsStoryCopy}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>A tiny chess tournament for bad ideas.</Text>
          <Text style={styles.sectionBody}>One player creates the Multiplayer Side Quest, everyone agrees on rules, then Side Quest Chess checks fresh public games for each player.</Text>
        </View>
        <View style={styles.groupquestsProcessGraphic}>
          <Image source={{ uri: absoluteAssetUrl("/illustrations/multiplayer-side-quests-noble-chaos-coat-style.png") }} style={styles.groupquestsKnightArt} resizeMode="contain" />
        </View>
      </View>

      <View style={styles.groupquestsHowCard} accessibilityLabel="How Multiplayer Side Quests work">
        <View style={styles.sectionHeadMobile}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Create. Invite. Play. Prove.</Text>
        </View>
        <View style={styles.groupquestsHowGrid}>
          {overviewSteps.map((step, index) => (
            <View key={step.title} style={styles.groupquestsHowStep}>
              <Text style={styles.groupquestsHowNumber}>{index + 1}</Text>
              <Text style={styles.groupquestsHowTitle}>{step.title}</Text>
              <Text style={styles.groupquestsHowCopy}>{step.copy}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.groupquestsRulesCard} accessibilityLabel="Multiplayer Side Quest completion rules">
        <Text style={styles.eyebrow}>Proof rule</Text>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Personal proof and multiplayer proof are different ledgers.</Text>
        <Text style={styles.sectionBody}>Finishing a Side Quest alone still counts for your account. Finishing it inside a Multiplayer Side Quest requires fresh Multiplayer Side Quest-valid proof: joined participant, eligible window, matching game rules, verified table progress, and multiplayer celebration.</Text>
      </View>
      </> : null}

        </>
      )}

    </View>
  );
}

function OfficialMultiplayerLeaderboardsScreen({ bootstrap, account, authBridge, onSelectTab, onAccountUpdated }: { bootstrap: MobileBootstrap; account: MobileAccountResponse | null; authBridge: MobileAuthBridge; onSelectTab: (tab: AppTab) => void; onAccountUpdated: AccountUpdatedCallback }) {
  const signedInAccount = isAuthenticatedAccount(account) ? account : null;
  const currentOfficialGroupQuests = signedInAccount?.officialPublicGroupQuests ?? [];
  const previousOfficialGroupQuests = signedInAccount?.previousOfficialGroupQuests ?? [];
  const officialWeeks = signedInAccount?.officialGroupQuestWeeks ?? [];
  const [selectedQuestId, setSelectedQuestId] = useState<string | null>(null);
  const [selectedWeekId, setSelectedWeekId] = useState<string | null>(null);
  const selectedWeekArchiveCloseButtonRef = useRef<PressableRef>(null);
  const [groupQuestActionState, setGroupQuestActionState] = useState<{ busy: boolean; questId: string | null; message: string | null; error: string | null }>({ busy: false, questId: null, message: null, error: null });
  const allOfficialQuests = [...currentOfficialGroupQuests, ...previousOfficialGroupQuests, ...officialWeeks.flatMap((week) => week.quests)];
  const selectedQuest = selectedQuestId ? allOfficialQuests.find((quest) => quest.id === selectedQuestId) ?? null : null;
  const selectedWeek = selectedWeekId ? officialWeeks.find((week) => week.id === selectedWeekId) ?? null : null;

  function closeSelectedWeekArchive() {
    setSelectedWeekId(null);
  }

  function focusSelectedWeekArchiveCloseButton() {
    const nodeHandle = findNodeHandle(selectedWeekArchiveCloseButtonRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  async function runGroupQuestAction(groupQuestId: string, action: "join" | "leave" | "refresh" | "update" | "remove-participant", payload?: Record<string, unknown>) {
    if (!authBridge.isSignedIn) {
      showNativeOnlyNotice("Sign in to manage Official Multiplayer Side Quests in the app.");
      return;
    }

    setGroupQuestActionState({ busy: true, questId: groupQuestId, message: null, error: null });
    try {
      const sessionToken = await authBridge.getSessionToken();
      const result = await runMobileGroupQuestAction({ sessionToken, groupQuestId, action, payload });
      await Promise.resolve(onAccountUpdated());
      if (action === "join" || action === "leave" || action === "update" || action === "remove-participant") {
        await waitMs(450);
        await Promise.resolve(onAccountUpdated());
      }
      setGroupQuestActionState({ busy: false, questId: groupQuestId, message: result.message, error: null });
    } catch (caught) {
      setGroupQuestActionState({ busy: false, questId: groupQuestId, message: null, error: caught instanceof Error ? caught.message : "Could not update this Official Multiplayer Side Quest." });
    }
  }

  if (!signedInAccount) {
    return (
      <View style={styles.screenStack}>
        <View style={styles.groupquestsHero}>
          <Text accessibilityRole="header" style={styles.groupquestsHeroTitle}>Official Leaderboards.</Text>
          <Text style={styles.groupquestsHeroCopy}>Sign in to see active official weekly leaderboards, final results, and the official archive.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screenStack}>
      <View style={styles.groupquestsHero}>
        <Text accessibilityRole="header" style={styles.groupquestsHeroTitle}>Official Leaderboards.</Text>
        <Text style={styles.groupquestsHeroCopy}>Three official Multiplayer Side Quests run every week — easy, medium, and hard. Track the live race, then review final weekly results.</Text>
      </View>

      <View style={styles.groupquestsActiveCard} accessibilityLabel="Current official Multiplayer Side Quest leaderboards">
        <Text style={styles.eyebrow}>Current week</Text>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Active official leaderboards.</Text>
        {currentOfficialGroupQuests.length ? currentOfficialGroupQuests.map((quest) => (
          <Pressable key={quest.id} accessibilityRole="button" accessibilityLabel={`Open current official leaderboard ${cleanMultiplayerTitle(quest.title)}`} style={styles.groupquestsActiveRow} onPress={() => setSelectedQuestId(quest.id)}>
            <View style={styles.activeMultiplayerSealFrame}>
              <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={styles.activeMultiplayerSealGlow} resizeMode="contain" />
              <Image source={SQC_MULTIPLAYER_SEAL_ASSET} style={styles.activeMultiplayerSeal} resizeMode="contain" />
            </View>
            <View style={styles.activeMultiplayerCopy}>
              <Text style={styles.activeMultiplayerTitle}>{cleanMultiplayerTitle(quest.title)}</Text>
              <Text style={styles.activeMultiplayerMeta}>{getOfficialMultiplayerListStatus(quest)} · {getOfficialMultiplayerListMeta(quest)}</Text>
            </View>
          </Pressable>
        )) : <Text style={styles.sectionBody}>No official leaderboards are active right now.</Text>}
      </View>

      <View style={styles.groupquestsActiveCard} accessibilityLabel="Previous official Multiplayer Side Quest results">
        <Text style={styles.eyebrow}>Previous week</Text>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Latest final results.</Text>
        {previousOfficialGroupQuests.length ? previousOfficialGroupQuests.map((quest) => (
          <Pressable key={quest.id} accessibilityRole="button" accessibilityLabel={`Open previous official result ${cleanMultiplayerTitle(quest.title)}`} style={styles.groupquestsActiveRow} onPress={() => setSelectedQuestId(quest.id)}>
            <View style={styles.activeMultiplayerSealFrame}>
              <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={styles.activeMultiplayerSealGlow} resizeMode="contain" />
              <Image source={SQC_MULTIPLAYER_SEAL_ASSET} style={styles.activeMultiplayerSeal} resizeMode="contain" />
            </View>
            <View style={styles.activeMultiplayerCopy}>
              <Text style={styles.activeMultiplayerTitle}>{cleanMultiplayerTitle(quest.title)}</Text>
              <Text style={styles.activeMultiplayerMeta}>Final · {quest.playersLabel ?? "Players pending"} · {quest.leaderboardRows?.[0]?.name ? `Winner: ${quest.leaderboardRows[0].name}` : "Podium pending"}</Text>
            </View>
          </Pressable>
        )) : <Text style={styles.sectionBody}>Final results will appear here after the first official weekly set closes.</Text>}
      </View>

      <View style={styles.groupquestsActiveCard} accessibilityLabel="Official Multiplayer Side Quest weekly archive">
        <Text style={styles.eyebrow}>Archive</Text>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Browse older official weeks.</Text>
        {officialWeeks.length ? officialWeeks.map((week) => (
          <Pressable key={week.id} accessibilityRole="button" accessibilityLabel={`Open official results for ${week.label}`} style={styles.groupquestsActiveRow} onPress={() => setSelectedWeekId(week.id)}>
            <View style={styles.activeMultiplayerSealFrame}>
              <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={styles.activeMultiplayerSealGlow} resizeMode="contain" />
              <Image source={SQC_MULTIPLAYER_SEAL_ASSET} style={styles.activeMultiplayerSeal} resizeMode="contain" />
            </View>
            <View style={styles.activeMultiplayerCopy}>
              <Text style={styles.activeMultiplayerTitle}>{week.label}</Text>
              <Text style={styles.activeMultiplayerMeta}>{week.rangeLabel} · {week.quests.length} official result{week.quests.length === 1 ? "" : "s"}</Text>
            </View>
          </Pressable>
        )) : <Text style={styles.sectionBody}>Older weekly official sets will be listed here once they exist.</Text>}
      </View>

      <JoinedMultiplayerQuestModal
        key={selectedQuest?.id ?? "official-leaderboard"}
        visible={Boolean(selectedQuest)}
        quest={selectedQuest}
        challenges={bootstrap.challenges}
        mode={selectedQuest?.joinState === "Joined" ? "joined" : "public"}
        busy={groupQuestActionState.busy && groupQuestActionState.questId === selectedQuest?.id}
        message={groupQuestActionState.questId === selectedQuest?.id ? groupQuestActionState.message : null}
        error={groupQuestActionState.questId === selectedQuest?.id ? groupQuestActionState.error : null}
        onClose={() => setSelectedQuestId(null)}
        onRefresh={() => selectedQuest ? void runGroupQuestAction(selectedQuest.id, "refresh") : undefined}
        onLeave={() => selectedQuest ? void runGroupQuestAction(selectedQuest.id, "leave") : undefined}
        onJoin={() => selectedQuest && selectedQuest.status !== "Finished" ? void runGroupQuestAction(selectedQuest.id, "join") : undefined}
        onUpdate={(payload) => selectedQuest ? void runGroupQuestAction(selectedQuest.id, "update", payload) : undefined}
        onRemoveParticipant={(participantUserId) => selectedQuest ? void runGroupQuestAction(selectedQuest.id, "remove-participant", { participantUserId }) : undefined}
      />

      <Modal visible={Boolean(selectedWeek)} animationType="slide" presentationStyle="fullScreen" onShow={focusSelectedWeekArchiveCloseButton} onRequestClose={closeSelectedWeekArchive}>
        <SafeAreaView style={compactStyles.detailScreen} accessibilityViewIsModal onAccessibilityEscape={closeSelectedWeekArchive}>
          <LinearGradient colors={["#352021", "#171011", colors.bg]} style={StyleSheet.absoluteFill} />
          <View style={compactStyles.detailTopBar}>
            <Pressable ref={selectedWeekArchiveCloseButtonRef} accessibilityRole="button" accessibilityLabel="Close official weekly results" style={compactStyles.detailCloseButton} onPress={closeSelectedWeekArchive}>
              <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
            </Pressable>
          </View>
          <ScrollHintedScrollView contentContainerStyle={[compactStyles.detailContent, compactStyles.detailContentWithBottomSafe]} showsVerticalScrollIndicator={false}>
            <View style={compactStyles.multiplayerDetailHero}>
              <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={compactStyles.multiplayerDetailSealGlow} resizeMode="contain" />
              <Image source={SQC_MULTIPLAYER_SEAL_ASSET} style={compactStyles.multiplayerDetailSeal} resizeMode="contain" />
              <Text style={compactStyles.multiplayerDetailKicker}>Official weekly archive</Text>
              <Text accessibilityRole="header" style={compactStyles.detailTitle}>{selectedWeek?.label}</Text>
              <Text style={compactStyles.detailGoal}>{selectedWeek?.rangeLabel}</Text>
            </View>
            <View style={compactStyles.appRows}>
              {selectedWeek?.quests.map((quest) => (
                <AppRow key={quest.id} title={cleanMultiplayerTitle(quest.title)} meta={`Final · ${quest.playersLabel ?? "Players pending"}`} status={quest.leaderboardRows?.[0]?.rank ?? "Results"} imageSource={getMultiplayerQuestCoatSource(quest.title)} onPress={() => setSelectedQuestId(quest.id)} />
              ))}
            </View>
          </ScrollHintedScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

function getChallengesByIds(bootstrap: MobileBootstrap, ids: string[]) {
  return ids
    .map((challengeId) => bootstrap.challenges.find((challenge) => challenge.id === challengeId))
    .filter((challenge): challenge is MobileChallenge => Boolean(challenge));
}

function QuestFilterPanel() {
  return (
    <View style={styles.questFilterPanel} accessibilityLabel="Side Quest filters and sorting">
      <Text style={styles.questFilterTitle}>Find your next Side Quest.</Text>
      <Text style={styles.questFilterHint}>Showing the full live Side Quest deck. Pick one to inspect the rule and start when ready.</Text>
      <View style={styles.questFilterGrid}>
        <FilterField label="Difficulty" value="All" />
        <FilterField label="Status" value="All" />
        <FilterField label="Sort" value="Recommended" />
      </View>
    </View>
  );
}

function FilterField({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.filterField}>
      <Text style={styles.filterLabel}>{label}</Text>
      <Text style={styles.filterValue}>{value}</Text>
    </View>
  );
}

function AvailableQuestGrid({ challenges, completedIds, activeQuestId, onSelectChallenge }: { challenges: MobileChallenge[]; completedIds: Set<string>; activeQuestId: string | null; onSelectChallenge: (challengeId: string, nextTab?: AppTab) => void }) {
  return (
    <View style={styles.availableQuestGrid} accessibilityLabel="Available quests">
      {challenges.map((challenge, index) => (
        <ChallengeCardMobile
          key={challenge.id}
          challenge={challenge}
          featured={index === 0}
          completed={completedIds.has(challenge.id)}
          active={activeQuestId === challenge.id}
          onPress={() => onSelectChallenge(challenge.id, "sideQuests")}
        />
      ))}
    </View>
  );
}

function QuestSection({ eyebrow, title, body, challenges, completedIds, activeQuestId, onSelectChallenge }: { eyebrow: string; title: string; body: string; challenges: MobileChallenge[]; completedIds: Set<string>; activeQuestId: string | null; onSelectChallenge: (challengeId: string, nextTab?: AppTab) => void }) {
  return (
    <View style={styles.sideQuestSection}>
      <View style={styles.sectionHeadMobile}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <Text style={styles.sectionBody}>{body}</Text>
      <View style={styles.availableQuestGrid}>
        {challenges.map((challenge) => (
          <ChallengeCardMobile
            key={challenge.id}
            challenge={challenge}
            completed={completedIds.has(challenge.id)}
            active={activeQuestId === challenge.id}
            onPress={() => onSelectChallenge(challenge.id, "sideQuests")}
          />
        ))}
      </View>
    </View>
  );
}

function ChallengeCardMobile({ challenge, featured = false, completed = false, active = false, onPress }: { challenge: MobileChallenge; featured?: boolean; completed?: boolean; active?: boolean; onPress: () => void }) {
  const badgeSource = getChallengeCoatImageSource(challenge);
  const glowSource = getChallengeCoatGlowSource(challenge.id);
  const glowColor = getSafeBadgeColors(challenge).glow;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Open ${challenge.title} Side Quest`} accessibilityState={{ selected: active }} style={[styles.challengeCardMobile, featured && styles.challengeCardMobileFeatured, active && styles.challengeCardMobileActive, completed && styles.challengeCardMobileCompleted]} onPress={onPress}>
      {active && !completed ? <Text style={styles.activeQuestStampText}>Active Side Quest</Text> : null}
      {completed ? <Text style={styles.completedQuestStampText}>Side Quest completed</Text> : null}
      <View style={styles.questCardMetaMobile}>
        <MobileRatingPill value={challenge.reward} compact />
        <Text style={[styles.difficultyBadgeMobile, styles[`difficulty${challenge.difficulty}` as keyof typeof styles]]}>{challenge.difficulty}</Text>
      </View>
      <View style={styles.challengeCardTitleRowMobile}>
        <View style={styles.challengeCardBadgeMobile}>
          <Image source={glowSource} style={[styles.challengeCardBadgeGlowMobile, { tintColor: glowColor }]} resizeMode="contain" />
          <Image source={badgeSource} style={styles.challengeCardBadgeImageMobile} resizeMode="contain" />
        </View>
        <View style={styles.challengeCardCopyMobile}>
          <Text style={styles.challengeCardTitleMobile}>{challenge.title}</Text>
          <Text style={styles.challengeCardObjectiveMobile}>{challenge.objective}</Text>
          <Text style={styles.challengeCardHintMobile}>{challenge.openingHint}</Text>
        </View>
      </View>
    </Pressable>
  );
}

function MobileRatingPill({ value, compact = false, plus = true }: { value: number; compact?: boolean; plus?: boolean }) {
  void value;
  void plus;
  return (
    <View style={[styles.mobileRatingPill, compact && styles.mobileRatingPillCompact]} accessibilityLabel="Coat of Arms reward">
      <Text style={[styles.mobileRatingIcon, compact && styles.mobileRatingIconCompact]}>★</Text>
      <Text style={[styles.mobileRatingText, compact && styles.mobileRatingTextCompact]}>Coat of Arms</Text>
    </View>
  );
}

function SelectedQuestDetailCard(props: {
  challenge: MobileChallenge;
  account: MobileAccountResponse | null;
  authBridge: MobileAuthBridge;
  onSelectTab: (tab: AppTab) => void;
  onAccountUpdated: AccountUpdatedCallback;
}) {
  // Keep local guest progress out of Clerk identity and the account write lane.
  const soloMode = resolveMobileSoloMode({ ...props.authBridge, accountAuthenticated: isAuthenticatedAccount(props.account) });
  if (soloMode === "account") return <AccountQuestDetailCard {...props} />;
  if (soloMode === "guest") return <GuestOfficialSoloCard key={props.challenge.id} challenge={props.challenge} />;
  return <View style={compactStyles.stack}>
    <Text accessibilityRole="header" style={styles.sectionTitle}>{props.challenge.title}</Text>
    <Text style={styles.sectionBody}>{props.challenge.objective}</Text>
    <SoloAccountPendingPanel authPending={soloMode === "pending-auth"} onRetry={props.onAccountUpdated} onOpenAccount={() => props.onSelectTab("account")} />
  </View>;
}

function SoloAccountPendingPanel({ authPending, onRetry, onOpenAccount }: { authPending: boolean; onRetry: AccountUpdatedCallback; onOpenAccount: () => void }) {
  return <View style={compactStyles.heroPanel} accessibilityLiveRegion="polite">
    <Text accessibilityRole="header" style={compactStyles.heroTitle}>{authPending ? "Checking sign-in status…" : "Account details are unavailable."}</Text>
    <Text style={compactStyles.heroCopy}>{authPending ? "Wait for sign-in status before starting or viewing Solo progress." : "You are still signed in. Retry loading your account details or open Account for account controls. Your local Solo progress remains separate."}</Text>
    {!authPending ? <>
      <Pressable accessibilityRole="button" accessibilityLabel="Retry account details" style={styles.secondaryButtonWide} onPress={() => void onRetry()}>
        <Text style={styles.secondaryButtonText}>Retry account details</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Open account controls" style={styles.secondaryButtonWide} onPress={onOpenAccount}>
        <Text style={styles.secondaryButtonText}>Open account</Text>
      </Pressable>
    </> : null}
  </View>;
}

function useAccountSoloStartConfirmation(targetId: string | null, accountActiveQuest: MobileAccountState["activeQuest"], eligible: boolean, isSessionCurrent?: () => boolean) {
  const controller = useMemo(() => createAccountSoloStartConfirmation(), []);
  const activeId = accountActiveQuest && !accountActiveQuest.completed ? accountActiveQuest.id : null;
  const activeStartedAt = activeId ? accountActiveQuest?.startedAt ?? null : null;
  useLayoutEffect(() => {
    if (eligible && targetId) controller.select({ targetId, activeId, activeStartedAt, isSessionCurrent });
    return () => controller.close();
  }, [controller, eligible, targetId, activeId, activeStartedAt, isSessionCurrent]);

  function request(start: () => Promise<void>) {
    if (!eligible || !targetId) return;
    return controller.request({ targetId, activeId, activeStartedAt, isSessionCurrent }, start, ({ cancel, confirm }) => {
      Alert.alert("Replace your current Side Quest?", "Starting this Side Quest replaces your current unfinished run and changes which rules Side Quest Chess checks after your next public game. Your existing quest stays available and completed Coats of Arms are kept.", [
        { text: "Keep current Side Quest", style: "cancel", onPress: cancel },
        { text: "Switch Side Quest", style: "destructive", onPress: () => void confirm() },
      ], { cancelable: true, onDismiss: cancel });
    });
  }
  return { request, close: controller.close };
}

function AccountQuestDetailCard({
  challenge,
  account,
  authBridge,
  onSelectTab,
  onAccountUpdated,
}: {
  challenge: MobileChallenge;
  account: MobileAccountResponse | null;
  authBridge: MobileAuthBridge;
  onSelectTab: (tab: AppTab) => void;
  onAccountUpdated: AccountUpdatedCallback;
}) {
  const [actionState, setActionState] = useState<{ busy: boolean; message: string | null; error: string | null }>({ busy: false, message: null, error: null });
  const [likeBusy, setLikeBusy] = useState(false);
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const [proofGameReference, setProofGameReference] = useState("");
  const authenticated = isAuthenticatedAccount(account);
  const completed = authenticated ? account.progress.completedChallengeIds.includes(challenge.id) : false;
  const activeQuest = authenticated && account.activeQuest?.id === challenge.id ? account.activeQuest : null;
  const startConfirmation = useAccountSoloStartConfirmation(challenge.id, authenticated ? account.activeQuest : null, authenticated && authBridge.isSignedIn && !completed && !activeQuest, authBridge.isSessionCurrent);
  const badgeSource = getChallengeCoatImageSource(challenge);
  const glowSource = getChallengeCoatGlowSource(challenge.id);
  const glowColor = getSafeBadgeColors(challenge).glow;
  const latestReceipt = authenticated && account.latestReceipt?.challengeId === challenge.id ? account.latestReceipt : null;
  const latestCheckFailed = isFailedReceipt(latestReceipt);
  const likeSummary = getOfficialChallengeLikeSummary(account, challenge.id);
  const actionTitle = !authenticated ? "Sign in to start this Side Quest." : activeQuest ? `${challenge.title} is on the royal docket.` : "Pick this Side Quest.";
  const actionBody = !authenticated
    ? "Browse the rules here. Sign in when you want Side Quest Chess to save this as your active Solo Side Quest and track proof."
    : activeQuest
    ? "Play a new eligible public game after starting this quest, then check your latest game for proof."
    : "Choose this ridiculous rule so Side Quest Chess knows what to judge after your next public game.";
  const conditionLines = getOfficialChallengeConditions(challenge);

  function confirmLifecycleAction(action: "deactivate" | "reset") {
    Alert.alert(
      action === "deactivate" ? "Deactivate this Side Quest?" : "Reset this completed Side Quest?",
      action === "deactivate"
        ? "This clears the active run, but keeps any completed proof and Coats of Arms you already earned."
        : "This removes the completed proof, receipt attempts, and Coat of Arms unlock for this Side Quest so you can run it again.",
      [
        { text: "Cancel", style: "cancel" },
        { text: action === "deactivate" ? "Deactivate" : "Reset", style: action === "reset" ? "destructive" : "default", onPress: () => void runAction(action) },
      ],
    );
  }

  async function runAction(action: "start" | "check" | "submit" | "deactivate" | "reset") {
    if (!authenticated || !authBridge.isSignedIn) {
      setActionState({ busy: false, message: null, error: "Sign in first to save quest progress." });
      return;
    }

    const explicitGameId = normalizeProofGameReference(proofGameReference);
    if (action === "submit" && !explicitGameId) {
      setActionState({ busy: false, message: null, error: "Paste a Lichess game ID or Chess.com game URL first." });
      return;
    }

    setActionState({ busy: true, message: null, error: null });
    try {
      const sessionToken = await authBridge.getSessionToken();
      const result = await runMobileQuestAction({ sessionToken, action, challengeId: challenge.id, gameId: action === "submit" ? explicitGameId : undefined });
      let message: string;
      if (action === "check" || action === "submit") {
        message = await resolveMobileSoloProofFeedback({ acknowledgement: result, challengeId: challenge.id, action, previousReceipt: authenticated ? account.latestReceipt : null, refreshAccount: onAccountUpdated, formatReceipt: getCheckActionMessage });
      } else {
        await Promise.resolve(onAccountUpdated());
        message = result.message;
      }
      setActionState({ busy: false, message, error: null });
      if (action === "start") {
        onSelectTab("home");
      }
    } catch (caught) {
      setActionState({ busy: false, message: null, error: caught instanceof Error ? caught.message : "Could not update this Side Quest." });
    }
  }

  async function promptSignIn() {
    onSelectTab("account");
  }

  async function shareOfficialQuest() {
    const url = `${SQC_WEB_BASE_URL}/challenges/${encodeURIComponent(challenge.id)}`;
    try {
      await Share.share({
        title: `Side Quest Chess: ${challenge.title}`,
        message: `Try “${challenge.title}” in Side Quest Chess. ${url}`,
      });
      setShareStatus("Side Quest share sheet opened.");
    } catch {
      setShareStatus("Could not open sharing here.");
    }
  }

  async function toggleLike() {
    if (!authBridge.isSignedIn) {
      Alert.alert("Sign in to like Side Quests", "Likes are saved to your Side Quest Chess account so each player can like a Side Quest once and unlike it later.");
      return;
    }
    if (likeBusy) return;
    setLikeBusy(true);
    try {
      const sessionToken = await authBridge.getSessionToken();
      await runMobileCommunityLikeAction({ sessionToken, targetType: "solo", targetId: challenge.id, intent: likeSummary.likedByViewer ? "unlike" : "like" });
      await Promise.resolve(onAccountUpdated());
    } catch (caught) {
      Alert.alert("Could not update like", caught instanceof Error ? caught.message : "Try again in a moment.");
    } finally {
      setLikeBusy(false);
    }
  }

  return (
    <View style={styles.questCard} accessibilityLabel={`${challenge.title} details`}>
      <View style={styles.questCardHeader}>
        <View style={styles.questCardCopy}>
          <MobileInlineLikeTitle title={challenge.title} textStyle={styles.questTitle} likeSummary={likeSummary} label={challenge.title} busy={likeBusy} onPress={() => void toggleLike()} />
          <View style={styles.questDetailMetaRow}>
            <MobileRatingPill value={challenge.reward} />
            <Text style={[styles.difficultyBadgeMobile, styles[`difficulty${challenge.difficulty}` as keyof typeof styles]]}>{challenge.difficulty}</Text>
          </View>
          <Text style={styles.questObjective}>{challenge.objective}</Text>
        </View>
        <View style={styles.badgeImageFrame}>
          <Image source={glowSource} style={[styles.badgeGlowImage, { tintColor: glowColor }]} resizeMode="contain" />
          <Image source={badgeSource} style={styles.badgeImage} resizeMode="contain" />
        </View>
      </View>

      <View style={styles.questFlavorCard}>
        <Text style={styles.questFlavor}>{challenge.flavor}</Text>
      </View>

      <View style={styles.questInstructionCard}>
        <Text style={styles.instructionLabel}>Conditions</Text>
        <Text style={styles.instructionCopy}>Complete every condition in one eligible public game.</Text>
        <View style={compactStyles.appRows}>
          {conditionLines.map((condition, index) => (
            <View key={`${challenge.id}-condition-${index}`} style={compactStyles.conditionCompactRow}>
              <View style={compactStyles.conditionCompactMainRow}>
                <View style={compactStyles.conditionCompactIndexPill}>
                  <Text style={compactStyles.conditionCompactIndex}>{index + 1}</Text>
                </View>
                <View style={compactStyles.conditionCompactCopy}>
                  <Text style={compactStyles.conditionCompactTitle}>Condition {index + 1}</Text>
                  <Text style={compactStyles.conditionCompactMeta}>{condition}</Text>
                </View>
              </View>
            </View>
          ))}
        </View>
        <Text style={styles.openingHint}>{challenge.openingHint}</Text>
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel="Share Side Quest public link" style={styles.secondaryButton} onPress={() => void shareOfficialQuest()}>
        <Text style={styles.secondaryButtonText}>Share public link</Text>
      </Pressable>
      {shareStatus ? <Text style={styles.successCopy}>{shareStatus}</Text> : null}

      {completed ? null : (
        <View style={styles.proofActionCard}>
          <Text style={styles.proofActionTitle}>{actionTitle}</Text>
          <Text style={styles.proofActionBody}>{actionBody}</Text>
          {activeQuest ? (
            <View style={styles.inputStack}>
              <Text style={styles.inputLabel}>Specific proof game</Text>
              <TextInput accessibilityLabel="Specific proof game" value={proofGameReference} placeholder="Lichess game ID or Chess.com URL" placeholderTextColor="rgba(255,247,232,.42)" autoCapitalize="none" autoCorrect={false} style={styles.textInput} onChangeText={setProofGameReference} />
              <Text style={styles.microcopy}>Optional: paste a finished public game to check that exact proof instead of only the latest game.</Text>
            </View>
          ) : null}
          <View style={[styles.buttonRow, activeQuest ? null : styles.centeredButtonRow]}>
            {!authenticated ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Sign in" style={styles.primaryButton} onPress={() => void promptSignIn()}>
                <Text style={styles.primaryButtonText}>Sign in</Text>
              </Pressable>
            ) : activeQuest ? (
              <>
                <Pressable accessibilityRole="button" accessibilityLabel="Check latest game" accessibilityState={{ disabled: actionState.busy }} style={styles.primaryButton} disabled={actionState.busy} onPress={() => void runAction("check")}>
                  <Text style={styles.primaryButtonText}>{actionState.busy ? "Checking..." : "Check latest game"}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Submit specific game proof" accessibilityState={{ disabled: actionState.busy }} style={styles.secondaryButton} disabled={actionState.busy} onPress={() => void runAction("submit")}>
                  <Text style={styles.secondaryButtonText}>Submit game/link</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Deactivate quest" accessibilityState={{ disabled: actionState.busy }} style={styles.secondaryButton} disabled={actionState.busy} onPress={() => confirmLifecycleAction("deactivate")}>
                  <Text style={styles.secondaryButtonText}>Deactivate quest</Text>
                </Pressable>
              </>
            ) : (
              <Pressable accessibilityRole="button" accessibilityLabel="Start this Side Quest" accessibilityState={{ disabled: actionState.busy }} style={styles.primaryButton} disabled={actionState.busy} onPress={() => { if (!actionState.busy) void startConfirmation.request(() => runAction("start")); }}>
                <Text style={styles.primaryButtonText}>{actionState.busy ? "Starting..." : "Start this Side Quest"}</Text>
              </Pressable>
            )}

          </View>
          {latestReceipt ? <Text style={isFailedReceipt(latestReceipt) ? styles.errorCopy : styles.successCopy}>{normalizeCheckHeadline(latestReceipt.headline)} · {getReceiptFailureText(latestReceipt) ?? latestReceipt.detail}</Text> : null}
          {latestCheckFailed ? <FailureDiagnosticBoard receipt={latestReceipt} /> : null}
          {!completed && isPendingReceipt(latestReceipt) ? <ActiveQuestNoGameSummary /> : null}
          {actionState.message ? <Text style={actionState.message.toLowerCase().includes("not completed") ? styles.errorCopy : styles.successCopy}>{actionState.message}</Text> : null}
          {actionState.error ? <Text style={styles.errorCopy}>{actionState.error}</Text> : null}
        </View>
      )}
    </View>
  );
}

function CustomSideQuestDetailModal({
  quest,
  visible,
  active,
  accountActiveQuest,
  isSessionCurrent,
  completed,
  completedAt,
  latestReceipt,
  signedIn,
  onSignIn,
  onClose,
  onStart,
  onCheck,
  onReset,
  onEdit,
  onDuplicate,
  onDelete,
  onSaveState,
  onViewResult,
  onReport,
  onToggleLike,
  onViewCreator,
  onUseInMultiplayer,
}: {
  quest: CustomLibraryQuest | null;
  visible: boolean;
  active: boolean;
  accountActiveQuest: MobileAccountState["activeQuest"];
  isSessionCurrent?: () => boolean;
  completed: boolean;
  completedAt: string | null;
  latestReceipt?: MobileAccountState["latestReceipt"] | null;
  signedIn: boolean;
  onSignIn: () => void;
  onClose: () => void;
  onStart: (questId: string) => Promise<void> | void;
  onCheck?: (questId: string, gameId?: string) => Promise<string | void> | string | void;
  onReset?: (questId: string) => Promise<string | void> | string | void;
  onEdit?: (quest: CustomLibraryQuest) => void;
  onDuplicate?: (quest: CustomLibraryQuest) => Promise<void> | void;
  onDelete?: (questId: string) => Promise<void> | void;
  onSaveState?: (quest: CustomLibraryQuest, next: { lifecycle?: "draft" | "published" | "archived"; visibility?: "private" | "public" }) => Promise<void> | void;
  onViewResult?: () => void;
  onReport?: (quest: CustomLibraryQuest) => void;
  onToggleLike?: (quest: CustomLibraryQuest) => Promise<void> | void;
  onViewCreator?: (quest: CustomLibraryQuest) => void;
  onUseInMultiplayer?: (quest: CustomLibraryQuest) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [proofBusy, setProofBusy] = useState<"check" | "submit" | "reset" | null>(null);
  const [proofMessage, setProofMessage] = useState<string | null>(null);
  const [proofError, setProofError] = useState<string | null>(null);
  const [proofGameReference, setProofGameReference] = useState("");
  const [manageBusy, setManageBusy] = useState<"duplicate" | "delete" | "state" | null>(null);
  const [likeBusy, setLikeBusy] = useState(false);
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const closeButtonRef = useRef<PressableRef>(null);
  const lifecycle = quest?.lifecycle ?? "published";
  const canStart = lifecycle === "published";
  const startConfirmation = useAccountSoloStartConfirmation(quest?.id ?? null, accountActiveQuest, visible && signedIn && Boolean(quest) && !active && !completed && canStart, isSessionCurrent);
  if (!quest) return null;
  const badgeSource = getCustomQuestImageSource(quest.badgeImageUrl);
  const statusLabel = getCustomLifecycleStatus(quest, active ? quest.id : null, completed);
  const ruleDetails = getCustomRuleDetailLines(quest.config, quest.summary);
  const canManageQuest = Boolean(onEdit || onSaveState || onDelete);

  function focusCloseButton() {
    const nodeHandle = findNodeHandle(closeButtonRef.current);
    if (nodeHandle !== null) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
  }

  async function handleStart() {
    if (!quest || busy || active || completed || !canStart) return;
    setBusy(true);
    try {
      await onStart(quest.id);
    } finally {
      setBusy(false);
    }
  }

  function closeDetail() {
    startConfirmation.close();
    onClose();
  }

  function confirmProofReset() {
    if (!quest || proofBusy) return;
    Alert.alert(
      "Deactivate this custom Side Quest?",
      "This clears the active run and latest active receipt, but keeps any completed proof and custom quest recipe.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Deactivate", onPress: () => void handleProofAction("reset") },
      ],
    );
  }

  async function handleProofAction(action: "check" | "submit" | "reset") {
    if (!quest || proofBusy) return;
    const handler = action === "reset" ? onReset : onCheck;
    if (!handler) return;
    const explicitGameId = normalizeProofGameReference(proofGameReference);
    if (action === "submit" && !explicitGameId) {
      setProofMessage(null);
      setProofError("Paste a Lichess game ID or Chess.com game URL first.");
      return;
    }
    setProofBusy(action);
    setProofMessage(null);
    setProofError(null);
    try {
      const message = action === "reset" ? await handler(quest.id) : await handler(quest.id, action === "submit" ? explicitGameId : undefined);
      setProofMessage(message || (action === "reset" ? "Custom Side Quest deactivated." : "Proof check finished."));
    } catch (caught) {
      setProofError(caught instanceof Error ? caught.message : action === "reset" ? "Could not deactivate this custom Side Quest." : "Could not check this custom Side Quest.");
    } finally {
      setProofBusy(null);
    }
  }

  async function handleDuplicate() {
    if (!quest || !onDuplicate || manageBusy) return;
    setManageBusy("duplicate");
    try {
      await onDuplicate(quest);
    } finally {
      setManageBusy(null);
    }
  }

  function confirmDelete() {
    if (!quest || !onDelete || manageBusy) return;
    Alert.alert(
      "Delete custom Side Quest?",
      active ? "This will remove it from My Custom Side Quests and clear it as your active Side Quest." : "This removes it from My Custom Side Quests. Existing Multiplayer Side Quests keep the version they already saved.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => void handleDelete() },
      ],
    );
  }

  async function handleDelete() {
    if (!quest || !onDelete || manageBusy) return;
    setManageBusy("delete");
    try {
      await onDelete(quest.id);
    } finally {
      setManageBusy(null);
    }
  }

  async function handleSaveState(next: { lifecycle?: "draft" | "published" | "archived"; visibility?: "private" | "public" }) {
    if (!quest || !onSaveState || manageBusy) return;
    setManageBusy("state");
    try {
      await onSaveState(quest, next);
    } finally {
      setManageBusy(null);
    }
  }

  async function shareCommunityQuest() {
    if (!quest || quest.visibility !== "public" || lifecycle !== "published") return;
    const url = `${SQC_WEB_BASE_URL}/challenges/community/${encodeURIComponent(quest.id)}`;
    try {
      await Share.share({
        title: `Side Quest Chess: ${quest.name}`,
        message: `Try “${quest.name}”, a public Community Solo Side Quest in Side Quest Chess. ${url}`,
      });
      setShareStatus("Community Solo Side Quest share sheet opened.");
    } catch {
      setShareStatus("Could not open sharing here.");
    }
  }

  async function handleToggleLike() {
    if (!quest || !onToggleLike || likeBusy) return;
    setLikeBusy(true);
    try {
      await onToggleLike(quest);
    } finally {
      setLikeBusy(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onShow={focusCloseButton} onRequestClose={closeDetail}>
      <SafeAreaView style={compactStyles.detailScreen} accessibilityViewIsModal onAccessibilityEscape={closeDetail}>
        <LinearGradient colors={["#352021", "#171011", colors.bg]} style={StyleSheet.absoluteFill} />
        <View style={compactStyles.detailTopBar}>
          <Pressable ref={closeButtonRef} accessibilityRole="button" accessibilityLabel="Close custom Side Quest detail" style={compactStyles.detailCloseButton} onPress={closeDetail}>
            <MaterialCommunityIcons name="close" size={23} color={colors.paper} />
          </Pressable>
        </View>
        <ScrollHintedScrollView contentContainerStyle={[compactStyles.detailContent, compactStyles.detailContentWithBottomSafe]} showsVerticalScrollIndicator={false}>
          <View style={compactStyles.detailHero}>
            <View style={compactStyles.completedProofCoatFrame}>
              <Image source={badgeSource} style={compactStyles.detailCoatImage} resizeMode="contain" />
              {completed ? <Image source={SQC_COMPLETED_RED_SEAL_ASSET} style={compactStyles.completedProofSeal} resizeMode="contain" /> : null}
            </View>
            <Text style={compactStyles.multiplayerDetailKicker}>Custom Side Quest</Text>
            <MobileInlineLikeTitle title={quest.name} textStyle={compactStyles.detailTitle} likeSummary={quest.likeSummary} label={quest.name} busy={likeBusy} onPress={onToggleLike && quest.visibility === "public" && lifecycle === "published" ? () => void handleToggleLike() : undefined} />
            <Text style={compactStyles.detailGoal}>{cleanCustomRuleSummaryText(quest.summary)}</Text>
            <Text style={compactStyles.detailLatestCheck}>{statusLabel} · {getCustomVisibilityLabel(quest.visibility)}{completedAt ? ` · ${formatLatestCheckTime(completedAt)}` : ""}</Text>
          </View>

          <View style={compactStyles.proofScrollCard}>
            <Text style={compactStyles.proofScrollEyebrow}>Challenge</Text>
            <Text style={compactStyles.proofScrollTitle}>What to do</Text>
            <Text style={compactStyles.proofScrollCopy}>{cleanCustomRuleSummaryText(quest.summary)}</Text>
            <View style={compactStyles.proofScrollRule} />
            <Text style={compactStyles.proofScrollMeta}>Play a new public game after picking this Side Quest.</Text>
          </View>

          <View style={compactStyles.proofScrollCard}>
            <Text style={compactStyles.proofScrollEyebrow}>Rule details</Text>
            <Text style={compactStyles.proofScrollTitle}>{ruleDetails.logicLabel}</Text>
            <View style={compactStyles.appRows}>
              {ruleDetails.lines.map((line, index) => (
                <View key={`${quest.id}-rule-${index}`} style={compactStyles.conditionCompactRow}>
                  <View style={compactStyles.conditionCompactMainRow}>
                    <View style={compactStyles.conditionCompactIndexPill}>
                      <Text style={compactStyles.conditionCompactIndex}>{index + 1}</Text>
                    </View>
                    <View style={compactStyles.conditionCompactCopy}>
                      <Text style={compactStyles.conditionCompactTitle}>{getCustomConditionLabel(index)}</Text>
                      <Text style={compactStyles.conditionCompactMeta}>{line}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
            <View style={compactStyles.proofScrollRule} />
            <Text style={compactStyles.proofScrollMeta}>Complete these conditions in one eligible public game.</Text>
          </View>

          {canManageQuest ? (
            <View style={compactStyles.proofScrollCard}>
              <Text style={compactStyles.proofScrollEyebrow}>Visibility</Text>
              <Text style={compactStyles.proofScrollTitle}>{getCustomVisibilityTitle(quest.visibility)}</Text>
              <Text style={compactStyles.proofScrollCopy}>{getCustomVisibilityExplanation(quest.visibility)}</Text>
              <View style={compactStyles.proofScrollRule} />
              <Text style={compactStyles.proofScrollMeta}>{statusLabel} · {canStart ? "Ready to play as Solo or Multiplayer" : "Publish it before playing"}</Text>
            </View>
          ) : null}

          <View style={compactStyles.proofScrollCard}>
            <Text style={compactStyles.proofScrollEyebrow}>Stats</Text>
            <Text style={compactStyles.proofScrollTitle}>Activity so far</Text>
            <Text style={compactStyles.proofScrollCopy}>{getCustomStatsLine(quest.stats)}</Text>
            <View style={compactStyles.proofScrollRule} />
            <Text style={compactStyles.proofScrollMeta}>Stats show your activity with this Side Quest.</Text>
          </View>

          {quest.creatorName ? (
            <View style={compactStyles.proofScrollCard}>
              <Text style={compactStyles.proofScrollEyebrow}>Creator</Text>
              <Text style={compactStyles.proofScrollTitle}>Made by {quest.creatorName}</Text>
              <Text style={compactStyles.proofScrollCopy}>Browse more public Side Quests from this creator when available.</Text>
              <View style={compactStyles.proofScrollRule} />
              <Text style={compactStyles.proofScrollMeta}>Community Side Quest</Text>
            </View>
          ) : null}

          {active && !completed ? (
            <View style={styles.proofActionCard}>
              <Text style={styles.proofActionTitle}>{quest.name} is active.</Text>
              <Text style={styles.proofActionBody}>Play a new eligible public game after picking this custom Side Quest, then check your latest game for proof.</Text>
              <View style={styles.inputStack}>
                <Text style={styles.inputLabel}>Specific proof game</Text>
                <TextInput accessibilityLabel="Specific proof game" value={proofGameReference} placeholder="Lichess game ID or Chess.com URL" placeholderTextColor="rgba(255,247,232,.42)" autoCapitalize="none" autoCorrect={false} style={styles.textInput} onChangeText={setProofGameReference} />
                <Text style={styles.microcopy}>Optional: paste a finished public game to check this exact custom Side Quest proof.</Text>
              </View>
              <View style={styles.buttonRow}>
                {onCheck ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Check latest game for custom Side Quest" accessibilityState={{ disabled: Boolean(proofBusy) }} style={styles.primaryButton} disabled={Boolean(proofBusy)} onPress={() => void handleProofAction("check")}>
                    <Text style={styles.primaryButtonText}>{proofBusy === "check" ? "Checking..." : "Check latest game"}</Text>
                  </Pressable>
                ) : null}
                {onCheck ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Submit specific game proof for custom Side Quest" accessibilityState={{ disabled: Boolean(proofBusy) }} style={styles.secondaryButton} disabled={Boolean(proofBusy)} onPress={() => void handleProofAction("submit")}>
                    <Text style={styles.secondaryButtonText}>{proofBusy === "submit" ? "Checking..." : "Submit game/link"}</Text>
                  </Pressable>
                ) : null}
                {onReset ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Deactivate custom Side Quest" accessibilityState={{ disabled: Boolean(proofBusy) }} style={styles.secondaryButton} disabled={Boolean(proofBusy)} onPress={confirmProofReset}>
                    <Text style={styles.secondaryButtonText}>{proofBusy === "reset" ? "Deactivating..." : "Deactivate quest"}</Text>
                  </Pressable>
                ) : null}
              </View>
              {latestReceipt ? <Text style={isFailedReceipt(latestReceipt) ? styles.errorCopy : styles.successCopy}>{normalizeCheckHeadline(latestReceipt.headline)} · {getReceiptFailureText(latestReceipt) ?? latestReceipt.detail}</Text> : null}
              {latestReceipt && isFailedReceipt(latestReceipt) ? <FailureDiagnosticBoard receipt={latestReceipt} /> : null}
              {latestReceipt && isPendingReceipt(latestReceipt) ? <ActiveQuestNoGameSummary /> : null}
              {proofMessage ? <Text style={proofMessage.toLowerCase().includes("not completed") ? styles.errorCopy : styles.successCopy}>{proofMessage}</Text> : null}
              {proofError ? <Text style={styles.errorCopy}>{proofError}</Text> : null}
            </View>
          ) : completed && onViewResult ? (
            <Pressable accessibilityRole="button" accessibilityLabel="View custom Side Quest result" style={compactStyles.detailPrimaryButton} onPress={onViewResult}>
              <Text style={compactStyles.detailPrimaryButtonText}>View result</Text>
            </Pressable>
          ) : !signedIn ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Sign in" style={compactStyles.detailPrimaryButton} onPress={onSignIn}>
              <Text style={compactStyles.detailPrimaryButtonText}>Sign in</Text>
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel="Pick custom Side Quest" accessibilityState={{ disabled: busy || !canStart }} style={[compactStyles.detailPrimaryButton, (busy || !canStart) ? compactStyles.disabledAction : null]} disabled={busy || !canStart} onPress={() => { if (!busy && canStart) void startConfirmation.request(handleStart); }}>
              <Text style={compactStyles.detailPrimaryButtonText}>{busy ? "Picking..." : !canStart ? "Publish to play" : "Pick this Side Quest"}</Text>
            </Pressable>
          )}
          <Pressable accessibilityRole="button" accessibilityLabel="Close custom Side Quest detail" style={compactStyles.detailQuietButton} onPress={closeDetail}>
            <Text style={compactStyles.detailQuietButtonText}>Back to list</Text>
          </Pressable>
          {onViewCreator && quest.creatorName ? (
            <Pressable accessibilityRole="button" accessibilityLabel="View more by this creator" style={compactStyles.detailSecondaryButton} onPress={() => onViewCreator(quest)}>
              <Text style={compactStyles.detailSecondaryButtonText}>More by {quest.creatorName}</Text>
            </Pressable>
          ) : null}
          {quest.visibility === "public" && lifecycle === "published" ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Share Community Solo Side Quest" style={compactStyles.detailSecondaryButton} onPress={() => void shareCommunityQuest()}>
              <Text style={compactStyles.detailSecondaryButtonText}>Share public link</Text>
            </Pressable>
          ) : null}
          {shareStatus ? <Text style={compactStyles.inlineSuccess}>{shareStatus}</Text> : null}
          {onReport ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Report Community Solo Side Quest" style={compactStyles.detailSecondaryButton} onPress={() => onReport(quest)}>
              <Text style={compactStyles.detailSecondaryButtonText}>Report this Side Quest</Text>
            </Pressable>
          ) : null}
          {onUseInMultiplayer ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Use custom Side Quest in Multiplayer" style={compactStyles.detailSecondaryButton} onPress={() => onUseInMultiplayer(quest)}>
              <Text style={compactStyles.detailSecondaryButtonText}>Use in Multiplayer</Text>
            </Pressable>
          ) : null}
          {onEdit ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Edit custom Side Quest" style={compactStyles.detailSecondaryButton} onPress={() => onEdit(quest)}>
              <Text style={compactStyles.detailSecondaryButtonText}>Edit name & rules</Text>
            </Pressable>
          ) : null}
          {onDuplicate ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Duplicate custom Side Quest" accessibilityState={{ disabled: Boolean(manageBusy) }} style={compactStyles.detailSecondaryButton} disabled={Boolean(manageBusy)} onPress={() => void handleDuplicate()}>
              <Text style={compactStyles.detailSecondaryButtonText}>{manageBusy === "duplicate" ? "Duplicating..." : "Duplicate"}</Text>
            </Pressable>
          ) : null}
          {onSaveState && lifecycle !== "published" ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Publish custom Side Quest" accessibilityState={{ disabled: Boolean(manageBusy) }} style={compactStyles.detailSecondaryButton} disabled={Boolean(manageBusy)} onPress={() => void handleSaveState({ lifecycle: "published", visibility: quest.visibility ?? "private" })}>
              <Text style={compactStyles.detailSecondaryButtonText}>{manageBusy === "state" ? "Saving..." : "Publish"}</Text>
            </Pressable>
          ) : null}
          {onSaveState && lifecycle === "published" ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Toggle custom Side Quest visibility" accessibilityState={{ disabled: Boolean(manageBusy) }} style={compactStyles.detailSecondaryButton} disabled={Boolean(manageBusy)} onPress={() => void handleSaveState({ lifecycle: "published", visibility: quest.visibility === "public" ? "private" : "public" })}>
              <Text style={compactStyles.detailSecondaryButtonText}>{manageBusy === "state" ? "Saving..." : quest.visibility === "public" ? "Make private again" : "Make public / shareable"}</Text>
            </Pressable>
          ) : null}
          {onSaveState && lifecycle !== "archived" ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Archive custom Side Quest" accessibilityState={{ disabled: Boolean(manageBusy) }} style={compactStyles.detailQuietButton} disabled={Boolean(manageBusy)} onPress={() => void handleSaveState({ lifecycle: "archived", visibility: quest.visibility ?? "private" })}>
              <Text style={compactStyles.detailQuietButtonText}>{manageBusy === "state" ? "Saving..." : "Archive"}</Text>
            </Pressable>
          ) : null}
          {onDelete ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Delete custom Side Quest" accessibilityState={{ disabled: Boolean(manageBusy) }} style={compactStyles.detailQuietButton} disabled={Boolean(manageBusy)} onPress={confirmDelete}>
              <Text style={compactStyles.detailQuietButtonText}>{manageBusy === "delete" ? "Deleting..." : "Delete from library"}</Text>
            </Pressable>
          ) : null}
        </ScrollHintedScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function CompletedQuestProofCard({
  challenge,
  completedQuest,
  authBridge,
  onAccountUpdated,
}: {
  challenge: MobileChallenge;
  completedQuest: MobileAccountState["completedQuests"][number];
  authBridge: MobileAuthBridge;
  onAccountUpdated: AccountUpdatedCallback;
}) {
  const badgeSource = getChallengeCoatImageSource(challenge);
  const proofHref = completedQuest.proofHref?.trim() || null;
  const proofDetailLines = buildCompletedProofDetailLines(completedQuest, proofHref);
  const shareCopy = `I completed “${challenge.title}” in the Side Quest Chess app. ${completedQuest.badgeName} unlocked.${proofHref ? ` ${proofHref}` : ""}`;
  const [actionState, setActionState] = useState<{ busy: boolean; message: string | null; error: string | null }>({ busy: false, message: null, error: null });
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  async function shareProof() {
    try {
      await Share.share({ title: `Side Quest Chess: ${challenge.title}`, message: shareCopy, ...(proofHref ? { url: proofHref } : {}) });
      setShareStatus(proofHref ? "Proof link share sheet opened." : "Proof share sheet opened.");
    } catch {
      setShareStatus("Could not open sharing here.");
    }
  }

  async function copyProofLink() {
    if (!proofHref) return;
    await Clipboard.setStringAsync(proofHref);
    setShareStatus("Proof link copied.");
  }

  async function openProofLink() {
    if (!proofHref) return;

    try {
      await WebBrowser.openBrowserAsync(proofHref);
      setShareStatus("Proof link opened.");
    } catch {
      setShareStatus("Could not open the proof link here.");
    }
  }

  function confirmReset() {
    Alert.alert(
      "Reset this completed Side Quest?",
      "This removes the completed proof, receipt attempts, and Coat of Arms unlock for this Side Quest so you can run it again.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Reset", style: "destructive", onPress: () => void runReset() },
      ],
    );
  }

  async function runReset() {
    if (!authBridge.isSignedIn) {
      setActionState({ busy: false, message: null, error: "Sign in first to reset this Side Quest." });
      return;
    }

    setActionState({ busy: true, message: null, error: null });
    try {
      const sessionToken = await authBridge.getSessionToken();
      const result = await runMobileQuestAction({ sessionToken, action: "reset", challengeId: challenge.id });
      setActionState({ busy: false, message: result.message, error: null });
      onAccountUpdated();
    } catch (caught) {
      setActionState({ busy: false, message: null, error: caught instanceof Error ? caught.message : "Could not reset this Side Quest." });
    }
  }

  return (
    <View style={compactStyles.completedProofScreen} accessibilityLabel={`${challenge.title} completed proof`}>
      <View style={compactStyles.detailHero}>
        <View style={compactStyles.completedProofCoatFrame}>
          <Image source={getChallengeCoatGlowSource(challenge.id)} style={[compactStyles.detailCoatGlowImage, { tintColor: getSafeBadgeColors(challenge).glow }]} resizeMode="contain" />
          <Image source={badgeSource} style={compactStyles.detailCoatImage} resizeMode="contain" />
          <Image source={SQC_COMPLETED_RED_SEAL_ASSET} style={compactStyles.completedProofSeal} resizeMode="contain" />
        </View>
        <Text style={compactStyles.completedProofKicker}>Side Quest completed</Text>
        <Text accessibilityRole="header" style={compactStyles.detailTitle}>{challenge.title}</Text>
        <View style={styles.questDetailMetaRow}>
          <MobileRatingPill value={challenge.reward} />
          <Text style={[styles.difficultyBadgeMobile, styles[`difficulty${challenge.difficulty}` as keyof typeof styles]]}>{challenge.difficulty}</Text>
        </View>
        <Text style={compactStyles.detailGoal}>{challenge.objective}</Text>
        <Text style={compactStyles.detailLatestCheck}>Completed: {formatLatestCheckTime(completedQuest.completedAt)}</Text>
        <Text style={compactStyles.completedProofBadgeName}>Coat of Arms: {completedQuest.badgeName}</Text>
        <View style={compactStyles.completedProofSealBadge}>
          <Image source={SQC_COMPLETED_RED_SEAL_ASSET} style={compactStyles.completedProofSealBadgeImage} resizeMode="contain" />
          <Text style={compactStyles.completedProofSealBadgeText}>Verified</Text>
        </View>
      </View>

      <View style={compactStyles.proofScrollCard}>
        <Text style={compactStyles.proofScrollEyebrow}>Victory scroll</Text>
        <Text style={compactStyles.proofScrollTitle}>The clerks accept this proof.</Text>
        <Text style={compactStyles.proofScrollCopy}>{buildMobileVictoryScrollCopy(challenge)}</Text>
        <View style={compactStyles.proofScrollRule} />
        <Text style={compactStyles.proofScrollMeta}>{completedQuest.badgeName} unlocked</Text>
      </View>

      <VictoryProofBoard proof={completedQuest} />

      <View style={compactStyles.proofScrollCard}>
        <Text style={compactStyles.proofScrollEyebrow}>Receipt details</Text>
        <Text style={compactStyles.proofScrollTitle}>Latest verified proof</Text>
        <Text style={compactStyles.proofScrollCopy}>The app keeps the same proof receipt data as your Side Quest Chess account: provider, game reference, final move, completion time, and canonical proof link when available.</Text>
        <DetailRow label="Game" value={proofDetailLines.game} />
        <DetailRow label="Final move" value={proofDetailLines.move} />
        <DetailRow label="Completed" value={proofDetailLines.completed} />
        <DetailRow label="Public proof" value={proofDetailLines.link} tone={proofHref ? "good" : "default"} />
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel="View proof details" style={compactStyles.detailPrimaryButton} onPress={() => Alert.alert("Proof details", proofDetailLines.alert)}>
        <Text style={compactStyles.detailPrimaryButtonText}>Proof details</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Share proof" style={compactStyles.detailSecondaryButton} onPress={() => void shareProof()}>
        <Text style={compactStyles.detailSecondaryButtonText}>{proofHref ? "Share proof link" : "Share proof"}</Text>
      </Pressable>
      {proofHref ? (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel="Open proof link" style={compactStyles.detailSecondaryButton} onPress={() => void openProofLink()}>
            <Text style={compactStyles.detailSecondaryButtonText}>Open proof link</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Copy proof link" style={compactStyles.detailQuietButton} onPress={() => void copyProofLink()}>
            <Text style={compactStyles.detailQuietButtonText}>Copy proof link</Text>
          </Pressable>
        </>
      ) : null}
      {shareStatus ? <Text style={compactStyles.inlineSuccess}>{shareStatus}</Text> : null}

      <Pressable accessibilityRole="button" accessibilityLabel="Reset Side Quest" accessibilityState={{ disabled: actionState.busy }} style={compactStyles.detailQuietButton} disabled={actionState.busy} onPress={confirmReset}>
        <Text style={compactStyles.detailQuietButtonText}>{actionState.busy ? "Resetting..." : "Reset Side Quest"}</Text>
      </Pressable>
      {actionState.message ? <Text style={compactStyles.inlineSuccess}>{actionState.message}</Text> : null}
      {actionState.error ? <Text style={compactStyles.inlineError}>{actionState.error}</Text> : null}
    </View>
  );
}

function buildCompletedProofDetailLines(
  completedQuest: MobileAccountState["completedQuests"][number],
  proofHref: string | null,
) {
  const provider = completedQuest.provider?.trim() || "Side Quest Chess verifier";
  const game = completedQuest.gameId?.trim() ? `${provider} · ${completedQuest.gameId.trim()}` : provider;
  const move = completedQuest.lastMoveSan?.trim() || completedQuest.lastMoveUci?.trim() || "Final move not attached";
  const completed = formatLatestCheckTime(completedQuest.completedAt);
  const link = proofHref ? "Canonical proof link available" : "No public proof link attached";

  return {
    game,
    move,
    completed,
    link,
    alert: [
      `Quest: ${completedQuest.title}`,
      `Coat of Arms: ${completedQuest.badgeName}`,
      `Game: ${game}`,
      `Final move: ${move}`,
      `Completed: ${completed}`,
      proofHref ? `Proof link: ${proofHref}` : "Proof link: not attached",
    ].join("\n"),
  };
}

function getCustomCoatPreviewUrl(_requirements: Array<Omit<CustomRuleRequirement, "id">>, _seed: string) {
  return CUSTOM_SIDE_QUEST_SINGLE_CREST_PATH;
}

function buildCustomActiveChallenge(
  activeQuest: NonNullable<MobileAccountState["activeQuest"]>,
  customQuest: MobileCustomSideQuest | null,
): MobileChallenge {
  const summary = cleanCustomRuleSummaryText(customQuest?.summary?.trim() || activeQuest.banner?.trim() || "Complete your custom Side Quest rule in a fresh public game.");
  const conditionLines = customQuest ? getCustomRuleDetailLines(customQuest.config, summary).lines : [summary];
  return {
    id: activeQuest.id,
    title: customQuest?.title?.trim() || activeQuest.title,
    objective: summary,
    instruction: summary,
    openingHint: "Custom Side Quest",
    reward: 10,
    category: "Custom",
    difficulty: "Custom",
    completionRate: "Custom",
    flavor: "A personally invented chess errand, waiting for official nonsense paperwork.",
    badge: activeQuest.title,
    proofCallout: summary,
    rules: [summary],
    conditions: conditionLines,
    requirement: { side: "any", result: "custom" },
    badgeIdentity: {
      name: activeQuest.title,
      motif: "Custom Side Quest",
      rarity: "Custom",
      unlockCopy: `${activeQuest.title} completed.`,
      imageUrl: activeQuest.badgeImageUrl,
      colors: getCommunitySideQuestColors(activeQuest.id),
      heraldry: {
        shield: "Custom",
        charge: "Player-made rule",
        crest: "Side Quest Chess",
        motto: "Verified by mischief",
        meaning: "This Coat of Arms marks a custom Side Quest attempt.",
        weirdness: "Player-authored nonsense, formally checked.",
      },
    },
  };
}

function buildCustomProofChallenge(
  completedQuest: MobileAccountState["completedQuests"][number],
  customQuest: MobileCustomSideQuest | null,
): MobileChallenge {
  const summary = cleanCustomRuleSummaryText(customQuest?.summary?.trim() || "Complete your custom Side Quest rule in a verified public game.");
  return {
    id: completedQuest.id,
    title: completedQuest.title,
    objective: summary,
    instruction: summary,
    openingHint: "Custom Side Quest",
    reward: completedQuest.reward,
    category: "Custom",
    difficulty: "Custom",
    completionRate: "Custom",
    flavor: "A personally invented chess errand, now accepted by the Side Quest Chess paperwork office.",
    badge: completedQuest.badgeName,
    proofCallout: summary,
    rules: [summary],
    requirement: { side: "any", result: "custom" },
    badgeIdentity: {
      name: completedQuest.badgeName,
      motif: "Custom Side Quest",
      rarity: "Custom",
      unlockCopy: `${completedQuest.title} completed.`,
      imageUrl: completedQuest.badgeImageUrl,
      colors: getCommunitySideQuestColors(completedQuest.id),
      heraldry: {
        shield: "Custom",
        charge: "Player-made rule",
        crest: "Side Quest Chess",
        motto: "Verified by mischief",
        meaning: "This Coat of Arms marks a completed custom Side Quest.",
        weirdness: "Player-authored nonsense, formally stamped.",
      },
    },
  };
}

function buildMobileVictoryScrollCopy(challenge: MobileChallenge) {
  if (challenge.id === "finish-any-game") {
    return "A public chess game was completed. Win, loss, or draw — the paperwork is good enough for a Coat of Arms.";
  }

  if (challenge.requirement.result === "win") {
    return `${challenge.objective} The bad idea survived contact with reality and still ended in victory.`;
  }

  if (challenge.requirement.result === "draw") {
    return `${challenge.objective} Nobody won, nobody learned, and the scroll department approved it anyway.`;
  }

  if (challenge.requirement.result === "lose") {
    return `${challenge.objective} Losing on these terms still counts as commitment to the bit.`;
  }

  return `${challenge.objective} Side Quest Chess accepted the proof, so the Coat of Arms is unlocked.`;
}

function getMobileAccountNextStep(account: MobileAccountState) {
  if (!account.chessAccounts.hasAny) {
    return {
      title: "Connect your chess username.",
      copy: "Add a public Lichess or Chess.com username first. Side Quest Chess never needs your chess-site password.",
      href: "/connect",
      cta: "Connect chess account",
    };
  }

  if (!account.activeQuest) {
    return {
      title: "Pick one side quest.",
      copy: "Choose the ridiculous rule Side Quest Chess should judge after your next public game.",
      href: "/challenges",
      cta: "Choose a Side Quest",
    };
  }

  if (account.activeQuest.completed) {
    return {
      title: "Your latest side quest is complete.",
      copy: "The Coat of Arms is unlocked. Open the proof, admire the paperwork, then pick the next bad idea.",
      href: account.activeQuest.proofHref || account.activeQuest.href.replace(getApiBaseUrl(), "") || "/account",
      cta: "View result",
    };
  }

  return {
    title: `${account.activeQuest.title} is on the royal docket - play a new eligible game, then check the proof.`,
    copy: "Side Quest Chess will inspect your latest public game after this quest started and decide whether the bad idea counts.",
    href: account.activeQuest.href.replace(getApiBaseUrl(), "") || `/challenges/${account.activeQuest.id}`,
    cta: "Open active Side Quest",
  };
}


function AccountShell({
  bootstrap,
  account,
  authBridge,
  onSelectTab,
  onSelectChallenge,
  onAccountUpdated,
}: {
  bootstrap: MobileBootstrap;
  account: MobileAccountResponse | null;
  authBridge: MobileAuthBridge;
  onSelectTab: (tab: AppTab) => void;
  onSelectChallenge: (challengeId: string, nextTab?: AppTab) => void;
  onAccountUpdated: AccountUpdatedCallback;
}) {
  if (!isAuthenticatedAccount(account)) {
    const signedInButRejected = authBridge.isSignedIn && account?.authenticated === false;
    const primaryLabel = signedInButRejected ? "Sync account" : "Continue with Google";
    const handlePrimaryPress = () => {
      if (signedInButRejected) {
        return onAccountUpdated();
      }

      if (authBridge.startGoogleSignIn) {
        return void authBridge.startGoogleSignIn();
      }
      return showNativeOnlyNotice("Sign-in is unavailable right now. Please try again in a moment.");
    };

    return (
      <View style={styles.screenStack}>
        <View style={styles.accountAuthCopyCard}>
          <CardGradientGlows />
          <Text style={styles.accountAuthTitle}>Sign in, then go make terrible chess decisions.</Text>
          <Text style={styles.accountAuthHeroCopy}>Logging in lets Side Quest Chess remember your profile, public chess usernames, active Side Quest, badges, and proof cards.</Text>
          <View style={styles.authLightweightCopy} accessibilityLabel="Lightweight sign-in notes">
            <Text style={styles.authNote}><Text style={styles.authNoteStrong}>Lightweight by design.</Text> We do not need or ask for any Lichess or Chess.com passwords.</Text>
            <Text style={styles.authNote}>Use your public chess username for proof checks. Side Quest Chess also stores the account and app data described in the Privacy Policy to provide profiles, quests, proof, Multiplayer, support, and safety features.</Text>
            <Text style={styles.authNote}>You can browse Side Quests before signing in. Sign in when you want Side Quest Chess to save progress, verify proof, or manage Multiplayer Quests.</Text>
          </View>
        </View>

        <View style={styles.accountAuthFormCard} accessibilityLabel="Sign in form">
          <Text style={styles.eyebrow}>Account</Text>
          <Text style={styles.cardTitle}>{signedInButRejected ? "Finish syncing your account." : "Choose how to sign in."}</Text>
          <Text style={styles.cardBody}>{signedInButRejected ? "Your sign-in is active, but Side Quest Chess needs to refresh your account before saving progress." : "Sign in to save progress, verify proof, manage Multiplayer Quests, and keep your Coat of Arms progress synced."}</Text>
          {!signedInButRejected && authBridge.startAppleSignIn ? <NativeAppleSignInButton onPress={authBridge.startAppleSignIn} /> : null}
          <Pressable accessibilityRole="button" accessibilityLabel={primaryLabel} testID="account-primary-sign-in" style={signedInButRejected ? styles.primaryButtonWide : styles.secondaryButtonWide} onPress={handlePrimaryPress}>
            {signedInButRejected ? <Text style={styles.primaryButtonText}>{primaryLabel}</Text> : <SocialSignInButtonContent provider="google" label={primaryLabel} textStyle={styles.secondaryButtonText} />}
          </Pressable>
          {!signedInButRejected && authBridge.startFacebookSignIn ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Continue with Facebook" style={styles.secondaryButtonWide} onPress={() => void authBridge.startFacebookSignIn?.()}>
              <SocialSignInButtonContent provider="facebook" label="Continue with Facebook" textStyle={styles.secondaryButtonText} />
            </Pressable>
          ) : null}
          {!signedInButRejected ? <PasswordAuthPanel authBridge={authBridge} onAccountUpdated={onAccountUpdated} /> : null}
          <Pressable accessibilityRole="button" accessibilityLabel="Browse Side Quests" style={styles.secondaryButtonWide} onPress={() => onSelectTab("sideQuests")}>
            <Text style={styles.secondaryButtonText}>Browse Side Quests</Text>
          </Pressable>
        </View>

        <MobileAccountStatesCard authBridge={authBridge} account={account} />
      </View>
    );
  }

  const signedInAccount = account;
  const nextStep = getMobileAccountNextStep(signedInAccount);
  const activeChallenge = signedInAccount.activeQuest?.id ? bootstrap.challenges.find((challenge) => challenge.id === signedInAccount.activeQuest?.id) ?? null : null;
  const officialAccountGroupQuestIds = new Set((signedInAccount.officialPublicGroupQuests ?? []).filter((quest) => quest.official || quest.id.startsWith("official-")).map((quest) => quest.id));
  const userCreatedActiveGroupQuests = signedInAccount.activeGroupQuests.filter((quest) => !officialAccountGroupQuestIds.has(quest.id) && !quest.id.startsWith("official-"));

  function handleNextStepPress() {
    if (!signedInAccount.chessAccounts.hasAny) {
      showNativeOnlyNotice("Add a Lichess or Chess.com username on this account page first.");
      return;
    }

    if (!signedInAccount.activeQuest) {
      onSelectTab("sideQuests");
      return;
    }

    if (signedInAccount.activeQuest.id) {
      if (signedInAccount.activeQuest.completed && signedInAccount.activeQuest.proofHref) {
        onSelectChallenge(signedInAccount.activeQuest.id, "sideQuests");
        return;
      }

      onSelectChallenge(signedInAccount.activeQuest.id, "sideQuests");
      return;
    }

    showNativeOnlyNotice("This account action stays inside the app.");
  }
  const activeBadgeUrl = account.activeQuest?.badgeImageUrl ?? (activeChallenge ? getChallengeCoatImageUrl(activeChallenge) : null);

  return (
    <View style={styles.screenStack}>
      <View style={styles.currentMissionCard} accessibilityLabel="Current mission">
        <View style={styles.currentMissionCopy}>
          <Text style={styles.eyebrow}>Current mission</Text>
          <Text style={styles.currentMissionName}>{signedInAccount.profile.displayName}</Text>
          <View style={styles.accountStatusStrip} accessibilityLabel="Connected chess accounts">
            <Text style={signedInAccount.chessAccounts.lichessUsername ? styles.accountStatusConnected : styles.accountStatusMissing}>Lichess: <Text style={styles.accountStatusStrong}>{signedInAccount.chessAccounts.lichessUsername || "not connected"}</Text></Text>
            <Text style={signedInAccount.chessAccounts.chessComUsername ? styles.accountStatusConnected : styles.accountStatusMissing}>Chess.com: <Text style={styles.accountStatusStrong}>{signedInAccount.chessAccounts.chessComUsername || "not connected"}</Text></Text>
          </View>
          <Text style={styles.currentMissionTitle}>{nextStep.title}</Text>
          <Text style={styles.currentMissionBody}>{nextStep.copy}</Text>
          <View style={styles.buttonRow}>
            <Pressable accessibilityRole="button" accessibilityLabel={nextStep.cta} style={styles.primaryButton} onPress={handleNextStepPress}>
              <Text style={styles.primaryButtonText}>{nextStep.cta}</Text>
            </Pressable>
            {signedInAccount.activeQuest?.completed && signedInAccount.activeQuest.id ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Open quest details" style={styles.secondaryButton} onPress={() => onSelectChallenge(signedInAccount.activeQuest?.id ?? "", "sideQuests")}>
                <Text style={styles.secondaryButtonText}>Open quest details</Text>
              </Pressable>
            ) : null}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Browse or create Side Quests" style={styles.secondaryButtonWide} onPress={() => onSelectTab("sideQuests")}>
            <Text style={styles.secondaryButtonText}>Browse / Create Side Quests</Text>
          </Pressable>
          <View style={styles.currentMissionMultiplayer} accessibilityLabel="Active Multiplayer Side Quests">
            <Text style={styles.eyebrow}>Active Multiplayer Side Quests</Text>
            {userCreatedActiveGroupQuests.length ? userCreatedActiveGroupQuests.map((quest) => (
              <Pressable key={quest.id} accessibilityRole="button" accessibilityLabel={`Open ${cleanMultiplayerTitle(quest.title)}`} style={styles.activeMultiplayerRow} onPress={() => onSelectTab("multiplayerSideQuests")}>
                <View style={styles.activeMultiplayerSealFrame}>
                  <Image source={SQC_GENERIC_COAT_GLOW_ASSET} style={styles.activeMultiplayerSealGlow} resizeMode="contain" />
                  <Image source={SQC_MULTIPLAYER_SEAL_ASSET} style={styles.activeMultiplayerSeal} resizeMode="contain" />
                </View>
                <View style={styles.activeMultiplayerCopy}>
                  <Text style={styles.activeMultiplayerTitle}>{cleanMultiplayerTitle(quest.title)}</Text>
                  <Text style={styles.activeMultiplayerMeta}>{getJoinedMultiplayerListStatus(quest)} · {getJoinedMultiplayerListMeta(quest)}</Text>
                </View>
              </Pressable>
            )) : <Text style={styles.sectionBody}>No active Multiplayer Side Quests yet.</Text>}
            <Pressable accessibilityRole="button" accessibilityLabel={userCreatedActiveGroupQuests.length ? "Open active multiplayer quest" : "Open Multiplayer Side Quests"} style={styles.primaryButton} onPress={() => onSelectTab("multiplayerSideQuests")}>
              <Text style={styles.primaryButtonText}>{userCreatedActiveGroupQuests.length ? "Open active multiplayer quest" : "Open Multiplayer Side Quests"}</Text>
            </Pressable>
          </View>
        </View>
        <View style={styles.currentMissionVisual}>
          {signedInAccount.activeQuest ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Open ${signedInAccount.activeQuest.title} quest page`} style={styles.currentMissionCoat} onPress={() => onSelectChallenge(signedInAccount.activeQuest?.id ?? "", "sideQuests")}>
              {signedInAccount.activeQuest.completed ? <Text style={styles.completedQuestStampText}>Completed quest</Text> : <Text style={styles.activeQuestStampText}>Active quest</Text>}
            {activeBadgeUrl ? <Image source={{ uri: activeBadgeUrl }} style={styles.currentMissionCoatImage} resizeMode="contain" /> : <Text style={styles.badgeFallbackText}>?</Text>}
              <Text style={styles.currentMissionCoatLabel}>{signedInAccount.activeQuest.title}</Text>
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel="Choose a quest" style={styles.currentMissionEmpty} onPress={() => onSelectTab("sideQuests")}>
          <Text style={styles.currentMissionEmptyBadge}>?</Text>
              <Text style={styles.currentMissionCoatLabel}>Choose a quest</Text>
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.questLogCollectionCard}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{signedInAccount.completedQuests.length ? "A deeply unnecessary trophy cabinet." : "No completed side quests yet."}</Text>
        <Text style={styles.sectionBody}>{signedInAccount.completedQuests.length ? "Officially impressive. Socially complicated. Please admire responsibly." : "No tiny heraldic paperwork yet. The shame is currently very organized."}</Text>
        <View style={styles.scoreboardRow}>
          <BigScore label="Completed" value={`${signedInAccount.progress.totalCompletedChallenges}`} />
          <BigScore label="Coat of Arms" value={`${signedInAccount.progress.totalCompletedChallenges}`} />
          <BigScore label="Proofs" value={`${signedInAccount.progress.proofReceiptCount}`} />
        </View>
        <CompletedQuestShelf account={signedInAccount} />
      </View>

      <ChessStrengthCard account={signedInAccount} />
      <ChessUsernameEditor account={signedInAccount} authBridge={authBridge} onSaved={onAccountUpdated} />
      <QuestProgressStrip completed={signedInAccount.progress.totalCompletedChallenges} total={bootstrap.challenges.length} />
      <AccountNextActionsCard account={signedInAccount} />
      <MobileAccountStatesCard authBridge={authBridge} account={account} />
    </View>
  );
}
function CoatOfArmsScreen({
  bootstrap,
  account,
  onSelectChallenge,
}: {
  bootstrap: MobileBootstrap;
  account: MobileAccountResponse | null;
  onSelectChallenge: (challengeId: string, nextTab?: AppTab) => void;
}) {
  const signedInAccount = isAuthenticatedAccount(account) ? account : null;
  const earnedIds = new Set(signedInAccount ? signedInAccount.completedQuests.map((quest) => quest.id) : []);
  const liveBadgeChallenges = bootstrap.challenges.filter((challenge) => getChallengeCoatImageUrl(challenge));
  const earnedCount = earnedIds.size;

  return (
    <View style={styles.screenStack}>
      <View style={styles.badgesHeroCard}>
        <CardGradientGlows />
        <Text style={styles.badgesHeroTitle}>Every bad idea deserves a Coat of Arms.</Text>
        {isAuthenticatedAccount(account) ? (
          <View style={styles.coatShelfCard}>
            <View style={styles.coatShelfHeader}>
              <View style={styles.coatShelfCopy}>
                <Text style={styles.eyebrow}>Your Coat of Arms</Text>
                <Text style={styles.coatShelfTitle}>{earnedCount ? `${earnedCount} unlocked so far.` : "No completed side quests yet."}</Text>
                <Text style={styles.coatShelfBody}>{earnedCount ? "Earned Coats of Arms stay bright. Locked Coats of Arms remain visible so the next bad idea is easy to spot." : "Finish one quest and the Coat of Arms lands here with too much ceremony and not enough dignity."}</Text>
              </View>
              <Text style={earnedCount ? styles.syncedPill : styles.lockedPill}>{earnedCount}/{liveBadgeChallenges.length}</Text>
            </View>
          </View>
        ) : null}
        <View style={styles.liveCoatRoster} accessibilityLabel="Current live Side Quest Chess Coats of Arms">
          {liveBadgeChallenges.map((challenge) => (
            <LiveCoatRosterItem key={challenge.id} challenge={challenge} earned={earnedIds.has(challenge.id)} onPress={() => onSelectChallenge(challenge.id, "sideQuests")} />
          ))}
        </View>
      </View>

      <View style={styles.badgeMeaningList} accessibilityLabel="Live quest Coat of Arms meanings">
        {bootstrap.challenges.map((challenge) => (
          <BadgeMeaningCard key={challenge.id} challenge={challenge} earned={earnedIds.has(challenge.id)} onPress={() => onSelectChallenge(challenge.id, "sideQuests")} />
        ))}
      </View>
    </View>
  );
}

function LiveCoatRosterItem({ challenge, earned, onPress }: { challenge: MobileChallenge; earned: boolean; onPress: () => void }) {
  const badgeSource = getChallengeCoatImageSource(challenge);
  const glowSource = getChallengeCoatGlowSource(challenge.id);
  const glowColor = getSafeBadgeColors(challenge).glow;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Open ${challenge.title} quest`} style={styles.liveCoatRosterItem} onPress={onPress}>
      <View style={[styles.liveCoatBadgeFrame, !earned && styles.liveCoatBadgeFrameLocked]}>
        <Image source={glowSource} style={[styles.liveCoatBadgeGlowImage, { tintColor: glowColor }]} resizeMode="contain" />
        <Image source={badgeSource} style={[styles.liveCoatBadgeImage, !earned && styles.liveCoatBadgeImageLocked]} resizeMode="contain" />
        {!earned ? <Text style={styles.liveCoatLockedLabel}>Locked</Text> : null}
      </View>
      <Text style={styles.liveCoatRosterTitle} numberOfLines={2}>{challenge.title}</Text>
    </Pressable>
  );
}

function BadgeMeaningCard({ challenge, earned, onPress }: { challenge: MobileChallenge; earned: boolean; onPress: () => void }) {
  const badgeSource = getChallengeCoatImageSource(challenge);
  const glowSource = getChallengeCoatGlowSource(challenge.id);
  const glowColor = getSafeBadgeColors(challenge).glow;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Open ${challenge.title} quest`} style={styles.badgeMeaningCard} onPress={onPress}>
      <View style={[styles.badgeMeaningArtLink, !earned && styles.badgeMeaningArtLocked]}>
        <Image source={glowSource} style={[styles.badgeMeaningGlowImage, { tintColor: glowColor }]} resizeMode="contain" />
        <Image source={badgeSource} style={[styles.badgeMeaningImage, !earned && styles.badgeMeaningImageLocked]} resizeMode="contain" />
      </View>
      <View style={styles.badgeMeaningCopy}>
        <Text style={styles.badgeMeaningTitle}>{getSafeBadgeIdentity(challenge).name}</Text>
        <View style={styles.badgeMeaningRows}>
          <View style={styles.badgeMeaningRow}>
            <Text style={styles.badgeMeaningTerm}>Shield</Text>
            <Text style={styles.badgeMeaningDefinition}>{getSafeBadgeIdentity(challenge).heraldry.shield}</Text>
          </View>
          <View style={styles.badgeMeaningRow}>
            <Text style={styles.badgeMeaningTerm}>Meaning</Text>
            <Text style={styles.badgeMeaningDefinition}>{getSafeBadgeIdentity(challenge).heraldry.meaning}</Text>
          </View>
          <View style={styles.badgeMeaningRow}>
            <Text style={styles.badgeMeaningTerm}>Side Quest</Text>
            <Text style={styles.badgeMeaningDefinition}>{challenge.title}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function ChessStrengthCard({ account }: { account: MobileAccountState }) {
  const snapshots = account.chessAccounts.ratingSnapshots;
  const rows = [
    {
      provider: "Lichess",
      username: account.chessAccounts.lichessUsername,
      snapshot: snapshots?.lichess ?? null,
    },
    {
      provider: "Chess.com",
      username: account.chessAccounts.chessComUsername,
      snapshot: snapshots?.chessCom ?? null,
    },
  ].filter((row) => row.username);

  if (!rows.length) return null;

  return (
    <View style={styles.chessStrengthCard}>
      <Text style={styles.eyebrow}>Chess strength</Text>
      <Text style={styles.chessStrengthTitle}>Public chess ratings</Text>
      <Text style={styles.chessStrengthBody}>Provider ratings are kept as context. Your Side Quest identity still comes from proofs, Coats of Arms, and Multiplayer podiums.</Text>
      <View style={styles.chessStrengthRows}>
        {rows.map((row) => (
          <View key={row.provider} style={styles.chessStrengthRow}>
            <View style={styles.chessStrengthProviderBlock}>
              <Text style={styles.chessStrengthProvider}>{row.provider}</Text>
              <Text style={styles.chessStrengthUsername} numberOfLines={1}>{row.username}</Text>
            </View>
            <View style={styles.chessStrengthRatings}>
              {row.snapshot?.ratings.length ? row.snapshot.ratings.slice(0, 4).map((rating) => (
                <View key={`${row.provider}-${rating.category}`} style={styles.chessStrengthRatingPill}>
                  <Text style={styles.chessStrengthRatingLabel}>{rating.label}</Text>
                  <Text style={styles.chessStrengthRatingValue}>{rating.rating}</Text>
                </View>
              )) : (
                <Text style={styles.chessStrengthEmpty}>{row.snapshot?.error ?? "Ratings will appear after the next refresh."}</Text>
              )}
            </View>
            <Text style={styles.chessStrengthUpdated}>Updated {formatRatingSnapshotDate(row.snapshot?.updatedAt)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function AccountNextActionsCard({ account }: { account: MobileAccountState }) {
  const hasChessAccount = account.chessAccounts.hasAny;
  const activeLabel = account.activeQuest ? account.activeQuest.title : "No active Side Quest";

  return (
    <View style={styles.accountChecklistCard}>
      <Text style={styles.eyebrow}>Next best action</Text>
      <Text style={styles.accountChecklistTitle}>{account.activeQuest ? "Keep the active Side Quest moving." : "Pick a fresh Side Quest on the board."}</Text>
      <View style={styles.checkerFlow}>
        <FlowStep done={hasChessAccount} title="Chess username" body={hasChessAccount ? "At least one chess username is connected to your Side Quest Chess account." : "Add Lichess or Chess.com here before serious proof runs."} />
        <FlowStep done={Boolean(account.activeQuest)} title="Active quest" body={activeLabel} />
        <FlowStep done={Boolean(account.latestReceipt)} title="Latest receipt" body={account.latestReceipt?.headline ?? "Check a completed public game to create the first proof receipt."} />
      </View>
    </View>
  );
}

function QuestProgressStrip({ completed, total }: { completed: number; total: number }) {
  const safeTotal = Math.max(total, 1);
  const safeCompleted = Math.max(0, Math.min(completed, safeTotal));
  const percent = Math.round((safeCompleted / safeTotal) * 100);

  return (
    <View style={styles.progressCard}>
      <View style={styles.progressHeader}>
        <Text style={styles.progressTitle}>Side Quest log progress</Text>
        <Text style={styles.progressPercent}>{percent}%</Text>
      </View>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Side Quest log progress"
        accessibilityValue={{
          min: 0,
          max: safeTotal,
          now: safeCompleted,
          text: `${completed} of ${total} Coats of Arms earned`,
        }}
        style={styles.progressTrack}
      >
        <View style={[styles.progressFill, { width: `${percent}%` }]} />
      </View>
      <Text style={styles.microcopy}>{completed} of {total} Coats of Arms earned on this account.</Text>
    </View>
  );
}

function CompletedQuestShelf({ account }: { account: MobileAccountState }) {
  if (account.completedQuests.length === 0) {
    return (
      <View style={styles.noticeStrip}>
        <Text style={styles.noticeIcon}>♜</Text>
        <Text style={styles.noticeCopy}>No completed Coat of Arms yet. Finish one Side Quest and this turns into a mobile trophy shelf.</Text>
      </View>
    );
  }

  return (
    <View style={styles.trophyShelf}>
      <Text style={styles.eyebrow}>Recent Coat of Arms</Text>
      {account.completedQuests.slice(0, 3).map((quest) => (
        <View key={quest.id} style={styles.trophyRow}>
          <View style={styles.trophyBadge}>{quest.badgeImageUrl ? <Image source={{ uri: absoluteAssetUrl(quest.badgeImageUrl) }} style={styles.trophyImage} resizeMode="contain" /> : <Text style={styles.trophyGlyph}>♛</Text>}</View>
          <View style={styles.trophyCopy}>
            <Text style={styles.trophyTitle}>{cleanMultiplayerTitle(quest.title)}</Text>
            <Text style={styles.trophyMeta}>{quest.badgeName} unlocked</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function useAccessibleActionFeedback() {
  const [message, setMessageState] = useState<string | null>(null);
  const [error, setErrorState] = useState<string | null>(null);
  const announce = useCallback((feedback: string | null) => {
    if (!feedback) return;
    const announcement = getMobileActionFeedbackAnnouncement(Platform.OS, feedback);
    if (announcement) {
      AccessibilityInfo.announceForAccessibilityWithOptions(announcement.message, announcement.options);
    }
  }, []);
  const setMessage = useCallback((feedback: string | null) => {
    setMessageState(feedback);
    announce(feedback);
  }, [announce]);
  const setError = useCallback((feedback: string | null) => {
    setErrorState(feedback);
    announce(feedback);
  }, [announce]);

  return { message, error, setMessage, setError };
}

function ChessUsernameEditor({
  account,
  authBridge,
  onSaved,
  focusRequest,
  onLayout,
}: {
  account: MobileAccountState;
  authBridge: MobileAuthBridge;
  onSaved: AccountUpdatedCallback;
  focusRequest?: { provider: ChessAccountProvider; token: number } | null;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  const [runnerDisplayName, setRunnerDisplayName] = useState(account.profile.displayName ?? "");
  const [runnerBio, setRunnerBio] = useState(account.profile.bio ?? "");
  const [lichessUsername, setLichessUsername] = useState(account.chessAccounts.lichessUsername ?? "");
  const [chessComUsername, setChessComUsername] = useState(account.chessAccounts.chessComUsername ?? "");
  const [saving, setSaving] = useState(false);
  const { message, error, setMessage, setError } = useAccessibleActionFeedback();
  const lichessInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const chessComInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const savedFields = useRef({ runnerDisplayName, runnerBio, lichessUsername, chessComUsername });

  useEffect(() => {
    // A refresh may finish while another edit is already in progress.
    const previous = savedFields.current;
    const next = {
      runnerDisplayName: account.profile.displayName ?? "",
      runnerBio: account.profile.bio ?? "",
      lichessUsername: account.chessAccounts.lichessUsername ?? "",
      chessComUsername: account.chessAccounts.chessComUsername ?? "",
    };
    setRunnerDisplayName((current) => current === previous.runnerDisplayName ? next.runnerDisplayName : current);
    setRunnerBio((current) => current === previous.runnerBio ? next.runnerBio : current);
    setLichessUsername((current) => current === previous.lichessUsername ? next.lichessUsername : current);
    setChessComUsername((current) => current === previous.chessComUsername ? next.chessComUsername : current);
    savedFields.current = next;
  }, [account]);

  useEffect(() => {
    if (!focusRequest) return;
    const focusTimer = setTimeout(() => {
      if (focusRequest.provider === "lichess") {
        lichessInputRef.current?.focus();
      } else {
        chessComInputRef.current?.focus();
      }
    }, 260);
    return () => clearTimeout(focusTimer);
  }, [focusRequest]);

  async function saveUsernames() {
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const sessionToken = authBridge.isSignedIn ? await authBridge.getSessionToken() : null;
      const result = await updateMobileChessUsernames({ sessionToken, runnerDisplayName, runnerBio, lichessUsername, chessComUsername });
      if (result.ok === true) {
        // Only the acknowledged submission is saved; typing during the request is still a draft.
        savedFields.current = { runnerDisplayName, runnerBio, lichessUsername, chessComUsername };
      }
      setMessage(result.message || "Profile saved.");
      await onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save chess usernames.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.usernameEditorCard} onLayout={onLayout}>
      <Text style={styles.eyebrow}>Profile details</Text>
      <Text style={styles.usernameEditorTitle}>Edit profile and chess usernames</Text>
      <Text style={styles.usernameEditorBody}>Save your public Side Quest Chess display name, brag line, and chess usernames from the app. Website and mobile stay in sync.</Text>
      <View style={styles.inputStack}>
        <Text style={styles.inputLabel}>Display name</Text>
        <TextInput
          accessibilityLabel="Display name"
          value={runnerDisplayName}
          placeholder="e.g. Alex"
          placeholderTextColor="rgba(255,247,232,.42)"
          maxLength={60}
          style={styles.textInput}
          onChangeText={setRunnerDisplayName}
        />
        <Text style={styles.inputLabel}>Brag line</Text>
        <TextInput
          accessibilityLabel="Brag line"
          multiline
          value={runnerBio}
          placeholder="Trying to win while doing deeply unreasonable things."
          placeholderTextColor="rgba(255,247,232,.42)"
          maxLength={180}
          style={[styles.textInput, styles.multilineInput]}
          onChangeText={setRunnerBio}
        />
        <Text style={styles.inputLabel}>Lichess username</Text>
        <TextInput
          accessibilityLabel="Lichess username"
          ref={lichessInputRef}
          autoCapitalize="none"
          autoCorrect={false}
          value={lichessUsername}
          placeholder=""
          placeholderTextColor="rgba(255,247,232,.42)"
          style={styles.textInput}
          onChangeText={setLichessUsername}
        />
        <Text style={styles.inputLabel}>Chess.com username</Text>
        <TextInput
          accessibilityLabel="Chess.com username"
          ref={chessComInputRef}
          autoCapitalize="none"
          autoCorrect={false}
          value={chessComUsername}
          placeholder="optional"
          placeholderTextColor="rgba(255,247,232,.42)"
          style={styles.textInput}
          onChangeText={setChessComUsername}
        />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Save chess usernames" accessibilityState={{ disabled: saving || !authBridge.isSignedIn }} testID="mobile-save-chess-usernames" style={styles.primaryButton} disabled={saving || !authBridge.isSignedIn} onPress={() => void saveUsernames()}>
        <Text style={styles.primaryButtonText}>{saving ? "Saving..." : "Save usernames"}</Text>
      </Pressable>
      {!authBridge.isSignedIn ? <Text style={styles.microcopy}>Sign in first to enable native account edits.</Text> : null}
      {message ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.successCopy}>{message}</Text> : null}
      {error ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.errorCopy}>{error}</Text> : null}
    </View>
  );
}

function PasswordAuthPanel({ authBridge, onAccountUpdated }: { authBridge: MobileAuthBridge; onAccountUpdated: AccountUpdatedCallback }) {
  const [mode, setMode] = useState<"sign-in" | "sign-up" | "reset">("sign-in");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [pendingVerificationIdentifier, setPendingVerificationIdentifier] = useState<string | null>(null);
  const [pendingSignInSecondFactor, setPendingSignInSecondFactor] = useState(false);
  const [pendingResetIdentifier, setPendingResetIdentifier] = useState<string | null>(null);
  const [resetCodeVerified, setResetCodeVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const requestInFlight = useRef(false);
  const { message, error, setMessage, setError } = useAccessibleActionFeedback();
  const passwordAuthAvailable = Boolean(authBridge.startPasswordSignIn && authBridge.startPasswordSignUp);
  const passwordResetAvailable = Boolean(authBridge.startPasswordReset && authBridge.verifyPasswordResetCode && authBridge.completePasswordReset);
  const waitingForVerification = mode === "sign-up" && Boolean(pendingVerificationIdentifier);
  const waitingForSignInSecondFactor = mode === "sign-in" && pendingSignInSecondFactor;
  const waitingForResetCode = mode === "reset" && Boolean(pendingResetIdentifier);
  const submitLabel = waitingForSignInSecondFactor
    ? "Verify sign-in code"
    : mode === "sign-in"
    ? "Sign in with password"
    : mode === "reset"
      ? !waitingForResetCode ? "Send reset code" : resetCodeVerified ? "Reset password" : "Verify reset code"
      : waitingForVerification ? "Verify and create account" : "Create password account";
  const passwordAuthFieldSemantics = getPasswordAuthFieldSemantics(mode);

  function resetVerificationState() {
    setPendingVerificationIdentifier(null);
    setPendingSignInSecondFactor(false);
    setPendingResetIdentifier(null);
    setResetCodeVerified(false);
    setVerificationCode("");
  }

  function choosePasswordMode(next: "sign-in" | "sign-up" | "reset") {
    if (requestInFlight.current) return;
    setMode(next);
    resetVerificationState();
    setPassword("");
    setMessage(null);
    setError(null);
  }

  function changeIdentifier(value: string) {
    if (requestInFlight.current) return;
    setIdentifier(value);
    resetVerificationState();
  }

  function changePassword(value: string) {
    if (requestInFlight.current) return;
    setPassword(value);
    if (mode !== "reset") resetVerificationState();
  }

  function changeVerificationCode(value: string) {
    if (requestInFlight.current) return;
    setVerificationCode(value);
  }

  async function submitPasswordAuth() {
    // Disable controls visually on the next render and fence callbacks already
    // queued by native inputs or a second tap before that render commits.
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    try { await performPasswordAuth(); }
    finally { requestInFlight.current = false; }
  }

  async function performPasswordAuth() {
    const cleanIdentifier = identifier.trim();
    if (mode === "reset") {
      if (!passwordResetAvailable) {
        setMessage(null);
        setError("Password reset is unavailable in this build.");
        return;
      }
      if (!cleanIdentifier || (waitingForResetCode && !resetCodeVerified && verificationCode.trim().length === 0) || (resetCodeVerified && password.length < 8)) {
        setMessage(null);
        setError(!waitingForResetCode ? "Enter the email address for your Side Quest Chess account." : resetCodeVerified ? "Enter a new password of at least 8 characters." : "Enter the email code for your password reset.");
        return;
      }

      setBusy(true);
      setMessage(null);
      setError(null);
      try {
        if (!waitingForResetCode) {
          const result = await authBridge.startPasswordReset?.({ identifier: cleanIdentifier });
          setPendingResetIdentifier(result?.identifier ?? cleanIdentifier);
          setMessage(`Check ${result?.identifier ?? cleanIdentifier} for the password reset code.`);
          return;
        }

        if (!resetCodeVerified) {
          await authBridge.verifyPasswordResetCode?.({ code: verificationCode });
          setResetCodeVerified(true);
          setVerificationCode("");
          setMessage("Code verified. Choose a new password to finish recovery.");
          return;
        }

        await authBridge.completePasswordReset?.({ password });
        setMessage("Password reset complete. Syncing your Side Quest Chess account...");
        setPendingResetIdentifier(null);
        setResetCodeVerified(false);
        setVerificationCode("");
        setPassword("");
        await Promise.resolve(onAccountUpdated());
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Password reset failed.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (waitingForSignInSecondFactor) {
      const cleanCode = verificationCode.trim();
      if (!cleanCode) {
        setMessage(null);
        setError("Enter the verification code Clerk sent to the account email.");
        return;
      }

      setBusy(true);
      setMessage(null);
      setError(null);
      try {
        await authBridge.completePasswordSignInSecondFactor?.({ code: cleanCode });
        setMessage("Sign-in verified. Syncing your Side Quest Chess account...");
        resetVerificationState();
        setPassword("");
        await Promise.resolve(onAccountUpdated());
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Sign-in verification failed.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!passwordAuthAvailable) {
      setMessage(null);
      setError("Password sign-in is unavailable in this build.");
      return;
    }
    if (waitingForVerification) {
      const cleanCode = verificationCode.trim();
      if (!cleanCode) {
        setMessage(null);
        setError("Enter the verification code Clerk sent to your email.");
        return;
      }

      setBusy(true);
      setMessage(null);
      setError(null);
      try {
        await authBridge.attemptPasswordSignUpVerification?.({ code: cleanCode });
        setMessage("Account created. Syncing your Side Quest Chess account...");
        resetVerificationState();
        await Promise.resolve(onAccountUpdated());
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Account verification failed.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!cleanIdentifier || password.length < 8) {
      setMessage(null);
      setError("Enter an email or username and a password of at least 8 characters.");
      return;
    }

    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      if (mode === "sign-in") {
        const result = await authBridge.startPasswordSignIn?.({ identifier: cleanIdentifier, password });
        if (result?.status === "needs_second_factor") {
          setPendingSignInSecondFactor(true);
          setVerificationCode("");
          setMessage("Enter the verification code Clerk sent to the account email.");
          return;
        }
        setMessage("Signed in. Syncing your Side Quest Chess account...");
        await Promise.resolve(onAccountUpdated());
      } else {
        const result = await authBridge.startPasswordSignUp?.({ identifier: cleanIdentifier, password });
        if (result?.status === "verification_required") {
          setPendingVerificationIdentifier(result.identifier);
          setVerificationCode("");
          setMessage(`Check ${result.identifier} for the verification code, then enter it here.`);
          return;
        }
        setMessage("Account created. Syncing your Side Quest Chess account...");
        await Promise.resolve(onAccountUpdated());
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Password authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.passwordAuthPanel} accessibilityLabel="Username and password sign in">
      <View style={styles.passwordAuthModeRow} accessibilityRole="radiogroup" accessibilityLabel="Password account mode">
        <Pressable accessibilityRole="radio" accessibilityLabel="Password account mode: Sign in" accessibilityState={{ checked: mode === "sign-in" || mode === "reset", disabled: busy }} disabled={busy} style={[styles.passwordAuthModeButton, (mode === "sign-in" || mode === "reset") && styles.passwordAuthModeButtonActive, busy && compactStyles.disabledAction]} onPress={() => choosePasswordMode("sign-in")}>
          <Text style={[styles.passwordAuthModeText, (mode === "sign-in" || mode === "reset") && styles.passwordAuthModeTextActive]}>Sign in</Text>
        </Pressable>
        <Pressable accessibilityRole="radio" accessibilityLabel="Password account mode: Create account" accessibilityState={{ checked: mode === "sign-up", disabled: busy }} disabled={busy} style={[styles.passwordAuthModeButton, mode === "sign-up" && styles.passwordAuthModeButtonActive, busy && compactStyles.disabledAction]} onPress={() => choosePasswordMode("sign-up")}>
          <Text style={[styles.passwordAuthModeText, mode === "sign-up" && styles.passwordAuthModeTextActive]}>Create</Text>
        </Pressable>
      </View>
      <View style={styles.inputStack}>
        <Text style={styles.inputLabel}>{mode === "reset" ? "Account email address" : "Email or username"}</Text>
        <TextInput {...passwordAuthFieldSemantics.identifier} value={identifier} placeholder="you@example.com" placeholderTextColor="rgba(255,247,232,.42)" autoCapitalize="none" autoCorrect={false} editable={!busy && !waitingForVerification && !waitingForSignInSecondFactor && !waitingForResetCode} keyboardType="email-address" style={styles.textInput} onChangeText={changeIdentifier} />
      </View>
      {(mode !== "reset" || resetCodeVerified) && !waitingForSignInSecondFactor ? (
        <View style={styles.inputStack}>
          <Text style={styles.inputLabel}>{mode === "reset" ? "New password" : "Password"}</Text>
          <TextInput {...passwordAuthFieldSemantics.password} value={password} placeholder="At least 8 characters" placeholderTextColor="rgba(255,247,232,.42)" autoCapitalize="none" autoCorrect={false} editable={!busy && !waitingForVerification} secureTextEntry style={styles.textInput} onChangeText={changePassword} />
        </View>
      ) : null}
      {waitingForVerification || waitingForSignInSecondFactor || (waitingForResetCode && !resetCodeVerified) ? (
        <View style={styles.inputStack}>
          <Text style={styles.inputLabel}>Verification code</Text>
          <TextInput {...passwordAuthFieldSemantics.verificationCode} value={verificationCode} placeholder="6-digit email code" placeholderTextColor="rgba(255,247,232,.42)" autoCapitalize="none" autoCorrect={false} editable={!busy} keyboardType="number-pad" style={styles.textInput} onChangeText={changeVerificationCode} />
        </View>
      ) : null}
      <Pressable accessibilityRole="button" accessibilityLabel={submitLabel} accessibilityState={{ disabled: busy || (mode === "reset" ? !passwordResetAvailable : !passwordAuthAvailable) }} style={[styles.secondaryButtonWide, (busy || (mode === "reset" ? !passwordResetAvailable : !passwordAuthAvailable)) && compactStyles.disabledAction]} disabled={busy || (mode === "reset" ? !passwordResetAvailable : !passwordAuthAvailable)} onPress={() => void submitPasswordAuth()}>
        <Text style={styles.secondaryButtonText}>{busy ? "Working..." : submitLabel}</Text>
      </Pressable>
      {mode === "sign-in" ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Forgot password?" accessibilityState={{ disabled: busy }} disabled={busy} style={busy ? compactStyles.disabledAction : undefined} onPress={() => choosePasswordMode("reset")}>
          <Text style={styles.microcopy}>Forgot password?</Text>
        </Pressable>
      ) : null}
      <Text style={styles.microcopy}>{waitingForSignInSecondFactor ? "Enter the one-time code sent to the account email. This keeps the account’s second factor enabled." : mode === "sign-in" ? "Use this if your Side Quest Chess account has a password." : mode === "reset" ? !waitingForResetCode ? "We’ll email a one-time code to the account address." : resetCodeVerified ? "Choose a new password. Other authenticated sessions will be signed out." : "Enter the one-time code from the account email." : waitingForVerification ? "Clerk needs this email check before Side Quest Chess can sync the new account." : "Use email for the smoothest setup; username depends on the Clerk auth settings."}</Text>
      {message ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.successCopy}>{message}</Text> : null}
      {error ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.errorCopy}>{error}</Text> : null}
    </View>
  );
}

function MobileAccountStatesCard({ authBridge, account }: { authBridge: MobileAuthBridge; account: MobileAccountResponse | null }) {
  const authenticated = isAuthenticatedAccount(account);
  const backendAccepted = authenticated ? "Progress sync is active" : authBridge.isSignedIn ? "Tap Sync account to refresh your profile" : "Sign in to save progress";

  return (
    <View style={styles.stateBoardCard}>
      <Text style={styles.eyebrow}>Account sync</Text>
      <Text style={styles.stateBoardTitle}>Your progress stays connected.</Text>
      <Text style={styles.stateBoardBody}>Side Quest Chess keeps browsing available and syncs progress after sign-in.</Text>
      <View style={styles.stateTimeline}>
        <FlowStep done title="Browse quests" body="Quest goals, rewards, and Coat of Arms previews are available before sign-in." />
        <FlowStep done={authBridge.configured} title="Account sign-in" body={authBridge.configured ? "Sign in to save progress and proof." : "Sign-in is temporarily unavailable."} />
        <FlowStep done={authenticated} title="Progress sync" body={backendAccepted} />
      </View>
    </View>
  );
}

function BigScore({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.bigScore}>
      <Text style={styles.bigScoreValue}>{value}</Text>
      <Text style={styles.bigScoreLabel}>{label}</Text>
    </View>
  );
}

function FlowStep({ title, body, done = false }: { title: string; body: string; done?: boolean }) {
  return (
    <View style={[styles.flowStep, done && styles.flowStepDone]}>
      <Text style={styles.flowCheck}>{done ? "✓" : "○"}</Text>
      <View style={styles.flowCopy}>
        <Text style={styles.flowTitle}>{title}</Text>
        <Text style={styles.flowBody}>{body}</Text>
      </View>
    </View>
  );
}


function getDevTrackerPreviewAccount(account: MobileAccountResponse | null, bootstrap: MobileBootstrap): MobileAccountResponse | null {
  if (!shouldUseDevTrackerPreview({ isDev: __DEV__, authenticated: isAuthenticatedAccount(account) })) return account;

  const active = bootstrap.challenges.find((challenge) => challenge.id === "queen-never-heard-of-her") ?? bootstrap.challenges[0] ?? null;
  const completed = bootstrap.challenges.filter((challenge) => challenge.id !== active?.id).slice(0, 2);

  return {
    apiVersion: 1,
    authenticated: true,
    generatedAt: new Date().toISOString(),
    profile: {
      displayName: "Preview Player",
      bio: "Development preview account",
      imageUrl: null,
      email: null,
      lastSignInAt: new Date().toISOString(),
    },
    chessAccounts: {
      lichessUsername: "preview_player",
      chessComUsername: "preview_player",
      hasAny: true,
    },
    progress: {
      completedChallengeIds: completed.map((challenge) => challenge.id),
      totalCompletedChallenges: completed.length,
      totalRewardPoints: completed.reduce((sum, challenge) => sum + challenge.reward, 0),
      proofReceiptCount: completed.length,
    },
    activeQuest: active
      ? {
          id: active.id,
          title: active.title,
          status: "active",
          startedAt: new Date().toISOString(),
          verifiedAt: null,
          completed: false,
          banner: "Waiting for latest-game proof",
          href: `/challenges/${active.id}`,
          proofHref: null,
          badgeImageUrl: getSafeBadgeIdentity(active).imageUrl,
        }
      : null,
    activeGroupQuests: [
      {
        id: "review-room",
        title: "Friday Night Bad Ideas",
        status: "Live",
        copy: "2 players · 2d left · #2",
        href: "/groupquests/review-room",
        playersLabel: "2 players",
        timeLeftLabel: "2d left",
        positionLabel: "#2",
        progressLabel: "",
        verifiedLabel: "2 / 4",
        questTitles: ["Queen? Never Heard of Her", "Knightmare Mode", "Rookless Rampage", "One Bishop to Rule Them All"],
        completedQuestTitles: ["Queen? Never Heard of Her", "Knightmare Mode"],
        ruleRows: [
          { label: "Games allowed", value: "Lichess or Chess.com" },
          { label: "Variant", value: "Standard chess only" },
          { label: "Proof", value: "Fresh public games inside this window" },
          { label: "Winner", value: "First to complete all included Side Quests wins. If nobody finishes, best completion progress at the deadline wins." },
        ],
        leaderboardRows: [
          { rank: "#1", name: "Jordan", provider: "lichess · jordan_preview", progress: "3/4", verified: "3/4 verified", note: "Joined this Multiplayer Side Quest" },
          { rank: "#2", name: "Preview Player", provider: "lichess · preview_player", progress: "2/4", verified: "2/4 verified", note: "You" },
        ],
      },
    ],
    officialPublicGroupQuests: [
      {
        id: "official-preview-knights",
        title: "First Blood: Knights Before Coffee",
        status: "Join",
        copy: "8 players · 18h left",
        href: "/groupquests/official-preview-knights",
        playersLabel: "8 players",
        timeLeftLabel: "18h left",
        joinState: "Join",
        questTitles: ["Knights Before Coffee", "Early King Walk"],
        ruleRows: [
          { label: "Games allowed", value: "Lichess or Chess.com" },
          { label: "Variant", value: "Standard chess only" },
          { label: "Proof", value: "Fresh public games inside this window" },
          { label: "Winner", value: "Best completion progress when time expires." },
        ],
        leaderboardRows: [
          { rank: "#1", name: "Mira", provider: "lichess · miragambit", progress: "1/2", verified: "1/2 verified", note: "Joined this Multiplayer Side Quest" },
          { rank: "#2", name: "Jon", provider: "chess.com · jonforks", progress: "0/2", verified: "0/2 verified", note: "Joined this Multiplayer Side Quest" },
        ],
      },
      {
        id: "official-preview-no-castle",
        title: "No Castle Club Night",
        status: "Joined",
        copy: "14 players · 2d left · #4",
        href: "/groupquests/official-preview-no-castle?accepted=1",
        playersLabel: "14 players",
        timeLeftLabel: "2d left",
        positionLabel: "#4",
        joinState: "Joined",
        progressLabel: "",
        verifiedLabel: "1 / 2",
        questTitles: ["No Castle Club", "Early King Walk"],
        completedQuestTitles: ["Early King Walk"],
        ruleRows: [
          { label: "Games allowed", value: "Lichess or Chess.com" },
          { label: "Variant", value: "Standard chess only" },
          { label: "Proof", value: "Fresh public games inside this window" },
          { label: "Winner", value: "Best completion progress when time expires." },
        ],
        leaderboardRows: [
          { rank: "#1", name: "Greta", provider: "lichess · gretafork", progress: "2/2", verified: "2/2 verified", note: "Joined this Multiplayer Side Quest" },
          { rank: "#4", name: "Preview Player", provider: "lichess · preview_player", progress: "1/2", verified: "1/2 verified", note: "You" },
        ],
      },
      {
        id: "official-preview-queenless",
        title: "Queenless Cup",
        status: "Join",
        copy: "5 players · 4d left",
        href: "/groupquests/official-preview-queenless",
        playersLabel: "5 players",
        timeLeftLabel: "4d left",
        joinState: "Join",
        questTitles: ["Queen? Never Heard of Her", "The Blunder Gambit"],
        ruleRows: [
          { label: "Games allowed", value: "Lichess or Chess.com" },
          { label: "Variant", value: "Standard chess only" },
          { label: "Proof", value: "Fresh public games inside this window" },
          { label: "Winner", value: "Best completion progress when time expires." },
        ],
        leaderboardRows: [
          { rank: "#1", name: "Nils", provider: "lichess · nilsgremlin", progress: "1/2", verified: "1/2 verified", note: "Joined this Multiplayer Side Quest" },
          { rank: "#2", name: "Sasha", provider: "chess.com · sashaqueenless", progress: "0/2", verified: "0/2 verified", note: "Joined this Multiplayer Side Quest" },
        ],
      },
    ],
    previousOfficialGroupQuests: [
      {
        id: "official-preview-starter-shield-finished",
        title: "Official Weekly Starter Shield",
        official: true,
        status: "Finished",
        copy: "14 players · final",
        href: "/groupquests/official-preview-starter-shield-finished",
        playersLabel: "14 players",
        timeLeftLabel: "Finished",
        questTitles: ["Knights Before Coffee", "Any Game Counts"],
        ruleRows: [
          { label: "Games allowed", value: "Lichess or Chess.com" },
          { label: "Variant", value: "Standard chess only" },
          { label: "Proof", value: "Fresh public games inside the official window" },
          { label: "Winner", value: "Best verified completion progress at the deadline." },
        ],
        leaderboardRows: [
          { rank: "#1", name: "Preview Player", provider: "lichess · preview_player", progress: "2/2", verified: "2/2 verified", note: "Gold" },
          { rank: "#2", name: "Mira", provider: "lichess · miragambit", progress: "2/2", verified: "2/2 verified", note: "Silver" },
          { rank: "#3", name: "Jon", provider: "chess.com · jonforks", progress: "1/2", verified: "1/2 verified", note: "Bronze" },
        ],
      },
      {
        id: "official-preview-royal-route-finished",
        title: "Official Weekly Royal Route",
        official: true,
        status: "Finished",
        copy: "11 players · final",
        href: "/groupquests/official-preview-royal-route-finished",
        playersLabel: "11 players",
        timeLeftLabel: "Finished",
        questTitles: ["No Castle Club", "Early King Walk"],
        ruleRows: [
          { label: "Games allowed", value: "Lichess or Chess.com" },
          { label: "Variant", value: "Standard chess only" },
          { label: "Proof", value: "Fresh public games inside the official window" },
          { label: "Winner", value: "Best verified completion progress at the deadline." },
        ],
        leaderboardRows: [
          { rank: "#1", name: "Greta", provider: "lichess · gretafork", progress: "2/2", verified: "2/2 verified", note: "Gold" },
          { rank: "#2", name: "Preview Player", provider: "lichess · preview_player", progress: "1/2", verified: "1/2 verified", note: "Silver" },
          { rank: "#3", name: "Sasha", provider: "chess.com · sashaqueenless", progress: "1/2", verified: "1/2 verified", note: "Bronze" },
        ],
      },
      {
        id: "official-preview-chaos-ladder-finished",
        title: "Official Weekly Chaos Ladder",
        official: true,
        status: "Finished",
        copy: "9 players · final",
        href: "/groupquests/official-preview-chaos-ladder-finished",
        playersLabel: "9 players",
        timeLeftLabel: "Finished",
        questTitles: ["Queen? Never Heard of Her", "The Blunder Gambit"],
        ruleRows: [
          { label: "Games allowed", value: "Lichess or Chess.com" },
          { label: "Variant", value: "Standard chess only" },
          { label: "Proof", value: "Fresh public games inside the official window" },
          { label: "Winner", value: "Best verified completion progress at the deadline." },
        ],
        leaderboardRows: [
          { rank: "#1", name: "Nils", provider: "lichess · nilsgremlin", progress: "2/2", verified: "2/2 verified", note: "Gold" },
          { rank: "#2", name: "Preview Player", provider: "lichess · preview_player", progress: "1/2", verified: "1/2 verified", note: "Silver" },
          { rank: "#3", name: "Mira", provider: "lichess · miragambit", progress: "1/2", verified: "1/2 verified", note: "Bronze" },
        ],
      },
    ],
    officialGroupQuestWeeks: [
      {
        id: "official-week-preview-2026-06-07",
        label: "Official week · Jun 7",
        rangeLabel: "Jun 7-14, 2026",
        quests: [
          {
            id: "official-preview-week-archive-starter",
            title: "Official Starter Shield",
            official: true,
            status: "Finished",
            copy: "10 players · final",
            href: "/groupquests/official-preview-week-archive-starter",
            playersLabel: "10 players",
            timeLeftLabel: "Finished",
            questTitles: ["Any Game Counts"],
            leaderboardRows: [
              { rank: "#1", name: "Mira", provider: "lichess · miragambit", progress: "1/1", verified: "1/1 verified", note: "Gold" },
              { rank: "#2", name: "Preview Player", provider: "lichess · preview_player", progress: "1/1", verified: "1/1 verified", note: "Silver" },
              { rank: "#3", name: "Jon", provider: "chess.com · jonforks", progress: "1/1", verified: "1/1 verified", note: "Bronze" },
            ],
          },
        ],
      },
      {
        id: "official-week-preview-2026-05-31",
        label: "Official week · May 31",
        rangeLabel: "May 31-Jun 7, 2026",
        quests: [
          {
            id: "official-preview-week-archive-royal",
            title: "Official Royal Route",
            official: true,
            status: "Finished",
            copy: "8 players · final",
            href: "/groupquests/official-preview-week-archive-royal",
            playersLabel: "8 players",
            timeLeftLabel: "Finished",
            questTitles: ["No Castle Club"],
            leaderboardRows: [
              { rank: "#1", name: "Preview Player", provider: "lichess · preview_player", progress: "1/1", verified: "1/1 verified", note: "Gold" },
              { rank: "#2", name: "Sasha", provider: "chess.com · sashaqueenless", progress: "1/1", verified: "1/1 verified", note: "Silver" },
              { rank: "#3", name: "Nils", provider: "lichess · nilsgremlin", progress: "0/1", verified: "0/1 verified", note: "Bronze" },
            ],
          },
        ],
      },
    ],
    completedQuests: completed.map((challenge) => ({
      id: challenge.id,
      title: challenge.title,
      reward: challenge.reward,
      badgeName: getSafeBadgeIdentity(challenge).name,
      completedAt: new Date().toISOString(),
      href: `/challenges/${challenge.id}`,
      proofHref: `/proof/preview-${challenge.id}`,
      badgeImageUrl: getSafeBadgeIdentity(challenge).imageUrl,
    })),
    multiplayerTrophies: [
      {
        id: "review-room-gold",
        title: "Friday Night Bad Ideas",
        placement: "Gold",
        rankLabel: "1st place",
        completedAt: new Date().toISOString(),
        href: "/groupquests/review-room?accepted=1",
      },
    ],
    latestReceipt: null,
  };
}


function coerceAccountResponse(value: void | MobileAccountResponse | null): MobileAccountResponse | null {
  return value && typeof value === "object" && "authenticated" in value ? value : null;
}

function isAuthenticatedAccount(account: MobileAccountResponse | null): account is MobileAccountState {
  return Boolean(account?.authenticated);
}

function getChallengeCoatImageSource(challenge: MobileChallenge): ImageSourcePropType {
  if (MOBILE_BADGES_WITH_BAKED_BACKING.has(challenge.id)) return SQC_COAT_OF_ARMS_ASSET;
  const imageUrl = getSafeBadgeIdentity(challenge).imageUrl ?? CHALLENGE_COAT_IMAGE_PATHS[challenge.id] ?? null;
  if (imageUrl?.includes("/badges/custom/")) return getCustomQuestImageSource(imageUrl);
  return CHALLENGE_COAT_IMAGE_ASSETS[challenge.id] ?? { uri: getChallengeCoatImageUrl(challenge) ?? absoluteAssetUrl("/badges/v6/proof-loop-test-badge.png") };
}

function getChallengeCoatImageUrl(challenge: MobileChallenge) {
  const imageUrl = getSafeBadgeIdentity(challenge).imageUrl ?? CHALLENGE_COAT_IMAGE_PATHS[challenge.id];
  return imageUrl ? absoluteAssetUrl(imageUrl) : null;
}

function absoluteAssetUrl(url: string) {
  if (url.startsWith("http")) return url;
  return buildMobileUrl(url);
}

function formatComingSoonDate(value: string) {
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(date);
}

function showNativeOnlyNotice(message: string) {
  Alert.alert("Staying in the app", message);
}

function openProofReceipt(_proofHref: string | null) {
  Alert.alert("Proof details", "This result is confirmed and stored in the app. Native proof-detail screens are used instead of opening an external page.");
}

const colors = {
  bg: "#060507",
  paper: "#fff7e8",
  muted: "#c7bda9",
  gold: "#f5c86a",
  green: "#60f0af",
  red: "#ff7a66",
  panel: "rgba(255,247,232,.08)",
  panelStrong: "rgba(255,247,232,.12)",
  stroke: "rgba(255,247,232,.14)",
};

function colorWithAlpha(value: string | undefined, alpha: number): string {
  if (!value) return `rgba(245,200,106,${alpha})`;

  const hex = value.trim().match(/^#?([0-9a-f]{6})$/i);
  if (hex) {
    const numeric = Number.parseInt(hex[1], 16);
    const red = (numeric >> 16) & 255;
    const green = (numeric >> 8) & 255;
    const blue = numeric & 255;
    return `rgba(${red},${green},${blue},${alpha})`;
  }

  const rgba = value.trim().match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (rgba) return `rgba(${rgba[1]},${rgba[2]},${rgba[3]},${alpha})`;

  return value;
}

const compactStyles = StyleSheet.create({

  celebrationBackdrop: { flex: 1, alignItems: "center", justifyContent: "center", padding: 18, backgroundColor: "rgba(3,2,4,.88)" },
  celebrationGlow: { position: "absolute", width: 420, height: 420, borderRadius: 210, opacity: .95 },
  celebrationCard: { width: "100%", maxWidth: 430, borderRadius: 32, borderWidth: 1, borderColor: "rgba(245,200,106,.34)", backgroundColor: "rgba(10,8,11,.96)", padding: 20, alignItems: "center", gap: 8, overflow: "hidden" },
  celebrationKicker: { color: colors.gold, fontSize: 11, lineHeight: 14, fontWeight: "900", letterSpacing: 1.1, textTransform: "uppercase" },
  celebrationHeadline: { color: colors.paper, fontSize: 27, lineHeight: 31, fontWeight: "900", letterSpacing: -.65, textAlign: "center" },
  celebrationSubline: { color: colors.muted, fontSize: 14, lineHeight: 19, fontWeight: "800", textAlign: "center" },
  celebrationCoatFrame: { width: 218, height: 198, alignItems: "center", justifyContent: "center", marginTop: 8, marginBottom: 2 },
  celebrationCoatGlow: { position: "absolute", width: 218, height: 190, opacity: .92 },
  celebrationCoat: { width: 154, height: 154, zIndex: 2 },
  celebrationSeal: { position: "absolute", width: 86, height: 86, right: 18, bottom: 10, zIndex: 4, transform: [{ rotate: "-10deg" }] },
  celebrationParticles: { position: "absolute", width: 230, height: 200, zIndex: 3 },
  celebrationParticle: { position: "absolute", fontSize: 26, fontWeight: "900", textShadowColor: "rgba(245,200,106,.22)", textShadowRadius: 12 },
  celebrationTitle: { color: colors.paper, fontSize: 20, lineHeight: 24, fontWeight: "900", letterSpacing: -.35, textAlign: "center" },
  celebrationBadge: { color: colors.gold, fontSize: 13, lineHeight: 17, fontWeight: "900", textAlign: "center" },
  celebrationFlavor: { color: colors.paper, opacity: .84, fontSize: 13, lineHeight: 18, fontWeight: "700", textAlign: "center", paddingHorizontal: 6 },
  celebrationMeta: { color: colors.green, fontSize: 12, lineHeight: 16, fontWeight: "800", textAlign: "center" },
  celebrationCloseButton: { position: "absolute", top: 12, right: 12, width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,247,232,.10)" },
  stack: { gap: 8 },
  freshShell: { gap: 12 },
  homeDashboardColumns: { gap: 12 },
  homeDashboardColumnsWide: { flexDirection: "row", alignItems: "flex-start", gap: TODAY_DASHBOARD_PANE_GAP, alignSelf: "center", width: "100%", maxWidth: TODAY_DASHBOARD_MAX_WIDTH },
  homeDashboardPane: { gap: 12, minWidth: 0 },
  homeDashboardPaneWide: { flex: 1, minWidth: 0 },
  // Both panels retain their floating coat/seal art. Align the initial card tops.
  homeDashboardSecondaryWide: { paddingTop: 62 },
  homeGuestColumnsWide: { paddingHorizontal: 0 },
  homeGuestPane: { alignItems: "center", gap: 10, minWidth: 0 },
  homeGuestActionsWide: { padding: 12, borderRadius: 20, backgroundColor: "rgba(255,247,232,.064)", borderWidth: 1, borderColor: "rgba(255,247,232,.14)" },
  freshHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingHorizontal: 2, paddingTop: 0 },
  freshHeaderMenuAligned: { height: 40, marginTop: -46, marginBottom: 6, justifyContent: "center", position: "relative" },
  freshHeaderCentered: { flexDirection: "column", justifyContent: "center", gap: 6, paddingHorizontal: 12 },
  centerText: { textAlign: "center" },
  identityBlock: { position: "absolute", left: 58, right: 58, top: 0, minWidth: 0, height: 40, alignItems: "center", justifyContent: "center", gap: 3 },
  freshTitle: { color: colors.paper, fontSize: 24, lineHeight: 28, fontWeight: "900", letterSpacing: -.65 },
  freshSubtle: { color: colors.muted, fontSize: 12, fontWeight: "800", marginTop: 2 },
  identityLine: { alignItems: "center", gap: 4, minWidth: 0, maxWidth: "100%" },
  identityName: { color: colors.paper, fontSize: 17, lineHeight: 21, fontWeight: "900", letterSpacing: -.25, textAlign: "center" },
  identityAccountsLine: { flexDirection: "row", alignItems: "center", justifyContent: "center", flexWrap: "wrap", columnGap: 7, rowGap: 3 },
  identityAccount: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, maxWidth: "48%", flexShrink: 1, minWidth: 0 },
  identityPlatform: { overflow: "hidden", paddingHorizontal: 5, paddingVertical: 1, borderRadius: 5, fontSize: 8, lineHeight: 11, fontWeight: "900", textTransform: "uppercase", letterSpacing: .25 },
  identityPlatformLichess: { color: colors.green, backgroundColor: "rgba(96,240,175,.1)", borderWidth: 1, borderColor: "rgba(96,240,175,.18)" },
  identityPlatformChessCom: { color: "#76a9ff", backgroundColor: "rgba(118,169,255,.1)", borderWidth: 1, borderColor: "rgba(118,169,255,.18)" },
  identityUsername: { color: colors.paper, fontSize: 12, lineHeight: 15, fontWeight: "900", flexShrink: 1, minWidth: 0 },
  accountDot: { position: "absolute", right: 2, top: 3, width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: "rgba(245,200,106,.16)", borderWidth: 1, borderColor: "rgba(245,200,106,.24)" },
  accountAvatarImage: { width: "100%", height: "100%", borderRadius: 20 },
  accountDotText: { color: colors.gold, fontSize: 16, fontWeight: "900" },
  globalMenuLayer: { position: "absolute", left: 16, zIndex: 120, elevation: 24 },
  globalMenuButton: { shadowColor: "#000", shadowOpacity: .18, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
  homeMenuButton: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(6,5,7,.58)", borderWidth: 1, borderColor: "rgba(255,247,232,.16)" },
  homeMenuButtonActive: { backgroundColor: "rgba(245,200,106,.18)", borderColor: "rgba(245,200,106,.28)" },
  homeMenuSpacer: { width: 40, height: 40 },
  homeMenuOverlay: { flex: 1, backgroundColor: "rgba(14,10,7,.018)", justifyContent: "flex-start", alignItems: "stretch", paddingTop: 112, paddingHorizontal: 18 },
  globalMenuOverlay: { paddingHorizontal: 16 },
  homeMenuBackdrop: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 0, elevation: 0 },
  homeMenuPanel: { alignSelf: "flex-start", width: 232, marginLeft: 2, gap: 2, paddingVertical: 4, paddingHorizontal: 4, borderRadius: 13, backgroundColor: "rgba(78,54,33,.93)", borderWidth: 1, borderColor: "rgba(245,200,106,.16)", shadowColor: "#000", shadowOpacity: .10, shadowRadius: 7, shadowOffset: { width: 0, height: 5 }, zIndex: 2, elevation: 8 },
  homeMenuItems: { gap: 2 },
  homeMenuItem: { minHeight: 30, flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 9, backgroundColor: "transparent" },
  homeMenuItemActive: { backgroundColor: "rgba(245,200,106,.14)" },
  homeMenuItemText: { flex: 1, color: colors.paper, fontSize: 11.5, lineHeight: 15, fontWeight: "900" },
  readinessRow: { flexDirection: "row", gap: 8 },
  readinessChip: { flex: 1, gap: 1, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 14, backgroundColor: "rgba(96,240,175,.1)", borderWidth: 1, borderColor: "rgba(96,240,175,.22)" },
  readinessChipMissing: { backgroundColor: "rgba(245,200,106,.12)", borderColor: "rgba(245,200,106,.22)" },
  readinessLabel: { color: colors.muted, fontSize: 10, fontWeight: "900", textTransform: "uppercase", letterSpacing: .7 },
  readinessValue: { color: colors.paper, fontSize: 13, fontWeight: "900" },
  blockerPanel: { gap: 4, padding: 12, borderRadius: 18, backgroundColor: "rgba(255,122,102,.12)", borderWidth: 1, borderColor: "rgba(255,122,102,.28)" },
  blockerTitle: { color: colors.paper, fontSize: 15, fontWeight: "900" },
  blockerCopy: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  freshPanel: { gap: 10, padding: 12, borderRadius: 20, backgroundColor: "rgba(255,255,255,.075)", borderWidth: 1, borderColor: "rgba(255,255,255,.12)" },
  activeSoloPill: { alignSelf: "center", alignItems: "center", justifyContent: "center", paddingVertical: 5, paddingHorizontal: 10, borderRadius: 999, backgroundColor: "rgba(245,200,106,.10)", borderWidth: 1, borderColor: "rgba(245,200,106,.24)", marginTop: 0, marginBottom: 1 },
  activeSoloPillText: { color: colors.gold, fontSize: 10, lineHeight: 12, fontWeight: "900", textTransform: "uppercase", letterSpacing: 1 },
  activeSoloSection: { position: "relative", gap: 8, marginTop: 132, padding: 13, paddingTop: 24, borderRadius: 24, backgroundColor: "rgba(255,247,232,.078)", borderWidth: 1, borderColor: "rgba(245,200,106,.22)" },
  activeMultiplayerSection: { position: "relative", gap: 8, marginTop: 70, padding: 13, paddingTop: 24, borderRadius: 24, backgroundColor: "rgba(255,247,232,.064)", borderWidth: 1, borderColor: "rgba(255,247,232,.14)" },
  activeMultiplayerSummary: { gap: 10, alignItems: "center" },
  multiplayerHeroMarker: { position: "absolute", top: -116, alignSelf: "center", width: 112, height: 112, alignItems: "center", justifyContent: "center", overflow: "visible", zIndex: 7 },
  multiplayerHeroGlow: { position: "absolute", width: 142, height: 152, opacity: .9, transform: [{ translateY: 4 }] },
  multiplayerHeroSeal: { width: 100, height: 100 },
  activeMultiplayerList: { overflow: "hidden", borderRadius: 18, backgroundColor: "rgba(13,11,14,.78)", borderWidth: 1, borderColor: "rgba(255,255,255,.09)" },
  trophyCabinetSection: { position: "relative", gap: 8, marginTop: 100, padding: 13, paddingTop: 24, borderRadius: 24, backgroundColor: "rgba(255,247,232,.064)", borderWidth: 1, borderColor: "rgba(245,200,106,.18)" },
  trophyHeroMarker: { position: "absolute", top: -118, alignSelf: "center", width: 126, height: 126, alignItems: "center", justifyContent: "center", overflow: "visible", zIndex: 7 },
  trophyHeroGlow: { position: "absolute", width: 156, height: 166, opacity: .92, transform: [{ translateY: 5 }] },
  trophyHeroCoat: { width: 112, height: 126 },
  activeSoloRefreshRow: { position: "absolute", top: 8, right: 8, zIndex: 8, flexDirection: "row", justifyContent: "flex-end" },
  activeSoloSummary: { gap: 10, alignItems: "center" },
  freshPanelCentered: { gap: 10, alignItems: "center", paddingHorizontal: 12 }, 
  freshGuestCoatWrap: { alignItems: "center", justifyContent: "center", paddingVertical: 4, overflow: "visible" },
  freshGuestCoatGlow: { position: "absolute", width: 166, height: 176, opacity: .92, transform: [{ translateY: 5 }] },
  freshGuestCoat: { width: 132, height: 148 },
  guestBrowseActions: { flexDirection: "row", justifyContent: "center", gap: 10, marginTop: 14, marginBottom: 10, flexWrap: "wrap" },
  emptyQuestPanel: { gap: 12, padding: 13, borderRadius: 24, backgroundColor: "rgba(255,247,232,.078)", borderWidth: 1, borderColor: "rgba(245,200,106,.22)" },
  emptyQuestHeroRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  emptyQuestCoatWrap: { width: 86, height: 86, alignItems: "center", justifyContent: "center", overflow: "visible" },
  emptyQuestCoatGlow: { position: "absolute", width: 104, height: 108, opacity: .9, transform: [{ translateY: 3 }] },
  emptyQuestCoat: { width: 82, height: 82 },
  emptyMultiplayerPanel: { gap: 12, padding: 13, borderRadius: 24, backgroundColor: "rgba(255,247,232,.072)", borderWidth: 1, borderColor: "rgba(255,247,232,.14)" },
  emptyMultiplayerSeal: { width: 52, height: 52, borderRadius: 26 },
  emptyMultiplayerActions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 8 },
  emptyMultiplayerCreateButton: { alignSelf: "center" },
  panelHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  headerIconButton: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(245,200,106,.1)", borderWidth: 1, borderColor: "rgba(245,200,106,.24)" },
  currentStatusRow: { flexDirection: "row", justifyContent: "flex-end" },
  freshSectionTitle: { color: colors.paper, fontSize: 15, fontWeight: "900", letterSpacing: -.15 },
  freshBody: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  currentQuestRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  currentQuestHero: { alignItems: "center", justifyContent: "center", gap: 2, paddingTop: 0, paddingBottom: 0 },
  coatHeroMarker: { position: "absolute", top: -152, alignSelf: "center", width: 151, height: 151, alignItems: "center", justifyContent: "center", overflow: "visible", zIndex: 7 },
  coatHeroGlowImage: { position: "absolute", width: 170, height: 170, opacity: .62, transform: [{ translateY: 3 }] },
  coatHeroImage: { width: 139, height: 152 },
  coatHeroSeal: { position: "absolute", width: 42, height: 42, right: 6, bottom: 4, zIndex: 4, transform: [{ rotate: "-10deg" }] },
  currentQuestHeroTitle: { maxWidth: 286, color: colors.paper, fontSize: 20, lineHeight: 23, fontWeight: "900", letterSpacing: -.55, textAlign: "center", marginTop: 0 },
  coatMarker: { width: 62, height: 70, alignItems: "center", justifyContent: "center", overflow: "visible" },
  coatMarkerSoftGlow: { position: "absolute", width: 80, height: 88, opacity: .9, transform: [{ translateY: 4 }] },
  coatMarkerGlowImage: { position: "absolute", width: 78, height: 88, opacity: .74, transform: [{ translateY: 4 }] },
  coatMarkerImage: { width: 56, height: 64 },
  coatMarkerSeal: { position: "absolute", width: 32, height: 32, right: -4, bottom: -3, zIndex: 4, transform: [{ rotate: "-10deg" }] },
  currentQuestText: { flex: 1, minWidth: 0, gap: 3 },
  currentQuestTitle: { color: colors.paper, fontSize: 19, lineHeight: 22, fontWeight: "900", letterSpacing: -.35 },
  currentQuestMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  currentQuestMetaStrong: { color: colors.gold, fontWeight: "900" },
  currentQuestMetaDanger: { color: "#ff6f6f", fontWeight: "900" },
  currentQuestMetaGood: { color: "#60f0af", fontWeight: "900" },
  currentQuestSupport: { color: colors.paper, opacity: .82, fontSize: 12, lineHeight: 15, fontWeight: "800" },
  currentQuestMetaStack: { gap: 4, paddingTop: 1 },
  proofCheckMetaRow: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", maxWidth: "100%" },
  proofCheckMetaText: { flexShrink: 1 },
  actionRowTight: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 8 },
  primaryAction: { alignSelf: "flex-start", alignItems: "center", justifyContent: "center", paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.gold },
  primaryActionCentered: { alignSelf: "center" },
  primaryActionText: { backgroundColor: "transparent", color: "#111", fontSize: 13, fontWeight: "900" },
  activeSoloActions: { gap: 7, paddingTop: 2 },
  soloPrimaryAction: { width: "100%", alignItems: "center", justifyContent: "center", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.gold },
  soloSecondaryAction: { width: "100%", alignItems: "center", justifyContent: "center", paddingVertical: 9, paddingHorizontal: 12, borderRadius: 14, backgroundColor: "rgba(255,255,255,.045)", borderWidth: 1, borderColor: "rgba(255,247,232,.11)" },
  soloSecondaryActionText: { color: "rgba(255,247,232,.86)", fontSize: 12, fontWeight: "900" },
  refreshAction: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.gold },
  secondaryAction: { alignSelf: "flex-start", alignItems: "center", justifyContent: "center", paddingVertical: 9, paddingHorizontal: 13, borderRadius: 999, backgroundColor: "rgba(255,255,255,.08)", borderWidth: 1, borderColor: "rgba(255,255,255,.13)" },
  secondaryActionText: { backgroundColor: "transparent", color: colors.paper, fontSize: 13, fontWeight: "900" },
  appSection: { gap: 6 },
  sectionAction: { color: "rgba(245,200,106,.78)", fontSize: 12, fontWeight: "900" },
  appRows: { overflow: "hidden", borderRadius: 18, backgroundColor: "rgba(13,11,14,.78)", borderWidth: 1, borderColor: "rgba(255,255,255,.09)" },
  officialResultsStack: { gap: 9 },
  officialResultCard: { gap: 9, padding: 10, borderRadius: 18, borderWidth: 1, borderColor: "rgba(245,200,106,.2)", backgroundColor: "rgba(13,11,14,.62)" },
  officialResultHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  officialResultHeaderCopy: { flex: 1, minWidth: 0, gap: 2 },
  officialResultTitle: { color: colors.paper, fontSize: 15, lineHeight: 19, fontWeight: "900" },
  officialResultMeta: { color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: "700" },
  officialPodiumList: { gap: 6 },
  officialPodiumRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 8, paddingVertical: 7, borderRadius: 14, backgroundColor: "rgba(255,247,232,.045)", borderWidth: 1, borderColor: "rgba(255,247,232,.08)" },
  officialPodiumSeal: { width: 28, height: 28 },
  officialPodiumCopy: { flex: 1, minWidth: 0, gap: 1 },
  officialPodiumName: { color: colors.paper, fontSize: 13, fontWeight: "900" },
  officialPodiumMeta: { color: "rgba(199,189,169,.78)", fontSize: 11, fontWeight: "700" },
  homeFeatureCard: { minHeight: 90, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 13, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,.065)", backgroundColor: "rgba(245,200,106,.032)" },
  homeFeatureImageFrame: { width: 58, height: 62, alignItems: "center", justifyContent: "center", overflow: "visible" },
  homeFeatureGlowImage: { position: "absolute", width: 74, height: 82, opacity: .54, transform: [{ translateY: 3 }] },
  homeFeatureCoatImage: { width: 51, height: 58 },
  homeFeatureSealImage: { width: 52, height: 52, borderRadius: 26 },
  homeFeatureCopy: { flex: 1, minWidth: 0, gap: 3 },
  homeFeatureEyebrow: { color: colors.gold, fontSize: 10, lineHeight: 13, fontWeight: "900", textTransform: "uppercase", letterSpacing: .7 },
  homeFeatureTitle: { color: colors.paper, fontSize: 15, lineHeight: 19, fontWeight: "900", letterSpacing: -.25 },
  homeFeatureBody: { color: "rgba(199,189,169,.82)", fontSize: 12, lineHeight: 16, fontWeight: "700" },
  homeFeatureMetaRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, paddingTop: 2 },
  homeFeatureMeta: { overflow: "hidden", color: "rgba(255,247,232,.82)", fontSize: 9, lineHeight: 12, fontWeight: "900", textTransform: "uppercase", letterSpacing: .42, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 999, backgroundColor: "rgba(255,247,232,.065)", borderWidth: 1, borderColor: "rgba(255,247,232,.1)" },
  appRow: { minHeight: 54, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,.065)" },
  catalogRowSelected: { backgroundColor: "rgba(245,200,106,.13)", borderLeftWidth: 3, borderLeftColor: colors.gold, paddingLeft: 9 },
  catalogSplit: { flexDirection: "row", alignItems: "flex-start", gap: QUEST_CATALOG_PANE_GAP },
  catalogListColumn: { flexGrow: 0, flexShrink: 0, minWidth: 0 },
  catalogListHidden: { display: "none" },
  catalogPreviewColumn: { flexGrow: 0, flexShrink: 0, minWidth: 0 },
  catalogPreviewCompact: { gap: 8, minWidth: 0 },
  catalogPreviewCard: { gap: 12, padding: 14, borderRadius: 20, backgroundColor: colors.panel, borderWidth: 1, borderColor: "rgba(245,200,106,.25)" },
  catalogPreviewHero: { gap: 6, alignItems: "center" },
  catalogPreviewCoat: { width: 94, height: 104 },
  catalogPreviewTitle: { color: colors.paper, fontSize: 24, fontWeight: "900", textAlign: "center" },
  catalogPreviewHeading: { color: colors.paper, fontSize: 16, fontWeight: "900" },
  catalogPreviewDescription: { color: colors.paper, fontSize: 14, lineHeight: 20, fontWeight: "700" },
  rowCoatFrame: { width: 32, height: 36, alignItems: "center", justifyContent: "center", overflow: "visible" },
  rowCoatGlowImage: { position: "absolute", width: 44, height: 48, opacity: .62, transform: [{ translateY: 3 }] },
  rowCoatSoftGlow: { position: "absolute", width: 50, height: 54, opacity: .9, transform: [{ translateY: 2 }] },
  rowCoatImage: { width: 30, height: 34 },
  rowCoatImageDim: { opacity: .52 },
  rowSealGlow: { position: "absolute", width: 52, height: 54, opacity: .9, transform: [{ translateY: 2 }] },
  rowSealImage: { width: 30, height: 30, opacity: .9 },
  rowCompletedSealBackdrop: { position: "absolute", width: 22, height: 22, right: -6, bottom: -5, borderRadius: 999, backgroundColor: "#a81717", transform: [{ scaleX: 1.08 }, { scaleY: 1.02 }] },
  rowCompletedSeal: { position: "absolute", width: 18, height: 18, right: -4, bottom: -3 },
  rowStatusSealImage: { width: 35, height: 35, marginLeft: 6 },
  appRowText: { flex: 1, minWidth: 0, gap: 2 },
  appRowTitleLine: { flexDirection: "row", alignItems: "center", gap: 7, minWidth: 0 },
  appRowTitle: { color: colors.paper, fontSize: 14, fontWeight: "800", flexShrink: 1 },
  likePill: { flexShrink: 0, flexDirection: "row", alignItems: "center", gap: 2, paddingHorizontal: 2, paddingVertical: 1, opacity: .72 },
  likePillLiked: { opacity: 1 },
  likePillBusy: { opacity: .42 },
  likePillCount: { color: "rgba(255,247,232,.56)", fontSize: 10, lineHeight: 12, fontWeight: "900" },
  likePillCountLiked: { color: colors.green },
  inlineLikeText: { color: "rgba(255,247,232,.78)", fontWeight: "900", letterSpacing: 0, opacity: .78 },
  inlineLikeTextLiked: { color: colors.green, opacity: 1 },
  appRowMeta: { color: colors.muted, fontSize: 12 },
  sourceBadge: { alignSelf: "flex-start", overflow: "hidden", color: colors.gold, fontSize: 9, lineHeight: 12, fontWeight: "900", textTransform: "uppercase", letterSpacing: .65, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, backgroundColor: "rgba(245,200,106,.12)", borderWidth: 1, borderColor: "rgba(245,200,106,.22)" },
  communitySubTabs: { flexDirection: "row", gap: 8, padding: 4, borderRadius: 18, backgroundColor: "rgba(255,247,232,.055)", borderWidth: 1, borderColor: "rgba(255,247,232,.09)" },
  communitySubTab: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 38, paddingHorizontal: 8, borderRadius: 14, borderWidth: 1, borderColor: "transparent" },
  communitySubTabActive: { backgroundColor: "rgba(96,240,175,.16)", borderColor: "rgba(96,240,175,.3)" },
  communitySubTabText: { backgroundColor: "transparent", color: colors.paper, opacity: .74, fontSize: 12, lineHeight: 15, fontWeight: "900", textAlign: "center" },
  communitySubTabTextActive: { color: colors.green, opacity: 1 },
  communityBrowsePanel: { gap: 8, padding: 10, borderRadius: 18, backgroundColor: "rgba(255,255,255,.045)", borderWidth: 1, borderColor: "rgba(255,255,255,.09)" },
  communitySearchBox: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, borderRadius: 16, backgroundColor: "rgba(0,0,0,.22)", borderWidth: 1, borderColor: "rgba(255,247,232,.12)" },
  communitySearchInput: { flex: 1, minWidth: 0, color: colors.paper, fontSize: 14, lineHeight: 18, fontWeight: "800", paddingVertical: Platform.OS === "ios" ? 10 : 6 },
  communityChipRow: { gap: 7, paddingRight: 4 },
  communityChip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 999, backgroundColor: "rgba(255,247,232,.055)", borderWidth: 1, borderColor: "rgba(255,247,232,.1)" },
  communityChipActive: { backgroundColor: "rgba(96,240,175,.16)", borderColor: "rgba(96,240,175,.34)" },
  communityChipText: { color: "rgba(255,247,232,.68)", fontSize: 11, lineHeight: 14, fontWeight: "900" },
  communityChipTextActive: { color: colors.green },
  communityControlsRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  communityControlsStack: { gap: 8, alignItems: "flex-start" },
  communitySortRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  communitySortLabel: { color: "rgba(255,247,232,.52)", fontSize: 11, lineHeight: 14, fontWeight: "900", textTransform: "uppercase", letterSpacing: .7 },
  communitySortButton: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, backgroundColor: "rgba(255,247,232,.045)", borderWidth: 1, borderColor: "rgba(255,247,232,.08)" },
  communitySortButtonActive: { backgroundColor: "rgba(245,200,106,.14)", borderColor: "rgba(245,200,106,.28)" },
  communitySortText: { color: "rgba(255,247,232,.62)", fontSize: 10, lineHeight: 13, fontWeight: "900" },
  communitySortTextActive: { color: colors.gold },
  communitySortCompact: { flexShrink: 0, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 999, backgroundColor: "rgba(245,200,106,.12)", borderWidth: 1, borderColor: "rgba(245,200,106,.24)" },
  communitySortCompactText: { color: colors.gold, fontSize: 11, lineHeight: 14, fontWeight: "900" },
  communityEmptyPanel: { gap: 5, padding: 12, borderRadius: 18, backgroundColor: "rgba(255,255,255,.055)", borderWidth: 1, borderColor: "rgba(255,255,255,.1)" },
  communityEmptyTitle: { color: colors.paper, fontSize: 14, lineHeight: 18, fontWeight: "900" },
  communityEmptyCopy: { color: colors.muted, fontSize: 12, lineHeight: 17, fontWeight: "700" },
  appRowStatus: { maxWidth: 88, color: "rgba(245,200,106,.86)", fontSize: 10, fontWeight: "900", textAlign: "right", textTransform: "uppercase", overflow: "hidden", paddingHorizontal: 7, paddingVertical: 3, borderRadius: 999, backgroundColor: "rgba(255,247,232,.065)" },
  appRowStatusJoined: { color: colors.green },
  appRowStatusGreen: { backgroundColor: "#60f0af", color: "#111" },
  appRowStatusGold: { backgroundColor: "#f5c86a", color: "#111" },
  appRowStatusOrange: { backgroundColor: "#e87922", color: "#111" },
  appRowStatusDanger: { backgroundColor: "#ff7a66", color: "#111" },
  appRowStatusAbsurd: { backgroundColor: "#08070a", color: "#ff7a66", borderWidth: 1, borderColor: "rgba(255,122,102,.55)" },
  helpSupportRow: { gap: 4, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,.07)" },
  helpSupportThread: { gap: 8, padding: 10, borderRadius: 18, backgroundColor: "rgba(0,0,0,.18)", borderWidth: 1, borderColor: "rgba(255,247,232,.1)" },
  helpSupportMessageBubble: { alignSelf: "flex-end", maxWidth: "92%", gap: 4, paddingHorizontal: 11, paddingVertical: 9, borderRadius: 16, backgroundColor: "rgba(245,200,106,.12)", borderWidth: 1, borderColor: "rgba(245,200,106,.22)" },
  helpSupportAdminBubble: { alignSelf: "flex-start", backgroundColor: "rgba(96,240,175,.1)", borderColor: "rgba(96,240,175,.24)" },
  helpSupportMessageMeta: { color: colors.gold, fontSize: 10, lineHeight: 13, fontWeight: "900", textTransform: "uppercase", letterSpacing: .5 },
  helpSupportBody: { color: colors.muted, fontSize: 12, lineHeight: 17, fontWeight: "700" },
  screenCloseRow: { minHeight: 40, flexDirection: "row", justifyContent: "flex-end", alignItems: "center", marginTop: -36, marginBottom: 14, zIndex: 20 },
  fixedScreenCloseLayer: { position: "absolute", right: 16, width: 40, height: 40, zIndex: 160, elevation: 16 },
  sideQuestListEmblemWrap: { alignItems: "center", justifyContent: "center", paddingTop: 0, paddingBottom: 2, overflow: "visible" },
  sideQuestListEmblemGlow: { position: "absolute", width: 142, height: 154, opacity: .9, transform: [{ translateY: 5 }] },
  sideQuestListEmblem: { width: 112, height: 124 },
  detailScreen: { flex: 1, backgroundColor: colors.bg },
  detailTopBar: { position: "absolute", top: 56, right: 16, zIndex: 50, minHeight: 40, paddingHorizontal: 0, paddingTop: 0, flexDirection: "row", justifyContent: "flex-end", alignItems: "center" },
  detailCloseButton: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(6,5,7,.72)", borderWidth: 1, borderColor: "rgba(255,247,232,.24)", shadowColor: "#000", shadowOpacity: .25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  detailContent: { paddingTop: 72, paddingHorizontal: 16, paddingBottom: 104, gap: 8 },
  detailContentWithBottomSafe: { paddingBottom: 148 },
  detailContentWithCreateFooter: { paddingBottom: 208 },
  detailHero: { alignItems: "center", gap: 5, paddingTop: 0, paddingBottom: 0 },
  completedProofScreen: { gap: 10 },
  trophyProofStack: { gap: 8 },
  completedProofCoatFrame: { width: 124, height: 136, alignItems: "center", justifyContent: "center", overflow: "visible" },
  completedProofSeal: { position: "absolute", right: 6, bottom: 4, width: 44, height: 44 },
  completedProofSealBadge: { marginTop: 10, alignItems: "center", justifyContent: "center", gap: 4 },
  completedProofSealBadgeImage: { width: 72, height: 72 },
  completedProofSealBadgeText: { color: colors.gold, fontSize: 11, fontWeight: "900", textTransform: "uppercase", letterSpacing: 1.1 },
  completedProofKicker: { color: colors.green, fontSize: 11, lineHeight: 14, fontWeight: "900", textAlign: "center", textTransform: "uppercase", letterSpacing: .8 },
  completedProofBadgeName: { color: colors.paper, opacity: .88, fontSize: 12, lineHeight: 16, fontWeight: "900", textAlign: "center" },
  proofScrollCard: { gap: 6, paddingVertical: 14, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: "rgba(245,200,106,.18)", backgroundColor: "rgba(32,19,12,.74)", shadowColor: "#000", shadowOpacity: .2, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } },
  proofScrollEyebrow: { color: colors.gold, fontSize: 10, fontWeight: "900", textTransform: "uppercase", letterSpacing: .9, textAlign: "center" },
  proofScrollTitle: { color: colors.paper, fontSize: 18, lineHeight: 22, fontWeight: "900", textAlign: "center", letterSpacing: -.4 },
  proofScrollCopy: { color: "rgba(255,247,232,.78)", fontSize: 12, lineHeight: 17, fontWeight: "700", textAlign: "center" },
  proofScrollRule: { height: 1, marginVertical: 4, backgroundColor: "rgba(245,200,106,.14)" },
  proofScrollMeta: { color: "rgba(255,247,232,.64)", fontSize: 12, lineHeight: 16, fontWeight: "900", textAlign: "center" },
  proofImageHint: { color: "rgba(199,189,169,.72)", fontSize: 11, lineHeight: 15, fontWeight: "800", textAlign: "center", marginTop: -4 },
  multiplayerDetailHero: { alignItems: "center", gap: 5, paddingTop: 0, paddingBottom: 1 },
  multiplayerDetailSealGlow: { position: "absolute", width: 138, height: 146, opacity: .9, transform: [{ translateY: 4 }] },
  multiplayerDetailSeal: { width: 116, height: 116 },
  multiplayerRuleQuestCoatWrap: { width: 108, height: 114, alignItems: "center", justifyContent: "center", overflow: "visible" },
  multiplayerRuleQuestCoatGlow: { position: "absolute", width: 124, height: 132, opacity: .9, transform: [{ translateY: 4 }] },
  multiplayerRuleQuestCoatGlowImage: { position: "absolute", width: 124, height: 132, opacity: .58, transform: [{ translateY: 4 }] },
  multiplayerRuleQuestCoat: { width: 94, height: 104 },
  multiplayerDetailKicker: { color: colors.green, fontSize: 10, lineHeight: 14, fontWeight: "900", textAlign: "center", textTransform: "uppercase", letterSpacing: .8 },
  multiplayerScoreGrid: { flexDirection: "row", gap: 8 },
  multiplayerScoreTile: { flex: 1, gap: 3, paddingVertical: 8, paddingHorizontal: 8, borderRadius: 15, backgroundColor: "rgba(255,247,232,.08)", borderWidth: 1, borderColor: "rgba(255,247,232,.12)" },
  multiplayerScoreLabel: { color: colors.muted, fontSize: 10, lineHeight: 13, fontWeight: "900", textAlign: "center", textTransform: "uppercase", letterSpacing: .45 },
  multiplayerScoreValue: { color: colors.paper, fontSize: 13, lineHeight: 17, fontWeight: "900", textAlign: "center" },
  multiplayerNativeCard: { gap: 8, padding: 11, borderRadius: 19, backgroundColor: "rgba(255,247,232,.085)", borderWidth: 1, borderColor: "rgba(255,247,232,.14)" },
  createSelectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  createSelectionHeaderCopy: { flex: 1, minWidth: 0, gap: 2 },
  createSelectionMeta: { color: colors.green, fontSize: 11, lineHeight: 14, fontWeight: "900", textTransform: "uppercase", letterSpacing: .7 },
  createClearSelectionButton: { alignItems: "center", justifyContent: "center", minHeight: 32, paddingHorizontal: 10, borderRadius: 999, backgroundColor: "rgba(255,247,232,.08)", borderWidth: 1, borderColor: "rgba(255,247,232,.13)" },
  createClearSelectionText: { color: colors.paper, fontSize: 12, lineHeight: 15, fontWeight: "900" },
  createSelectedTray: { gap: 6, padding: 8, borderRadius: 17, backgroundColor: "rgba(0,0,0,.18)", borderWidth: 1, borderColor: "rgba(255,247,232,.1)" },
  createSelectedPill: { minHeight: 34, flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 6, paddingHorizontal: 9, borderRadius: 999, backgroundColor: "rgba(245,200,106,.12)", borderWidth: 1, borderColor: "rgba(245,200,106,.26)" },
  createSelectedRow: { minHeight: 46, flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 7, paddingHorizontal: 9, borderRadius: 14, backgroundColor: "rgba(245,200,106,.12)", borderWidth: 1, borderColor: "rgba(245,200,106,.24)" },
  createSelectedIndex: { width: 20, height: 20, overflow: "hidden", borderRadius: 10, color: "#111", backgroundColor: colors.gold, textAlign: "center", lineHeight: 20, fontSize: 11, fontWeight: "900" },
  createSelectedCopy: { flex: 1, minWidth: 0, gap: 1 },
  createSelectedTitle: { flex: 1, minWidth: 0, color: colors.paper, fontSize: 12, lineHeight: 15, fontWeight: "900" },
  createSelectedMeta: { color: colors.muted, fontSize: 10, lineHeight: 13, fontWeight: "900", textTransform: "uppercase", letterSpacing: .45 },
  createSelectedRemoveIcon: { width: 26, height: 26, alignItems: "center", justifyContent: "center", borderRadius: 13, backgroundColor: "rgba(0,0,0,.18)" },
  createSelectionEmptyPanel: { gap: 3, alignItems: "center", paddingVertical: 5, paddingHorizontal: 8 },
  createSelectionEmptyTitle: { color: colors.paper, fontSize: 13, lineHeight: 17, fontWeight: "900", textAlign: "center" },
  createSelectionEmpty: { color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: "800", textAlign: "center" },
  createSearchShell: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 11, borderRadius: 16, backgroundColor: "rgba(0,0,0,.22)", borderWidth: 1, borderColor: "rgba(255,247,232,.13)" },
  createSearchInput: { flex: 1, minWidth: 0, color: colors.paper, fontSize: 14, lineHeight: 18, fontWeight: "800", paddingVertical: 9 },
  createFilterRow: { flexDirection: "row", gap: 7 },
  createFilterChip: { flex: 1, minHeight: 34, alignItems: "center", justifyContent: "center", paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,247,232,.11)", backgroundColor: "rgba(255,247,232,.055)" },
  createFilterChipActive: { borderColor: "rgba(96,240,175,.36)", backgroundColor: "rgba(96,240,175,.14)" },
  createFilterChipText: { color: colors.muted, fontSize: 12, lineHeight: 15, fontWeight: "900" },
  createFilterChipTextActive: { color: colors.green },
  createFooterBar: { position: "absolute", left: 0, right: 0, bottom: 0, minHeight: 92, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 18, backgroundColor: "rgba(18,12,13,.96)", borderTopWidth: 1, borderTopColor: "rgba(245,200,106,.22)", zIndex: 40, elevation: 12 },
  createFooterCopy: { flex: 1, minWidth: 0, gap: 2 },
  createFooterTitle: { color: colors.green, fontSize: 12, lineHeight: 15, fontWeight: "900", textTransform: "uppercase", letterSpacing: .65 },
  createFooterMeta: { color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: "800" },
  createFooterButton: { minWidth: 108, minHeight: 46, alignItems: "center", justifyContent: "center", paddingHorizontal: 16, borderRadius: 999, backgroundColor: colors.gold },
  createFooterButtonText: { color: "#111", fontSize: 14, lineHeight: 18, fontWeight: "900" },
  diagnosticsDisclosure: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  diagnosticsBody: { gap: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: "rgba(255,247,232,.1)" },
  multiplayerOptionGrid: { gap: 7 },
  customPieceChoiceGroup: { gap: 7 },
  customPieceChoiceGroupSelected: { gap: 7, padding: 7, borderRadius: 20, borderWidth: 1, borderColor: "rgba(245,200,106,.2)", backgroundColor: "rgba(245,200,106,.055)" },
  customPieceSubchoicePanel: { gap: 7, marginLeft: 18, paddingLeft: 10, borderLeftWidth: 2, borderLeftColor: "rgba(245,200,106,.35)" },
  customPieceSubchoiceLabel: { color: "rgba(245,200,106,.82)", fontSize: 10, lineHeight: 13, fontWeight: "900", textTransform: "uppercase", letterSpacing: .45 },
  customCoatPreviewRow: { marginTop: 10, flexDirection: "row", alignItems: "center", gap: 12, padding: 10, borderRadius: 18, backgroundColor: "rgba(245,200,106,.09)", borderWidth: 1, borderColor: "rgba(245,200,106,.18)" },
  customCoatPreviewImage: { width: 74, height: 74 },
  customCoatPreviewCopy: { flex: 1, gap: 4 },
  customTimingChoiceCard: { flexDirection: "column", alignItems: "stretch", gap: 8 },
  customTimingChoiceHeader: { flexDirection: "row", alignItems: "center", gap: 9 },
  customTimingNestedInput: { gap: 5, marginLeft: 24, paddingLeft: 10, borderLeftWidth: 2, borderLeftColor: "rgba(245,200,106,.35)" },
  conditionCompactRow: { gap: 7, paddingVertical: 8, paddingHorizontal: 9, borderRadius: 13, borderWidth: 1, borderColor: "rgba(255,247,232,.1)", backgroundColor: "rgba(0,0,0,.16)" },
  conditionCompactMainRow: { flexDirection: "row", alignItems: "flex-start", gap: 9 },
  conditionCompactIndexPill: { width: 28, minHeight: 28, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: "rgba(245,200,106,.12)", borderWidth: 1, borderColor: "rgba(245,200,106,.26)" },
  conditionCompactIndex: { color: colors.gold, fontSize: 13, lineHeight: 16, fontWeight: "900", textAlign: "center" },
  conditionCompactCopy: { flex: 1, minWidth: 0, gap: 1, paddingTop: 1 },
  conditionCompactTitle: { color: colors.paper, fontSize: 14, lineHeight: 18, fontWeight: "900" },
  conditionCompactMeta: { color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: "700" },
  conditionCompactActions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-start", gap: 6, marginLeft: 37 },
  conditionCompactAction: { alignItems: "center", justifyContent: "center", minHeight: 32, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, backgroundColor: "rgba(255,255,255,.07)", borderWidth: 1, borderColor: "rgba(255,255,255,.12)" },
  conditionCompactActionText: { backgroundColor: "transparent", color: colors.paper, fontSize: 12, lineHeight: 15, fontWeight: "900" },
  multiplayerOptionCard: { flexDirection: "row", alignItems: "center", gap: 9, minHeight: 52, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(0,0,0,.16)" },
  multiplayerOptionCardSelected: { borderColor: "rgba(245,200,106,.48)", backgroundColor: "rgba(245,200,106,.13)" },
  multiplayerOptionDot: { width: 15, height: 15, borderRadius: 8, borderWidth: 2, borderColor: "rgba(255,247,232,.32)", backgroundColor: "rgba(0,0,0,.24)" },
  multiplayerOptionDotSelected: { borderColor: colors.gold, backgroundColor: colors.gold },
  multiplayerOptionCopy: { flex: 1, gap: 1 },
  multiplayerOptionTitle: { color: colors.paper, fontSize: 14, lineHeight: 18, fontWeight: "900" },
  multiplayerOptionTitleSelected: { color: colors.gold, fontSize: 14, lineHeight: 18, fontWeight: "900" },
  multiplayerOptionHelper: { color: "rgba(255,247,232,.62)", fontSize: 11, lineHeight: 15, fontWeight: "800" },
  multiplayerCardEyebrow: { color: colors.green, fontSize: 10, lineHeight: 13, fontWeight: "900", textTransform: "uppercase", letterSpacing: .9, textAlign: "center" },
  multiplayerCardTitle: { color: colors.paper, fontSize: 18, lineHeight: 22, fontWeight: "900", textAlign: "center", letterSpacing: -.4 },
  multiplayerFinalRewardCard: { flexDirection: "row", gap: 10, alignItems: "center", padding: 12, borderRadius: 18, borderWidth: 1, borderColor: "rgba(245,200,106,.28)", backgroundColor: "rgba(245,200,106,.1)" },
  multiplayerFinalRewardSeal: { width: 58, height: 58 },
  multiplayerFinalRewardCopy: { flex: 1, minWidth: 0, gap: 3 },
  multiplayerFinalRewardTitle: { color: colors.paper, fontSize: 15, lineHeight: 18, fontWeight: "900" },
  multiplayerFinalRewardBody: { color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: "800" },
  multiplayerFinalRewardMeta: { color: colors.gold, fontSize: 11, lineHeight: 14, fontWeight: "900" },
  multiplayerListStack: { gap: 7 },
  multiplayerQuestRow: { flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 7, paddingHorizontal: 8, borderRadius: 13, backgroundColor: "rgba(0,0,0,.16)" },
  multiplayerQuestCoat: { width: 34, height: 38 },
  multiplayerQuestTitle: { flex: 1, color: colors.paper, fontSize: 13, lineHeight: 17, fontWeight: "900" },
  multiplayerRuleRow: { gap: 3, paddingVertical: 8, paddingHorizontal: 9, borderRadius: 13, backgroundColor: "rgba(0,0,0,.14)" },
  multiplayerRuleLabel: { color: "rgba(255,247,232,.76)", fontSize: 10, lineHeight: 13, fontWeight: "900", textTransform: "uppercase", letterSpacing: .45 },
  multiplayerRuleValue: { color: colors.paper, fontSize: 12, lineHeight: 16, fontWeight: "800" },
  multiplayerInlineAction: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  multiplayerLeaderboardAppRow: { alignItems: "flex-start", paddingVertical: 10 },
  multiplayerRankBadge: { width: 42, minHeight: 42, alignItems: "center", justifyContent: "center" },
  multiplayerRankBadgeText: { color: colors.gold, fontSize: 22, lineHeight: 26, fontWeight: "900", letterSpacing: -.5 },
  multiplayerLeaderboardSeal: { width: 40, height: 40 },
  multiplayerLeaderboardRow: { flexDirection: "row", gap: 10, padding: 10, borderRadius: 14, backgroundColor: "rgba(0,0,0,.16)", borderWidth: 1, borderColor: "rgba(255,247,232,.08)" },
  multiplayerRank: { width: 34, color: colors.gold, fontSize: 18, lineHeight: 22, fontWeight: "900", textAlign: "center" },
  multiplayerLeaderboardCopy: { flex: 1, gap: 2 },
  multiplayerLeaderboardTopLine: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  multiplayerLeaderboardName: { flex: 1, color: colors.paper, fontSize: 14, lineHeight: 18, fontWeight: "900" },
  multiplayerLeaderboardPoints: { color: colors.gold, fontSize: 12, lineHeight: 16, fontWeight: "900" },
  multiplayerProgressTrack: { height: 8, overflow: "hidden", borderRadius: 999, backgroundColor: "rgba(255,247,232,.16)", borderWidth: 1, borderColor: "rgba(255,247,232,.12)" },
  multiplayerProgressFill: { height: "100%", borderRadius: 999, backgroundColor: colors.green },
  multiplayerFooterActions: { alignItems: "center", gap: 8, paddingTop: 2 },
  pullRefreshHintInline: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingVertical: 3 },
  detailCoatFrame: { width: 118, height: 126, alignItems: "center", justifyContent: "center", overflow: "visible" },
  detailCoatGlowImage: { position: "absolute", width: 152, height: 164, opacity: .7, transform: [{ translateY: 7 }] },
  detailCoatImage: { width: 108, height: 118 },
  detailEyebrow: { color: colors.gold, fontSize: 10, fontWeight: "900", textTransform: "uppercase", letterSpacing: .85 },
  detailTitleLine: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, alignSelf: "stretch" },
  detailTitle: { color: colors.paper, fontSize: 25, lineHeight: 28, fontWeight: "900", textAlign: "center", letterSpacing: -1.05 },
  detailTitleLikeRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, alignSelf: "stretch", paddingHorizontal: 6 },
  detailTitleWithLike: { flexShrink: 1, minWidth: 0 },
  detailTitleWithAccessory: { flexShrink: 1, minWidth: 0 },
  detailGoal: { maxWidth: 318, color: colors.muted, fontSize: 13, lineHeight: 17, fontWeight: "700", textAlign: "center" },
  detailHint: { color: "rgba(199,189,169,.72)", fontSize: 10, lineHeight: 13, fontWeight: "800", textAlign: "center" },
  detailLatestCheck: { color: colors.gold, fontSize: 12, lineHeight: 16, fontWeight: "900", textAlign: "center" },
  detailPanel: { overflow: "hidden", borderRadius: 16, backgroundColor: "rgba(255,247,232,.075)", borderWidth: 1, borderColor: "rgba(255,247,232,.11)" },
  detailPanelStrong: { gap: 6, padding: 10, borderRadius: 17, backgroundColor: "rgba(245,200,106,.1)", borderWidth: 1, borderColor: "rgba(245,200,106,.18)" },
  proofReadyHeaderRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  proofReadySealFrame: { width: 48, height: 48, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,.18)" },
  proofReadySealImage: { width: 46, height: 46 },
  proofReadyCopyBlock: { flex: 1, minWidth: 0, gap: 3 },
  currentFailurePanel: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 8, paddingVertical: 4, paddingHorizontal: 2, backgroundColor: "transparent", borderWidth: 0, borderColor: "transparent" },
  currentProofInlinePanel: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 6, paddingHorizontal: 2, paddingVertical: 4 },
  currentEmptyBoardPanel: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 6, paddingHorizontal: 2, paddingVertical: 4 },
  currentSummaryPanelStacked: { flexDirection: "column", alignItems: "center", gap: 10 },
  currentFailureMiniBoardFrame: { width: 86, height: 86, flexShrink: 0, padding: 4, borderRadius: 15, backgroundColor: "rgba(18,14,13,.94)", borderWidth: 1, borderColor: "rgba(245,200,106,.4)", shadowColor: "#000", shadowOpacity: .18, shadowRadius: 8, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  currentProofMiniBoardFrame: { width: 112, height: 112, flexShrink: 0, padding: 0, borderRadius: 13, backgroundColor: "transparent", borderWidth: 0 },
  currentFailureMiniBoard: { width: 148, height: 148, flexShrink: 0, flexDirection: "row", flexWrap: "wrap", overflow: "hidden", borderRadius: 13, borderWidth: 0 },
  currentProofIntegratedBoard: { width: 148, height: 148, flexShrink: 0, flexDirection: "row", flexWrap: "wrap", overflow: "hidden", borderRadius: 13, borderWidth: 0 },
  currentFailureMiniSquare: { width: "12.5%", height: "12.5%", alignItems: "center", justifyContent: "center", position: "relative" },
  currentFailureMiniHighlightRing: { position: "absolute", left: 1, right: 1, top: 1, bottom: 1, borderRadius: 3, borderWidth: 1.5, borderColor: "#79e6ff", backgroundColor: "rgba(255,210,78,.28)" },
  currentFailureMiniPiece: { fontSize: 15, lineHeight: 17, fontWeight: "900" },
  emptyBoardSquareLight: { backgroundColor: "rgba(230,201,147,.38)" },
  emptyBoardSquareDark: { backgroundColor: "rgba(127,79,49,.52)" },
  currentFailureCopyBlock: { flex: 1, minWidth: 0, gap: 4 },
  currentProofTextBlock: { flex: 1, minWidth: 0, gap: 4, alignItems: "flex-start" },
  currentProofTextBlockStacked: { flex: 0, width: "100%", alignItems: "stretch" },
  currentFailureTitle: { color: "rgba(245,200,106,.95)", fontSize: 11, lineHeight: 14, fontWeight: "900", textTransform: "uppercase", letterSpacing: .6 },
  currentFailureCopy: { color: "rgba(255,247,232,.84)", fontSize: 12, lineHeight: 16, fontWeight: "800", textAlign: "left" },
  currentProofMiniPiece: { fontSize: 15, lineHeight: 17, fontWeight: "900", textAlign: "center" },
  currentProofMiniSquareHighlight: { borderWidth: 1, borderColor: "rgba(84,226,151,.76)" },
  currentProofMiniHighlightDot: { position: "absolute", width: 12, height: 12, borderRadius: 6, backgroundColor: "rgba(84,226,151,.24)", borderWidth: 1, borderColor: "rgba(84,226,151,.55)" },
  currentEmptyBoardTitle: { color: "rgba(245,200,106,.9)", fontSize: 11, lineHeight: 14, fontWeight: "900", textTransform: "uppercase", letterSpacing: .6 },
  currentEmptyBoardCopy: { color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: "800", textAlign: "left" },
  failureBoardPanel: { gap: 12, padding: 13, borderRadius: 24, backgroundColor: "rgba(46,31,26,.82)", borderWidth: 1, borderColor: "rgba(245,200,106,.34)", shadowColor: "#000", shadowOpacity: .24, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 5 },
  failureBoardHeader: { gap: 3, paddingHorizontal: 2 },
  failureBoardKicker: { color: "rgba(245,200,106,.94)", fontSize: 10, lineHeight: 13, fontWeight: "900", textTransform: "uppercase", letterSpacing: 1.15 },
  failureBoardMove: { color: colors.paper, fontSize: 17, lineHeight: 22, fontWeight: "900", letterSpacing: -.35 },
  failureBoardSubhead: { color: "rgba(224,211,188,.78)", fontSize: 11, lineHeight: 15, fontWeight: "800" },
  failureBoardFrame: { gap: 8, padding: 8, borderRadius: 21, backgroundColor: "rgba(18,14,13,.92)", borderWidth: 1, borderColor: "rgba(245,200,106,.38)" },
  failureBoardInnerFrame: { padding: 5, borderRadius: 16, backgroundColor: "rgba(151,98,54,.35)", borderWidth: 1, borderColor: "rgba(255,247,232,.14)" },
  failureBoard: { width: "100%", aspectRatio: 1, flexDirection: "row", flexWrap: "wrap", overflow: "hidden", borderRadius: 11, borderWidth: 1, borderColor: "rgba(28,19,16,.86)" },
  failureBoardSquare: { width: "12.5%", height: "12.5%", alignItems: "center", justifyContent: "center", position: "relative" },
  failureBoardSquareLight: { backgroundColor: "#f0d29b" },
  failureBoardSquareDark: { backgroundColor: "#815034" },
  failureBoardSquareHighlight: { backgroundColor: "#d6a23a" },
  failureBoardHighlightRing: { position: "absolute", left: 4, right: 4, top: 4, bottom: 4, borderRadius: 7, borderWidth: 2.5, borderColor: "#79e6ff", backgroundColor: "rgba(255,235,105,.2)" },
  failureBoardRankLabel: { position: "absolute", left: 2, top: 1, color: "rgba(35,24,18,.58)", fontSize: 8, lineHeight: 10, fontWeight: "900" },
  failureBoardFileLabel: { position: "absolute", right: 2, bottom: 0, color: "rgba(35,24,18,.58)", fontSize: 8, lineHeight: 10, fontWeight: "900", textTransform: "uppercase" },
  failureBoardPiece: { fontSize: 28, lineHeight: 32, fontWeight: "900", textShadowColor: "rgba(0,0,0,.26)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1.5 },
  failureBoardPieceWhite: { color: "#fff5df" },
  failureBoardPieceBlack: { color: "#1c120e" },
  failureBoardLegendRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingBottom: 1 },
  failureBoardLegendSwatch: { width: 18, height: 10, borderRadius: 4, borderWidth: 2, borderColor: "#79e6ff", backgroundColor: "rgba(255,210,78,.48)" },
  failureBoardLegendText: { color: "rgba(224,211,188,.78)", fontSize: 10, lineHeight: 13, fontWeight: "900", textTransform: "uppercase", letterSpacing: .55 },
  failureBoardUnavailable: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 18, backgroundColor: "rgba(24,18,16,.7)", borderWidth: 1, borderColor: "rgba(245,200,106,.2)" },
  failureBoardUnavailableCopyBlock: { flex: 1, gap: 3 },
  failureBoardUnavailableTitle: { color: colors.paper, fontSize: 13, lineHeight: 17, fontWeight: "900" },
  failureBoardUnavailableCopy: { color: colors.muted, fontSize: 11, lineHeight: 15, fontWeight: "800" },
  failureBoardCopy: { color: "rgba(224,211,188,.9)", fontSize: 12, lineHeight: 17, fontWeight: "800" },
  detailPanelTitle: { color: colors.paper, fontSize: 15, fontWeight: "900", letterSpacing: -.2 },
  detailPanelCopy: { color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: "700" },
  proofStepList: { gap: 8, marginTop: 2 },
  proofStepRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  proofStepBadge: { width: 22, height: 22, borderRadius: 11, overflow: "hidden", textAlign: "center", lineHeight: 22, color: colors.gold, backgroundColor: "rgba(245,200,106,.12)", borderWidth: 1, borderColor: "rgba(245,200,106,.32)", fontSize: 11, fontWeight: "900" },
  proofStepText: { flex: 1, color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: "800" },
  detailRow: { minHeight: 36, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "rgba(255,247,232,.07)" },
  detailRowLabel: { color: colors.muted, fontSize: 10, fontWeight: "900", textTransform: "uppercase", letterSpacing: .55 },
  detailRowValue: { flex: 1, color: colors.paper, fontSize: 13, lineHeight: 16, fontWeight: "900", textAlign: "right" },
  detailRowValueGood: { color: colors.green },
  detailPrimaryButton: { alignItems: "center", justifyContent: "center", paddingVertical: 12, paddingHorizontal: 16, borderRadius: 999, backgroundColor: colors.gold },
  detailPrimaryButtonDisabled: { opacity: .62 },
  disabledAction: { opacity: .62 },
  detailPrimaryButtonText: { color: "#111", fontSize: 14, fontWeight: "900" },
  detailActionStack: { gap: 8, alignItems: "center" },
  detailInlineRefresh: { alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: 1, opacity: .78 },
  detailInlineRefreshText: { color: colors.muted, fontSize: 11, lineHeight: 14, fontWeight: "800", textAlign: "center" },
  detailSecondaryButton: { alignItems: "center", justifyContent: "center", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 999, backgroundColor: "rgba(255,247,232,.09)", borderWidth: 1, borderColor: "rgba(255,247,232,.13)" },
  detailSecondaryButtonText: { color: colors.paper, fontSize: 13, fontWeight: "900" },
  detailQuietButton: { alignItems: "center", paddingVertical: 4 },
  detailQuietButtonText: { color: colors.muted, fontSize: 12, fontWeight: "900" },
  coatLightbox: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: "rgba(6,5,7,.82)" },
  coatLightboxCard: { alignItems: "center", justifyContent: "center", gap: 12, width: "100%", minHeight: 420, borderRadius: 32, backgroundColor: "rgba(255,247,232,.06)", borderWidth: 1, borderColor: "rgba(255,247,232,.12)", overflow: "visible" },
  coatLightboxGlow: { position: "absolute", width: 330, height: 360, opacity: .78 },
  coatLightboxImage: { width: 238, height: 268 },
  coatLightboxTitle: { color: colors.paper, fontSize: 18, lineHeight: 23, fontWeight: "900", textAlign: "center" },
  pullRefreshHint: { alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 5, paddingTop: 7, paddingBottom: 9, opacity: .64 },
  pullRefreshHintText: { color: colors.muted, fontSize: 11, lineHeight: 14, fontWeight: "800" },
  sideQuestBrandTabs: { position: "relative", flexDirection: "row", alignItems: "stretch", gap: 12, marginTop: 2, marginBottom: 6 },
  sideQuestBrandTab: { flex: 1, minHeight: 62, overflow: "hidden", alignItems: "center", justifyContent: "center", paddingHorizontal: 10, paddingVertical: 12, borderRadius: 22, borderWidth: 1.5 },
  sideQuestBrandTabSwitchButton: { position: "absolute", left: "50%", top: "50%", width: 44, height: 44, marginLeft: -22, marginTop: -22, zIndex: 4, elevation: 7, alignItems: "center", justifyContent: "center", borderRadius: 22, backgroundColor: "rgba(15,17,17,.92)", borderWidth: 1, borderColor: "rgba(255,247,232,.2)", shadowColor: "#000", shadowOpacity: .2, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  sideQuestBrandTabOfficial: { borderColor: "rgba(245,200,106,.3)", backgroundColor: "rgba(245,200,106,.08)" },
  sideQuestBrandTabOfficialActive: { borderColor: "rgba(245,200,106,.62)", backgroundColor: "rgba(245,200,106,.18)" },
  sideQuestBrandTabCommunity: { borderColor: "rgba(96,240,175,.28)", backgroundColor: "rgba(96,240,175,.065)" },
  sideQuestBrandTabCommunityActive: { borderColor: "rgba(96,240,175,.52)", backgroundColor: "rgba(96,240,175,.15)" },
  sideQuestBrandTabText: { backgroundColor: "transparent", color: "rgba(255,247,232,.62)", fontSize: 12, lineHeight: 15, fontWeight: "900", textAlign: "center" },
  sideQuestBrandTabOfficialTextActive: { color: colors.gold },
  sideQuestBrandTabCommunityTextActive: { color: colors.green },
  sideQuestCatalogRows: { overflow: "hidden", borderRadius: 18, backgroundColor: "rgba(13,11,14,.78)", borderWidth: 1, borderColor: "rgba(255,255,255,.09)" },
  browseTopBar: { minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingHorizontal: 4, paddingTop: 6 },
  browseTopBarLabel: { color: colors.paper, fontSize: 14, fontWeight: "900", letterSpacing: -.2, flexShrink: 1 },
  topNavPanel: { padding: 6, borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,247,232,.09)", backgroundColor: "rgba(0,0,0,.18)" },
  topNavHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  topNavMeta: { color: "rgba(255,247,232,.58)", fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: .7 },
  topNavRail: { flexDirection: "row", gap: 5 },
  topNavChip: { flex: 1, alignItems: "center", paddingVertical: 9, borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,247,232,.07)", backgroundColor: "rgba(255,247,232,.045)" },
  topNavChipActive: { backgroundColor: colors.paper, borderColor: colors.paper },
  topNavChipText: { color: colors.muted, fontSize: 9, fontWeight: "900", textAlign: "center" },
  topNavChipTextActive: { color: "#171119" },
  heroPanel: { gap: 10, padding: 13, borderRadius: 24, borderWidth: 1, borderColor: "rgba(245,200,106,.24)", backgroundColor: "rgba(255,247,232,.075)" },
  headerPanel: { gap: 5, padding: 12, borderRadius: 22, borderWidth: 1, borderColor: "rgba(255,247,232,.12)", backgroundColor: "rgba(0,0,0,.2)" },
  topLine: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  accountHeaderActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  accountCloseButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(6,5,7,.55)", borderWidth: 1, borderColor: "rgba(255,247,232,.2)" },
  accountIdentityCard: { flexDirection: "row", alignItems: "center", gap: 12 },
  accountIdentityAvatar: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: "rgba(245,200,106,.16)", borderWidth: 1, borderColor: "rgba(245,200,106,.28)" },
  accountIdentityAvatarImage: { width: "100%", height: "100%", borderRadius: 32 },
  accountIdentityAvatarText: { color: colors.gold, fontSize: 24, fontWeight: "900" },
  accountIdentityCopy: { flex: 1, minWidth: 0, gap: 3 },
  accountNameRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: 8, rowGap: 4 },
  accountNameTitle: { flexShrink: 1, maxWidth: "100%" },
  accountInfoText: { color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: "800" },
  logoutButton: { alignItems: "center", justifyContent: "center", paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,122,102,.36)", backgroundColor: "rgba(255,122,102,.1)" },
  logoutButtonText: { color: colors.red, fontSize: 13, fontWeight: "900" },
  kicker: { color: colors.gold, fontSize: 11, fontWeight: "900", textTransform: "uppercase", letterSpacing: 1.1 },
  heroTitle: { color: colors.paper, fontSize: 27, lineHeight: 29, fontWeight: "900", letterSpacing: -1 },
  heroCopy: { color: colors.muted, fontSize: 14, lineHeight: 19 },
  micro: { color: "rgba(255,247,232,.64)", fontSize: 12, lineHeight: 16 },
  livePill: { overflow: "hidden", color: colors.green, fontSize: 11, fontWeight: "900", paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, backgroundColor: "rgba(96,240,175,.12)", borderWidth: 1, borderColor: "rgba(96,240,175,.28)" },
  metricGrid: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  metricBox: { flexBasis: "48%", flexGrow: 1, minWidth: 118, padding: 9, borderRadius: 16, backgroundColor: "rgba(0,0,0,.22)", borderWidth: 1, borderColor: "rgba(255,247,232,.1)" },
  metricValue: { color: colors.paper, fontSize: 20, fontWeight: "900" },
  metricLabel: { color: colors.muted, fontSize: 9, lineHeight: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: .35 },
  actionRow: { flexDirection: "row", gap: 8 },
  goldButton: { alignItems: "center", justifyContent: "center", paddingVertical: 13, paddingHorizontal: 14, borderRadius: 18, backgroundColor: colors.gold },
  goldButtonSmall: { alignSelf: "flex-start", alignItems: "center", justifyContent: "center", paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: "rgba(255,255,255,.14)" },
  goldButtonText: { color: colors.paper, fontWeight: "800", fontSize: 12 },
  darkButtonSmall: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 11, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,247,232,.14)", backgroundColor: "rgba(0,0,0,.22)" },
  darkButtonText: { color: colors.paper, fontWeight: "900", fontSize: 13 },
  scorePanel: { gap: 4, padding: 8, borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,247,232,.11)", backgroundColor: "rgba(0,0,0,.2)" },
  statsPanel: { gap: 9, padding: 10 },
  panelTitle: { color: colors.paper, fontSize: 18, fontWeight: "900", letterSpacing: -.4 },
  statusRow: { minHeight: 58, flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 8, paddingHorizontal: 8, borderRadius: 15, backgroundColor: "rgba(255,247,232,.055)" },
  questRow: { minHeight: 60, flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 7, paddingHorizontal: 8, borderRadius: 15, backgroundColor: "rgba(255,247,232,.055)" },
  rowLabel: { width: 72, color: colors.gold, fontSize: 10, fontWeight: "900", textTransform: "uppercase" },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitle: { color: colors.paper, fontSize: 14, fontWeight: "900" },
  rowMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  chevron: { color: "rgba(255,247,232,.46)", fontSize: 28, fontWeight: "300" },
  segmentBar: { flexDirection: "row", gap: 6, padding: 4, borderRadius: 18, backgroundColor: "rgba(0,0,0,.22)", borderWidth: 1, borderColor: "rgba(255,247,232,.1)" },
  segmentButton: { flex: 1, alignItems: "center", paddingVertical: 9, borderRadius: 14 },
  segmentButtonActive: { backgroundColor: colors.paper },
  segmentText: { color: colors.muted, fontSize: 12, fontWeight: "900", textTransform: "capitalize" },
  segmentTextActive: { color: "#171119" },
  emptyText: { color: colors.muted, fontSize: 13, padding: 12 },
  questIcon: { width: 42, height: 48 },
  questIconDim: { opacity: .52 },
  questPill: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 999, backgroundColor: "rgba(245,200,106,.14)", borderWidth: 1, borderColor: "rgba(245,200,106,.28)" },
  questPillText: { color: colors.gold, fontSize: 11, fontWeight: "900" },
  coatBoardCloseRow: { minHeight: 40, flexDirection: "row", justifyContent: "flex-end", alignItems: "center", paddingTop: 2, paddingBottom: 0 },
  coatBoardCloseButton: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(6,5,7,.64)", borderWidth: 1, borderColor: "rgba(255,247,232,.18)" },
  coatBoardHeroEmblemWrap: { alignItems: "center", justifyContent: "center", paddingTop: 0, paddingBottom: 8, overflow: "visible" },
  coatBoardHeroEmblemGlow: { position: "absolute", width: 204, height: 220, opacity: .92, transform: [{ translateY: 6 }] },
  coatBoardHeroEmblem: { width: 164, height: 184 },
  coatGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  coatTile: { width: "31.8%", gap: 5, alignItems: "center", padding: 8, borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,247,232,.1)", backgroundColor: "rgba(255,247,232,.055)" },
  coatTileImage: { width: 62, height: 72 },
  coatTileLocked: { opacity: .35 },
  coatTileTitle: { minHeight: 30, color: colors.paper, fontSize: 11, lineHeight: 14, textAlign: "center", fontWeight: "800" },
  earnedText: { color: colors.green, fontSize: 10, fontWeight: "900", textTransform: "uppercase" },
  lockedText: { color: colors.gold, fontSize: 10, fontWeight: "900" },
  todayFeed: { gap: 10 },
  sportsHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4, paddingTop: 2, paddingBottom: 2 },
  sportsBrand: { color: colors.paper, fontSize: 22, lineHeight: 26, fontWeight: "900", letterSpacing: -.6 },
  sportsContextPill: { overflow: "hidden", color: colors.gold, fontSize: 11, fontWeight: "900", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: "rgba(245,200,106,.14)" },
  sportsTabs: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 9, borderRadius: 18, backgroundColor: "rgba(255,255,255,.075)" },
  sportsTab: { color: "rgba(255,247,232,.48)", fontSize: 12, fontWeight: "900" },
  sportsTabActive: { color: colors.paper },
  feedSection: { gap: 4 },
  feedSectionTitle: { color: colors.paper, fontSize: 13, fontWeight: "800", paddingHorizontal: 3 },
  feedRows: { gap: 1, overflow: "hidden", borderRadius: 14, backgroundColor: "rgba(255,255,255,.075)" },
  feedRow: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 10, paddingRight: 12, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: "rgba(255,247,232,.06)" },
  feedRowCopy: { flex: 1, minWidth: 0 },
  feedRowTitle: { color: colors.paper, fontSize: 14, fontWeight: "900" },
  feedRowMeta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  feedRowStatus: { maxWidth: 90, color: colors.paper, fontSize: 11, fontWeight: "800", textAlign: "right", textTransform: "uppercase", opacity: .86 },
  liveBoardPanel: { gap: 8, padding: 9, borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,247,232,.11)", backgroundColor: "rgba(0,0,0,.2)" },
  liveBoardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  boardTitle: { color: colors.paper, fontSize: 22, fontWeight: "900", letterSpacing: -.7 },
  refreshPill: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,247,232,.14)", backgroundColor: "rgba(255,247,232,.06)" },
  refreshPillText: { color: colors.paper, fontSize: 11, fontWeight: "900" },
  matchCard: { position: "relative", overflow: "hidden", gap: 7, padding: 9, borderRadius: 14, backgroundColor: "rgba(255,255,255,.075)" },
  currentSideQuestPressable: { flexDirection: "row", alignItems: "center", gap: 9 },
  currentCoatFrame: { width: 46, height: 52, alignItems: "center", justifyContent: "center", overflow: "visible" },
  currentCoatHaloLarge: { position: "absolute", width: 46, height: 34, borderRadius: 23, backgroundColor: "rgba(255,255,255,.28)", transform: [{ scaleX: 1.08 }], shadowColor: "#fff7e8", shadowOpacity: .36, shadowRadius: 10, elevation: 3 },
  currentCoatHaloSmall: { position: "absolute", width: 34, height: 26, borderRadius: 17, backgroundColor: "rgba(245,200,106,.12)", shadowColor: colors.gold, shadowOpacity: .22, shadowRadius: 8, elevation: 4 },
  currentCoatImage: { width: 42, height: 48 },
  currentCoatFallback: { color: colors.gold, fontSize: 13, fontWeight: "900" },
  currentSideQuestCopy: { flex: 1, minWidth: 0, gap: 5 },
  matchCardTopline: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  matchLeague: { color: colors.muted, fontSize: 10, fontWeight: "800", textTransform: "uppercase", letterSpacing: .55 },
  statusPill: { overflow: "hidden", color: colors.gold, fontSize: 10, fontWeight: "900", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: "rgba(245,200,106,.14)" },
  statusPillGood: { color: colors.paper, backgroundColor: "rgba(96,240,175,.18)" },
  matchMainRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  matchSideBlock: { flex: 1, minWidth: 0, gap: 2 },
  matchSideLabel: { color: colors.gold, fontSize: 11, fontWeight: "900", textTransform: "uppercase" },
  matchSideTitle: { color: colors.paper, fontSize: 14, lineHeight: 18, fontWeight: "800", letterSpacing: -.15 },
  matchSideMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  matchDivider: { color: "rgba(255,247,232,.48)", fontSize: 30, fontWeight: "300" },
  matchFooterRow: { flexDirection: "row", gap: 6 },
  currentQuestActionRow: { flexDirection: "row", gap: 8 },
  completedSealImage: { position: "absolute", right: 10, bottom: 8, width: 74, height: 74, opacity: .92, transform: [{ rotate: "-8deg" }] },
  inlineSuccess: { color: colors.green, fontSize: 12, lineHeight: 16, fontWeight: "800", textAlign: "center", alignSelf: "center" },
  inlineError: { color: "#ffb4b4", fontSize: 12, lineHeight: 16, fontWeight: "800", textAlign: "center", alignSelf: "stretch" },
  miniStat: { flex: 1, padding: 8, borderRadius: 13, backgroundColor: "rgba(0,0,0,.2)", borderWidth: 1, borderColor: "rgba(255,247,232,.08)" },
  miniStatValue: { color: colors.paper, fontSize: 13, fontWeight: "900" },
  miniStatLabel: { color: colors.muted, fontSize: 9, fontWeight: "900", textTransform: "uppercase", letterSpacing: .5 },
  tablePanel: { gap: 1, overflow: "hidden", borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,247,232,.1)", backgroundColor: "rgba(0,0,0,.22)" },
  tableHeaderRow: { flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 10, paddingTop: 9, paddingBottom: 6, backgroundColor: "rgba(255,247,232,.04)" },
  tableHeaderCell: { width: 54, color: "rgba(255,247,232,.48)", fontSize: 9, fontWeight: "900", textTransform: "uppercase", letterSpacing: .3, textAlign: "right" },
  tableRow: { minHeight: 54, flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: "rgba(255,247,232,.07)" },
  tableNameCell: { flex: 1.5, minWidth: 0 },
  tableRowLabel: { color: colors.gold, fontSize: 10, fontWeight: "900", textTransform: "uppercase" },
  tableRowTitle: { color: colors.paper, fontSize: 13, fontWeight: "900" },
  tableCell: { width: 54, color: colors.muted, fontSize: 11, fontWeight: "800", textAlign: "right" },
  pathPanel: { gap: 4, padding: 7, borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,247,232,.09)", backgroundColor: "rgba(0,0,0,.18)" },
});

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.bg },
  screen: { flex: 1, backgroundColor: "transparent" },
  appGradientFrame: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  appGradientLayer: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  appWatermarkFrame: { position: "absolute", left: -118, top: 104, width: 620, height: 620, opacity: 0.025 },
  appWatermarkImage: { width: "100%", height: "100%" },
  content: { gap: 7, padding: MOBILE_CONTENT_HORIZONTAL_PADDING, paddingTop: 56, paddingBottom: 86 },
  scrollHintFrame: { flex: 1 },
  scrollHintLayer: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  scrollHintPill: { position: "absolute", right: 10, minWidth: 28, minHeight: 28, alignItems: "center", justifyContent: "center", paddingHorizontal: 5, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,247,232,.12)", backgroundColor: "rgba(255,247,232,.055)", opacity: 0.56 },
  screenStack: { gap: 7 },
  heroCard: {
    overflow: "hidden",
    gap: 14,
    padding: 15,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "rgba(245,200,106,.3)",
    backgroundColor: "#171119",
  },
  heroGlowOne: { position: "absolute", right: -80, top: -70, width: 190, height: 190, borderRadius: 95, backgroundColor: "rgba(245,200,106,.18)" },
  heroGlowTwo: { position: "absolute", left: -70, bottom: -90, width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(151,70,255,.18)" },
  cardGradientFrame: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, opacity: 1 },
  cardGradientLayer: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  homeHeroCard: { overflow: "hidden", gap: 11, marginHorizontal: -12, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(245,200,106,.32)", backgroundColor: "rgba(255,247,232,.055)" },
  homeHeroTitle: { color: colors.paper, fontSize: 30, fontWeight: "900", letterSpacing: -1.1, lineHeight: 32 },
  homeHeroBody: { color: colors.muted, fontSize: 16, lineHeight: 24 },
  homeHeroActions: { gap: 9 },
  homeRitualStrip: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 9, borderRadius: 18, borderWidth: 1, borderColor: "rgba(245,200,106,.2)", backgroundColor: "rgba(0,0,0,.18)" },
  homeRitualStep: { color: colors.paper, fontSize: 12, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.5 },
  homeRitualArrow: { color: colors.gold, fontSize: 12, fontWeight: "900" },
  buttonEmphasis: { fontWeight: "900" },
  whereBeginCard: { gap: 9, marginHorizontal: -12, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(245,200,106,.12)" },
  heroismChoiceList: { gap: 10 },
  heroismChoiceCard: { flexDirection: "row", alignItems: "center", gap: 9, padding: 10, borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(0,0,0,.18)" },
  heroismBadgeFrame: { width: 58, height: 66, alignItems: "center", justifyContent: "center", overflow: "visible" },
  heroismBadgeGlowImage: { position: "absolute", width: 74, height: 82, opacity: .56, transform: [{ translateY: 3 }] },
  heroismBadgeImage: { width: 52, height: 60 },
  heroismChoiceCopy: { flex: 1, gap: 3 },
  heroismChoiceLabel: { color: colors.paper, fontSize: 16, fontWeight: "900" },
  heroismChoiceSmall: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  heroismChoiceCta: { color: colors.gold, fontSize: 13, fontWeight: "900" },
  heroismCustomPath: { color: colors.gold, fontSize: 14, fontWeight: "900", textDecorationLine: "underline" },
  multiplayerCalloutCard: { gap: 8, marginHorizontal: -12, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(245,200,106,.24)", backgroundColor: "rgba(245,200,106,.08)" },
  homeStatusCard: { gap: 9, marginHorizontal: -12, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(96,240,175,.24)", backgroundColor: "rgba(96,240,175,.08)" },
  sideQuestHubHero: { overflow: "hidden", gap: 8, marginHorizontal: -12, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(245,200,106,.32)", backgroundColor: "rgba(255,247,232,.055)" },
  sideQuestHubTitle: { color: colors.paper, fontSize: 29, fontWeight: "900", letterSpacing: -0.4, lineHeight: 31 },
  sideQuestHubCopy: { color: colors.muted, fontSize: 16, lineHeight: 24 },
  soloBrowseHero: { overflow: "hidden", gap: 12, marginHorizontal: -12, paddingHorizontal: 16, paddingVertical: 15, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(245,200,106,.32)", backgroundColor: "rgba(255,247,232,.065)" },
  soloBrowseHeroRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  soloBrowseHeroCopy: { flex: 1, gap: 7 },
  soloBrowseHeroTitle: { color: colors.paper, fontSize: 30, fontWeight: "900", letterSpacing: -1.0, lineHeight: 32 },
  soloBrowseHeroText: { color: colors.muted, fontSize: 15, lineHeight: 22, fontWeight: "700" },
  soloBrowseHeroCoatWrap: { width: 96, height: 96, alignItems: "center", justifyContent: "center", overflow: "visible" },
  soloBrowseHeroCoatGlow: { position: "absolute", width: 112, height: 118, opacity: .9, transform: [{ translateY: 4 }] },
  soloBrowseHeroCoat: { width: 86, height: 86 },
  soloBrowseStatsRow: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  soloBrowseStat: { overflow: "hidden", color: colors.gold, fontSize: 11, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.65, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: "rgba(245,200,106,.22)", backgroundColor: "rgba(245,200,106,.08)" },
  soloDeckHeader: { gap: 6, paddingHorizontal: 2 },
  sideQuestModeGrid: { gap: 8 },
  sideQuestModeCard: { gap: 8, marginHorizontal: -12, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(255,247,232,.055)" },
  groupModeCard: { borderColor: "rgba(245,200,106,.24)", backgroundColor: "rgba(245,200,106,.08)" },
  groupquestsHero: { gap: 8, marginHorizontal: -12, paddingLeft: 16, paddingRight: 62, paddingVertical: 14, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(245,200,106,.32)", backgroundColor: "rgba(255,247,232,.055)" },
  groupquestsHeroHeaderRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  groupquestsHeroTitle: { color: colors.paper, fontSize: 34, fontWeight: "900", letterSpacing: -1.7, lineHeight: 37 },
  groupquestsHeroTitleWithClose: { flex: 1 },
  screenCloseButton: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,247,232,.16)", backgroundColor: "rgba(0,0,0,.26)" },
  floatingScreenCloseButton: { position: "absolute", top: 54, right: 16, zIndex: 50, width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,247,232,.18)", backgroundColor: "rgba(10,8,10,.74)", shadowColor: "#000", shadowOpacity: 0.26, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  groupquestsHeroCopy: { color: colors.muted, fontSize: 16, lineHeight: 24 },
  multiplayerLobbyHero: { alignItems: "center", gap: 4, marginHorizontal: -12, paddingHorizontal: 16, paddingTop: 0, paddingBottom: 4 },
  multiplayerLobbyHeroGraphic: { width: 172, height: 132 },
  multiplayerLobbyHeroTitle: { color: colors.paper, fontSize: 31, fontWeight: "900", letterSpacing: -1.25, lineHeight: 34, textAlign: "center" },
  multiplayerLobbyStatsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  multiplayerLobbyStatCard: { flexBasis: "48%", flexGrow: 1, gap: 3, paddingVertical: 11, paddingHorizontal: 10, borderRadius: 18, borderWidth: 1, borderColor: "rgba(245,200,106,.22)", backgroundColor: "rgba(245,200,106,.075)" },
  multiplayerLobbyStatValue: { color: colors.paper, fontSize: 24, lineHeight: 27, fontWeight: "900", textAlign: "center" },
  multiplayerLobbyStatLabel: { color: colors.gold, fontSize: 11, lineHeight: 14, fontWeight: "900", textAlign: "center", textTransform: "uppercase", letterSpacing: .7 },
  multiplayerLobbyTabs: { flexDirection: "row", flexWrap: "wrap", gap: 7, padding: 6, borderRadius: 22, borderWidth: 1, borderColor: "rgba(255,247,232,.12)", backgroundColor: "rgba(0,0,0,.16)" },
  multiplayerLobbyTab: { flexBasis: "48%", flexGrow: 1, minHeight: 39, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 17, borderWidth: 1, borderColor: "rgba(255,247,232,.1)", backgroundColor: "rgba(255,247,232,.045)" },
  multiplayerLobbyTabActive: { borderColor: "rgba(96,240,175,.58)", backgroundColor: "rgba(96,240,175,.16)" },
  multiplayerLobbyTabText: { color: colors.muted, fontSize: 12, fontWeight: "900" },
  multiplayerLobbyTabTextActive: { color: colors.paper },
  multiplayerLobbyTabCount: { color: "rgba(255,247,232,.56)", fontSize: 12, fontWeight: "900" },
  multiplayerLobbyEmptyCard: { gap: 10, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,247,232,.12)", backgroundColor: "rgba(0,0,0,.16)" },
  groupquestsStoryCard: { gap: 16, padding: 16, borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(255,247,232,.055)" },
  groupquestsStoryCopy: { gap: 10 },
  groupquestsProcessGraphic: { alignItems: "center", justifyContent: "center", borderRadius: 24, backgroundColor: "rgba(0,0,0,.16)", overflow: "hidden" },
  groupquestsKnightArt: { width: "100%", height: 230 },
  groupquestsLoggedOutActions: { gap: 12 },
  groupquestsActiveCard: { gap: 8, padding: 11, borderRadius: 22, borderWidth: 1, borderColor: "rgba(96,240,175,.28)", backgroundColor: "rgba(96,240,175,.085)" },
  groupquestsActiveRow: { flexDirection: "row", gap: 9, alignItems: "center", padding: 9, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,247,232,.1)", backgroundColor: "rgba(0,0,0,.18)" },
  groupquestsActionCard: { gap: 11, padding: 16, borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(255,247,232,.055)" },
  groupquestsHowCard: { gap: 14, padding: 16, borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(255,247,232,.055)" },
  groupquestsHowGrid: { gap: 10 },
  groupquestsHowStep: { gap: 5, padding: 13, borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,247,232,.1)", backgroundColor: "rgba(0,0,0,.18)" },
  groupquestsHowNumber: { color: colors.gold, fontSize: 22, fontWeight: "900" },
  groupquestsHowTitle: { color: colors.paper, fontSize: 18, fontWeight: "900" },
  groupquestsHowCopy: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  groupquestsRulesCard: { gap: 11, padding: 16, borderRadius: 24, borderWidth: 1, borderColor: "rgba(245,200,106,.24)", backgroundColor: "rgba(245,200,106,.08)" },
  sideQuestModeTitle: { color: colors.paper, fontSize: 20, fontWeight: "900", letterSpacing: -0.6, lineHeight: 22 },
  sideQuestModeCopy: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  modeInlineCue: { alignSelf: "flex-start", overflow: "hidden", color: colors.gold, fontSize: 12, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.65, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: "rgba(245,200,106,.22)", backgroundColor: "rgba(245,200,106,.08)" },
  questFilterPanel: { gap: 9, padding: 11, borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(255,247,232,.055)" },
  questFilterTitle: { color: colors.paper, fontSize: 24, fontWeight: "900", letterSpacing: -0.9 },
  questFilterHint: { color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: "700" },
  questFilterGrid: { gap: 10 },
  filterField: { gap: 5 },
  filterLabel: { color: colors.muted, fontSize: 11, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.8 },
  filterValue: { color: "rgba(255,247,232,.62)", fontSize: 15, fontWeight: "900", paddingHorizontal: 12, paddingVertical: 11, borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,247,232,.1)", backgroundColor: "rgba(0,0,0,.14)" },
  filterResetButton: { alignSelf: "flex-start", paddingHorizontal: 14, paddingVertical: 11, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,247,232,.18)", opacity: 0.62 },
  filterResetText: { color: colors.muted, fontWeight: "900" },
  browseSummaryRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  browseRefineButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minWidth: 86, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,247,232,.18)", backgroundColor: "rgba(0,0,0,.2)" },
  browseRefineButtonText: { color: colors.paper, fontSize: 12, fontWeight: "900" },
  browseControlsPanel: { gap: 9, padding: 10, borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,247,232,.12)", backgroundColor: "rgba(0,0,0,.16)" },
  browseFilterGrid: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  browseFilterChip: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 38, paddingHorizontal: 11, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,247,232,.15)", backgroundColor: "rgba(0,0,0,.18)" },
  browseFilterChipWide: { flexBasis: "48%", flexGrow: 1 },
  browseSortChip: { flexBasis: "31%", flexGrow: 1 },
  browseFilterChipActive: { borderColor: "rgba(96,240,175,.72)", backgroundColor: "rgba(96,240,175,.16)" },
  browseFilterChipText: { color: colors.muted, fontSize: 12, fontWeight: "900" },
  browseFilterChipTextActive: { color: colors.paper },
  browseFilterChipCount: { color: "rgba(255,247,232,.56)", fontSize: 12, fontWeight: "900" },
  availableQuestGrid: { gap: 8 },
  sideQuestSection: { gap: 8, padding: 11, borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(255,247,232,.055)" },
  sectionHeadMobile: { gap: 6 },
  challengeCardMobile: { gap: 9, padding: 12, borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(255,247,232,.055)" },
  challengeCardMobileFeatured: { borderColor: "rgba(245,200,106,.42)", backgroundColor: "rgba(245,200,106,.1)" },
  challengeCardMobileActive: { borderColor: "rgba(96,240,175,.5)", backgroundColor: "rgba(96,240,175,.1)" },
  challengeCardMobileCompleted: { borderColor: "rgba(245,200,106,.35)" },
  activeQuestStampText: { alignSelf: "flex-start", overflow: "hidden", color: "#17120c", backgroundColor: colors.green, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, fontSize: 10, fontWeight: "900", textTransform: "uppercase" },
  completedQuestStampText: { alignSelf: "flex-start", overflow: "hidden", color: "#17120c", backgroundColor: colors.gold, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, fontSize: 10, fontWeight: "900", textTransform: "uppercase" },
  questCardMetaMobile: { flexDirection: "row", alignItems: "center", gap: 8 },
  questDetailMetaRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 4 },
  mobileRatingPill: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", minHeight: 30, paddingLeft: 5, paddingRight: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: "rgba(96,240,175,.28)", backgroundColor: "rgba(96,240,175,.1)" },
  mobileRatingPillCompact: { minHeight: 26, paddingLeft: 4, paddingRight: 8, paddingVertical: 4, gap: 5 },
  mobileRatingIcon: { overflow: "hidden", width: 20, height: 20, borderRadius: 10, backgroundColor: colors.gold, color: "#151006", fontSize: 12, lineHeight: 20, fontWeight: "900", textAlign: "center" },
  mobileRatingIconCompact: { width: 18, height: 18, borderRadius: 9, fontSize: 11, lineHeight: 18 },
  mobileRatingText: { color: colors.green, fontSize: 13, lineHeight: 16, fontWeight: "900" },
  mobileRatingTextCompact: { fontSize: 12, lineHeight: 15 },
  questPointsMobile: { color: colors.gold, fontSize: 13, fontWeight: "900" },
  difficultyBadgeMobile: { overflow: "hidden", color: colors.paper, fontSize: 11, fontWeight: "900", textTransform: "uppercase", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: "rgba(255,247,232,.1)" },
  difficultyEasy: { backgroundColor: "rgba(96,240,175,.18)", color: colors.green },
  difficultyMedium: { backgroundColor: "rgba(245,200,106,.16)", color: colors.gold },
  difficultyHard: { backgroundColor: "rgba(255,160,92,.18)", color: "#ffa05c" },
  difficultyBrutal: { backgroundColor: "rgba(255,122,102,.18)", color: colors.red },
  difficultyAbsurd: { backgroundColor: "rgba(255,95,159,.2)", color: "#ff8cc0" },
  challengeCardTitleRowMobile: { flexDirection: "row", gap: 8, alignItems: "center" },
  challengeCardBadgeMobile: { width: 66, alignItems: "center", justifyContent: "center", overflow: "visible" },
  challengeCardBadgeGlowMobile: { position: "absolute", width: 82, height: 90, opacity: .58, transform: [{ translateY: 3 }] },
  challengeCardBadgeImageMobile: { width: 62, height: 70 },
  challengeCardCopyMobile: { flex: 1, gap: 5 },
  challengeCardTitleMobile: { color: colors.paper, fontSize: 20, lineHeight: 22, fontWeight: "900", letterSpacing: -0.8 },
  challengeCardObjectiveMobile: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  challengeCardHintMobile: { color: colors.gold, fontSize: 13, lineHeight: 18, fontStyle: "italic", fontWeight: "800" },
  badgesHeroCard: { overflow: "hidden", gap: 11, marginHorizontal: -12, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(245,200,106,.32)", backgroundColor: "rgba(255,247,232,.055)" },
  badgesHeroTitle: { color: colors.paper, fontSize: 29, fontWeight: "900", letterSpacing: -0.4, lineHeight: 31, textAlign: "center" },
  liveCoatRoster: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 4 },
  liveCoatRosterItem: { width: "30%", minWidth: 84, alignItems: "center", gap: 2, paddingVertical: 2 },
  liveCoatBadgeFrame: { width: 60, height: 64, alignItems: "center", justifyContent: "center", overflow: "visible" },
  liveCoatBadgeFrameLocked: { opacity: 0.5 },
  liveCoatBadgeGlowImage: { position: "absolute", width: 72, height: 78, opacity: .5, transform: [{ translateY: 3 }] },
  liveCoatBadgeImage: { width: 58, height: 58 },
  liveCoatBadgeImageLocked: { opacity: 0.34 },
  liveCoatLockedLabel: { position: "absolute", bottom: 2, overflow: "hidden", color: colors.paper, fontSize: 8, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.6, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 999, backgroundColor: "rgba(0,0,0,.58)", borderWidth: 1, borderColor: "rgba(255,247,232,.16)" },
  liveCoatRosterTitle: { color: colors.paper, fontSize: 10, fontWeight: "900", lineHeight: 11, textAlign: "center" },
  badgeMeaningList: { gap: 7 },
  badgeMeaningCard: { flexDirection: "row", gap: 8, padding: 9, borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(255,247,232,.055)" },
  badgeMeaningArtLink: { width: 64, alignItems: "center", justifyContent: "center", overflow: "visible" },
  badgeMeaningArtLocked: {},
  badgeMeaningGlowImage: { position: "absolute", width: 76, height: 84, opacity: .5, transform: [{ translateY: 3 }] },
  badgeMeaningImage: { width: 58, height: 66 },
  badgeMeaningImageLocked: { opacity: 0.74 },
  badgeMeaningCopy: { flex: 1, gap: 6 },
  badgeMeaningTitle: { color: colors.paper, fontSize: 18, lineHeight: 20, fontWeight: "900", letterSpacing: -0.7 },
  badgeMeaningRows: { gap: 4 },
  badgeMeaningRow: { gap: 2 },
  badgeMeaningTerm: { color: colors.gold, fontSize: 10, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.8 },
  badgeMeaningDefinition: { color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: "700" },
  appRitualCard: { gap: 8, marginHorizontal: -12, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(245,200,106,.12)" },
  appRitualSteps: { gap: 9 },
  navBrandRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  logoMark: { width: 38, height: 38, borderRadius: 13 },
  navBrandCopy: { flex: 1 },
  navKicker: { color: colors.paper, fontWeight: "900", fontSize: 15, letterSpacing: -0.2 },
  navSub: { color: colors.muted, fontWeight: "800", fontSize: 11, textTransform: "uppercase", letterSpacing: 0.8 },
  navSubPill: { overflow: "hidden", color: "#17120c", fontSize: 10, fontWeight: "900", textTransform: "uppercase", paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, backgroundColor: colors.gold },
  buildPill: { maxWidth: 128, color: "#17120c", fontSize: 9, fontWeight: "900", paddingHorizontal: 8, paddingVertical: 5, borderRadius: 999, backgroundColor: colors.gold, overflow: "hidden" },
  heroMainRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  heroCopyBlock: { flex: 1, gap: 7 },
  eyebrow: { color: colors.gold, fontSize: 11, fontWeight: "900", letterSpacing: 1.2, textTransform: "uppercase" },
  title: { color: colors.paper, fontSize: 28, fontWeight: "900", letterSpacing: -1.7, lineHeight: 29 },
  heroCopy: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  heroBadgeFrame: { width: 88, height: 104, alignItems: "center", justifyContent: "center", borderRadius: 26, borderWidth: 1, borderColor: "rgba(245,200,106,.24)", backgroundColor: "rgba(0,0,0,.26)" },
  heroBadgeFrameCompact: { width: 68, height: 78, alignItems: "center", justifyContent: "center", borderRadius: 22, borderWidth: 1, borderColor: "rgba(245,200,106,.24)", backgroundColor: "rgba(0,0,0,.26)" },
  heroBadgeImage: { width: 82, height: 96 },
  heroBadgeImageCompact: { width: 62, height: 72 },
  heroBadgeGlyph: { color: colors.gold, fontSize: 54, fontWeight: "900" },
  heroStatsRow: { flexDirection: "row", gap: 8 },
  miniStat: { flex: 1, gap: 3, padding: 10, borderRadius: 16, backgroundColor: "rgba(0,0,0,.26)", borderWidth: 1, borderColor: "rgba(255,247,232,.08)" },
  miniStatLabel: { color: colors.gold, fontSize: 10, fontWeight: "900", textTransform: "uppercase" },
  miniStatValue: { color: colors.paper, fontSize: 14, fontWeight: "900" },
  loadingCard: { alignItems: "center", gap: 12, padding: 24 },
  catalogStateBanner: { gap: 5, padding: 12, borderRadius: 20, borderWidth: 1, borderColor: "rgba(245,200,106,.28)", backgroundColor: "rgba(245,200,106,.09)" },
  proofRefreshErrorBanner: { borderColor: "rgba(255,118,118,.5)", backgroundColor: "rgba(132,31,31,.18)" },
  proofRefreshSuccessBanner: { borderColor: "rgba(96,240,175,.38)", backgroundColor: "rgba(96,240,175,.08)" },
  catalogStateTitle: { color: colors.gold, fontSize: 12, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.8 },
  catalogStateCopy: { color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: "700" },
  muted: { color: colors.muted },
  offlineCard: { gap: 12, padding: 16, borderRadius: 22, borderWidth: 1, borderColor: "rgba(96,240,175,.34)", backgroundColor: "rgba(96,240,175,.09)" },
  offlineHeaderRow: { flexDirection: "row", gap: 12, alignItems: "center" },
  offlineIcon: { width: 36, height: 36, textAlign: "center", textAlignVertical: "center", borderRadius: 18, overflow: "hidden", color: colors.green, fontSize: 22, backgroundColor: "rgba(0,0,0,.22)" },
  offlineHeaderCopy: { flex: 1, gap: 4 },
  offlineTitle: { color: colors.paper, fontSize: 18, fontWeight: "900" },
  offlineCopy: { color: colors.muted, lineHeight: 20 },
  errorCopy: { color: "#ffd6cf", lineHeight: 20, textAlign: "center", alignSelf: "stretch" },
  primaryButton: { alignSelf: "flex-start", minHeight: 42, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: colors.gold },
  centeredPrimaryButton: { alignSelf: "center", minHeight: 42, justifyContent: "center", alignItems: "center", paddingHorizontal: 18, paddingVertical: 9, borderRadius: 999, backgroundColor: colors.gold },
  primaryButtonWide: { alignItems: "center", justifyContent: "center", paddingHorizontal: 14, paddingVertical: 12, borderRadius: 999, backgroundColor: colors.gold },
  primaryButtonText: { backgroundColor: "transparent", color: "#17120c", fontWeight: "900" },
  secondaryButton: { alignSelf: "flex-start", minHeight: 42, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,247,232,.18)", backgroundColor: "rgba(255,247,232,.08)" },
  secondaryButtonWide: { alignItems: "center", justifyContent: "center", paddingHorizontal: 14, paddingVertical: 12, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,247,232,.18)", backgroundColor: "rgba(255,247,232,.08)" },
  disabledActionButton: { alignSelf: "flex-start", minHeight: 42, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: "rgba(245,200,106,.16)", backgroundColor: "rgba(245,200,106,.07)", opacity: 0.74 },
  disabledActionButtonText: { color: "rgba(245,200,106,.72)", fontWeight: "900" },
  disabledSecondaryButton: { alignSelf: "flex-start", minHeight: 42, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,247,232,.12)", backgroundColor: "rgba(255,247,232,.045)", opacity: 0.68 },
  disabledWideButton: { alignItems: "center", justifyContent: "center", paddingHorizontal: 14, paddingVertical: 12, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,247,232,.12)", backgroundColor: "rgba(255,247,232,.045)", opacity: 0.68 },
  disabledSecondaryButtonText: { color: "rgba(255,247,232,.62)", fontWeight: "900" },
  secondaryButtonText: { backgroundColor: "transparent", color: colors.paper, fontWeight: "900" },
  appleAuthenticationButton: { width: "100%", height: 48 },
  socialButtonContent: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 },
  socialButtonIconBadge: { width: 26, height: 26, alignItems: "center", justifyContent: "center", borderRadius: 13, backgroundColor: "rgba(255,255,255,.94)" },
  quickStartCard: { gap: 13, padding: 16, borderRadius: 24, borderWidth: 1, borderColor: "rgba(245,200,106,.34)", backgroundColor: "rgba(255,247,232,.08)" },
  quickStartTopRow: { flexDirection: "row", gap: 12, alignItems: "center" },
  quickStartCopy: { flex: 1, gap: 5 },
  quickStartTitle: { color: colors.paper, fontSize: 23, fontWeight: "900", letterSpacing: -1, lineHeight: 25 },
  quickStartBody: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  quickScoreRail: { width: 76, gap: 2, alignItems: "center", justifyContent: "center", padding: 10, borderRadius: 20, backgroundColor: "rgba(0,0,0,.22)", borderWidth: 1, borderColor: "rgba(245,200,106,.18)" },
  quickScoreValue: { color: colors.gold, fontSize: 26, fontWeight: "900", lineHeight: 28 },
  quickScoreValueSmall: { color: colors.green, fontSize: 18, fontWeight: "900", marginTop: 5, lineHeight: 20 },
  quickScoreLabel: { color: colors.muted, fontSize: 9, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.6 },
  quickActionStack: { gap: 9 },
  questFlowStrip: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6, padding: 10, borderRadius: 16, backgroundColor: "rgba(0,0,0,.18)", borderWidth: 1, borderColor: "rgba(255,247,232,.08)" },
  questFlowStep: { flex: 1, color: colors.paper, fontSize: 12, fontWeight: "900", textAlign: "center" },
  questFlowArrow: { color: colors.gold, fontSize: 13, fontWeight: "900" },
  accountModeStrip: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 16, backgroundColor: "rgba(0,0,0,.2)", borderWidth: 1, borderColor: "rgba(96,240,175,.18)" },
  accountModeDot: { color: colors.green, fontSize: 10 },
  accountModeCopy: { flex: 1, color: colors.muted, fontSize: 12, lineHeight: 17, fontWeight: "800" },
  parityDockCard: { gap: 13, padding: 16, borderRadius: 26, borderWidth: 1, borderColor: "rgba(151,70,255,.34)", backgroundColor: "rgba(151,70,255,.1)" },
  parityDockHeader: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  parityDockHeaderCopy: { flex: 1, gap: 5 },
  parityDockTitle: { color: colors.paper, fontSize: 22, fontWeight: "900", letterSpacing: -0.9, lineHeight: 24 },
  parityDockBody: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  parityModePill: { overflow: "hidden", color: "#120a20", fontSize: 10, fontWeight: "900", textTransform: "uppercase", paddingHorizontal: 9, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.gold },
  parityRouteGrid: { gap: 9 },
  parityRouteButton: { flexDirection: "row", alignItems: "center", gap: 11, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,247,232,.1)", backgroundColor: "rgba(0,0,0,.2)" },
  parityRouteIcon: { width: 34, height: 34, textAlign: "center", textAlignVertical: "center", borderRadius: 17, overflow: "hidden", color: colors.gold, fontSize: 20, backgroundColor: "rgba(255,247,232,.08)" },
  parityRouteCopy: { flex: 1, gap: 2 },
  parityRouteTitle: { color: colors.paper, fontSize: 15, fontWeight: "900" },
  parityRouteBody: { color: colors.muted, fontSize: 12, lineHeight: 17, fontWeight: "700" },
  paritySafetyStrip: { flexDirection: "row", gap: 10, alignItems: "center", padding: 12, borderRadius: 18, backgroundColor: "rgba(0,0,0,.18)", borderWidth: 1, borderColor: "rgba(96,240,175,.18)" },
  firstRunCard: { gap: 12, padding: 16, borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(245,200,106,.14)" },
  firstRunTitle: { color: colors.paper, fontSize: 21, fontWeight: "900", letterSpacing: -0.8 },
  firstRunSteps: { gap: 9 },
  bottomNavBar: { flexDirection: "row", gap: 5, paddingHorizontal: 8, paddingTop: 6, paddingBottom: 6, borderTopWidth: 1, borderColor: "rgba(245,200,106,.24)", backgroundColor: "rgba(16,13,11,.94)" },
  bottomNavItem: { position: "relative", overflow: "hidden", flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", gap: 2, paddingVertical: 5, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,247,232,.045)", backgroundColor: "rgba(255,247,232,.035)" },
  bottomNavItemActive: { borderColor: "rgba(245,200,106,.58)", backgroundColor: "rgba(245,200,106,.14)" },
  bottomNavActiveDot: { width: 14, height: 2, borderRadius: 999, backgroundColor: colors.gold, marginTop: 1 },
  bottomNavIconFrame: { width: 24, height: 22, alignItems: "center", justifyContent: "center", transform: [{ translateY: 0 }] },
  bottomNavIconFrameActive: { transform: [{ translateY: 0 }] },
  bottomNavLogoImage: { width: 34, height: 34, borderRadius: 9 },
  bottomNavSideQuestImage: { width: 31, height: 31 },
  bottomNavCoatImage: { width: 28, height: 28 },
  bottomNavLoggedInBadge: { width: 28, height: 28, alignItems: "center", justifyContent: "center", borderRadius: 14, borderWidth: 1, borderColor: "rgba(96,240,175,.45)", backgroundColor: "rgba(96,240,175,.1)" },
  bottomNavLoggedInBadgeActive: { borderColor: "rgba(245,200,106,.86)", backgroundColor: colors.gold },
  bottomNavText: { color: "#e8dcc3", fontSize: 9, lineHeight: 11, fontWeight: "900", textAlign: "center" },
  bottomNavTextActive: { color: colors.paper },
  tabRail: { gap: 8, paddingRight: 18 },
  tabPill: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: colors.stroke, backgroundColor: "rgba(255,247,232,.055)" },
  tabPillActive: { borderColor: "rgba(245,200,106,.78)", backgroundColor: "rgba(245,200,106,.16)" },
  tabIcon: { color: colors.muted, fontWeight: "900" },
  tabText: { color: colors.muted, fontWeight: "900" },
  tabTextActive: { color: colors.paper },
  sectionHeader: { gap: 6, paddingHorizontal: 2 },
  sectionTitle: { color: colors.paper, fontSize: 22, fontWeight: "900", letterSpacing: -0.8, lineHeight: 24 },
  sectionBody: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  questListCard: { overflow: "hidden", flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 26, borderWidth: 1, borderColor: colors.stroke, backgroundColor: colors.panel },
  questListCardActive: { borderColor: "rgba(245,200,106,.72)", backgroundColor: "rgba(245,200,106,.13)", shadowColor: colors.gold, shadowOpacity: 0.28, shadowRadius: 18, elevation: 3 },
  selectedCornerPill: { position: "absolute", top: 0, right: 0, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 5, borderBottomLeftRadius: 14, color: "#17120c", backgroundColor: colors.gold, fontSize: 9, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.7 },
  questNumberPill: { width: 34, height: 34, alignItems: "center", justifyContent: "center", borderRadius: 17, backgroundColor: "rgba(0,0,0,.3)" },
  questNumber: { color: colors.gold, fontWeight: "900", fontSize: 12 },
  questListCopy: { flex: 1, gap: 4 },
  questListMode: { color: colors.green, fontSize: 11, fontWeight: "900", textTransform: "uppercase" },
  questListTitle: { color: colors.paper, fontSize: 19, lineHeight: 21, fontWeight: "900", letterSpacing: -0.7 },
  questListObjective: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  questListReward: { color: colors.gold, fontSize: 12, fontWeight: "800" },
  questMetaRow: { gap: 6, alignItems: "flex-start" },
  rarityPill: { overflow: "hidden", alignSelf: "flex-start", color: colors.paper, fontSize: 10, fontWeight: "900", textTransform: "uppercase", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: "rgba(255,247,232,.1)" },
  questListBadgeFrame: { width: 68, height: 78, alignItems: "center", justifyContent: "center" },
  questListBadge: { width: 68, height: 78 },
  questListGlyph: { color: colors.gold, fontSize: 32 },
  questCard: { gap: 16, padding: 18, borderRadius: 30, borderWidth: 1, borderColor: colors.stroke, backgroundColor: colors.panel },
  questCardHeader: { flexDirection: "row", gap: 14, alignItems: "center" },
  questCardCopy: { flex: 1, gap: 8 },
  questTitle: { color: colors.paper, fontSize: 32, fontWeight: "900", letterSpacing: -1.6, lineHeight: 32 },
  questObjective: { color: colors.muted, fontSize: 16, lineHeight: 22 },
  badgeImageFrame: { width: 112, height: 128, alignItems: "center", justifyContent: "center", overflow: "visible" },
  badgeGlowImage: { position: "absolute", width: 142, height: 158, opacity: .58, transform: [{ translateY: 4 }] },
  badgeImage: { width: 112, height: 128 },
  completedSealLargeBackdrop: { position: "absolute", width: 52, height: 52, right: -4, bottom: -2, borderRadius: 999, backgroundColor: "#a81717", transform: [{ scaleX: 1.08 }, { scaleY: 1.02 }] },
  completedSealLarge: { position: "absolute", width: 44, height: 44, right: 0, bottom: 2 },
  badgeFallbackText: { color: colors.gold, fontSize: 34, fontWeight: "900" },
  questFlavorCard: { padding: 14, borderRadius: 20, backgroundColor: "rgba(0,0,0,.2)", borderWidth: 1, borderColor: "rgba(255,247,232,.08)" },
  questFlavor: { color: colors.paper, fontSize: 15, fontWeight: "700", lineHeight: 22 },
  questInstructionCard: { gap: 6, padding: 14, borderRadius: 20, backgroundColor: "rgba(245,200,106,.1)", borderWidth: 1, borderColor: "rgba(245,200,106,.22)" },
  instructionLabel: { color: colors.gold, fontSize: 11, fontWeight: "900", textTransform: "uppercase", letterSpacing: 1 },
  instructionCopy: { color: colors.paper, fontSize: 15, fontWeight: "800", lineHeight: 22 },
  openingHint: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  catalogQuickStats: { flexDirection: "row", gap: 10 },
  factGrid: { gap: 8 },
  fact: { gap: 4, padding: 12, borderRadius: 18, backgroundColor: "rgba(0,0,0,.2)", borderWidth: 1, borderColor: "rgba(255,247,232,.075)" },
  factLabel: { color: colors.gold, fontSize: 11, fontWeight: "900", textTransform: "uppercase" },
  factValue: { color: colors.paper, fontSize: 14, fontWeight: "800" },
  rulesTitle: { color: colors.paper, fontSize: 18, fontWeight: "900" },
  rule: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  authCard: { gap: 9, padding: 14, borderRadius: 24, borderWidth: 1, borderColor: "rgba(245,200,106,.28)", backgroundColor: "rgba(245,200,106,.09)" },
  accountAuthCopyCard: { overflow: "hidden", gap: 10, marginHorizontal: -12, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(245,200,106,.32)", backgroundColor: "rgba(255,247,232,.055)" },
  accountAuthTitle: { color: colors.paper, fontSize: 31, fontWeight: "900", letterSpacing: -1.35, lineHeight: 35 },
  accountAuthHeroCopy: { color: colors.muted, fontSize: 16, lineHeight: 24 },
  authLightweightCopy: { gap: 10, padding: 14, borderRadius: 22, borderWidth: 1, borderColor: "rgba(255,247,232,.11)", backgroundColor: "rgba(255,247,232,.055)" },
  authNote: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  authNoteStrong: { color: colors.paper, fontWeight: "900" },
  accountAuthFormCard: { gap: 8, marginHorizontal: -12, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(255,247,232,.055)" },
  passwordAuthPanel: { gap: 8, padding: 12, borderRadius: 22, borderWidth: 1, borderColor: "rgba(255,247,232,.12)", backgroundColor: "rgba(0,0,0,.16)" },
  passwordAuthModeRow: { flexDirection: "row", gap: 6, padding: 4, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,247,232,.12)", backgroundColor: "rgba(255,247,232,.045)" },
  passwordAuthModeButton: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 34, paddingHorizontal: 10, borderRadius: 999 },
  passwordAuthModeButtonActive: { backgroundColor: colors.gold },
  passwordAuthModeText: { color: colors.muted, fontSize: 12, fontWeight: "900" },
  passwordAuthModeTextActive: { color: "#17120c" },
  currentMissionCard: { gap: 7, marginHorizontal: -10, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(245,200,106,.32)", backgroundColor: "rgba(255,247,232,.055)" },
  currentMissionCopy: { gap: 6 },
  currentMissionName: { color: colors.paper, fontSize: 27, fontWeight: "900", letterSpacing: -1.5, lineHeight: 29 },
  accountStatusStrip: { gap: 4, padding: 9, borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,247,232,.1)", backgroundColor: "rgba(0,0,0,.18)" },
  accountStatusConnected: { color: colors.green, fontSize: 12, fontWeight: "800" },
  accountStatusMissing: { color: colors.muted, fontSize: 12, fontWeight: "800" },
  accountStatusStrong: { color: colors.paper, fontWeight: "900" },
  currentMissionTitle: { color: colors.paper, fontSize: 20, fontWeight: "900", letterSpacing: -1, lineHeight: 22 },
  currentMissionBody: { color: colors.muted, fontSize: 14, lineHeight: 19 },
  currentMissionMultiplayer: { gap: 5, padding: 8, borderRadius: 20, borderWidth: 1, borderColor: "rgba(96,240,175,.2)", backgroundColor: "rgba(96,240,175,.07)" },
  activeMultiplayerRow: { flexDirection: "row", gap: 10, alignItems: "center", padding: 10, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,247,232,.1)", backgroundColor: "rgba(0,0,0,.18)" },
  activeMultiplayerSealFrame: { width: 40, height: 42, alignItems: "center", justifyContent: "center", overflow: "visible" },
  activeMultiplayerSealGlow: { position: "absolute", width: 52, height: 56, opacity: .86, transform: [{ translateY: 2 }] },
  activeMultiplayerSeal: { width: 34, height: 36 },
  activeMultiplayerCopy: { flex: 1, gap: 2 },
  activeMultiplayerTitle: { color: colors.paper, fontSize: 14, fontWeight: "900" },
  activeMultiplayerMeta: { color: colors.muted, fontSize: 12, lineHeight: 17, fontWeight: "700" },
  currentMissionVisual: { alignItems: "center" },
  currentMissionCoat: { width: "100%", gap: 5, alignItems: "center", padding: 8, borderRadius: 24, borderWidth: 1, borderColor: "rgba(245,200,106,.24)", backgroundColor: "rgba(0,0,0,.2)" },
  currentMissionCoatImage: { width: 96, height: 108 },
  currentMissionCoatLabel: { color: colors.paper, fontSize: 15, fontWeight: "900", textAlign: "center" },
  currentMissionEmpty: { width: "100%", gap: 10, alignItems: "center", padding: 18, borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(0,0,0,.18)" },
  currentMissionEmptyBadge: { width: 72, height: 72, textAlign: "center", textAlignVertical: "center", borderRadius: 36, overflow: "hidden", color: colors.gold, fontSize: 38, fontWeight: "900", backgroundColor: "rgba(255,247,232,.08)" },
  questLogCollectionCard: { gap: 6, marginHorizontal: -10, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(255,247,232,.13)", backgroundColor: "rgba(245,200,106,.12)" },
  readinessCard: { gap: 10, padding: 14, borderRadius: 24, borderWidth: 1, borderColor: "rgba(96,240,175,.24)", backgroundColor: "rgba(96,240,175,.075)" },
  readinessTitle: { color: colors.paper, fontSize: 20, fontWeight: "900", letterSpacing: -0.7, lineHeight: 23 },
  readinessBody: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  panelCard: { gap: 9, padding: 12, borderRadius: 30, borderWidth: 1, borderColor: colors.stroke, backgroundColor: colors.panel },
  cardTitle: { color: colors.paper, fontSize: 21, fontWeight: "900", letterSpacing: -0.7, lineHeight: 23 },
  cardBody: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  scoreboardRow: { flexDirection: "row", gap: 5 },
  bigScore: { flex: 1, alignItems: "center", gap: 1, padding: 6, borderRadius: 18, backgroundColor: "rgba(0,0,0,.22)" },
  bigScoreValue: { color: colors.gold, fontSize: 21, fontWeight: "900" },
  bigScoreLabel: { color: colors.paper, fontSize: 11, fontWeight: "900", textTransform: "uppercase" },
  noticeStrip: { flexDirection: "row", gap: 10, alignItems: "center", padding: 12, borderRadius: 18, backgroundColor: "rgba(0,0,0,.18)", borderWidth: 1, borderColor: "rgba(255,247,232,.08)" },
  noticeIcon: { fontSize: 18 },
  noticeCopy: { flex: 1, color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: "700" },
  chessStrengthCard: { gap: 9, padding: 12, borderRadius: 22, backgroundColor: "rgba(96,240,175,.075)", borderWidth: 1, borderColor: "rgba(96,240,175,.22)" },
  chessStrengthTitle: { color: colors.paper, fontSize: 20, fontWeight: "900", letterSpacing: -0.7, lineHeight: 23 },
  chessStrengthBody: { color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: "700" },
  chessStrengthRows: { gap: 8 },
  chessStrengthRow: { gap: 7, padding: 10, borderRadius: 18, backgroundColor: "rgba(0,0,0,.2)", borderWidth: 1, borderColor: "rgba(255,247,232,.1)" },
  chessStrengthProviderBlock: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  chessStrengthProvider: { color: colors.green, fontSize: 12, fontWeight: "900", textTransform: "uppercase" },
  chessStrengthUsername: { flex: 1, color: colors.paper, fontSize: 14, fontWeight: "900", textAlign: "right" },
  chessStrengthRatings: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chessStrengthRatingPill: { minWidth: 68, flexGrow: 1, gap: 2, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 14, backgroundColor: "rgba(255,247,232,.08)", borderWidth: 1, borderColor: "rgba(255,247,232,.1)" },
  chessStrengthRatingLabel: { color: colors.muted, fontSize: 10, fontWeight: "900", textTransform: "uppercase" },
  chessStrengthRatingValue: { color: colors.paper, fontSize: 18, fontWeight: "900" },
  chessStrengthEmpty: { flex: 1, color: colors.muted, fontSize: 12, lineHeight: 17, fontWeight: "700" },
  chessStrengthUpdated: { color: colors.muted, fontSize: 11, fontWeight: "800" },

  actionPlanCard: { gap: 12, padding: 16, borderRadius: 24, backgroundColor: "rgba(96,240,175,.075)", borderWidth: 1, borderColor: "rgba(96,240,175,.22)" },
  actionPlanTitle: { color: colors.paper, fontSize: 21, fontWeight: "900", letterSpacing: -0.8, lineHeight: 24 },
  actionPlanSteps: { gap: 9 },
  requirementPairRow: { flexDirection: "row", gap: 9 },
  requirementPill: { flex: 1, gap: 4, padding: 12, borderRadius: 18, backgroundColor: "rgba(0,0,0,.2)", borderWidth: 1, borderColor: "rgba(245,200,106,.16)" },
  requirementLabel: { color: colors.gold, fontSize: 10, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.8 },
  requirementValue: { color: colors.paper, fontSize: 16, fontWeight: "900" },
  mobileQuestActionCard: { gap: 12, padding: 16, borderRadius: 24, backgroundColor: "rgba(245,200,106,.09)", borderWidth: 1, borderColor: "rgba(245,200,106,.26)" },
  mobileQuestActionTitle: { color: colors.paper, fontSize: 21, fontWeight: "900", letterSpacing: -0.8, lineHeight: 24 },
  mobileQuestActionBody: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  proofPrepCard: { gap: 12, padding: 16, borderRadius: 24, backgroundColor: "rgba(151,70,255,.11)", borderWidth: 1, borderColor: "rgba(151,70,255,.28)" },
  proofPrepTitle: { color: colors.paper, fontSize: 20, fontWeight: "900", letterSpacing: -0.7, lineHeight: 23 },
  accountChecklistCard: { gap: 6, padding: 9, borderRadius: 24, backgroundColor: "rgba(255,247,232,.08)", borderWidth: 1, borderColor: "rgba(255,247,232,.13)" },
  accountChecklistTitle: { color: colors.paper, fontSize: 20, fontWeight: "900", letterSpacing: -0.7, lineHeight: 23 },
  heraldryCard: { gap: 12, padding: 16, borderRadius: 24, backgroundColor: "rgba(151,70,255,.11)", borderWidth: 1, borderColor: "rgba(151,70,255,.28)" },
  heraldryHeader: { flexDirection: "row", gap: 12, alignItems: "center" },
  heraldryGlyph: { width: 46, height: 46, textAlign: "center", textAlignVertical: "center", color: colors.gold, fontSize: 26, fontWeight: "900", borderRadius: 23, backgroundColor: "rgba(0,0,0,.24)", overflow: "hidden" },
  heraldryHeaderCopy: { flex: 1, gap: 3 },
  heraldryTitle: { color: colors.paper, fontSize: 20, fontWeight: "900", letterSpacing: -0.6 },
  heraldryMotto: { color: colors.gold, fontSize: 13, fontWeight: "800" },
  progressCard: { gap: 9, padding: 14, borderRadius: 20, backgroundColor: "rgba(0,0,0,.18)", borderWidth: 1, borderColor: "rgba(96,240,175,.2)" },
  progressHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  progressTitle: { color: colors.paper, fontSize: 15, fontWeight: "900" },
  progressPercent: { color: colors.green, fontSize: 15, fontWeight: "900" },
  progressTrack: { overflow: "hidden", height: 10, borderRadius: 999, backgroundColor: "rgba(255,247,232,.085)" },
  progressFill: { height: 10, borderRadius: 999, backgroundColor: colors.green },
  usernameEditorCard: { gap: 6, padding: 9, borderRadius: 24, backgroundColor: "rgba(96,240,175,.075)", borderWidth: 1, borderColor: "rgba(96,240,175,.24)" },
  usernameEditorTitle: { color: colors.paper, fontSize: 20, fontWeight: "900", letterSpacing: -0.7, lineHeight: 23 },
  usernameEditorBody: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  inputStack: { gap: 7 },
  inputLabel: { color: colors.gold, fontSize: 11, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.8 },
  textInput: { color: colors.paper, paddingHorizontal: 13, paddingVertical: 11, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,247,232,.15)", backgroundColor: "rgba(0,0,0,.22)", fontSize: 15, fontWeight: "800" },
  multilineInput: { minHeight: 88, textAlignVertical: "top" },
  textAreaInput: { minHeight: 92, textAlignVertical: "top" },
  dateTimeControl: { gap: 7 },
  dateTimePanel: { gap: 9, padding: 10, borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,247,232,.14)", backgroundColor: "rgba(0,0,0,.2)" },
  dateTimeNativeGrid: { flexDirection: "row", gap: 8 },
  dateTimeNativeButton: { flex: 1, gap: 5, minHeight: 64, paddingHorizontal: 12, paddingVertical: 11, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,247,232,.16)", backgroundColor: "rgba(255,247,232,.08)" },
  dateTimeNativeKicker: { color: colors.gold, fontSize: 10, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.8 },
  dateTimeNativeValue: { color: colors.paper, fontSize: 16, fontWeight: "900", letterSpacing: -0.2 },
  dateTimeNativeHint: { color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: "700" },
  dateTimePickerBackdrop: { flex: 1, alignItems: "center", justifyContent: "center", padding: 18, backgroundColor: "rgba(3,2,4,.88)" },
  dateTimePickerSurface: { width: "100%", maxWidth: 430, gap: 8, padding: 14, borderRadius: 24, borderWidth: 1, borderColor: "rgba(245,200,106,.3)", backgroundColor: "#171119" },
  dateTimePickerDoneButton: { alignSelf: "flex-end", minHeight: 44, minWidth: 76, alignItems: "center", justifyContent: "center", paddingHorizontal: 16, borderRadius: 22, backgroundColor: colors.gold },
  dateTimePickerDoneText: { color: "#17120c", fontSize: 13, fontWeight: "900" },
  durationChipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, padding: 9, borderRadius: 16, borderWidth: 1, borderColor: "rgba(245,200,106,.22)", backgroundColor: "rgba(245,200,106,.075)" },
  dateTimeChip: { alignItems: "center", justifyContent: "center", minHeight: 34, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,247,232,.16)", backgroundColor: "rgba(255,247,232,.08)" },
  dateTimeChipText: { color: colors.paper, fontSize: 12, fontWeight: "900" },
  successCopy: { color: colors.green, fontSize: 13, lineHeight: 18, fontWeight: "800" },
  momentumCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 20, backgroundColor: "rgba(245,200,106,.08)", borderWidth: 1, borderColor: "rgba(245,200,106,.18)" },
  momentumIcon: { width: 38, height: 38, textAlign: "center", textAlignVertical: "center", borderRadius: 19, overflow: "hidden", fontSize: 22, backgroundColor: "rgba(0,0,0,.2)" },
  momentumCopy: { flex: 1, gap: 3 },
  momentumTitle: { color: colors.paper, fontSize: 16, fontWeight: "900" },
  momentumBody: { color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: "700" },
  trophyShelf: { gap: 6, padding: 9, borderRadius: 20, backgroundColor: "rgba(245,200,106,.08)", borderWidth: 1, borderColor: "rgba(245,200,106,.18)" },
  trophyRow: { flexDirection: "row", gap: 7, alignItems: "center" },
  trophyBadge: { width: 38, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 16, backgroundColor: "rgba(0,0,0,.22)" },
  trophyImage: { width: 34, height: 40 },
  trophyGlyph: { color: colors.gold, fontSize: 22 },
  trophyCopy: { flex: 1, gap: 2 },
  trophyTitle: { color: colors.paper, fontSize: 15, fontWeight: "900" },
  trophyMeta: { color: colors.muted, fontSize: 12, fontWeight: "800" },
  stateBoardCard: { gap: 6, padding: 9, borderRadius: 24, backgroundColor: "rgba(96,240,175,.075)", borderWidth: 1, borderColor: "rgba(96,240,175,.22)" },
  stateBoardTitle: { color: colors.paper, fontSize: 21, fontWeight: "900", letterSpacing: -0.8 },
  stateBoardBody: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  stateTimeline: { gap: 9 },
  statusRibbon: { flexDirection: "row", gap: 12, alignItems: "center", padding: 14, borderRadius: 20, backgroundColor: "rgba(245,200,106,.1)", borderWidth: 1, borderColor: "rgba(245,200,106,.2)" },
  statusRibbonIcon: { fontSize: 27 },
  statusRibbonCopy: { flex: 1, gap: 3 },
  statusRibbonTitle: { color: colors.paper, fontSize: 17, fontWeight: "900", textTransform: "uppercase" },
  statusRibbonBody: { color: colors.muted, lineHeight: 19 },
  checkerFlow: { gap: 10 },
  flowStep: { flexDirection: "row", gap: 7, padding: 7, borderRadius: 18, backgroundColor: "rgba(0,0,0,.18)", borderWidth: 1, borderColor: "rgba(255,247,232,.08)" },
  flowStepDone: { borderColor: "rgba(96,240,175,.34)", backgroundColor: "rgba(96,240,175,.08)" },
  flowCheck: { color: colors.green, fontSize: 17, fontWeight: "900" },
  flowCopy: { flex: 1, gap: 3 },
  flowTitle: { color: colors.paper, fontWeight: "900", fontSize: 15 },
  flowBody: { color: colors.muted, lineHeight: 19 },
  confidenceCard: { flexDirection: "row", gap: 12, alignItems: "center", padding: 14, borderRadius: 20, backgroundColor: "rgba(255,247,232,.055)", borderWidth: 1, borderColor: "rgba(255,247,232,.13)" },
  confidenceIcon: { width: 40, height: 40, textAlign: "center", textAlignVertical: "center", borderRadius: 20, overflow: "hidden", fontSize: 22, backgroundColor: "rgba(0,0,0,.22)" },
  confidenceCopy: { flex: 1, gap: 3 },
  confidenceTitle: { color: colors.paper, fontSize: 16, fontWeight: "900" },
  confidenceBody: { color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: "700" },
  proofScrollCard: { gap: 13, padding: 20, paddingTop: 50, borderRadius: 30, borderWidth: 1, borderColor: "rgba(245,200,106,.38)", backgroundColor: "rgba(255,247,232,.1)" },
  proofSeal: { position: "absolute", top: 14, right: 16, width: 54, height: 54, alignItems: "center", justifyContent: "center", borderRadius: 27, backgroundColor: "#9e1d24", borderWidth: 2, borderColor: "rgba(255,255,255,.28)" },
  proofSealText: { color: "#ffe3b3", fontWeight: "900", fontSize: 13 },
  coatHeroFrame: { alignSelf: "center", width: 188, height: 212, alignItems: "center", justifyContent: "center", borderRadius: 42, borderWidth: 1, borderColor: "rgba(245,200,106,.34)", backgroundColor: "rgba(0,0,0,.24)", shadowColor: colors.gold, shadowOpacity: 0.24, shadowRadius: 18, elevation: 4 },
  coatHeroImage: { width: 216, height: 246 },
  proofPreviewBadgeFrame: { alignSelf: "center", width: 138, height: 154, alignItems: "center", justifyContent: "center", borderRadius: 34, borderWidth: 1, borderColor: "rgba(245,200,106,.24)", backgroundColor: "rgba(0,0,0,.2)" },
  proofPreviewBadge: { width: 124, height: 142 },
  proofPreviewGlyph: { color: colors.gold, fontSize: 52, fontWeight: "900" },
  proofTitle: { color: colors.paper, fontSize: 31, lineHeight: 33, letterSpacing: -1.4, fontWeight: "900" },
  proofSubtitle: { color: colors.gold, fontSize: 16, fontWeight: "900" },
  proofBody: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  coatLoreCard: { gap: 11, padding: 15, borderRadius: 22, borderWidth: 1, borderColor: "rgba(151,70,255,.28)", backgroundColor: "rgba(151,70,255,.1)" },
  coatLoreTitle: { color: colors.paper, fontSize: 20, fontWeight: "900", letterSpacing: -0.7 },
  coatLoreRows: { gap: 8 },
  coatShelfCard: { gap: 12, padding: 15, borderRadius: 22, borderWidth: 1, borderColor: "rgba(245,200,106,.28)", backgroundColor: "rgba(245,200,106,.085)" },
  coatShelfHeader: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  coatShelfCopy: { flex: 1, gap: 4 },
  coatShelfTitle: { color: colors.paper, fontSize: 20, fontWeight: "900", letterSpacing: -0.7 },
  coatShelfBody: { color: colors.muted, fontSize: 13, lineHeight: 19, fontWeight: "700" },
  lockedPill: { overflow: "hidden", color: colors.paper, fontSize: 10, fontWeight: "900", textTransform: "uppercase", paddingHorizontal: 9, paddingVertical: 6, borderRadius: 999, backgroundColor: "rgba(255,247,232,.13)" },
  syncedPill: { overflow: "hidden", color: "#07110d", fontSize: 10, fontWeight: "900", textTransform: "uppercase", paddingHorizontal: 9, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.green },
  coatShelfPreviewRow: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  coatShelfTile: { width: "48%", minWidth: 132, flexGrow: 1, gap: 7, padding: 10, borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,247,232,.1)", backgroundColor: "rgba(0,0,0,.2)" },
  coatShelfTileLocked: { opacity: 0.78, borderColor: "rgba(245,200,106,.18)" },
  coatShelfBadgeFrame: { alignSelf: "center", width: 78, height: 88, alignItems: "center", justifyContent: "center", borderRadius: 22, backgroundColor: "rgba(0,0,0,.24)", borderWidth: 1, borderColor: "rgba(245,200,106,.18)" },
  coatShelfBadgeImage: { width: 72, height: 82 },
  coatShelfTileTitle: { color: colors.paper, fontSize: 14, lineHeight: 17, fontWeight: "900", textAlign: "center" },
  coatShelfTileSubtitle: { color: colors.muted, fontSize: 11, lineHeight: 15, fontWeight: "800", textAlign: "center" },
  proofActionCard: { gap: 10, padding: 15, borderRadius: 22, borderWidth: 1, borderColor: "rgba(245,200,106,.26)", backgroundColor: "rgba(245,200,106,.085)" },
  proofActionTitle: { color: colors.paper, fontSize: 19, fontWeight: "900", letterSpacing: -0.6 },
  proofActionBody: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  buttonRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  centeredButtonRow: { justifyContent: "center" },
  handoffCard: { gap: 11, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: "rgba(96,240,175,.24)", backgroundColor: "rgba(96,240,175,.075)" },
  handoffCopy: { gap: 4 },
  handoffTitle: { color: colors.paper, fontSize: 16, fontWeight: "900" },
  handoffBody: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  handoffButton: { alignSelf: "flex-start", paddingHorizontal: 13, paddingVertical: 10, borderRadius: 999, backgroundColor: colors.green },
  handoffButtonText: { color: "#07110d", fontWeight: "900" },
  syncCard: { gap: 8, padding: 16, borderRadius: 22, borderWidth: 1, borderColor: "rgba(96,240,175,.24)", backgroundColor: "rgba(96,240,175,.08)" },
  syncTitle: { color: colors.paper, fontSize: 20, fontWeight: "900" },
  syncCopy: { color: colors.muted, lineHeight: 21 },
  microcopy: { color: "rgba(199,189,169,.76)", fontSize: 11 },
});
