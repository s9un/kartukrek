export type DailyMissionKey = 'plays' | 'uncommon' | 'share';

export interface RetentionState {
  streakDays: number;
  playedToday: boolean;
  dailyPlays: number;
  dailyUncommonHits: number;
  dailyShares: number;
  dailyClaimedPlays: boolean;
  dailyClaimedUncommon: boolean;
  dailyClaimedShare: boolean;
  weeklyPulls: number;
  weeklyRewardClaimed: boolean;
}

export const EMPTY_RETENTION_STATE: RetentionState = {
  streakDays: 0,
  playedToday: false,
  dailyPlays: 0,
  dailyUncommonHits: 0,
  dailyShares: 0,
  dailyClaimedPlays: false,
  dailyClaimedUncommon: false,
  dailyClaimedShare: false,
  weeklyPulls: 0,
  weeklyRewardClaimed: false,
};

// Placeholder rewards — easy to tune before release
export const MISSION_CONFIG = {
  dailyPlayTarget: 3,
  dailyPlayReward: 1,
  dailyUncommonTarget: 1,
  dailyUncommonReward: 1,
  dailyShareTarget: 1,
  dailyShareReward: 1,
  weeklyPullTarget: 5,
  weeklyRewardCoins: 3,
  streakDay3Reward: 1,
  streakDay7Reward: 3,
} as const;
