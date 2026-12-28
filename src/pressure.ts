import type { Player, State } from './rules.ts'
// A crowd can arrive at once, but the entire crowd should not land a
// synchronized volley on a single player. Give attackers short turns.
// New targets have independent limits, so spreading out matters.
type Turn = { shooter: Player; end: number }
export class Crossfire {
  private lanes = new WeakMap<Player, Turn[]>()
  private cool = new WeakMap<Player, number>()
  private held = new WeakMap<Player, number>()
  permit(s: State, p: Player, target: Player) {
    const t = s.time
    let group = this.lanes.get(target)
    if (!group) {
      group = []
      this.lanes.set(target, group)
    }
    for (let i = group.length - 1; i >= 0; i--) {
      const { shooter, end } = group[i]
      if (end <= t || !shooter.hp || shooter.reload || shooter.shotTime < t - 0.76) {
        group.splice(i, 1)
        if (end <= t) this.cool.set(shooter, t + 0.31)
      }
    }
    if (group.some(o => o.shooter === p)) return true
    const solo = s.wave!.number <= 3 || !s.players.some(q => q !== target && !q.raider && q.hp)
    const cap =
      s.difficulty === 'easy' || (s.difficulty === 'medium' && solo)
        ? 2
        : s.difficulty === 'hard' && s.wave!.number >= 6
          ? 4
          : 3
    const boss = p.raider?.rank === 'warden'
    if (!boss && ((this.cool.get(p) ?? 0) > t || group.length >= cap)) {
      this.held.set(p, t + 0.42)
      return false
    }
    if (group.length >= cap) group.shift()
    group.push({ shooter: p, end: t + (boss ? 2.4 : 1.18) })
    this.held.delete(p)
    return true
  }
  waiting(p: Player, t: number) {
    return (this.held.get(p) ?? 0) > t
  }
}
