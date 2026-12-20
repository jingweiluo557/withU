// Pure compatibility helpers for the enlarged shared flower pool.
// No side effects, no randomness, no Date.now / ownerFirst / view dependence.
// All constants come from flowerAtlas.js (the single source of truth); in
// particular ATLAS_SWITCH_DAY is a trial value and Codex must review it before
// this goes live (see ATLAS_COMPAT_NOTES.md).
import {ATLAS_SWITCH_DAY, JOINT_POOL, LEGACY_JOINT_COUNT, LEGACY_KIND_COUNT, KIND_COUNT} from './flowerAtlas.js'

// Used by jointKind only: a bad argument there is an integration error and
// must surface. atlasUnlocked is UI-facing and stays defensive (L7).
const safe=(name,v)=>{
  if(!Number.isSafeInteger(v))throw new TypeError('atlasCompat: '+name+' must be a safe integer')
  return v
}
// Euclidean modulo. JS % keeps the sign of the dividend, so a negative seed
// (defensive only: grow's seed=first+1 is always positive) would otherwise
// produce kinds outside 2..71 and collide with the two rose kinds 0/1.
const mod=(n,m)=>((n%m)+m)%m
// Reduce each term first: the sum of three safe integers can exceed 2^53-1,
// and must never lose precision. Each residue is < m (m<=70), so the sum < 210.
const poolIndex=(seed,joint,jointBase,m)=>
  mod(mod(seed,m)+mod(joint,m)+mod(jointBase,m),m)

// day is the true bloom day (garden.js grow records {day,k,type,parts,at}).
// seed = first+1, joint = this period's LOCAL joint count, jointBase = number
// of joint blooms in all earlier periods (jointBaseOf(periods)).
// Before the switch day this is bit-for-bit grow's 2+(joint++ + seed)%6:
// seed>=1, joint>=0, jointBase is ignored, and mod(n,6)===(n)%6 for n>=0.
// A step of 17 visits every one of 70 kinds once, mixing silhouettes.
 // The new sequence continues across seasons, independent of the first day.
export function jointKind(day,seed,joint,jointBase=0){
  safe('day',day);safe('seed',seed);safe('joint',joint);safe('jointBase',jointBase)
  return day<ATLAS_SWITCH_DAY
    ? 2+poolIndex(seed,joint,0,LEGACY_JOINT_COUNT)
    : 2+poolIndex(13,17*mod(joint,JOINT_POOL),17*mod(jointBase,JOINT_POOL),JOINT_POOL)
}

// Defensive for UI callers (L7): a non-safe-integer day (undefined/NaN/Date)
// means "not unlocked" rather than throwing mid-render. jointKind keeps
// safe() throwing so a wrong gardenBook integration is visible.
export function atlasUnlocked(day){
  return Number.isSafeInteger(day)&&day>=ATLAS_SWITCH_DAY
}

// CALLER CONTRACT (M3 / 批次 6 裁决 4): pass ONLY the EARLIER 花期 in
// chronological order, i.e. `periods` as pushed by gardenBook BEFORE the
// current batch's grow result is added. This function deliberately does NOT
// drop the last element: if the current batch were included, its local
// `joint` would be counted once here and once again in jointKind, shifting
// every post-switch k and breaking "补录更正后重算" stability.
// Not a 花期 check by category==='花期' (grow results carry no category):
// instead exclude 月度 snapshots and entries without records. 月度
// snapshot.records is a copy of period records (garden.js:127-129), so
// dedupe by at|k|day|type across ALL entries; real records always have `at`
// (garden.js:59). Derived from the same runs for both roles: no ownerFirst,
// refresh or local RNG dependence.
export function jointBaseOf(periods){
  if(!Array.isArray(periods))throw new TypeError('atlasCompat: periods must be an array')
  const seen=new Set()
  for(const p of periods){
    if(!p||p.category==='月度'||!Array.isArray(p.records))continue
    for(const r of p.records){
      if(!r||r.type!==2)continue
      const key=r.at+'|'+r.k+'|'+r.day+'|'+r.type
      seen.add(key)
    }
  }
  return seen.size
}

// Read-only audit helper: classify a kind without touching any state.
export function auditKind(k){
  if(!Number.isSafeInteger(k))return {valid:false,legacy:false,atlas:false,joint:false,legacyJoint:false,jointIndex:-1}
  const valid=k>=0&&k<KIND_COUNT
  const joint=k>=2&&k<=JOINT_POOL+1
  return {
    valid,
    legacy:k>=0&&k<LEGACY_KIND_COUNT,
    atlas:k>=LEGACY_KIND_COUNT&&k<KIND_COUNT,
    joint,
    legacyJoint:k>=2&&k<2+LEGACY_JOINT_COUNT,
    jointIndex:joint?k-2:-1,
  }
}

export {ATLAS_SWITCH_DAY,JOINT_POOL,LEGACY_JOINT_COUNT,LEGACY_KIND_COUNT,KIND_COUNT}
