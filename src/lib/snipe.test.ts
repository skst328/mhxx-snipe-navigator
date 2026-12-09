import { describe, expect, test } from 'vitest'

import {
  currentFrame,
  drift,
  gosekiKey,
  gosekiOf,
  hit,
  mashLanding,
  sortFavorites,
  melded,
  targetKey,
  targetsOf,
  type Goseki,
  type Trial,
} from './snipe'

const goseki: Goseki = {
  melding: 'juju',
  charm: { skill1: 1, pts1: 10, skill2: null, pts2: null, slots: 3 },
  kind: 'worn',
  position: 12345,
  aims: [
    { frame: 20000, index: 1 },
    { frame: 20004, index: 2 },
  ],
}

describe('mashLanding', () => {
  test('1 回ごとに、連打で進む分と 1 拍のあいだに時間で進む分を足す', () => {
    // BPM 60 なら 1 拍 1 秒で 30F 進む
    expect(mashLanding({ bpm: 60, advance: 702, offset: 0 }, 100, 0)).toBe(100 * (702 + 30))
    expect(mashLanding({ bpm: 120, advance: 702, offset: 500 }, 100, 0)).toBe(500 + 100 * (702 + 15))
  })

  test('開始フレームとオフセットの両方を足す', () => {
    expect(mashLanding({ bpm: 60, advance: 702, offset: 900 }, 100, 15065170)).toBe(15065170 + 900 + 100 * (702 + 30))
  })

  test('時間で進む分が割り切れないときは、全体を丸める', () => {
    // 3 × (702 + 1800 / 70) = 2183.14...
    expect(mashLanding({ bpm: 70, advance: 702, offset: 0 }, 3, 0)).toBe(2183)
  })
})

describe('currentFrame', () => {
  test('タイマーを使っていなければ、調合開始時のフレームがそのまま今のフレームで、端数は 0', () => {
    expect(currentFrame(1000, null, false)).toEqual({ frame: 1000, fraction: 0 })
  })

  test('タイマーを止めていれば、計測した経過を切り捨てて足し、切り捨てた端数を返す', () => {
    const r = currentFrame(1000, 95.75, false)!
    expect(r.frame).toBe(1095)
    expect(r.fraction).toBeCloseTo(0.75)
  })

  test('計測中と、調合開始時のフレームがないときは決まらない', () => {
    expect(currentFrame(1000, null, true)).toBeNull()
    expect(currentFrame(null, null, false)).toBeNull()
    expect(currentFrame(null, 95.75, false)).toBeNull()
  })
})

test('targetsOf と gosekiOf で行き来できる', () => {
  const targets = targetsOf(goseki)
  expect(targets.map(targetKey)).toEqual(['20000-1', '20004-2'])
  expect(targets.map(gosekiOf)).toEqual([goseki, goseki])
  // 同じ護石のエイムポイントは、どれも同じ護石のキーになる
  expect(new Set(targets.map(gosekiKey))).toEqual(new Set(['juju-12345-worn']))
})

test('錬金まで行った回だけ drift を出す (+ が遅い)', () => {
  const target = targetsOf(goseki)[0]
  const base: Trial = { at: 0, target, waitCorrection: 0, soundCorrection: 0 }
  const overshoot: Trial = { ...base, reached: 20010 }
  const late: Trial = { ...base, actual: 20001 }
  expect(melded(overshoot)).toBe(false)
  expect(melded(late)).toBe(true)
  expect([late].filter(melded).map(drift)).toEqual([1])
})

test('同じ護石のほかのエイムポイントで錬金しても当たり (ずれは狙ったフレームから)', () => {
  // 20004F 2番目を狙って、4F 早い 20000F (1番目に同じ護石が出る) で錬金した
  const target = targetsOf(goseki)[1]
  const early = { at: 0, target, waitCorrection: 0, soundCorrection: 0, actual: 20000 }
  expect(hit(target, early.actual)).toBe(true)
  expect(drift(early)).toBe(-4)
  expect(hit(target, 20001)).toBe(false)
})

describe('sortFavorites', () => {
  // 入れた順 (新しいものが先頭): b, a, c。いちばん早いタイミングは a 100, b 300, c 100
  const at = (position: number, ...frames: number[]): Goseki => ({
    ...goseki,
    position,
    aims: frames.map((frame, i) => ({ frame, index: i + 1 })),
  })
  const b = at(2, 300, 304)
  const a = at(1, 150, 100)
  const c = at(3, 100)
  const favorites = [b, a, c]

  test('追加順は保存している順のまま', () => {
    expect(sortFavorites(favorites, 'added').map((g) => g.position)).toEqual([2, 1, 3])
  })

  test('フレーム順は、いちばん早いタイミングのフレームの小さい順。同じなら追加順のまま', () => {
    expect(sortFavorites(favorites, 'frame').map((g) => g.position)).toEqual([1, 3, 2])
  })

  test('元の配列は変えない', () => {
    sortFavorites(favorites, 'frame')
    expect(favorites.map((g) => g.position)).toEqual([2, 1, 3])
  })
})
