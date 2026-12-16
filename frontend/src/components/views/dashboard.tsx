import { useEffect, useState } from 'react';
import { Activity, Check, ChevronRight, Dumbbell, Footprints, Flame, Medal, Plus, ShieldCheck, Trophy, Users, X } from 'lucide-react';
import { CyclingIcon, SportShoeIcon } from '@/components/views/activity-icons';
import { Dashboard, FeedPost, FriendRequest, Workout } from '@/types';
import type { View } from '@/components/views/types';
import { initials, PageHeading, MetricCard, EmptyState, durationLabel, niceDate } from '@/components/views/shared';
import { FeedCard } from '@/components/views/feed';
import { TodayRoutine } from '@/components/views/routine';
import type { RoutineDay } from '@/types';
export function DashboardView({ data, workouts, posts, friendRequests, userId, routine, onDeletePost, onRespondFriend, onNavigate }: { data:Dashboard|null; workouts:Workout[]; posts:FeedPost[]; friendRequests:FriendRequest[]; userId:number; routine:RoutineDay[]|null; onDeletePost:(id:number)=>void; onRespondFriend:(id:number,accept:boolean)=>Promise<void>; onNavigate:(v:View)=>void }) {
  const current = data?.streak?.current_streak ?? 0;
  return <><PageHeading title="Today" action={<button className="primary-button" onClick={() => onNavigate('activity')}><Plus size={17} /> Log session</button>} />
    {data?.exam_week&&<ExamWeekNotice week={data.exam_week}/>}
    <section className="metric-grid"><MetricCard icon={Flame} label="Current streak" value={`${current} days`} tone={data?.today_is_rest_day?'gray':data?.streak_freeze_active?'cyan':'orange'} /><MetricCard icon={Medal} label="Monthly EXP" value={(data?.monthly_exp ?? 0).toLocaleString()} tone="green" /><MetricCard icon={Trophy} label="Today’s EXP" value={`${data?.today ?? 0} / 50`} /><MetricCard icon={Users} label="Monthly rank" value={data?.rank ? `#${data.rank}` : '—'} tone="blue" /></section>
    <div className="weekly-exp-meter"><span>Weekly EXP</span><strong>{data?.weekly_exp??0} / 250</strong><div><i style={{width:`${Math.min(100,((data?.weekly_exp??0)/250)*100)}%`}}/></div></div>
    {friendRequests.length>0&&<DashboardFriendRequests requests={friendRequests} onRespond={onRespondFriend} onViewFriends={()=>onNavigate('friends')}/>}
    <TodayRoutine routine={routine} onNavigate={onNavigate}/>
    <div className="dashboard-grid"><section className="panel today-panel"><div className="panel-heading"><div><span className="panel-kicker">Today</span><h2>{data?.today_is_rest_day?'Rest day':'Sessions'}</h2></div><div className="today-header-meta"><span className="freeze-count" title="Streak freezes left"><IceSymbol/><b>{data?.streak_freezes ?? 0}</b> freezes</span></div></div><PeriodStatus icon="AM" label="Morning" points={30} amount={data?.morning ?? 0} duration={data?.morning_duration ?? 0} restDay={data?.today_is_rest_day??false} /><PeriodStatus icon="PM" label="Evening" points={20} amount={data?.evening ?? 0} duration={data?.evening_duration ?? 0} restDay={data?.today_is_rest_day??false} /><div className="daily-footnote"><ShieldCheck size={15} /> {data?.today_is_rest_day?'A session is optional today. Qualifying work still earns EXP.':'One qualifying session each period. 50 EXP max for the day.'}</div></section>
      <section className="panel activity-panel"><div className="panel-heading"><div><span className="panel-kicker">Log</span><h2>Latest sessions</h2></div><button className="text-button" onClick={() => onNavigate('history')}>Sessions <ChevronRight size={15} /></button></div>{workouts.slice(0,4).map((w)=><WorkoutRow key={w.id} workout={w} />)}{!workouts.length && <EmptyState icon={Activity} title="No sessions yet" text="Log a workout and it will show up here." action="Log session" onClick={()=>onNavigate('activity')} />}</section></div>
    <section className="panel mini-feed"><div className="panel-heading"><div><span className="panel-kicker">Group</span><h2>Feed</h2></div><button className="text-button" onClick={()=>onNavigate('feed')}>Open feed <ChevronRight size={15} /></button></div>{posts.length ? <div className="mini-feed-list">{posts.map(p=><FeedCard key={p.id} post={p} currentUserId={userId} onDeletePost={onDeletePost} />)}</div> : <div className="friend-empty"><Users size={20}/><span>Shared workouts from friends show up here.</span><button className="text-button" onClick={()=>onNavigate('friends')}>Add friends <ChevronRight size={15}/></button></div>}</section>
  </>;
}

