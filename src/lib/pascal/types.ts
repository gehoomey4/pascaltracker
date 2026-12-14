export type Side = "LONG" | "SHORT";

export type PublicTrade = {
  trade_id: string;
  symbol: string;
  taker_side: "BID" | "ASK";
  price: string;
  size: string;
  maker: string;
  taker: string;
  maker_reduce_only?: boolean;
  taker_reduce_only?: boolean;
  maker_position_size_prev?: string;
  taker_position_size_prev?: string;
  seq?: string;
  trade_ts_ms: string;
};

export type FlowEvent = {
  id: string;
  tradeId: string;
  wallet: string;
  symbol: string;
  side: Side;
  role: "taker" | "maker";
  contracts: number;
  price: number;
  notional: number;
  ts: number;
};

export type ThresholdMode = "contracts" | "notional" | "either";

export type WindowId = "5m" | "15m" | "1h" | "4h" | "12h" | "1d" | "2d";

export type Settings = {
  windowId: WindowId;
  windowMs: number;
  mode: ThresholdMode;
  minContracts: number;
  minNotional: number;
  makerRatioCutoff: number;
  mmSuppressScore: number;
  hideMakers: boolean;
  blacklist: string[];
  telegramEnabled: boolean;
  telegramToken: string;
  telegramChatId: string;
  clusterWindowId: WindowId;
  clusterWindowMs: number;
  clusterMinWallets: number;
  clusterMinNotional: number;
};

export type MarketSlim = {
  symbol: string;
  event: string;
  outcome: string;
  topic: string;
  topicId: string;
  tags: string[];
  mark: number | null;
  volume24h: number;
  trades24h: number;
};

export type Signal = {
  id: string;
  wallet: string;
  symbol: string;
  side: Side;
  contracts: number;
  notional: number;
  avgPrice: number;
  fillCount: number;
  windowMs: number;
  firstTs: number;
  lastTs: number;
  takerContracts: number;
  makerContracts: number;
  mmScore: number;
  mmReasons: string[];
  suppressed: boolean;
  downranked: boolean;
  username: string | null;
  holdingSize: number | null;
  holdingEntry: number | null;
};

export type PositionSnap = {
  symbol: string;
  size: number;
  entry: number;
  mark: number | null;
  upnl: number | null;
};

export type WalletProfile = {
  wallet: string;
  username: string | null;
  collateral: number | null;
  makerNotional: number;
  takerNotional: number;
  makerRatio: number;
  positions: PositionSnap[];
  mmScore: number;
  mmReasons: string[];
  updatedAt: number;
};

export type DeskPhase = "idle" | "scanning" | "live" | "reconnecting" | "offline";

export type ClusterAction = "buy" | "sell";

export type ClusterMember = {
  wallet: string;
  username: string | null;
  contracts: number;
  notional: number;
  avgPrice: number;
  firstTs: number;
  lastTs: number;
};

export type ClusterSignal = {
  id: string;
  symbol: string;
  side: Side;
  action: ClusterAction;
  members: ClusterMember[];
  contracts: number;
  notional: number;
  windowMs: number;
  firstTs: number;
  lastTs: number;
};
