import type { Pattern } from './pattern'
import { FPS } from './timing'
import type { Charm, Kind, Melding } from './types'

/** 錬金のタイミング: 錬金するフレームと、そこで鑑定順の何番目に出るか */
export interface Aim {
  /** 錬金するフレーム */
  frame: number
  /** 鑑定順 (1 から) */
  index: number
}

/** 狙える護石: 錬金のやり方、中身と種類、作られる乱数の位置、そこへ届く錬金のタイミング (フレームの小さい順)。
 * お気に入りはこの単位で持つ */
export interface Goseki {
  melding: Melding
  charm: Charm
  kind: Kind
  /** その護石を作る乱数の始まり */
  position: number
  aims: Aim[]
}

/** 狙い: 護石と、そのタイミングのうち錬金するもの */
export type Target = Goseki & Aim

/** 1 回の挑戦の記録 */
export interface Trial {
  /** 記録した時刻 (Date.now()) */
  at: number
  target: Target
  /** 待機時間補正と音ずれ補正 (F) */
  waitCorrection: number
  soundCorrection: number
  /** 実際に錬金したフレーム。連打で狙いを超過して、錬金しなかった回は無い */
  actual?: number
  /** 調合スキャンで分かった、調合を始めたフレーム (入れていなければ無い) */
  craftStart?: number
  /** 超過として記録した回の、調合スキャンのフレームに調合タイマーの経過を足したフレーム (狙いを越えたと分かった位置) */
  reached?: number
  /** カウントダウンに使った待機時間 (F。カウントダウンを使っていなければ無い) */
  wait?: number
  /** そのときの連打の値と推定着地 */
  mash?: MashRecord
}

/** 錬金まで行った回 (実際に錬金したフレームがある) */
export type MeldedTrial = Trial & { actual: number }

export const melded = (t: Trial): t is MeldedTrial => t.actual !== undefined

/** 目押しの設定 (スナイプと練習で共通。待機時間補正はスナイプだけ) */
export interface TimingSettings {
  pattern: Pattern
  /** 待機時間に足す量 (F、+ で遅く)。ゲーム側のずれを打ち消す。カウントダウンが 0 になる瞬間 (画面も音も) がずれる */
  waitCorrection: number
  /** 合図の音だけをずらす量 (F、+ で遅く)。端末の音の遅れを打ち消す。画面のカウントダウンはずらさない */
  soundCorrection: number
  /** 音を鳴らし始める残り秒数 */
  beepFrom: number
}

/** 連打の設定 */
export interface MashSettings {
  bpm: number
  /** 連打 1 回で進むフレーム数 (時間が経って進む分は含めない。mashLanding が BPM から別に足す) */
  advance: number
  /** 開始フレームから調合を始めるまでに、連打のほかに消費するフレームをすべてまとめたもの
   * (起動し直して開始フレームが 0 なら、起動からコンティニューまでの分も入る) */
  offset: number
}

/** 連打の記録: そのときの連打の値と回数、開始フレーム、推定着地 */
export interface MashRecord extends MashSettings {
  count: number
  /** 開始フレーム (この欄ができる前の記録には無い) */
  start?: number
  landing: number
}

/** 連打し終えたときの乱数の位置 (推定着地): 開始フレームとオフセットに、1 回ごとの連打で進む分と、
 * 1 拍のあいだに時間で進む分 (30F × 60 / BPM) を足したもの */
export const mashLanding = (s: MashSettings, count: number, start: number) =>
  start + s.offset + Math.round(count * (s.advance + (FPS * 60) / s.bpm))

/**
 * 調合開始時のフレーム (craftStart) と調合タイマーから、今のフレームを出す。
 * タイマーを止めていれば、計測した経過 (elapsed。F、端数込み) を切り捨てて足し、切り捨てた端数 (0 以上 1 未満) も返す
 * (端数はカウントダウンにセットしたときに待機時間から引く)。タイマーを使っていなければ (elapsed が null で計測中でもない)
 * 足すのは 0 で、端数も 0。計測中 (measuring) と、調合開始時のフレームがないときは決まらないので null
 */
export function currentFrame(
  craftStart: number | null,
  elapsed: number | null,
  measuring: boolean,
): { frame: number; fraction: number } | null {
  if (craftStart === null || measuring) return null
  if (elapsed === null) return { frame: craftStart, fraction: 0 }
  const measured = Math.floor(elapsed)
  return { frame: craftStart + measured, fraction: elapsed - measured }
}

/** 補正や連打などの値 (どのタブで変えても同じ値が変わる) */
export type Settings = TimingSettings & MashSettings

export const DEFAULT_SETTINGS: Settings = {
  pattern: 'dot',
  waitCorrection: 0,
  soundCorrection: 0,
  beepFrom: 5,
  bpm: 60,
  advance: 702,
  offset: 0,
}

export const drift = (t: MeldedTrial) => t.actual - t.target.frame

/** 狙いの護石が出たか: actual (錬金したフレーム) が、狙ったものに限らず、その護石のどれかのエイムポイントの
 * フレームなら当たり (ずれは狙ったフレームからのまま数える) */
export const hit = (goseki: Goseki, actual: number) => goseki.aims.some((a) => a.frame === actual)

/** 狙いを見分けるキー (錬金するフレームと鑑定順が同じなら、同じ護石の同じタイミング) */
export const targetKey = (t: Aim) => `${t.frame}-${t.index}`

/** 護石を見分けるキー (錬金のやり方・乱数の位置・種類が同じなら、同じ護石) */
export const gosekiKey = (g: Goseki) => `${g.melding}-${g.position}-${g.kind}`

/** 錬金のやり方の名前 (遊んでいる人にはこれで通じる短い呼び方) */
export const MELDING_LABEL: Record<Melding, string> = {
  juju: 'マカ',
  halcyon: '天運',
}

/** 狙いから、護石の部分だけを取り出す */
export const gosekiOf = ({ melding, charm, kind, position, aims }: Target): Goseki => ({
  melding,
  charm,
  kind,
  position,
  aims,
})

/** 護石の各タイミングを、狙いの一覧にする */
export const targetsOf = (g: Goseki): Target[] => g.aims.map((a) => ({ ...g, ...a }))

/** お気に入りの並び順: 追加順 (入れた順。新しいものが先頭) / フレーム順 (錬金するフレームの小さい順) */
export type FavoriteOrder = 'added' | 'frame'

/**
 * お気に入りの護石を並べ替えた写しを返す (元の配列は変えない。保存している順が追加順)。
 * フレーム順は、護石ごとにいちばん早いタイミングのフレームで比べ、同じなら追加順のまま
 */
export function sortFavorites(favorites: Goseki[], order: FavoriteOrder): Goseki[] {
  if (order === 'added') return [...favorites]
  const first = (g: Goseki) => Math.min(...g.aims.map((a) => a.frame))
  return favorites.toSorted((a, b) => first(a) - first(b))
}