const weekDays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
export function RestDayPicker({selected,canChange,onSave}:{selected:number[];canChange:boolean;onSave:(days:number[])=>Promise<void>}){
  const [draft,setDraft]=useState(selected);const [saving,setSaving]=useState(false);const [error,setError]=useState('');
  useEffect(()=>setDraft(selected),[selected]);
  const unchanged=draft.length===selected.length&&draft.every(day=>selected.includes(day));
  async function save(){if(draft.length!==2||!canChange||unchanged)return;if(!window.confirm('You can change your rest days only once. After you confirm, your selection is permanent. Continue?'))return;setSaving(true);setError('');try{await onSave(draft);}catch(err){setError(err instanceof Error?err.message:'Could not save rest days.');}finally{setSaving(false);}}
  return <section className="rest-days-setting"><div className="rest-days-label"><b>Rest days</b><small>{canChange?'Choose two days · you can change this once':'Your rest days are set'}</small></div><div className="rest-day-controls" role="group" aria-label="Choose two rest days">{weekDays.map((day,index)=>{const active=draft.includes(index);return <button key={day} type="button" disabled={!canChange||saving} className={`rest-day-bubble ${active?'rest-day-selected':''}`} aria-pressed={active} aria-label={`${day}${active?', selected rest day':''}`} title={!canChange?'Rest days can only be changed once':!active&&draft.length===2?`Replace ${weekDays[draft[0]]} with ${day}`:`${active?'Remove':'Select'} ${day}`} onClick={()=>setDraft(days=>active?days.filter(value=>value!==index):days.length<2?[...days,index]:[...days.slice(1),index])}><Flame size={14}/><span>{day}</span></button>;})}</div><div className="rest-days-save">{error&&<small role="alert">{error}</small>}{draft.length!==2&&<small>Choose exactly two days.</small>}<button className="secondary-button small-button" disabled={saving||!canChange||draft.length!==2||unchanged} onClick={()=>void save()}>{saving?'Saving…':!canChange?'Change used':unchanged?'Saved':'Save changes'}</button></div></section>;
}

function ExamWeekNotice({week}:{week:NonNullable<Dashboard['exam_week']>}){
  const today=new Date();today.setHours(12,0,0,0);
  const start=new Date(`${week.start_date.slice(0,10)}T12:00:00`);const end=new Date(`${week.end_date.slice(0,10)}T12:00:00`);
  const days=Math.max(0,Math.ceil((start.getTime()-today.getTime())/86_400_000));
  const format=(date:Date)=>date.toLocaleDateString(undefined,{month:'short',day:'numeric'});
  const active=start<=today&&today<=end;
  return <div className="exam-week-notice"><span>{active?`${week.label} · Streak paused`:days?`${week.label} · starts in ${days} ${days===1?'day':'days'}`:`${week.label} · starts today`}</span><small>{format(start)}–{format(end)} · these days don’t count toward your streak</small></div>;
}

function IceSymbol() {
  return <svg className="ice-symbol" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 2v20M4 6l16 12M20 6 4 18M9 4l3 2 3-2M9 20l3-2 3 2M3 9l3-1 1-3M17 19l1-3 3-1M21 9l-3-1-1-3M7 19l-1-3-3-1"/></svg>;
}

export function DashboardFriendRequests({requests,onRespond,onViewFriends}:{requests:FriendRequest[];onRespond:(id:number,accept:boolean)=>Promise<void>;onViewFriends:()=>void}) {
  const [busyId,setBusyId]=useState<number|null>(null);
  async function respond(id:number,accept:boolean) {
    setBusyId(id);
    try { await onRespond(id,accept); }
    finally { setBusyId(null); }
  }
  return <section className="panel request-panel dashboard-requests"><div className="panel-heading"><div><span className="panel-kicker">Requests</span><h2>Friend requests <span className="count-pill">{requests.length}</span></h2></div><button className="text-button" onClick={onViewFriends}>View friends <ChevronRight size={15}/></button></div><div className="friend-list">{requests.map(request=><div className="friend-row request-row" key={request.id}><span className="avatar">{initials(request.display_name)}</span><div><b>{request.display_name}</b><small>@{request.username}</small></div><div className="request-actions"><button className="accept-button" disabled={busyId!==null} aria-label={`Accept ${request.display_name}`} onClick={()=>void respond(request.id,true)}><Check size={15}/></button><button className="decline-button" disabled={busyId!==null} aria-label={`Decline ${request.display_name}`} onClick={()=>void respond(request.id,false)}><X size={15}/></button></div></div>)}</div></section>;
}

export function PeriodStatus({ icon, label, points, amount, duration, restDay=false }: { icon:string; label:string; points:number; amount:number; duration:number; restDay?:boolean }) {
  const complete=amount>0;
  const hour=new Date().getHours();
  const notStarted=!restDay&&!complete&&(label==='Morning'?hour<5:hour<17);
  const summary=restDay?complete?`${durationLabel(duration)} · +${amount} EXP earned`:duration>0?`${durationLabel(duration)} logged`:'No activity needed':complete?`${durationLabel(duration)} · +${amount} EXP earned`:duration>0?`${durationLabel(duration)} logged · no EXP earned`:'No activity logged yet';
  return <div className="period-row"><span className="period-emoji">{icon}</span><div className="period-copy"><b>{label}</b><small>{notStarted?'This period has not started':summary}</small></div><span className={`period-status ${complete?'complete':''}`}>{complete ? <><Check size={14}/> +{points} EXP</> : restDay?'Rest day':notStarted?'Not started':'Not completed'}</span></div>;
}

export function WorkoutRow({ workout }: { workout:Workout }) {
  const isStrength=workout.workout_type==='Strength';
  const icon=isStrength?<Dumbbell size={17}/>:workout.workout_type==='Walking'?<Footprints size={17}/>:workout.workout_type==='Cycling'?<CyclingIcon/>:<SportShoeIcon/>;
  return <div className="workout-row"><span className={`workout-kind ${isStrength?'kind-strength':'kind-walk'}`}>{icon}</span><div className="workout-copy"><b>{workout.workout_type}</b><small>{niceDate(workout.workout_date)} · {workout.start_time?.slice(0,5) || '—'}{workout.has_image?' · Photo attached':''}</small></div><span className="workout-duration">{durationLabel(workout.duration)}</span><span className={`xp-chip ${workout.exp_amount?'xp-earned':''}`}>{workout.exp_amount?`+${workout.exp_amount} EXP`:'0 EXP'}</span></div>;
}
