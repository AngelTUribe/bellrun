import { supabase } from './supabase.js'

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured.')
  return supabase
}

function unwrap(result) {
  if (result.error) throw result.error
  return result.data
}

export async function saveProfile(userId, displayName) {
  const client = requireClient()
  return unwrap(await client.from('profiles').upsert({
    id: userId,
    display_name: displayName.trim().slice(0, 24),
  }, { onConflict: 'id' }).select('id, display_name').single())
}

export async function loadProfile(userId) {
  const client = requireClient()
  return unwrap(await client.from('profiles').select('id, display_name').eq('id', userId).maybeSingle())
}

export async function loadGroups(userId) {
  const client = requireClient()
  const membershipRows = unwrap(await client.from('group_members').select('group_id').eq('user_id', userId))
  if (!membershipRows?.length) return []
  return unwrap(await client.from('groups').select('id, name, invite_code, created_at').in('id', membershipRows.map(({ group_id }) => group_id)))
}

function makeInviteCode() {
  const bytes = new Uint8Array(6)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => (byte % 36).toString(36)).join('').toUpperCase()
}

export async function createGroup(name, userId) {
  const client = requireClient()
  return unwrap(await client.from('groups').insert({
    name: name.trim().slice(0, 40),
    invite_code: makeInviteCode(),
    created_by: userId,
  }).select('id, name, invite_code, created_at').single())
}

export async function joinGroup(inviteCode) {
  const client = requireClient()
  return unwrap(await client.rpc('join_group_by_invite', { invite_code_input: inviteCode.trim().toUpperCase() }))
}

export async function loadGroupStandings(groupId, tradeDate, mode = 'live') {
  const client = requireClient()
  const members = unwrap(await client.from('group_members').select('user_id').eq('group_id', groupId))
  const userIds = members.map(({ user_id }) => user_id)
  if (!userIds.length) return []

  const [runs, profiles] = await Promise.all([
    client.from('daily_runs')
      .select('user_id, mode, trade_date, current_value, current_floor, pnl_percent, timeline, updated_at')
      .eq('mode', mode)
      .eq('trade_date', tradeDate)
      .in('user_id', userIds),
    client.from('profiles').select('id, display_name').in('id', userIds),
  ])
  const runRows = unwrap(runs)
  const profileRows = unwrap(profiles)
  const names = new Map(profileRows.map(({ id, display_name }) => [id, display_name]))
  return runRows.map((run) => ({ ...run, display_name: names.get(run.user_id) || 'Trader' }))
}

export async function upsertDailyRun(run) {
  const client = requireClient()
  return unwrap(await client.from('daily_runs').upsert(run, { onConflict: 'user_id,mode,trade_date' }).select().single())
}
