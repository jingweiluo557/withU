import {execFileSync} from 'node:child_process'

// This file is the permanent marker. Follow the mainline so the date of a
// feature-branch commit or a later rebuild cannot change the couple's history.
export function gardenRelease(ref='HEAD',required=false){
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()
  try{
    if(git('rev-parse','--is-shallow-repository')!=='false')throw new Error('Garden release requires full Git history')
    const stamp=git('log','--first-parent','--diff-merges=first-parent','--diff-filter=A',
      '--no-patch','--format=%ct',ref,'--','scripts/garden-release.mjs')
    if(!/^\d+$/.test(stamp))throw new Error('Cannot determine the first garden release')
    return Number(stamp)*1000
  }catch(error){
    if(required)throw error
    return null
  }
}
